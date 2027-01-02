/* The companions' bodies: Ember the fox, Pebble the otter and Moss the frog, drawn by hand in squares (js/pet/art.js) and put together a
   frame at a time (js/pet/draw.js). This file decides how they move.
   They move the way characters in old games do: in whole squares, a few drawings a second, with the timing doing the work. A jump is a crouch,
   a real arc under gravity and a squash with two puffs of dust. Left to itself, one breathes, blinks (now and then twice), glances about,
   follows the pointer and swishes its tail; where it's allowed to, it nods off when nobody has touched the page for a while, then wakes with
   a start. Picked up, it swings from where you hold it; dropped from high up, it opens a parachute (chute()); put down away from home, it
   trots back (walk()), or hops if it's a frog.
   makePet() returns a rig (its methods are below); js/views/buddy.js decides what the companion feels, does and says. mountPets() fills the
   [data-pip] slots on the intro page, and paintPortraits() the still pictures in the menus.
   One loop drives every companion on the page: 60 frames a second while one is on the move, 14 while it's only breathing, and none while
   none is on screen. A frame that looks the same as the last one isn't drawn again. With reduced motion, a companion still changes
   expression but holds still.
   Places and sizes are in squares: x from its middle, y down from the ground. */
import { reduced } from './motion.js';
import { SIZE, GROUND, MID, TONGUE, figure, ink, palette, bit, paws, shadow, tall } from './pet/draw.js';

const {sin, cos, min, max, abs, round, floor, sqrt, hypot, PI} = Math;
const G = 430, DOZE = 80000, clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a), any = L => L[floor(Math.random() * L.length)];

export const PETS = {fox:{name:'Ember', kind:'fox'}, otter:{name:'Pebble', kind:'otter'}, frog:{name:'Moss', kind:'frog'}};
/* the three there were before these: whoever had one of them has the new one that took its place */
const WAS = {pip:'fox', cat:'otter', dragon:'frog'};
export const petOf = k => PETS[k] ? k : WAS[k] || 'fox';
export const OUTFITS = {cap:{name:'Graduation cap', lv:2}, specs:{name:'Swot specs', lv:3}, phones:{name:'Headphones', lv:4}, bow:{name:'Bow tie', lv:5}, beanie:{name:'Woolly hat', lv:6}, crown:{name:'Crown', lv:8}};
/* growing up: each stage starts at a number of growth points (js/views/buddy.js counts them) */
export const STAGES = [{id:'baby', name:'Baby', at:0}, {id:'kid', name:'Little one', at:3}, {id:'teen', name:'Teen', at:10}, {id:'grown', name:'Grown-up', at:25}, {id:'wise', name:'Wise', at:50}];

/* Each mood: eyes, mouth and brow (drawings in js/pet/art.js), blush, low (ears down), glad (the tail goes quickly), arms (left and right, as you look
   at it), g (where it looks: across and down, -1 to 1), hy (the head up or down a square) and what else goes on */
const MOODS = {
  idle:{}, smile:{mouth:'smile', blush:1}, happy:{eyes:'happy', mouth:'open', blush:1, glad:1}, cheer:{eyes:'happy', mouth:'open', blush:1, glad:1, arms:['raised', 'raised'], bounce:1},
  hi:{mouth:'open', blush:1, glad:1, arms:['rest', 'raised'], wave:1}, think:{mouth:'side', brow:'up', arms:['rest', 'chin'], g:[-1, -1]}, wow:{eyes:'wide', mouth:'o', hy:-1}, curious:{brow:'up', lean:1},
  sleepy:{eyes:'half', mouth:'flat', low:1, g:[0, 1]}, doze:{eyes:'shut', mouth:'flat', low:1, g:[0, 1], hy:1}, oops:{eyes:'sad', mouth:'sad', low:1, g:[0, 1]}, love:{eyes:'happy', mouth:'smile', blush:1, glad:1},
  proud:{eyes:'happy', mouth:'smile', glad:1, hy:-1}, squish:{eyes:'tight', mouth:'flat', low:1}, giggle:{eyes:'happy', mouth:'open', blush:1, glad:1, arms:['rest', 'chin']}, read:{eyes:'half', book:1, arms:['hold', 'hold']},
};

/* ---------- one loop for all of them ---------- */
const rigs = new Set(), ptr = {x:0, y:0, t:-1e9};
let raf = 0, idle = 0, last = 0, act = performance.now(), io = null, heard = false, dye = null;
function kick() { if (idle) { clearTimeout(idle); idle = 0; } raf ||= requestAnimationFrame(frame); }
function frame(now) {
  raf = 0; if (document.hidden) return;
  if (now - last < 9) { raf = requestAnimationFrame(frame); return; }      // (a 120 Hz screen: every other one will do)
  const dt = clamp((now - last) / 1000, .001, .05), still = reduced(); last = now; let on = 0, quick = false, wait = 1e9;
  for (const r of rigs) if (r.vis && r.el.isConnected) { on++; if (still) { r.settle(now); if (r.until) wait = min(wait, r.until - now + 20); } else { r.step(now, dt); quick ||= r.quick; } }
  if (!on) return; if (still) { if (wait < 1e9) idle = setTimeout(kick, wait); return; }
  if (quick) raf = requestAnimationFrame(frame); else idle = setTimeout(() => { idle = 0; kick(); }, 70);
}
/* the accent colour, for the scarf */
let probe = null;
function accent() {
  if (!probe) { probe = document.createElement('i'); probe.style.cssText = 'position:absolute;visibility:hidden;color:var(--tint)'; document.body.append(probe); }
  const c = getComputedStyle(probe).color, m = c.match(/[\d.]+/g); return m ? m.slice(0, 3).map(v => round(v * (/srgb/.test(c) ? 255 : 1))) : null;
}
const colours = () => dye ||= palette(accent());
function repaint() { dye = null; for (const r of rigs) { r.fit(); r.key = ''; r.touch(); } }
/* the pointer (for the eyes) and any sign of life (to wake one that's dozing) */
function listen() {
  if (heard) return; heard = true;
  const on = e => { act = performance.now(); if (e.type !== 'keydown' && e.clientX != null) { ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = act; } for (const r of rigs) if (r.asleep) r.poke(); };
  for (const t of ['pointermove', 'pointerdown', 'keydown', 'wheel']) addEventListener(t, on, {passive:true, capture:true});
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); }); addEventListener('resize', () => { for (const r of rigs) r.fit(); });
  new MutationObserver(repaint).observe(document.documentElement, {attributes:true, attributeFilter:['data-look', 'data-accent', 'style']}); matchMedia('(prefers-color-scheme:dark)').addEventListener?.('change', repaint);
}
/* one that's off screen or hidden isn't drawn */
function watch(r) { r.el._pet = r; if (!window.IntersectionObserver) return; io ||= new IntersectionObserver(es => { for (const e of es) if (e.target._pet) e.target._pet.vis = e.isIntersecting; kick(); }); io.observe(r.el); }

const sheet = new Uint8Array(SIZE * SIZE);
class Rig {
  /* o: q (how big a square is, in the page's pixels), kind, stage, wear, mood, y (how far down it starts), ledge (it's behind an edge, paws over it), doze, follow (the pointer), fidget, fidgets */
  constructor(o = {}) {
    this.o = {q:3, follow:true, fidget:true, ...o}; const c = this.el = document.createElement('canvas'), now = performance.now();
    c.width = c.height = SIZE; c.className = 'pip'; c.setAttribute('aria-hidden', 'true'); this.x2 = c.getContext('2d'); this.im = this.x2.createImageData(SIZE, SIZE); this.px = new Uint32Array(this.im.data.buffer);
    this.mood = this.base = MOODS[o.mood] ? o.mood : 'idle'; this.until = 0; this.sink = this.to = o.y || 0; this.vis = true; this.key = '';
    this.air = this.arc = this.trip = this.held = this.gest = this.eyes = this.see_ = this.rect = this.prop = this.glance = null; this.lift = this.asleep = this.press = this.chuteOn = false;
    this.cues = []; this.parts = []; this.flat = []; this.sw = {x:0, v:0, t:0}; this.ck = 0; this.nod = []; this.gx = this.gy = 0; this.look = 0; this.wander = [0, 0];
    this.blinkTo = 0; this.blinkAt = now + rnd(1200, 3500); this.sacAt = now + rnd(600, 2000); this.fidgetAt = now + rnd(5000, 11000); this.talkTo = this.sylAt = this.syl = this.waveTo = this.dizzyTo = 0; this.t0 = now - rnd(0, 3000); this.facing = 0;
    this.outfit = OUTFITS[o.wear] ? o.wear : null; this.pet = petOf(o.kind); this.stage = 3; this.grow(o.stage ?? 3, true); this.fit(); rigs.add(this); watch(this); this.touch();
  }
  /* squares that are a whole number of the screen's own dots, so every one is the same size. Its middle and its feet go in the middle and at the foot of its box */
  fit() { const d = window.devicePixelRatio || 1, o = this.o.q, q = max(1, round((typeof o === 'function' ? o() : o) * d)) / d; if (q === this.q) return; this.q = q; this.el.style.cssText = `width:${SIZE * q}px;height:${SIZE * q}px;margin:0 0 ${(GROUND - SIZE) * q}px ${-MID * q}px`; this.o.sized?.(q); }

  /* ---------- what the rest of the app calls ---------- */
  /* a feeling; with ms, it lasts that long and then the usual mood returns */
  feel(m, ms) { m = MOODS[m] ? m : 'idle'; if (m !== 'doze') this.asleep = false; this.mood = m; this.until = ms ? performance.now() + ms : 0; return this.touch(); }
  /* the usual mood, to go back to */
  rest(m) { this.base = MOODS[m] ? m : 'idle'; if (!this.until && !this.asleep) this.mood = this.base; return this.touch(); }
  /* hop, jump, flip, wobble, shake, nod, wave, giggle, dizzy, startle, stretch, yawn, clap, glance, tilt, blink, tap, chin, tail, fly (a frog's supper),
     or something in the air round it: heart, sweat, bang (!), ask (?), z */
  do(a, o = {}) {
    if (reduced()) return this; const now = performance.now(), g = (k, ms) => { this.gest = {k, t0:now, to:now + ms}; };
    if (a === 'hop') this.jump(o.h || 5); else if (a === 'jump') this.jump(o.h || 9); else if (a === 'flip') this.jump(o.h || 15, true);
    else if (a === 'nod') this.nod = [[now, now + 130], [now + 260, now + 390]]; else if (a === 'wave') this.waveTo = now + (o.ms || 1500); else if (a === 'dizzy') { this.dizzyTo = now + 2300; g('sway', 2300); }
    else if (a === 'giggle') for (let i = 0; i < 3; i++) this.later(i * 290, () => this.jump(2)); else if (a === 'startle') { this.jump(4); this.fx('bang'); }
    else if (a === 'wobble') g('sway', 560); else if (a === 'shake') g('shake', 480); else if (a === 'stretch') g(a, 1300); else if (a === 'yawn') g(a, 1700); else if (a === 'clap') g(a, o.ms || 1300); else if (a === 'tap') g(a, 1100); else if (a === 'chin') g(a, 4200); else if (a === 'tail') g(a, 1500); else if (a === 'fly') g(a, 1500);
    else if (a === 'glance' || a === 'tilt' || a === 'blink') this.fidget(now, a); else this.fx(a);
    return this.touch();
  }
  /* the mouth moves as if it's speaking, for ms (0 stops it) */
  talk(ms) { this.talkTo = ms ? performance.now() + ms : 0; return this.touch(); }
  /* looks at an element, or a point {x, y} on screen, for a while */
  see(t, ms = 1600) { this.see_ = t || null; this.seeTo = performance.now() + ms; return this.touch(); }
  /* keeps its eyes this way, [x, y] from -1 to 1 (null: wherever they like) */
  peer(d) { this.eyes = d || null; return this; }
  /* squashed while a finger or the mouse button is down on it */
  squeeze(on) { this.press = !!on; return this.touch(); }
  /* how far down it is, in squares (0 standing; 50 is out of sight). how: 'snap' at once, 'hop' to jump up to it, anything else to slide there */
  place(y, how) {
    const up = y < this.to - 1, now = performance.now(); this.to = y;
    if (how === 'snap' || reduced()) { this.sink = y; this.arc = null; } else if (how === 'hop' && up) this.arc = {t0:now + 70, from:this.sink, to:y, h:clamp(3 + (this.sink - y) * .12, 3, 8), dur:clamp(.24 + (this.sink - y) * .006, .24, .5)}; else this.arc = null;
    return this.touch();
  }
  /* picked up by the point [x, y] on its body (x from its middle, y up from its feet): it hangs from there and swings as it's carried. hold(null) lets
     go, but it's still in the air until thud() */
  hold(at) { if (at) { this.halt(); this.held = at; this.lift = true; this.air = this.arc = this.gest = null; this.asleep = this.press = false; this.pivot = at[1]; } else this.held = null; return this.touch(); }
  /* carried at vx px a second: it trails behind, and swings back when it stops */
  carry(vx) { this.sw.t = reduced() ? 0 : clamp(-vx * .035, -42, 42); return this.touch(); }
  /* back on the ground after a fall at v squares a second */
  thud(v) { this.lift = false; this.held = null; this.sw.t = this.sw.x = this.sw.v = 0; if (!reduced()) this.land(v); return this.touch(); }
  /* an outfit from OUTFITS (or none) · a book to read, or null · which companion · how grown up, an index into STAGES */
  wear(id) { this.outfit = OUTFITS[id] ? id : null; return this.touch(); }
  carryThing(k) { this.prop = k || null; return this.touch(); }
  species(k) { this.pet = petOf(k); return this.size(); }
  grow(i, snap) { i = clamp(round(+i || 0), 0, STAGES.length - 1); const up = i > this.stage; this.stage = i; if (up && !snap) this.do('jump'); return this.size(); }
  /* rows: how tall it is. low: how much shorter than a grown fox, so how much further up it has to come to peek */
  size() { this.rows = tall(this.pet, this.stage); this.low = 32 - this.rows; return this.touch(); }
  /* opens its parachute, or puts it away */
  chute(on) { this.chuteOn = !!on; this.ck = reduced() && on ? 1 : on ? max(.05, this.ck) : 0; this.pivot = 48; this.lift = !!on || !!this.held; if (!on) this.sw.t = 0; return this.touch(); }
  /* swinging under it, in degrees */
  fly(deg) { this.sw.t = reduced() ? 0 : clamp(deg, -24, 24); return this.touch(); }
  /* off to a place dx squares away (minus is to the left) on its own feet. on(x, y) is called with how far it has got, in whole squares, so whoever moves
     its box keeps in step with its feet; step() as a foot comes down; then() when it's there. stay: it doesn't turn back to you at the end */
  walk(dx, o = {}) {
    if (reduced() || abs(dx) < 1) { o.on?.(dx, 0); o.then?.(); return this; } const D = abs(dx), hops = this.pet === 'frog', v = clamp(D / 2.4, 30, 92), now = performance.now();
    this.asleep = this.press = false; this.gest = null; const n = hops ? max(1, round(D / clamp(D / 7, 9, 20))) : 0;
    this.trip = {...o, k:hops ? 'hops' : 'walk', dir:dx < 0 ? -1 : 1, D, v, t0:now, n, stride:4 + max(0, v - 30) * .05, T:hops ? n * .42 : D / v + .16, was:-1}; return this.touch();
  }
  /* jumps to a place dx across and dy up */
  spring(dx, dy, o = {}) { if (reduced()) { o.on?.(dx, dy); o.then?.(); return this; } const h = max(4, dy + 4), v = sqrt(2 * G * h), T = (v + sqrt(max(0, v * v - 2 * G * dy))) / G; this.gest = null; this.trip = {...o, k:'leap', dir:dx < 0 ? -1 : 1, dx, dy, v, T:T + .11, t0:performance.now()}; return this.touch(); }
  /* changes its mind: pulls up, turns to you, then() */
  stop(then) { const T = this.trip; if (!T) { then?.(); return this; } if (T.k !== 'walk') { T.cut = true; T.then = then; return this; } this.halt(); this.squash(90, 1); this.later(140, () => then?.()); return this.touch(); }
  /* stops dead, wherever it is */
  halt() { this.trip = null; this.facing = 0; return this; }
  /* wakes up: with a start after a proper nap */
  poke() { if (!this.asleep) return this; const long = performance.now() - this.slept > 10000; this.asleep = false; this.until = 0; this.mood = this.base; if (long) { this.feel('wow', 800); this.do('startle'); } return this.touch(); }
  destroy() { rigs.delete(this); io?.unobserve(this.el); this.el.remove(); }

  /* ---------- inside ---------- */
  touch() { kick(); return this; }
  later(ms, f) { this.cues.push([performance.now() + ms, f]); this.cues.sort((a, b) => a[0] - b[0]); this.touch(); }
  squash(ms, rows, wait = 0) { const t = performance.now() + wait; this.flat.push([t, t + ms, rows]); }
  jump(h, flip) { if (this.air || this.arc || this.lift || this.trip) return; const v = sqrt(2 * G * h); this.squash(85, 2); this.air = {t0:performance.now() + 85, v, h, flip, dur:2 * v / G}; this.touch(); }
  land(v = 60) { this.squash(95, v > 80 ? 3 : 2); this.squash(70, 1, 95); if (this.sink < 2 && v > 50) this.fx('puff'); }
  sleep(now) { this.asleep = true; this.slept = now; this.mood = 'doze'; this.until = 0; this.zAt = now + 1200; this.talkTo = 0; this.gest = null; }
  fidget(now, f) {
    f ||= any(this.o.fidgets || ['glance', 'blink', 'tilt', 'shake', 'tail']); if (f === 'tail' && this.pet === 'frog') f = this.sink < 30 && this.o.room !== false ? 'fly' : 'blink';
    if (f === 'glance') { const d = Math.random() < .5 ? -1 : 1; this.glance = {g:[d, 0], to:now + 900}; this.later(950, () => { this.glance = {g:[-d, 0], to:performance.now() + 800}; }); }
    else if (f === 'blink') { this.blinkTo = now + 120; this.later(230, () => { this.blinkTo = performance.now() + 120; }); } else if (f === 'tilt') this.gest = {k:'tilt', d:any([-1, 1]), t0:now, to:now + 1600}; else this.do(f);
  }
  /* which way it's looking, -1 to 1 */
  gaze(now) {
    const M = MOODS[this.mood]; if (this.eyes) return this.eyes; if (this.held) return [clamp(-this.sw.x / 22, -1, 1), -.4]; if (this.glance && now < this.glance.to) return this.glance.g;
    if (this.mood === 'read') { const n = floor(now / 2600), t = now % 2600 / 2600; return n % 9 === 8 ? [0, 0] : [-1 + .5 * min(4, floor(t * 5.4)), 1]; }      // along the line, back to the start of the next one, and now and then a look up at you
    if (M.g) return M.g; if (this.see_) { const t = this.see_, b = t.getBoundingClientRect?.(); return this.toward(b ? {x:b.left + b.width / 2, y:b.top + b.height / 2} : t); }
    if (this.o.follow && now - ptr.t < 2600) return this.toward(ptr);
    if (now >= this.sacAt) { const far = Math.random() < .4; this.wander = far ? [rnd(-1, 1), rnd(-.7, .6)] : [0, 0]; this.sacAt = now + (far ? rnd(900, 1900) : rnd(1400, 3800)); } return this.wander;
  }
  toward(p) { const r = this.rect; if (!r || !r.width) return [0, 0]; const u = r.width / SIZE, dx = p.x - (r.left + MID * u), dy = p.y - (r.top + (GROUND - this.rows + 11 + this.sink) * u), d = hypot(dx, dy) || 1, k = min(1, d / 170); return [dx / d * k, dy / d * k]; }

  step(now, dt) {
    while (this.cues.length && this.cues[0][0] <= now) this.cues.shift()[1]();
    if (this.until && now >= this.until) { this.until = 0; this.mood = this.asleep ? 'doze' : this.base; } if (this.see_ && now >= this.seeTo) this.see_ = null; if (this.gest && now >= this.gest.to) this.gest = null;
    if (!this.lift && !this.trip && (this.see_ || this.o.follow && now - ptr.t < 2600)) this.rect = this.el.getBoundingClientRect();      // (not while it's being moved: see measure() in buddy.js)
    if (this.o.doze && !this.asleep && !this.until && this.mood === 'idle' && !this.trip && now - act > DOZE && now > this.talkTo) this.sleep(now);
    if (this.asleep && now >= this.zAt) { this.fx('z'); this.zAt = now + 2400; }
    if (this.o.fidget && now >= this.fidgetAt) { this.fidgetAt = now + rnd(5500, 13000); if (!this.until && !this.asleep && !this.air && !this.gest && !this.trip && !this.lift && this.mood === this.base && now > this.talkTo) this.fidget(now); }
    if (now >= this.blinkAt) { this.blinkTo = now + 120; this.blinkAt = now + rnd(2200, 5800); if (Math.random() < .2) this.later(240, () => { this.blinkTo = performance.now() + 110; }); }
    /* where it is: sliding or hopping behind its edge, in the air, or off somewhere */
    if (this.arc) { const a = this.arc, k = (now - a.t0) / 1000 / a.dur; if (k >= 1) { this.sink = a.to; this.arc = null; this.land(a.to < 2 ? 70 : 30); } else if (k > 0) this.sink = a.from + (a.to - a.from) * (1 - (1 - k) ** 1.6) - a.h * 4 * k * (1 - k); else this.sink = a.from + 2; }
    else if (abs(this.to - this.sink) > .05) this.sink += (this.to - this.sink) * (1 - Math.exp(-dt * 13)); else this.sink = this.to;
    if (this.air && now - this.air.t0 >= this.air.dur * 1000) { const v = this.air.v; this.air = null; this.land(v); }
    this.flat = this.flat.filter(q => q[1] > now); this.parts = this.parts.filter(p => now - p.t0 < p.life); if (this.ck && this.ck < 1) this.ck = min(1, this.ck + dt * 3.8);
    const s = this.sw, k = this.held ? 60 : 30, d = this.held ? 4 : 5; if (this.lift) { for (let h = dt; h > 1e-6; h -= .008) { const e = min(h, .008); s.v += (k * (s.t - s.x) - d * s.v) * e; s.x += s.v * e; } } else s.x = s.v = 0;
    const g = this.gaze(now); if (now - this.look > 48) { this.look = now; const tx = clamp(round(g[0] * 2.2), -2, 2), ty = clamp(round(g[1] * 1.3), -1, 1); this.gx += Math.sign(tx - this.gx); this.gy += Math.sign(ty - this.gy); }
    let gone = this.trip && this.travel(now); this.quick = !!(this.air || this.arc || this.trip || this.lift || this.flat.length || this.ck && this.ck < 1 || abs(this.to - this.sink) > .5 || this.parts.some(p => p.k !== 'z')); this.draw(now); gone?.();
  }
  /* one frame of a trip on foot, of a run of hops, or of a jump to somewhere. Returns what to do when it's over */
  travel(now) {
    const T = this.trip, t = (now - T.t0) / 1000, end = () => { if (this.trip === T) this.trip = null; if (T.stay) this.facing = T.dir; this.squash(70, 1); return T.then; };
    if (T.k === 'walk') {
      const a = .16, x = t < a ? T.v * t * t / 2 / a : T.v * (t - a / 2), at = min(T.D, x), n = floor(at / T.stride); T.f = n % 4; if (n !== T.was) { T.was = n; if (!(n & 1)) T.step?.(T.v > 50); }
      T.on?.(round(at) * T.dir, 0); if (at >= T.D) { T.on?.(T.D * T.dir, 0); return end(); } return;
    }
    if (T.k === 'hops') {
      const one = .42, i = min(T.n - 1, floor(t / one)), k = (t - i * one) / one, L = T.D / T.n, up = clamp((k - .24) / .62, 0, 1), x = (i + (up < 1 ? up : 1)) * L; T.f = k > .22 && k < .88 ? 1 : 0; T.up = T.f ? round(clamp(L * .42, 3, 8) * 4 * up * (1 - up)) : 0;
      if (i !== T.was && k > .85) { T.was = i; T.step?.(false); } T.on?.(round(x) * T.dir, 0); if (t >= T.T || T.cut && k > .88) { if (!T.cut) T.on?.(T.D * T.dir, 0); return end(); } return;
    }
    const u = t - .11; if (u < 0) { T.f = 0; return; } T.f = this.pet === 'frog' ? 1 : 2; const k = min(1, u / (T.T - .11)), y = T.v * min(u, T.T - .11) - G * min(u, T.T - .11) ** 2 / 2; T.on?.(round(T.dx * k), round(y)); if (t >= T.T) { T.on?.(T.dx, T.dy); this.land(60); return end(); }
  }
  /* what it looks like now: what figure() in js/pet/draw.js is asked for, how many squares up it is, and its paws */
  pose(now, still) {
    const M = MOODS[this.mood], t = still ? 0 : now - this.t0, g = this.gest?.k, gt = this.gest ? now - this.gest.t0 : 0, T = this.trip, f = {kind:this.pet, age:this.stage, wear:this.outfit, eyes:M.eyes, mouth:M.mouth, blush:M.blush, brow:M.brow, low:M.low, hx:0, hy:0, dx:this.gx, dy:this.gy, left:null, right:null, squash:0}; let up = 0, arms = M.arms;
    const beat = (ms, n = 2) => floor(t / ms) % n, glad = M.glad || g === 'tail', bob = still ? 0 : this.asleep ? t % 3600 > 1900 ? 1 : 0 : t % 2700 > 1500 ? 1 : 0;
    f.tail = still ? 0 : glad ? [0, 1, 2, 1][beat(105, 4)] : this.asleep ? 0 : [0, 0, 0, 1, 1, 0, 0, 2, 1][beat(460, 9)]; f.knot = f.tail > 0 ? 1 : 0; f.hy = (M.hy || 0) + bob; if (M.lean) f.hx = beat(1400) ? 1 : 0;
    if (!still) {
      if (now < this.blinkTo && f.eyes !== 'happy' && f.eyes !== 'tight') f.eyes = 'shut'; for (const [a, b] of this.nod) if (now >= a && now < b) f.hy++;
      if (now < this.talkTo) { if (now >= this.sylAt) { this.syl = Math.random() < .2 ? 0 : any([1, 1, 2]); this.sylAt = now + (this.syl ? rnd(80, 140) : rnd(90, 170)); } f.mouth = this.syl ? this.syl > 1 ? 'open' : 'talk' : M.mouth === 'open' ? 'smile' : M.mouth; }
      if (now < this.waveTo || M.wave) arms = [arms?.[0] || 'rest', beat(150) ? 'raised' : 'wave']; if (M.bounce && !this.air) { f.hy -= beat(150); arms = beat(150) ? ['raised', 'raised'] : ['wave', 'wave']; }
      if (g === 'tilt') f.hx = this.gest.d; if (g === 'shake') f.hx = [1, 1, 0, -1, -1, 0][floor(gt / 40) % 6]; if (g === 'sway') f.sway = [7, 0, -7, 0][floor(gt / 120) % 4]; if (now < this.dizzyTo) f.eyes = 'tight';
      if (g === 'yawn') { f.mouth = gt > 250 && gt < 1350 ? 'open' : 'flat'; f.eyes = gt > 200 && gt < 1450 ? 'shut' : 'half'; f.hy -= gt > 250 && gt < 1350 ? 1 : 0; arms = ['rest', 'chin']; } if (g === 'stretch') { arms = ['raised', 'raised']; f.eyes = 'shut'; f.hy--; } if (g === 'clap') arms = beat(130) ? ['rest', 'rest'] : ['hold', 'hold']; if (g === 'chin') { f.eyes ||= 'half'; f.hy++; }
      if (g === 'fly') { f.dx = 1; f.dy = -1; f.mouth = gt > 900 && gt < 1120 ? 'open' : gt > 1120 ? 'smile' : undefined; }
    }
    const book = this.prop === 'book' && !this.lift; if (book) { f.book = 1; arms = ['hold', 'hold']; } for (const [a, b, r] of this.flat) if (now >= a && now < b) f.squash = max(f.squash, r); if (this.press) f.squash = 2;
    if (this.lift) {      // hanging from your finger, falling, or under its parachute
      f.pose = 'hang'; f.hy = f.hx = f.squash = 0; f.kick = still ? 0 : beat(170); const falling = !this.held && !this.chuteOn; arms = this.chuteOn ? ['raised', 'raised'] : falling ? ['raised', 'raised'] : ['out', 'out']; f.swing = this.sw.x; f.pivot = this.pivot; if (this.chuteOn) f.chute = this.ck;
    } else if (T || this.facing) { f.pose = 'walk'; f.frame = T ? T.f || 0 : this.pet === 'frog' ? 0 : 2; f.flip = (T ? T.dir : this.facing) < 0; f.dx = 2; f.dy = 0; f.hy = T?.k === 'walk' ? -(f.frame & 1) : 0; f.hx = 0; f.mouth ||= 'rest'; f.squash = 0; up = T?.up || 0; f.tail = T ? beat(110) : 0; }
    else if (this.air && now >= this.air.t0) { const a = this.air, u = (now - a.t0) / 1000, rise = a.v - G * u; up = a.v * u - G * u * u / 2; if (a.flip) { f.turn = floor(4 * clamp(u / a.dur, 0, .999) + .12) & 3; f.pose = 'up'; arms = ['rest', 'rest']; } else if (a.h > 3) { f.pose = 'hang'; up = max(0, up - 3); arms = rise > 0 || a.h > 7 ? ['raised', 'raised'] : ['out', 'out']; } }
    f.pose ||= arms || this.pet === 'otter' ? 'up' : 'sit'; if (f.pose === 'up' || f.pose === 'hang') { arms ||= ['rest', 'rest']; f.left = arms[0]; f.right = arms[1]; f.hold = f.left === 'rest' && f.right === 'rest' && f.pose === 'up' && !f.turn; }
    const grip = this.o.ledge && !this.lift && !T && this.sink > 2 && this.sink + this.low < 24 && !(this.arc && now - this.arc.t0 < this.arc.dur * 600) && !(this.air && now > this.air.t0 && now - this.air.t0 < this.air.dur * 700);
    return {f, up:round(up) - round(this.sink), grip, tap:g === 'tap' && floor(gt / 130) % 2};
  }
  draw(now, still) {
    const {f, up, grip, tap} = this.pose(now, still), B = still ? [] : this.bits(now, up), edge = this.o.ledge && !this.lift, key = JSON.stringify([f, up, grip, tap, B, edge]); if (key === this.key) return; this.key = key;
    const S = figure(f), d = sheet; d.fill(0); if (!edge || this.sink < 1) if (!this.lift && !f.turn && this.o.shadow !== false) shadow(d, f.pose === 'walk' ? 13 : f.kind === 'frog' ? 14 : 13, max(0, up));
    for (let y = 0; y < (edge ? GROUND : SIZE); y++) { const q = y + up; if (q < 0 || q >= SIZE) continue; for (let x = 0, i = y * SIZE, j = q * SIZE; x < SIZE; x++) { const c = S[j + x]; if (c) d[i + x] = c; } }
    for (const [k, x, y] of B) if (k === 'tongue') { for (let i = 0; i < x; i++) { const a = MID + 2 + i, b = GROUND - y - round(i * .7); d[b * SIZE + a] = d[(b + 1) * SIZE + a] = TONGUE; } } else bit(d, k, x, y);
    if (grip) paws(d, f.kind, MID, GROUND - 2, tap ? 2 : 0, this.stage);
    ink(d, colours(), this.px); this.x2.putImageData(this.im, 0, 0); this.drawn = true;
  }
  /* reduced motion: straight to how it ends up, holding still */
  settle(now) {
    this.air = this.arc = this.gest = this.glance = null; this.flat = []; this.parts = []; this.cues = []; this.talkTo = this.waveTo = this.dizzyTo = 0; this.sink = this.to; if (this.ck) this.ck = 1; this.quick = false;
    if (this.until && now >= this.until) { this.until = 0; this.mood = this.asleep ? 'doze' : this.base; } const g = MOODS[this.mood].g || [0, 0]; this.gx = round(g[0] * 2); this.gy = round(g[1]); this.draw(now, true);
  }
  /* ---------- little things in the air round it ---------- */
  fx(k) {
    if (reduced() || !this.vis) return; const t0 = performance.now(), add = (life, at, wait = 0) => this.parts.push({k, t0:t0 + wait, life:life + wait, at}), h = this.rows;
    if (k === 'heart') for (let i = 0; i < 3; i++) { const x = (i - 1) * 11 + rnd(-2, 2); add(1000, p => [x - 3 + round(sin(p * 7 + i) * 1.2), h + 1 + p * 11], i * 130); }
    else if (k === 'sweat') add(800, p => [13, h - 3 - p * p * 9]); else if (k === 'bang') add(700, p => [-1, h + 7 + min(1, p * 8) * 2]); else if (k === 'ask') add(1100, p => [12, h + 4 + min(1, p * 6) * 2]);
    else if (k === 'z') add(2200, p => [9 + round(p * 8 + sin(p * 9)), h - 2 + p * 13]); else if (k === 'puff') { add(330, p => [-16 - p * 6, 4 + p * 2]); add(330, p => [12 + p * 6, 4 + p * 2]); }
    this.touch();
  }
  bits(now, up) {
    const out = [], low = max(0, -up); for (const p of this.parts) { const k = (now - p.t0) / (p.life - max(0, p.t0 - now)); if (now < p.t0 || k >= 1) continue; const [x, y] = p.at(k); out.push([p.k === 'puff' && k > .5 ? 'speck' : p.k, MID + round(x), GROUND - round(y) + (p.k === 'puff' ? 0 : low)]); }
    if (now < this.dizzyTo) for (let i = 0; i < 3; i++) { const a = now / 210 + i * 2.1; out.push(['mini', MID - 2 + round(13 * cos(a)), GROUND - this.rows + low + 1 + round(3 * sin(a))]); }
    if (this.gest?.k === 'fly' && !up) { const t = now - this.gest.t0, x = 15, y = this.rows + 3; if (t < 960) out.push(['gnat', MID + x + round(2 * sin(now / 90)), GROUND - y + round(1.5 * cos(now / 70))]); if (t > 880 && t < 1100) out.push(['tongue', t < 920 || t > 1060 ? 7 : x, this.rows - 9]); }
    return out;
  }
}

/* o: see Rig's constructor */
export function makePet(o) { listen(); return new Rig(o); }
/* a still picture of one for a menu, as markup; paintPortraits() draws them once they're on the page. o: kind, stage, mood, wear, w and h (how much of it shows, in squares), q (px a square), tail (false leaves it off) */
export const portrait = ({w = 40, h = 40, q = 2, ...o} = {}) => `<canvas class="pip por" width="${w}" height="${h}" style="width:${w * q}px;height:${h * q}px" aria-hidden="true" data-por='${JSON.stringify(o)}'></canvas>`;
export function paintPortraits(root) {
  for (const c of root.querySelectorAll('canvas[data-por]')) {
    const o = JSON.parse(c.dataset.por); c.removeAttribute('data-por'); const M = MOODS[o.mood] || MOODS.idle, kind = petOf(o.kind), w = c.width, h = c.height, arms = M.arms || (kind === 'otter' ? ['rest', 'rest'] : []);
    const S = figure({kind, age:o.stage ?? 3, wear:o.wear, eyes:M.eyes, mouth:M.mouth, blush:M.blush, low:M.low, pose:arms.length ? 'up' : 'sit', left:arms[0], right:arms[1], hold:arms[0] === 'rest' && arms[1] === 'rest', tail:o.tail === false ? -1 : 0}), x = c.getContext('2d'), im = x.createImageData(SIZE, SIZE);
    ink(S, colours(), new Uint32Array(im.data.buffer)); x.putImageData(im, floor(w / 2) - MID + (o.tail === false ? 0 : -4), h - GROUND - 1); c.classList.add('on');
  }
}
/* fills each empty [data-pip="mood"] slot in root; data-fidgets="hop,glance" picks what it does now and then, data-q how big its squares are */
export function mountPets(root) {
  for (const r of [...rigs]) if (r.o.slot && !r.el.isConnected) r.destroy();
  root.querySelectorAll('[data-pip]').forEach(sl => { if (sl.querySelector('.pip')) return; const d = sl.dataset, r = makePet({mood:d.pip, slot:true, q:() => Math.min(+d.q || 3, innerWidth < 640 ? 3 : 9), wear:d.wear, kind:d.pet, stage:d.stage, shadow:d.shadow !== 'off', fidgets:d.fidgets?.split(',')}); sl.append(r.el); sl._rig = r; });
}
