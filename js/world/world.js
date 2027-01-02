/* Keeps the pixel world (js/world/paint.js) going behind the page: its size, where you are in it, the time of day, what you've built, and
   when it may move. Each tab is a place along the same shore, so changing tab walks you there, and scrolling tilts the view down to the
   grass. It draws about 12 times a second, and not at all while the page is hidden, while you're answering something, or with animations off. */
import { $ } from '../util.js';
import { S } from '../store.js';
import { load as saved, keep } from '../local.js';
import { reduced } from '../motion.js';
import { sfx } from '../sound.js';
import { summary } from '../xp.js';
import { Scene, open, sunAt, lightAt, seasonAt, weatherAt, LIGHTS } from './paint.js';
import { daysOf } from './home.js';

export const WORLDS = [['valley', 'The valley', () => import('./valley.js')]];
const PLACE = {welcome:'today', today:'today', exams:'path', subjects:'subjects', cards:'cards', study:'cards', match:'cards', questions:'questions', exam:'questions', quiz:'questions', practice:'questions', mock:'questions'};
const WORKING = ['study', 'exam', 'quiz', 'practice', 'match', 'mock'];
const MAX = 1280, TILT = 120;   // the most of it you see at once, in its own pixels, and how far down scrolling takes you

let sc = null, cv = null, pen = null, img = null, W = 0, H = 0, px = 2, tab = 'today', tick = 0, last = 0, which = '', size = '';
const cam = {x:0, y:0, x0:0, y0:0, x1:0, y1:0, t0:0, ms:0}, t00 = Math.random() * 600;
const clock = () => t00 + performance.now() / 1000, pick = () => S.prefs.look?.world || 'valley', hour = () => S.prefs.look?.hour || 'auto';

/* ---------- the picture's size ---------- */
/* one of its pixels is two of the page's, or more on a big screen, and always a whole number of the screen's own */
function fit() {
  const z = +document.documentElement.style.zoom || 1, dpr = (devicePixelRatio || 1), vw = innerWidth, probe = $('worldTall'), vh = Math.max(innerHeight, (probe?.offsetHeight || 0) * z), key = [vw, Math.round(vh), dpr, z].join();
  if (key === size) return false; size = key;
  const want = Math.max(2, Math.ceil(vw / MAX), vh > 1000 ? 3 : 2); px = Math.max(1, Math.round(want * dpr)) / dpr; W = Math.ceil(vw / px); H = Math.ceil(vh / px);
  cv.width = W; cv.height = H; cv.style.width = W * px / z + 'px'; cv.style.height = H * px / z + 'px'; document.documentElement.style.setProperty('--wp', px / z + 'px');
  if (sc) { sc.size(W, H); img = new ImageData(new Uint8ClampedArray(sc.px.buffer), W, H); relight(); } return true;
}

/* ---------- where you are ---------- */
/* the middle of the column you're reading is where the tab's place goes, and the ground there comes up to the first thing on the page.
   A message along the top (js/bar.js) pushes the page down, and the ground goes down with it */
function spot(t) {
  const n = sc.note, m = document.querySelector('main').getBoundingClientRect(), mid = (m.left + m.width / 2) / px, at = n.places[PLACE[t] || 'more'], b = $('bar'), p = $('p-' + t), g = p?.querySelector('.ground');
  const msg = b.hidden || !p ? 0 : Math.max(0, p.getBoundingClientRect().top - b.getBoundingClientRect().top) / px, top = g ? (g.getBoundingClientRect().top + scrollY) / px - msg : 60;
  return {x:Math.max(0, Math.min(n.w - W, at - mid)), y:Math.max(-110, Math.max(-12, Math.min(60, n.near + 15 - top)) - msg)};
}
const tilt = () => Math.min(TILT, Math.max(0, scrollY) / px * .4);
function look(t, still) {
  if (!sc) return; const s = spot(t); cam.x0 = cam.x; cam.y0 = cam.y; cam.x1 = s.x; cam.y1 = s.y; cam.t0 = performance.now();
  cam.ms = still || reduced() ? 0 : Math.min(900, 420 + Math.abs(s.x - cam.x) * 1.1); if (!cam.ms) { cam.x = s.x; cam.y = s.y; } wake(true);
}
/* something above the valley came, went or changed size (a message at the top, a greeting that takes two lines): the ground goes with it */
function settle() {
  if (!sc) return; const s = spot(tab); if (cam.ms) { cam.x1 = s.x; cam.y1 = s.y; } else if (Math.abs(s.x - cam.x) >= 1 || Math.abs(s.y - cam.y) >= 1) look(tab, true);
}
/* returns true while the view's still on its way */
function walk(now) {
  if (!cam.ms) return false; const k = Math.min(1, (now - cam.t0) / cam.ms), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2;
  cam.x = cam.x0 + (cam.x1 - cam.x0) * e; cam.y = cam.y0 + (cam.y1 - cam.y0) * e; if (k >= 1) cam.ms = 0; return true;
}
/* called when you change tab (js/router.js) */
export function goTo(t) { const had = tab; tab = t; if (sc) requestAnimationFrame(() => look(t, had === t)); if (t === 'today') soon(1200); }

/* ---------- light and home ---------- */
function relight() {
  if (!sc) return; const d = new Date(), sun = sunAt(d), h = hour(), L = LIGHTS[h] || lightAt(sun), night = L.star > .4, wx = h === 'auto' || h === 'night' ? weatherAt(d) : {cloud:.3, wet:0, wind:.5};
  /* the sun crosses from left to right, lower in winter, and the moon after it */
  const day = h === 'auto' ? sun.h : h === 'gold' ? 62 : h === 'night' ? 20 : -40, e = h === 'auto' ? sun.e : h === 'gold' ? 4 : h === 'day' ? 40 : 30, far = night && h === 'auto' ? (day > 0 ? day - 180 : day + 180) : day;
  sc.orb = {x:Math.max(.06, Math.min(.94, .5 + far / 190)), y:Math.round(night ? 20 : Math.max(9, sc.note.shore - 12 - e * 2.3)), r:night ? 6 : 5, moon:night};
  sc.light(L, seasonAt(d), wx); const c = sc.top.map(x => Math.round(x * 255)), g = sc.near[(sc.names.indexOf('grass') + 1) * 8 + 4], hx = v => '#' + v.map(x => x.toString(16).padStart(2, '0')).join(''), sky = hx(c), turf = hx([g & 255, g >> 8 & 255, g >> 16 & 255]);
  const r = document.documentElement; r.style.setProperty('--sky', sky); r.style.setProperty('--turf', turf); r.dataset.night = night ? '' : 'no'; document.querySelector('meta[name=theme-color]')?.setAttribute('content', sky);
  try { localStorage.setItem('swotbook-sky', sky + turf); } catch (_) {}   // the colours the page starts with next time, before any of this has loaded (js/look-boot.js)
}
/* your home as far as you've seen it built (kept on this device), your streak's fire and the animals. Before you've started, all of it.
   What a new level builds waits until you're at the top of Today, then comes down with a bump, one thing after another */
const SEEN = 'swotbook-valley'; let shown = 0, due = 0;
function rehome() {
  if (!sc) return; if (document.body.dataset.tab === 'welcome') return sc.home(25, 12, 100); const s = summary();
  if (!shown) shown = saved(SEEN)?.lv || s.lv; if (shown > s.lv || reduced()) shown = s.lv; keep(SEEN, {lv:shown}); sc.home(shown, s.st.n, daysOf(s.m));
}
const soon = ms => { clearTimeout(due); due = setTimeout(build, ms); };
function build() {
  if (!sc || !shown || sc.fell || cam.ms || tab !== 'today' || document.hidden || scrollY > 160) return; const lv = summary().lv, L = sc.note.home.filter(h => h.lv > shown && h.lv <= lv && !h.hide), h = L[0]; if (shown >= lv) return;
  const up = () => { shown = L[1] ? h.lv : lv; rehome(); wake(true); if (shown < lv) soon(1700); };
  if (!h) return up(); if (h.fly || h.on) { sfx('built'); return up(); }      // the balloon and the lighthouse are too far away to drop
  sc.fell = {h, t0:clock() + .1, done:() => { sfx('built'); up(); }};
}
/* the pictures on their own, for the list of them on Progress */
export const art = async () => sc ? {note:sc.note, sprites:sc.S} : open(Uint8Array.from(atob((await WORLDS[0][2]()).default), c => c.charCodeAt(0)));

/* ---------- drawing ---------- */
const resting = () => reduced() || WORKING.includes(tab);
function paint(now) { last = now; sc.draw(t00 + now / 1000, cam.x, cam.y + tilt()); pen.putImageData(img, 0, 0); }
function wake(soon) { clearTimeout(tick); if (!sc || document.hidden) return; const f = () => requestAnimationFrame(now => { if (!sc) return; const on = walk(now); paint(now); if (on) return wake(true); if (!resting()) tick = setTimeout(f, 82 - Math.min(60, performance.now() - now)); }); soon ? f() : tick = setTimeout(f, 82); }

async function load() {
  const w = pick(); if (w === which) return; which = w; const r = document.documentElement;
  if (w === 'none') { sc = null; clearTimeout(tick); cv.hidden = true; r.dataset.world = 'none'; return; }
  try {
    const f = (WORLDS.find(x => x[0] === w) || WORLDS[0])[2], {default:b64} = await f(), s = new Scene(await open(Uint8Array.from(atob(b64), c => c.charCodeAt(0)))); if (which !== w) return;
    sc = s; size = ''; fit(); rehome(); soon(1500); look(tab, true); cv.hidden = false; r.dataset.world = w; dispatchEvent(new Event('swot-world'));
  } catch (e) { cv.hidden = true; r.dataset.world = 'none'; if (navigator.onLine) console.warn(e); }   // an old browser: the plain background stays
}
/* after anything that may have changed the level, the streak or the choice of world */
export function worldNow() { if (!cv) return; if (pick() !== which) return load(); if (!sc) return; rehome(); soon(900); relight(); if (resting()) wake(true); }

export function initWorld() {
  cv = $('world'); pen = cv.getContext('2d', {alpha:false}); if (!pen) return; tab = document.body.dataset.tab || tab; load();
  let sy = -1; addEventListener('scroll', () => { const y = tilt(); if (sc && Math.abs(y - sy) >= 1) { sy = y; wake(true); if (y < 30) soon(500); } }, {passive:true});
  document.addEventListener('swot', e => { if (e.detail?.kind !== 'day-done' || !sc || reduced()) return; const row = (q, k) => document.querySelector(q)?.getBoundingClientRect()[k] / px || 0, a = row('#dpBar', 'bottom'), b = row('#p-today .ground', 'top');
    sc.sight = innerWidth < 900 && b - a > 40 ? [a + 14, b - 16] : null; sc.show = clock() + .3; });      // the day's plan is finished: fireworks over the lake
  addEventListener('resize', () => { if (sc && fit()) look(tab, true); }); if (window.ResizeObserver) { const ro = new ResizeObserver(settle); for (const q of ['#bar', 'main']) ro.observe(document.querySelector(q)); } document.addEventListener('visibilitychange', () => { if (!document.hidden) { relight(); wake(true); } else clearTimeout(tick); });
  setInterval(() => { if (sc && !document.hidden) { relight(); if (resting()) wake(true); } }, 60000);
}
