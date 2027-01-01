/* The calculator, as you see it: the keys and the screen, over whatever you're doing so the question stays readable. On a phone it's along
   the bottom and folds down to just its screen; on a laptop it's a small window you can move. js/calculator/machine.js does the work.
   It's only downloaded the first time it's opened (js/views/openers.js). */
import { $, esc } from '../util.js';
import { popUp, popDown } from '../router.js';
import { Machine } from '../calculator/machine.js';
import { ROWS, ALL, TYPE, WORDS } from '../calculator/keys.js';
import { text } from '../calculator/show.js';
import { toast } from '../xp.js';

const KEEP = 'swotbook-calc', wide = matchMedia('(min-width:760px) and (min-height:560px)');
let box, M, rows = [], word = '', swallow = false, target = null, at = null, slim = false;

const pad = '<div class="k-pad" role="group" aria-label="Arrows">' + [['up', 'Up', 'M12 7 6.5 15h11Z'], ['left', 'Left', 'M7 12l8-5.5v11Z'], ['right', 'Right', 'M17 12 9 6.5v11Z'], ['down', 'Down', 'M12 17 6.5 9h11Z']].map(([k, n, d]) => `<button type="button" class="k-${k}" data-k="${k}" aria-label="${n}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></button>`).join('') + '</div>';
const cap = ([face, job, , shift, alpha], row) => `<button type="button" class="k ${row < 5 ? 'fn' : /^[\d.]$/.test(job) || job === 'ten' || job === 'Ans' ? 'num' : job === 'del' || job === 'ac' ? 'red' : job === 'run' ? 'go' : 'num op'} k-${/^\w+$/.test(job) ? job : 's'}" data-k="${esc(job)}"><span class="k-t"><span class="ks">${shift ? shift[0] : ''}</span><span class="ka">${alpha ? alpha[0] : ''}</span></span><span class="cap"><span>${face}</span></span></button>`;
function build() {
  box = document.createElement('dialog'); box.className = 'calc'; box.setAttribute('aria-label', 'Calculator');
  box.innerHTML = `<div class="cl-bar"><span class="cl-t">Calculator</span><button type="button" class="cl-i" data-slim><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5l6 6 6-6"/></svg></button><button type="button" class="cl-i" data-x aria-label="Close the calculator"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11m0-11-11 11"/></svg></button></div>
    <div class="cl-glass"><div class="cl-lcd" tabindex="0" role="group" aria-label="Calculator screen"><div class="lc-top"></div><div class="lc-main"></div><button type="button" class="cl-use" data-use hidden></button></div></div>
    <div class="cl-keys"><div class="k-row k-top"><div>${ROWS[0].slice(0, 2).map(k => cap(k, 0)).join('')}${ROWS[1].slice(0, 2).map(k => cap(k, 1)).join('')}</div>${pad}<div>${ROWS[0].slice(2).map(k => cap(k, 0)).join('')}${ROWS[1].slice(2).map(k => cap(k, 1)).join('')}</div></div>${ROWS.slice(2).map((r, i) => `<div class="k-row ${r.length === 6 ? 'six' : 'five'}">${r.map(k => cap(k, i + 2)).join('')}</div>`).join('')}</div>
    <p class="cl-said" aria-live="polite"></p>`;
  document.body.append(box); wire();
  let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEEP)) || {}; } catch (e) {} M = new Machine(saved);
}
const keep = () => { try { localStorage.setItem(KEEP, JSON.stringify(M.saved)); } catch (e) {} };

/* ---------- drawing ---------- */
const MODE = {D:'DEG', R:'RAD', G:'GRA'};
function render(said) {
  const top = M.top, main = box.querySelector('.lc-main'), f = M.f, was = main.querySelector('.lc-l,.lc-g,.lc-f,.lc-s')?.scrollTop || 0; rows = [];
  box.querySelector('.lc-top').innerHTML = `<span${M.shift ? '' : ' class="off" aria-hidden="true"'}>S</span><span${M.alpha ? '' : ' class="off" aria-hidden="true"'}>A</span><span${M.storing ? '' : ' class="off" aria-hidden="true"'}>STO</span><span${M.mem.M?.v ? '' : ' class="off" aria-hidden="true"'}>M</span><em>${esc(word)}</em><span class="lc-say">${M.storing ? 'Press a letter' : esc(M.say || top.note || '')}</span><span>${{N:f === 'N2' ? 'NORM2' : '', F:'FIX' + f.slice(1), S:'SCI' + f.slice(1)}[f[0]]}</span><button type="button" data-k="deg" aria-label="Angles are in ${{D:'degrees', R:'radians', G:'gradians'}[M.deg]}. Change it">${MODE[M.deg]}</button>`;
  main.innerHTML = top.html(rows); main.className = 'lc-main ' + {Sum:'is-sum', List:'is-list', Form:'is-form', Grid:'is-grid', Table:'is-grid', Results:'is-res'}[top.constructor.name] || '';
  box.classList.toggle('shift', M.shift); box.classList.toggle('alpha', M.alpha || M.storing); box.classList.toggle('long', M.stack.length > 1);
  const way = M.shift ? 3 : M.alpha || M.storing ? 4 : 0; for (const b of box.querySelectorAll('.cl-keys .k')) { const k = ALL.find(x => x[1] === b.dataset.k); if (!k) continue; const now = way ? k[way] : k; const says = (now || k)[2], face = /^[A-Z+()−.\d]+$/.test((now || k)[0]) && !says.startsWith((now || k)[0]) ? (now || k)[0] + ', ' : ''; b.setAttribute('aria-label', face + says); if (k[1] === 'shift' || k[1] === 'alpha') b.setAttribute('aria-pressed', k[1] === 'shift' ? M.shift : M.alpha); if (k[1] === 'deg') b.querySelector('.cap>span').textContent = MODE[M.deg]; }
  /* keep what you're on in view */
  const list = main.querySelector('.lc-l,.lc-g,.lc-f,.lc-s'); if (list) { list.scrollTop = was; const on = list.querySelector('.on'); if (on) { const r = on.getBoundingClientRect(), p = list.getBoundingClientRect(), head = list.querySelector('thead')?.offsetHeight || 0; const rows = [...list.querySelectorAll('tbody tr')], to = r.bottom > p.bottom ? r.bottom - p.bottom + 2 : r.top < p.top + head ? r.top - p.top - head : 0; if (to) { list.scrollTop += to; if (rows.length && to > 0) { const cut = rows.map(x => x.getBoundingClientRect()).find(x => x.top < p.top + head - 1 && x.bottom > p.top + head + 1); if (cut) list.scrollTop += cut.bottom - p.top - head; } } } }
  for (const e of main.querySelectorAll('.lc-in,.lc-v,.lc-e')) { const c = e.querySelector('.cc'); if (c) { const a = c.getBoundingClientRect(), b = e.getBoundingClientRect(); if (a.right > b.right - 8) e.scrollLeft += a.right - b.right + 24; else if (a.left < b.left + 8) e.scrollLeft -= b.left - a.left + 24; } }
  /* a tall sum is set smaller, so all of it shows, as the real ones do */
  box.classList.remove('s1', 's2'); if (main.classList.contains('is-sum')) for (const s of ['s1', 's2']) if (main.scrollHeight > main.clientHeight + 1) { box.classList.remove('s1'); box.classList.add(s); }
  const use = box.querySelector('[data-use]'), t = top.out && place(); use.hidden = !top.out; use.textContent = t ? 'Use this' : 'Copy'; use.title = t ? 'Put this in your answer' : 'Copy this answer'; if (said !== undefined) box.querySelector('[aria-live]').textContent = said;
}

/* ---------- pressing ---------- */
function press(k) {
  if (k === 'off') { shut(); return; } const key = ALL.find(x => x[1] === k), way = M.shift ? 3 : M.alpha || M.storing ? 4 : 0; let job = k;
  if (way && key && k !== 'shift' && k !== 'alpha' && !(M.storing && (k === 'ac' || k === 'sto'))) { if (key[way]) job = key[way][1]; else if (!M.storing) { M.shift = M.alpha = false; render(); return; } }
  if (job === 'off') { M.shift = false; shut(); return; } word = ''; if (slim && !['run', 'ac'].includes(k)) fold(false); M.press(job, near); keep(); render(['run', 'approx', 'sd', 'mixed', 'eng', 'engback'].includes(job) || M.say ? [M.top.said || M.say, M.top.note].filter(Boolean).join('. ') : undefined);
}
/* which place in a row is closest to the cursor, for going up and down */
function near(row) { const c = box.querySelector('.cc'), e = box.querySelector(`.cl-lcd [data-r="${rows.indexOf(row)}"]`); if (!c || !e) return row.length; return spot(e, c.getBoundingClientRect().left); }
const kids = e => [...e.children].filter(x => x.dataset.i !== undefined);
const spot = (e, x) => { for (const t of kids(e)) { const r = t.getBoundingClientRect(); if (x < r.left + r.width / 2) return +t.dataset.i; } return kids(e).length; };
/* a tap on the line: the smallest row under it, or the closest one */
function tapped(e) {
  const on = e.target.closest('.lc-in,.lc-v,.lc-e'); if (!on) return false; const L = [...on.querySelectorAll('[data-r]')]; if (!L.length) return false; let best = null, far = 1e9;
  for (const r of L) { const b = r.getBoundingClientRect(), d = Math.hypot(Math.max(b.left - e.clientX, 0, e.clientX - b.right), Math.max(b.top - e.clientY, 0, e.clientY - b.bottom)) + Math.min(b.width * b.height, 1e5) / 1e6; if (d <= far) { far = d; best = r; } } const row = rows[+best.dataset.r], i = spot(best, e.clientX), top = M.top;
  if (!row || !top.line) return false; if (top.done || top.err) { top.done = top.err = null; top.line.load(top.line.row); } top.line.go(row, i); return true;
}

/* ---------- putting the answer in the question ---------- */
const typing = 'input.pt-in,input[type=text],input:not([type]),textarea', seen = e => e?.isConnected && !box.contains(e) && !e.disabled && !e.readOnly && e.checkVisibility?.() !== false && e.offsetParent !== null;
function place() { if (seen(target)) return target; const pane = document.querySelector('main section:not([hidden])') || document; return [...pane.querySelectorAll('.pt-in,[data-calc-in]')].find(e => seen(e) && !e.value) || [...pane.querySelectorAll('.pt-in,[data-calc-in]')].find(seen) || null; }
function use() {
  const t = text(M.top.out), e = place(); if (!e) { navigator.clipboard?.writeText(t).then(() => toast('Copied'), () => toast('It couldn’t be copied here')); return; }
  if (e.matches('textarea')) { const a = e.selectionStart ?? e.value.length, b = e.selectionEnd ?? a, gap = a && !/\s$/.test(e.value.slice(0, a)) ? ' ' : ''; e.setRangeText(gap + t, a, b, 'end'); } else e.value = t;
  e.dispatchEvent(new Event('input', {bubbles:true})); if (!matchMedia('(pointer:coarse)').matches) e.focus(); M.say = 'It’s in your answer'; render(M.say);
}

/* ---------- opening, closing, moving ---------- */
function fold(on) { slim = on; box.classList.toggle('slim', on); const b = box.querySelector('[data-slim]'); b.setAttribute('aria-label', on ? 'Show the keys' : 'Hide the keys'); b.setAttribute('aria-expanded', !on); room(); }
/* room at the bottom of the page to scroll the question clear of it */
function room() { document.body.style.setProperty('--calc', box.open && !wide.matches ? box.offsetHeight + 'px' : ''); document.body.classList.toggle('calc-on', box.open); document.body.classList.toggle('calc-side', box.open && wide.matches && !at); }
/* on a phone, the question you were reading sits just above it. On a laptop the page moves over, until you put it somewhere else */
function clear() {
  if (wide.matches) return; const q = [...document.querySelectorAll('.qtext,#ptQ')].filter(e => e.checkVisibility?.()).pop(); if (!q) return;
  const r = q.getBoundingClientRect(), top = box.getBoundingClientRect().top, most = top - 14, by = r.height > most - 14 ? r.top - 14 : r.bottom > most ? r.bottom - most : 0; if (by > 0) scrollBy({top:by, behavior:'instant'});
}
function put() { if (!wide.matches) { box.style.left = box.style.top = ''; return; } const W = innerWidth, H = innerHeight, w = box.offsetWidth, h = box.offsetHeight; const x = Math.max(8, Math.min(at?.[0] ?? W - w - 24, W - w - 8)), y = Math.max(8, Math.min(at?.[1] ?? H - h - 20, H - Math.min(h, H - 16) - 8)); box.style.left = x + 'px'; box.style.top = y + 'px'; }
export function openCalculator() {
  if (!box) build(); const from = document.activeElement; if (from?.matches?.(typing) && !box.contains(from)) target = from;
  if (!box.open) { popUp(box, true); fold(false); put(); room(); clear(); } render(); if (!matchMedia('(pointer:coarse)').matches) box.querySelector('.cl-lcd').focus({preventScroll:true});
}
const shut = () => popDown(box);
function wire() {
  let hold = 0, done = null; const stop = () => { clearTimeout(hold); clearInterval(hold); hold = 0; };
  const tap = (b, e) => { b.classList.add('dn'); setTimeout(() => b.classList.remove('dn'), 110); press(b.dataset.k); };
  box.addEventListener('pointerdown', e => {
    if (e.button) return; const b = e.target.closest('[data-k]'); done = null; if (b) { e.preventDefault(); done = b; tap(b, e); if (/^(del|left|right|up|down)$/.test(b.dataset.k)) hold = setTimeout(() => { hold = setInterval(() => press(b.dataset.k), 75); }, 420); return; }
    const bar = e.target.closest('.cl-bar'); if (bar && !e.target.closest('button') && wide.matches) { const r = box.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top, move = v => { at = [v.clientX - dx, v.clientY - dy]; put(); document.body.classList.remove('calc-side'); }, end = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); }; addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end); e.preventDefault(); }
  });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) addEventListener(ev, stop, true);
  box.addEventListener('mousedown', e => { if (!e.target.closest('.cl-lcd')) e.preventDefault(); });      // the cursor stays in your answer
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (b?.dataset.k) { if (done === b) { done = null; return; } tap(b, e); return; } if (!b) { const cell = e.target.closest('[data-cell]'), f = e.target.closest('[data-field]'); if (cell) { M.top.go(...cell.dataset.cell.split(',').map(Number)); render(); return; } if (f && M.top.fields && +f.dataset.field !== M.top.on) { M.top.to(+f.dataset.field); render(); return; } if (slim && e.target.closest('.cl-lcd')) { fold(false); return; } if (tapped(e)) render(); return; }
    if ('x' in b.dataset) shut(); else if ('slim' in b.dataset) fold(!slim); else if ('use' in b.dataset) use(); else if (b.dataset.pick) { M.top.pick(+b.dataset.pick); keep(); render(M.top.said); } else if (b.dataset.way) { M.top.o.ways[+b.dataset.way][1](); render(); } else if (b.dataset.press) { press(b.dataset.press); }
  });
  box.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); shut(); return; } if (e.ctrlKey || e.metaKey || e.altKey) { if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); press('undo'); } else if ((e.ctrlKey || e.metaKey) && e.key === 'c' && M.top.out && !String(getSelection())) { e.preventDefault(); navigator.clipboard?.writeText(text(M.top.out)).then(() => toast('Copied'), () => {}); } return; }
    if (e.key === 'Tab') return; if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('button')) return; const go = k => { e.preventDefault(); e.stopPropagation(); press(k); };
    if (e.key === '(' && swallow) { swallow = false; e.preventDefault(); return; } swallow = false;
    if (/^\d$/.test(e.key)) { go(e.key); return; } if (/^[a-zA-Z]$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); letters(e.key); return; } if (TYPE[e.key]) go(TYPE[e.key]);
  });
  box.addEventListener('close', () => { M.shift = M.alpha = M.storing = false; word = ''; room(); });
  document.addEventListener('focusin', e => { if (e.target.matches?.(typing) && !box.contains(e.target)) { target = e.target; if (box.open) render(); } });
  addEventListener('resize', () => { if (box.open) { put(); room(); } });
}
/* a word typed on a keyboard: each letter waits until it's a name the calculator knows */
function letters(c) {
  let w = word + c; const names = Object.keys(WORDS), fits = w => names.some(n => n.startsWith(w)); if (!fits(w)) w = fits(c) ? c : ''; const longer = names.some(n => n !== w && n.startsWith(w));
  if (WORDS[w] && (!longer || w.length > 1 || /[A-Zxyz]/.test(w) || w === 'e')) { press(WORDS[w]); swallow = /\($/.test(WORDS[w]); return; } word = w; render();
}
