/* The pixel world behind the site: puts one frame of it together from the layers in js/world/valley.js. Nothing here touches the
   page, so it runs in tests on its own.
   Every pixel of the art says what it's made of and how much light falls on it (material*8 + level), never a colour. The colours come from
   tables made for the time of day, the season and the weather, so one picture does for a snowy night and a summer morning. The art is
   painted by tools/world/. */

/* ---------- opening a world's file ---------- */
/* It's an ordinary PNG, opened by hand so that its numbers arrive exactly as they were painted: a browser may adjust a picture's colours
   for the screen, and these aren't colours. Where everything is in it comes in a note inside the same file */
export async function open(file) {
  const b = new Uint8Array(file), v = new DataView(b.buffer, b.byteOffset), zip = []; let p = 8, W = 0, H = 0, note = null;
  while (p + 8 <= b.length) {
    const n = v.getUint32(p), kind = String.fromCharCode(b[p + 4], b[p + 5], b[p + 6], b[p + 7]), d = b.subarray(p + 8, p + 8 + n);
    if (kind === 'IHDR') { W = v.getUint32(p + 8); H = v.getUint32(p + 12); } else if (kind === 'IDAT') zip.push(d);
    else if (kind === 'tEXt' && d[5] === 0) note = JSON.parse(new TextDecoder().decode(d.subarray(6)));
    p += n + 12;
  }
  const raw = new Uint8Array(await new Response(new Blob(zip).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), a = new Uint8Array(W * H);
  for (let y = 0, i = 0, o = 0; y < H; y++) {
    const f = raw[i++];
    for (let x = 0; x < W; x++, o++) a[o] = raw[i++] + (f === 1 ? (x ? a[o - 1] : 0) : f === 2 ? (y ? a[o - W] : 0) : 0);
  }
  const art = {}, take = ([x, y, w, h]) => { const d = new Uint8Array(w * h); for (let r = 0; r < h; r++) d.set(a.subarray((y + r) * W + x, (y + r) * W + x + w), r * w); return {w, h, d}; };
  for (const [k, at] of Object.entries(note.at)) { const [t, n, i] = k.split(':'), g = art[t] ||= {}; if (i == null) g[n] = take(at); else (g[n] ||= [])[+i] = take(at); }
  return {note, layers:art.L, sprites:art.S};
}

/* ---------- light ---------- */
const hex = s => [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
const light = (sky, amb, sun, haze, lit, dim, star, glow) => ({sky:sky.split(' ').map(hex), amb, sun, haze:hex(haze), lit:hex(lit), dim:hex(dim), star, glow});
export const LIGHTS = {
  day:light('3f86d0 6aaee6 9fd0ee cdeaf2 eef6ee', [.44, .53, .70], [.74, .66, .48], 'bcdcec', 'ffffff', 'a9c6e0', 0, 0),
  gold:light('4a5fa6 8f86bd e39a93 ffc37f ffe7ab', [.48, .42, .56], [.80, .56, .33], 'eaa68f', 'fff0cf', 'b98bab', 0, .55),
  dawn:light('4f6aa8 9397c4 dcb4bf fbd3ae fff1cf', [.46, .46, .60], [.62, .46, .36], 'dcc0cb', 'fff3e4', 'b7a3c6', .1, .4),
  dusk:light('1d2455 3f3b7c 84538f cf7486 f6b084', [.31, .29, .50], [.40, .20, .18], '7b5f96', 'f2a796', '5b4b86', .5, 1),
  night:light('0a0e2a 10173e 182554 24386c 385384', [.13, .18, .37], [.25, .32, .46], '20305e', '7285b8', '26335f', 1, 1),
};
const mix = (a, b, t) => typeof a === 'number' ? a + (b - a) * t : a.map((x, i) => mix(x, b[i], t));
const blend = (a, b, t) => t <= 0 ? a : t >= 1 ? b : Object.fromEntries(Object.keys(a).map(k => [k, mix(a[k], b[k], t)]));
/* how high the sun is, in degrees, and whether it's on its way up. The student's in Britain unless the clock says otherwise */
export function sunAt(d = new Date()) {
  const rad = Math.PI / 180, jan = new Date(d.getFullYear(), 0, 1), day = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 1)) / 864e5) + 1;
  const off = -jan.getTimezoneOffset(), lon = off ? off / 4 : -1.8, lat = (off ? 40 : 53) * rad, B = 2 * Math.PI * (day - 81) / 364, eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  const dec = -23.44 * rad * Math.cos(2 * Math.PI / 365 * (day + 10)), h = (((d.getUTCHours() + d.getUTCMinutes() / 60) * 15 + eot / 4 + lon - 180) % 360 + 540) % 360 - 180;
  return {e:Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(h * rad)) / rad, up:h < 0, h};
}
/* four times of day, run into each other by the height of the sun */
export function lightAt({e, up}) {
  const low = up ? LIGHTS.dawn : LIGHTS.gold;
  if (e >= 2.5) return blend(low, LIGHTS.day, (e - 2.5) / 6);
  if (e >= -4) return blend(LIGHTS.dusk, low, (e + 4) / 6.5);
  return blend(LIGHTS.night, LIGHTS.dusk, (e + 10) / 6);
}
/* a dull sky: greyer, and the sun does less */
export function dull(L, c) {
  if (c <= 0) return L; const grey = (v, k) => { const m = v[0] * .3 + v[1] * .55 + v[2] * .15; return v.map(x => x + (m * .96 - x) * k); };
  return {...L, sky:L.sky.map(s => grey(s, .62 * c)), sun:L.sun.map(x => x * (1 - .6 * c)), amb:L.amb.map(x => x * (1 + .05 * c)), haze:grey(L.haze, .6 * c), lit:grey(L.lit, .8 * c).map(x => x * (1 - .16 * c)), dim:grey(L.dim, .7 * c).map(x => x * (1 - .1 * c)), star:L.star * (1 - c), sunny:1 - c};
}

/* ---------- seasons ---------- */
/* what's different about things you can see, by the time of year: the lake freezes nothing over, but there's snow about from the middle of
   December, blossom at Easter, and leaves that turn in October */
const SEASONS = {
  winter:{grass:[.90, .94, 1], lush:[.72, .80, .91], leaf:[.80, .87, .95], leaf2:[.84, .88, .95], pine:[.27, .48, .44], forest:[.42, .58, .58], path:[.76, .73, .74], reed:[.78, .74, .60], thatch:[.84, .78, .62], flower:null},
  spring:{grass:[.50, .77, .34], lush:[.33, .62, .32], leaf:[.47, .74, .32], leaf2:[1, .74, .84]},
  summer:{grass:[.52, .74, .32], lush:[.34, .60, .31], leaf:[.38, .64, .27], leaf2:[.56, .73, .30]},
  autumn:{grass:[.63, .71, .34], lush:[.45, .55, .30], leaf:[.83, .62, .26], leaf2:[.92, .46, .22], reed:[.74, .60, .32]},
};
/* [day of the year, season]: between two of them it's some of each */
const YEAR = [[0, 'winter'], [48, 'winter'], [72, 'spring'], [128, 'spring'], [150, 'summer'], [255, 'summer'], [285, 'autumn'], [328, 'autumn'], [347, 'winter'], [367, 'winter']];
export function seasonAt(d = new Date()) {
  const n = (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 1)) / 864e5; let i = 0; while (YEAR[i + 1][0] <= n) i++;
  const [a, A] = YEAR[i], [b, B] = YEAR[i + 1], t = A === B ? 0 : (n - a) / (b - a); return {from:A, to:B, t, snow:(A === 'winter' ? 1 - t : 0) + (B === 'winter' ? t : 0), name:t < .5 ? A : B};
}
function materials(mats, s) {
  const out = {...mats}; if (!s) return out;
  for (const k of Object.keys(mats)) { const a = SEASONS[s.from][k] === undefined ? mats[k] : SEASONS[s.from][k], b = SEASONS[s.to][k] === undefined ? mats[k] : SEASONS[s.to][k]; out[k] = a && b ? mix(a, b, s.t) : s.snow > .5 ? null : mats[k]; }
  return out;
}

/* ---------- weather ---------- */
const rnd = n => { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ x >>> 16) >>> 0) / 4294967296; };
/* the same for everyone at the same hour, and it changes every three hours or so: mostly fair, wet about one time in seven */
export function weatherAt(d = new Date()) {
  const n = Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 108e5), a = rnd(n * 3 + 1), b = rnd(n * 3 + 2), c = rnd(n * 3 + 3), wet = b < .15, snow = seasonAt(d).snow > .55;
  return {cloud:wet ? .9 : .1 + a * .6, wet:wet ? .45 + c * .55 : 0, snow:wet && snow, wind:.3 + c * .7};
}

/* ---------- colours ---------- */
const pack = c => (255 << 24 | Math.round(Math.max(0, Math.min(1, c[2])) * 255) << 16 | Math.round(Math.max(0, Math.min(1, c[1])) * 255) << 8 | Math.round(Math.max(0, Math.min(1, c[0])) * 255)) >>> 0;
const FIRE = [[.80, .20, .13], [.86, .26, .13], [.93, .36, .14], [.97, .47, .16], [1, .60, .20], [1, .72, .28], [1, .84, .42], [1, .96, .74]];
const FLOWER = [[.98, .98, 1], [.80, .84, .95], [1, .86, .34], [.90, .66, .22], [1, .66, .78], [.90, .46, .62], [.60, .62, 1], [.44, .45, .86]];
/* the colour of every material at every level. hz: how far away it is, 0 to 1. warm: the light of a lamp or a fire on it, 0 to 1 */
export function table(names, mats, L, hz, warm = 0, snow = 0, out = new Uint32Array(256), at = 0) {
  names.forEach((n, i) => {
    for (let l = 0; l < 8; l++) {
      const k = l / 7, lit = [0, 1, 2].map(j => L.amb[j] + L.sun[j] * k * 1.18), q = at + (i + 1) * 8 + l; let m = mats[n], c;
      if (n === 'fire') { out[q] = pack(FIRE[l]); continue; }
      if (n === 'flower') { const f = m ? FLOWER[l] : (mats.grass || [1, 1, 1]).map(x => x * .94); c = f.map((x, j) => x * (L.amb[j] + L.sun[j] * .95)); m = f; }
      else if (n === 'cloud') c = mix(L.dim, L.lit, k);
      else { if (n === 'roof' && l > 5) m = mix(m, mats.snow || [1, 1, 1], Math.min(1, snow) * .92); c = m.map((x, j) => x * lit[j] + L.amb[j] * .10 * (1 - k)); }
      if (warm && n !== 'glass' && n !== 'lamp' && n !== 'cloud') c = c.map((x, j) => x + m[j] * [1, .66, .34][j] * warm * (.36 + .64 * k) * .95);
      if ((n === 'glass' || n === 'lamp') && L.glow) c = c.map((x, j) => x * (1 - L.glow) + [1, .74 + .03 * l, .36 + .05 * l][j] * (.55 + .45 * k) * L.glow);
      else if (hz) c = mix(c, L.haze, hz);
      out[q] = pack(c);
    }
  });
  return out;
}

/* one building or animal by itself, in daylight: {w, h, px}. art: what open() gives */
export function stamp({note, sprites}, k) {
  const s = sprites[k], sp = Array.isArray(s) ? s[0] : s, h = note.home.find(x => x.s === k), T = table(Object.keys(note.mats), note.mats, LIGHTS.day, 0), L = [[sp, -(sp.w >> 1), 1 - sp.h]];
  if (h?.sails) { const a = sprites.sails[1]; L.push([a, Math.round(h.sails[0] - a.w / 2), Math.round(h.sails[1] - a.h / 2)]); }
  const x0 = Math.min(...L.map(p => p[1])), y0 = Math.min(...L.map(p => p[2])), w = Math.max(...L.map(p => p[1] + p[0].w)) - x0, H = 1 - y0, px = new Uint32Array(w * H);
  for (const [p, x, y] of L) for (let b = 0; b < p.h; b++) for (let a = 0; a < p.w; a++) { const q = p.d[b * p.w + a]; if (q) px[(y + b - y0) * w + x + a - x0] = T[q]; } return {w, h:H, px};
}

/* ---------- putting a frame together ---------- */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const mod = (a, n) => ((a % n) + n) % n, smooth = t => t * t * (3 - 2 * t);
/* soft noise that repeats, as a table */
function cloth(W, H, sx, sy, seed, cut) {
  const w = W / sx, h = H / sy, g = (x, y) => rnd(mod(x, w) * 7919 + mod(y, h) * 104729 + seed * 31), out = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / sx, v = y / sy, i = Math.floor(u), j = Math.floor(v), a = smooth(u - i), b = smooth(v - j);
    out[y * W + x] = cut(((g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b), x, y);
  }
  return out;
}
/* where the wind's blowing: long soft patches that join up on every side, as a table. Waves that all fit across it, so nothing in it is square */
function gusts(W, H) {
  const v = new Float32Array(W * H), out = new Uint8Array(W * H); let n = 0;
  for (let s = 0; n < 12; s += 3) {
    const i = Math.round(rnd(s + 1) * 10 - 5), j = Math.round(rnd(s + 2) * 6), d = Math.hypot(i / 3.4, j / 3.6), a = rnd(s + 3) * 6.283; if (d < .7 || d > 1.5) continue; n++;
    const C = Float32Array.from({length:W}, (_, x) => Math.cos(i * x / W * 6.2832 + a)), D = Float32Array.from({length:W}, (_, x) => Math.sin(i * x / W * 6.2832 + a));
    for (let y = 0; y < H; y++) { const c = Math.cos(j * y / H * 6.2832), e = Math.sin(j * y / H * 6.2832); for (let x = 0; x < W; x++) v[y * W + x] += C[x] * c - D[x] * e; }
  }
  for (let k = 0; k < v.length; k++) out[k] = v[k] > 2.6 ? 1 : 0; return out;
}
const SWAY = ['grass', 'lush', 'leaf', 'leaf2', 'reed'];

export class Scene {
  constructor({note, layers, sprites}) {
    Object.assign(this, {note, L:layers, S:sprites, names:Object.keys(note.mats)});
    this.rip = cloth(256, 64, 8, 1, 5, v => v > .80 ? 2 : v < .17 ? 1 : 0); this.wind = gusts(128, 64); this.spray = cloth(64, 64, 2, 4, 3, v => v * 255);
    /* wind shows as a lighter patch moving over grass and leaves */
    this.up = Uint8Array.from({length:256}, (_, i) => i && (i & 7) < 7 && SWAY.includes(this.names[(i >> 3) - 1]) ? i + 1 : i);
    this.base = this.L.ground; this.hills0 = this.L.hills; this.wild = []; this.home(1, 0);
  }
  /* the size of the picture, in its own pixels */
  size(W, H) {
    if (W === this.W && H === this.H) return; this.W = W; this.H = H; this.px = new Uint32Array(W * H); this.sky = new Uint32Array(W * H); this.old = '';
    this.stars = Array.from({length:Math.round(W * 88 / 250)}, (_, i) => [Math.floor(rnd(i * 5 + 1) * W), Math.floor(rnd(i * 5 + 2) ** 1.35 * 84), rnd(i * 5 + 3), rnd(i * 5 + 4) * 6.3]);
  }
  /* what's been built here: everything up to this level, a fire as big as the streak, and the animals that have moved in after this many days of revising */
  home(level, streak, days = 0) {
    this.wild = (this.note.wild || []).filter(w => w.d <= days);
    const key = level + ' ' + (streak > 0 ? streak < 7 ? 1 : streak < 30 ? 2 : 3 : 0); if (this.built === key) return; this.built = key;
    const on = this.note.home.filter(h => h.lv <= level && !(h.off <= level)), put = (to, sp, x, foot) => {
      const X = Math.round(x - sp.w / 2), Y = Math.round(foot - sp.h) + 1; for (let b = 0; b < sp.h; b++) for (let a = 0; a < sp.w; a++) { const q = sp.d[b * sp.w + a], i = X + a, j = Y + b; if (q && i >= 0 && i < to.w && j >= 0 && j < to.h) to.d[j * to.w + i] = q; }
    }, copy = l => ({...l, d:l.d.slice()}), g = copy(this.base), hl = copy(this.hills0), top = this.note.layers.ground[0], lights = [];
    this.move = [];   // the things that don't keep still
    for (const h of on) {
      const sp = this.S[h.s], ground = h.on !== 'hills', ty = ground ? top : this.note.layers.hills[0]; h.bob || h.fly ? this.move.push(h) : put(ground ? g : hl, Array.isArray(sp) ? sp[0] : sp, h.x, h.y - ty);
      if (h.smoke || h.sails || h.fire) this.move.push(h); if (ground) for (const q of h.glow || []) lights.push([h.x + q[0], h.y + q[1] - top, q[2], 1]);
      if (h.fire && streak > 0) { this.fire = streak < 7 ? 0 : streak < 30 ? 1 : 2; lights.push([h.x, h.y - 5 - top, [30, 38, 46][this.fire], 1.1, 1]); }
    }
    if (!(streak > 0)) this.fire = -1;
    /* where lamps and the fire light the ground, in steps of brightness with rough edges. Two of them, for a fire that flickers */
    this.glow = [1, .86].map(f => { const m = new Uint8Array(g.w * g.h); for (const [x, y, r0, s, fire] of lights) { const r = r0 * (fire ? f : 1), X = Math.round(x), Y = Math.round(y); for (let b = -r | 0; b <= r; b++) for (let a = -r | 0; a <= r; a++) { const i = X + a, j = Y + b; if (i < 0 || j < 0 || i >= g.w || j >= g.h) continue; const d = Math.hypot(a, b * 1.25) / r; if (d >= 1) continue; const v = (1 - d) ** 1.25 * 6.5 * s, n = Math.floor(v) + (v % 1 > BAYER[(j & 3) * 4 + (i & 3)] ? 1 : 0), o = j * g.w + i; m[o] = Math.min(7, Math.max(m[o], n) + (m[o] && n > 2 ? 1 : 0)); } } return m; });
    this.L = {...this.L, ground:g, hills:hl}; this.lit = lights.length > 0;
  }
  /* the time of day, the season and the weather. Cheap to call: it only works the colours out again when something's changed */
  light(L, season, weather) {
    const key = JSON.stringify([L.amb, L.sun, L.sky[0], season && [season.from, season.t.toFixed(2)], weather]); if (key === this.old) return; this.old = key;
    const {W, H} = this, N = this.names, D = weather ? dull(L, Math.max(0, weather.cloud - .5) * 2 * (weather.wet ? 1 : .6)) : L, M = materials(this.note.mats, season), snow = season?.snow || 0; this.now = D; this.weather = weather || {cloud:.3, wet:0, wind:.5}; this.season = season;
    this.T = Object.fromEntries(Object.entries(this.note.layers).map(([k, l]) => [k, table(N, M, D, l[2], 0, snow)])); this.flat = table(N, M, D, 0, 0, snow); this.far = table(N, M, D, .12, 0, snow);
    this.near = new Uint32Array(2048); for (let g = 0; g < 8; g++) table(N, M, D, 0, g / 7 * D.glow, snow, this.near, g * 256);
    /* the sky, in bands with a rough edge between them, lightest at the far shore */
    const c = D.sky, n = 11, end = this.note.shore - 4;
    for (let y = 0; y < H; y++) { const v = Math.min(1, y / end) ** .85 * (n - 1), f = v % 1, e = Math.max(0, Math.min(1, (f - .5) / .62 + .5)); const q = [0, 1].map(up => { const b = Math.min(n - 1, Math.floor(v) + up) / (n - 1) * 4, i = Math.min(3, Math.floor(b)); return pack(mix(c[i], c[i + 1], b - i)); }); for (let x = 0; x < W; x++) this.sky[y * W + x] = q[e > BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0]; }
    this.tint = mix(c[1], c[2], .45).map((x, j) => x * [.80, .92, .98][j] * 255); this.star = pack([.92, .95, 1]); this.top = c[0]; this.glint = mix(D.lit, [1, 1, 1], .2).map(x => x * 255);
    /* as many clouds as the weather says */
    const many = Math.round((1 + this.weather.cloud * 7) * (W < 330 ? .6 : 1)); this.clouds = Array.from({length:many}, (_, i) => ({s:this.S.cloud[Math.floor(rnd(i * 9 + 2) * this.S.cloud.length)], x:(i + rnd(i * 9 + 3)) / many, y:Math.round(rnd(i * 9 + 4) * 34 - 6 + (i & 1) * 6), v:1.1 + rnd(i * 9 + 5) * 1.5}));
  }
  blit(sp, x, y, T, flip) {
    const {W, H, px} = this, {w, h, d} = sp; x |= 0; y |= 0;
    for (let b = Math.max(0, -y); b < h && y + b < H; b++) for (let a = Math.max(0, -x), i = b * w; a < w && x + a < W; a++) { const q = d[i + (flip ? w - 1 - a : a)]; if (q) px[(y + b) * W + x + a] = T[q]; }
  }
  layer(l, x, y, T) {
    const {W, H, px} = this, {w, h, d} = l; x = mod(x | 0, w); y |= 0;
    for (let r = Math.max(0, -y); r < h && y + r < H; r++) for (let a = 0, i = r * w, c = x, o = (y + r) * W; a < W; a++, o++) { const q = d[i + c]; if (q) px[o] = T[q]; if (++c === w) c = 0; }
  }
  dot(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.W && y < this.H) this.px[y * this.W + x] = c; }
  half(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.W && y < this.H) { const o = y * this.W + x; this.px[o] = (((this.px[o] & 0xfefefe) >>> 1) + ((c & 0xfefefe) >>> 1) | 0xff000000) >>> 0; } }

  /* one frame. t: seconds. cx: how far along the shore you're looking. cy: how far down the view is tilted */
  draw(t, cx, cy) {
    const {W, H, px, note, now} = this, X = Math.round(cx), Y = Math.round(cy), shore = Math.round(note.shore - cy * .55), wx = this.weather, blow = wx.wind;
    px.set(this.sky);
    /* stars, then the moon or the sun */
    if (now.star > .05) for (const [x, y, s, a] of this.stars) { if (s > now.star * 1.05 || y > shore - 4) continue; const k = .55 + .45 * Math.sin(t * (.6 + s * 1.7) + a); if (k > .38) s > .8 && k > .8 ? this.dot(x, y, this.star) : this.half(x, y, this.star); }
    const orb = this.orb; if (orb && now.sunny !== 0) this.disc(orb, shore);
    for (const c of this.clouds) { const w = c.s.w, span = W + w * 2; this.blit(c.s, mod(c.x * span + t * c.v * (.5 + blow) - cx * .12, span) - w, c.y - cy * .12, this.flat); }
    if (this.move.some(h => h.fly) && now.star < .4) { const b = this.S.balloon, span = W + 120; this.blit(b, mod(t * 2.2 + W * .55 - cx * .2, span) - 60, 9 + Math.sin(t * .35) * 3 - cy * .2, this.far); }
    if (now.star < .2 && !wx.wet) this.birds(t, cx, cy);
    for (const k of ['mountains', 'hills', 'woods']) { const l = note.layers[k]; this.layer(this.L[k], cx * l[1], l[0] - Math.round(cy * (k === 'mountains' ? .42 : .55)), this.T[k]); }
    if (this.show && t > this.show) this.fireworks(t - this.show, shore); this.water(t, X, shore, Math.min(H, 127 - Y)); for (const w of this.wild) if (w.water) this.animal(t, w, X, Y);
    for (const h of this.move) if (h.bob) { const s = this.S[h.s], up = Math.round(Math.sin(t * 1.3) * .8); this.blit(s, h.x - s.w / 2 - X, h.y - s.h + 1 - Y + up, this.near); }
    this.ground(t, X, Y, blow);
    const [fx, fy, fw, fh] = note.fall || []; if (fw) this.fall(t, fx - X, fy - Y, fw, fh);
    for (const h of this.move) {
      const x = h.x - X, y = h.y - Y;
      if (h.sails) { const s = this.S.sails[Math.floor(t * (1.4 + blow * 2.4)) % 8]; this.blit(s, x + h.sails[0] - s.w / 2, y + h.sails[1] - s.h / 2, this.near); }
      if (h.fire && this.fire >= 0) { const s = this.S.fire[this.fire * 6 + Math.floor(t * 9) % 6]; this.blit(s, x - s.w / 2, y - s.h - 1, this.flat); this.embers(t, x, y - s.h); }
      if (h.smoke) this.smoke(t, x + h.smoke[0], y + h.smoke[1], blow);
    }
    for (const w of this.wild) if (!w.water) this.animal(t, w, X, Y);
    if (this.fell) this.drop(t, X, Y);
    if (wx.wet) this.falling(t, wx, shore); else if (this.season?.name === 'summer' && now.star > .5) this.flies(t, X, Y);
    if (this.show && t > this.show) this.fireworks(t - this.show, shore, true);
  }
  /* the light on something standing here: lamps and the fire warm it up at night */
  warm(x, y) { const g = this.L.ground, i = (Math.round(y) - this.note.layers.ground[0]) * g.w + Math.round(x), v = this.lit && this.now.glow > .05 ? this.glow[0][i] || 0 : 0; return v ? this.near.subarray(v << 8) : this.near; }
  /* one of the animals, going about its day. Where it is and what it's doing follow from the time alone, so there's nothing to keep track of */
  animal(t, w, X, Y) {
    const S = this.S[w.s], [a, b] = w.x, n = w.d, night = this.now.star > .4, [v, rest] = {hop:[17, 7], dash:[46, 6], snuffle:[3.2, 5], graze:[5, 24], sheep:[4.5, 18], plod:[7, 6], swim:[6.5, 5], fish:[2.4, 15]}[w.how] || [1, 9];
    /* across, a rest, back, and a rest: each rest a bit different */
    const go = (b - a) / v, loop = 2 * (go + rest), T = t + n * 31.7, k = Math.floor(T / loop), u = T - k * loop, back = u >= go + rest, q = back ? u - go - rest : u, moving = q < go && b > a, far = moving ? q / go : 1, x = back ? b - (b - a) * far : a + (b - a) * far, still = q - go, flip = back;
    const beat = Math.floor(t * 2.1 + n), odd = rnd(beat + n * 77); let f = 0, up = 0;
    switch (w.how) {
      case 'hop': { const h = (T * 2.3) % 1; if (moving) { up = Math.round(Math.sin(Math.min(1, h * 1.5) * Math.PI) * 2.4); f = up > 0 ? 2 : 0; if (w.s === 'robin') f = up ? 1 : 0; } else f = w.s === 'robin' ? odd < .25 ? 2 : odd < .5 ? 1 : 0 : odd < .55 ? Math.floor(t * 5) % 2 : 0; break; }
      case 'dash': f = moving ? 2 + Math.floor(t * 11) % 2 : odd < .6 ? Math.floor(t * 4) % 2 : 0; break;
      case 'snuffle': f = moving ? Math.floor(t * 4.5) % 2 : still > 2 && k % 3 === 1 ? 2 : 0; break;
      case 'graze': f = moving ? 3 + Math.floor(t * 2.6) % 2 : still % 9 < 3 ? 0 : 1 + Math.floor(t * 1.6) % 2; break;
      case 'sheep': f = night || k % 2 ? 3 + (night || still % 11 > 6 ? 1 : 0) : moving ? Math.floor(t * 3) % 2 : still % 8 < 5 ? 2 : 0; break;
      case 'plod': f = moving ? Math.floor(t * 4) % 2 : 0; break;
      case 'owl': f = night ? odd < .12 ? 1 : odd < .4 ? 2 : 0 : 1; break;
      case 'fish': f = moving ? [0, 2][Math.floor(t * 1.4) % 2] : still % 7 > 5.9 ? 1 : 0; break;
      case 'chew': f = odd < .7 ? Math.floor(t * 1.7) % 2 : 0; break;
      case 'king': return this.fisher(t, w, x - X, w.y - Y, night);
      case 'swim': f = !moving && w.s === 'duck' && still > 1 && still < 3.4 ? 1 : 0; break;
    }
    const held = (w.how === 'sheep' && (night || k % 2)) ? a + (b - a) * .6 : x, draw = (sp, x, y, flip) => { this.blit(sp, x - sp.w / 2 - X, y - sp.h + 1 - Y, w.water ? this.near : this.warm(x, y), flip); if (w.water) this.wake(t, x - X, y - Y + 1, sp.w, moving, flip); };
    if (held - X < -60 || held - X > this.W + 60) return;
    for (const [s, gap, dy] of w.after || []) { const A = this.S[s], i = gap + dy; draw(A[s === 'duck2' && !moving && still > 2.2 && still < 4.4 ? 1 : s === 'swan' ? Math.floor(t * .5) % 2 : s === 'duckling' ? Math.floor(t * 2 + i) % 2 : 0], x + (flip ? gap : -gap), w.y + dy + Math.round(Math.sin(t * 1.5 + i) * .6), flip); }
    draw(S[f] || S[0], held, w.y - up + (w.water ? Math.round(Math.sin(t * 1.5) * .6) : 0), flip);
  }
  /* the kingfisher: on its post, a look down, a dive, and back up with a fish. Asleep somewhere else at night */
  fisher(t, w, x, y, night) {
    if (x < -40 || x > this.W + 40) return; const S = this.S.king, D = this.S.dive, u = (t + 5) % 17, sit = f => this.blit(S[f], x - S[f].w / 2, y - S[f].h + 1, this.near), fly = (f, k) => this.blit(D[f], x + 2 + 11 * k, y - 15 + 11 * k * k, this.near);
    if (night || u > 12.1 && u < 13.7) sit(2); if (night) return; if (u < 12.1 || u > 13.7) sit(u > 10.6 && u < 12.1 || u % 4.3 < .5 ? 1 : 0); else if (u < 12.5) fly(0, (u - 12.1) / .4); else if (u > 13) fly(1, 1 - (u - 13) / .7);
    const e = (u - 12.5) / 1.3; if (e > 0 && e < 1) { const c = pack(mix(this.now.sky[2], [1, 1, 1], .6)), r = 1 + e * 9; for (let a = 0; a < 6.28; a += .35) this.half(x + 17 + Math.cos(a) * r, y + 3 + Math.sin(a) * r * .32, c); if (e < .3) for (let i = 0; i < 7; i++) this.dot(x + 14 + i, y + 1 - Math.abs(Math.sin((i + 1) * e * 9)) * 6 * (1 - Math.abs(i - 3) / 5), c); }
  }
  /* the water closing behind something that's swimming */
  wake(t, x, y, w, moving, flip) { const c = pack(mix(this.now.sky[2], [1, 1, 1], .45)), n = moving ? 5 : 2, d = flip ? 1 : -1; for (let i = 0; i < w - 2; i++) if ((i + Math.floor(t * 3)) % 3) this.half(x - w / 2 + 1 + i, y, c); for (let i = 0; i < n; i++) if ((i + Math.floor(t * 4)) % 3) this.half(x + d * (w / 2 + i), y + (i > 2 ? 1 : 0), c); }
  /* something new for your home comes down with a bump and a puff of dust */
  drop(t, X, Y) {
    const {h, t0, done} = this.fell, k = (t - t0) / .55, s = this.S[h.s], sp = Array.isArray(s) ? s[0] : s, dust = this.near[(this.names.indexOf('cream') + 1) * 8 + 5];
    if (k < 0) return; if (k < 1) this.blit(sp, h.x - sp.w / 2 - X, h.y - sp.h + 1 - Y - Math.round((1 - k * k) * 130), this.near);
    else { if (!this.fell.hit) { this.fell.hit = 1; done?.(); } const p = (t - t0 - .55) / .8; if (p > 1) { this.fell = null; return; }
      for (let i = 0; i < 26; i++) { const side = i & 1 ? 1 : -1, r = rnd(i + 5), x = h.x - X + side * (sp.w * .3 + (4 + r * 16) * Math.sqrt(p) + (i % 5)), y = h.y - Y - (2 + rnd(i + 60) * 9) * Math.sin(p * 2.6), z = (1 - p) * 2.6; for (let b = 0; b < z; b++) for (let a = 0; a < z; a++) this.dot(x + a, y + b, dust); } }
  }
  /* for finishing the day's plan: nine seconds of fireworks. Drawn behind the lake first, so that it mirrors them, and then in front of it all.
     this.sight: between which rows they can be seen, when the page covers the rest (on a phone) */
  fireworks(t, shore, front) {
    if (t > 9.6) { this.show = 0; return; } const C = [[1, .80, .22], [1, .36, .34], [.30, .80, 1], [.66, .52, 1], [.42, .92, .46], [1, .52, .80]], many = this.W < 330 ? 22 : 30, [lo, hi] = this.sight || [12, 12 + (shore + 4) * .6], dark = this.now.star > .3, big = (x, y, c, n) => { for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) this.dot(x + a, y + b, c); };
    for (let i = 0; i < many; i++) {
      const k = t - i * 7.4 / many - rnd(i * 7 + 1) * .3; if (k < 0 || k > 2.3) continue; const x0 = this.W * (.06 + .88 * rnd(i * 7 + 2)), y1 = !this.sight && i % 3 === 2 ? hi + (shore + 4) * .3 * rnd(i * 7 + 3) : lo + (hi - lo) * rnd(i * 7 + 3), c = pack(C[i % 6]), pale = pack(mix(C[i % 6], [1, 1, 1], dark ? .7 : .25)), deep = pack(mix(C[i % 6], [.16, .12, .34], .35));
      if (k < .55) { const from = Math.max(shore + 6, hi), y = from + (y1 - from) * (1 - (1 - k / .55) ** 2); for (let j = 0; j < 5; j++) this.dot(x0 + (j & 1 && j > 2 ? 1 : 0), y + j * 2, j < 2 ? pale : deep); continue; }
      const e = (k - .55) / 1.75; if (e < .05) big(x0 - 2, y1 - 2, pale, 5);
      for (const [n, far] of [[28, 1], [16, .66], [8, .3]]) for (let j = 0; j < n; j++) {
        if (e > .5 && rnd(j + n * 7 + Math.floor(t * 8) * 41) < (e - .5) * 2) continue; const an = (j + (n === 16 ? .5 : 0)) / n * 6.283 + i, R = (15 + rnd(i * 7 + 4) * 15) * far, at = q => { const r = R * (1 - (1 - Math.min(1, q * 1.3)) ** 3); return [x0 + Math.cos(an) * r, y1 + Math.sin(an) * r + q * q * 15]; };
        const [x, y] = at(e); if (!front && y > shore - 1) continue; if (e > .1 && e < .6) { const [u, v] = at(e - .07); this.dot(u, v, deep); } big(x, y, e < .22 ? pale : e < .75 ? c : deep, e < .5 && far > .5 ? 2 : 1);
      }
    }
  }
  disc({x, y, r, moon}, shore) {
    const cx = Math.round(x * this.W), c = pack(moon ? [.93, .95, 1] : mix(this.now.lit, [1, .97, .85], .5)), e = pack(moon ? [.72, .78, .92] : this.now.lit);
    for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const d = a * a + b * b; if (d <= r * r + 1 && y + b < shore) this.dot(cx + a, y + b, moon && (a + 2) ** 2 + (b + 1) ** 2 > (r - 1) ** 2 ? e : c); }
    for (let b = -r - 3; b <= r + 3; b++) for (let a = -r - 3; a <= r + 3; a++) { const d = Math.hypot(a, b); if (d > r + .6 && d <= r + 3 && (a + b & 1) && y + b < shore) this.half(cx + a, y + b, e); }
  }
  /* the lake: everything above the far shore upside down, paler and bluer towards you, broken up by ripples */
  water(t, X, shore, end) {
    const {W, px, tint, glint, rip} = this, orb = this.orb, ox = orb ? Math.round(orb.x * W) : -999, hi = glint;
    for (let y = Math.max(0, shore); y < end; y++) {
      const d = y - shore, src = Math.max(0, shore - 1 - Math.round(d * 1.15)) * W, k = Math.min(.78, .40 + d / 52), j = 1 - k, wob = Math.round(Math.sin(y * 1.9 + t * 1.7) * Math.min(2.4, d / 8)), tr = tint[0] * k, tg = tint[1] * k, tb = tint[2] * k, row = (y * 5 & 63) << 8, go = X + Math.floor(t * (y & 1 ? 5 : -3.5)) + y * 3;
      for (let x = 0, o = y * W; x < W; x++, o++) {
        const sx = x + wob, s = px[src + (sx < 0 ? 0 : sx >= W ? W - 1 : sx)], q = rip[row | (x + go & 255)]; let r = (s & 255) * j + tr, g = (s >> 8 & 255) * j + tg, b = (s >> 16 & 255) * j + tb;
        if (q === 2) { const near = Math.abs(x - ox) < 9 + d * .8 && d > 1, f = near ? .62 : .17; r += (hi[0] - r) * f; g += (hi[1] - g) * f; b += (hi[2] - b) * f; } else if (q === 1) { r *= .92; g *= .93; b *= .95; }
        px[o] = (255 << 24 | b << 16 | g << 8 | r) >>> 0;
      }
    }
  }
  ground(t, X, Y, blow) {
    const {W, H, px, near, up, wind} = this, g = this.L.ground, tf = this.L.turf, top = this.note.layers.ground[0], gl = this.lit && this.now.glow > .05 ? this.glow[Math.sin(t * 11) + Math.sin(t * 17.3) > .5 ? 1 : 0] : null, wx = Math.floor(t * (7 + blow * 12)), wy = Math.floor(t * 2.3);
    for (let y = Math.max(0, top - Y); y < H; y++) {
      const r = y + Y - top, gust = ((r >> 1) + wy & 63) << 7;
      if (r < g.h) for (let x = 0, i = r * g.w + X, o = y * W; x < W; x++, i++, o++) { let q = g.d[i]; if (!q) continue; if (wind[gust | (x + X - wx & 127)]) q = up[q]; px[o] = near[gl ? gl[i] << 8 | q : q]; }
      else { const i = ((r - g.h) % tf.h) * tf.w; for (let x = 0, o = y * W; x < W; x++, o++) { let q = tf.d[i + (x + X) % tf.w]; if (wind[gust | (x + X - wx & 127)]) q = up[q]; px[o] = near[q]; } }
    }
  }
  fall(t, x, y, w, h) {
    const foam = this.near[(this.names.indexOf('foam') + 1) * 8 + 6], pale = this.near[(this.names.indexOf('foam') + 1) * 8 + 2], T = this.tint, blue = pack([T[0] / 255 * 1.08, T[1] / 255 * 1.1, T[2] / 255 * 1.1]), s = this.spray;
    for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { const v = s[(Math.floor(b - t * 30) & 63) << 6 | (a * 5 + (b >> 4) & 63)]; this.dot(x + a, y + b, a === 0 || a === w - 1 ? v > 140 ? pale : blue : v > 168 ? foam : v > 105 ? pale : blue); }
    for (let i = 0; i < 12; i++) { const k = (t * 1.6 + i / 12) % 1, a = (i * 7 % 13 - 6) * (.5 + k); this.dot(x + w / 2 + a, y + h + 1 - Math.sin(k * 3.14) * (2 + i % 3 * 2), k < .7 ? foam : pale); }
  }
  birds(t, cx, cy) {
    const trip = 46, n = Math.floor(t / trip), k = t / trip - n; if (rnd(n + 3) < .35 || k > .62) return; const left = rnd(n + 9) < .5, x0 = (k / .62) * (this.W + 90) - 50, y0 = 12 + rnd(n + 5) * 22 - cy * .2, dark = this.far;
    for (let i = 0; i < 3 + Math.floor(rnd(n + 7) * 3); i++) { const x = x0 - Math.ceil(i / 2) * 9, y = y0 + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * 4 + Math.sin(t * 1.1 + i) * 1.5, f = [0, 1, 2, 3][Math.floor(t * 7 + i * 1.7) % 4]; this.blit(this.S.bird[f], left ? this.W - x : x, y, dark); }
  }
  smoke(t, x, y, blow) {
    const C = (this.names.indexOf('cloud') + 1) * 8;
    for (let i = 0; i < 9; i++) { const k = (t * .13 + i / 9) % 1, a = x + Math.sin(k * 6 + i * 1.9) * 2.4 * k + k * k * 26 * blow, b = y - k * 32, r = 1 + k * 3.1; for (let v = -r | 0; v <= r; v++) for (let u = -r | 0; u <= r; u++) if (u * u + v * v <= r * r && BAYER[(Math.round(b + v) & 3) * 4 + (Math.round(a + u) & 3)] > k * 1.05 - .1) this.half(Math.round(a + u), Math.round(b + v), this.flat[C + (u + v < 0 ? 6 : 4)]); }
  }
  embers(t, x, y) { for (let i = 0; i < 4; i++) { const k = (t * .55 + i / 4 + i * .13) % 1; if (k < .85) this.dot(x + Math.sin(t * 2 + i * 2.1) * 3 + (i - 1.5) * 1.6, y - k * 15, this.flat[(this.names.indexOf('fire') + 1) * 8 + (k < .4 ? 6 : 4)]); } }
  /* rain, in slanting streaks, or snow */
  falling(t, wx, shore) {
    const {W, H} = this, n = Math.round(W * H / (wx.snow ? 420 : 330) * wx.wet), white = pack(mix(this.now.lit, [1, 1, 1], .35)), blue = pack(mix(this.now.sky[2], [1, 1, 1], .25));
    for (let i = 0; i < n; i++) {
      const a = rnd(i * 3 + 1), b = rnd(i * 3 + 2), z = rnd(i * 3 + 3);
      if (wx.snow) { const v = 9 + z * 13, x = mod(a * (W + 20) + Math.sin(t * (.5 + z) + i) * 4 - t * wx.wind * 7, W + 4) - 2, y = mod(b * (H + 6) + t * v, H + 6) - 3; z > .35 ? this.dot(x, y, white) : this.half(x, y, white); if (z > .82) { this.dot(x + 1, y, white); this.dot(x, y + 1, white); this.dot(x + 1, y + 1, white); } }
      else { const v = 210 + z * 110, x = mod(a * (W + 40) - t * v * .16, W + 40) - 20, y = mod(b * (H + 30) + t * v, H + 30) - 15, l = 3 + z * 4; for (let j = 0; j < l; j++) this.half(x - j * .16, y + j, blue); }
    }
    if (!wx.snow) for (let i = 0; i < W / 7; i++) { const k = (t * 1.7 + rnd(i)) % 1, x = rnd(i * 2 + Math.floor(t * 1.7 + rnd(i)) * 77) * W, y = shore + 3 + rnd(i * 5 + 1) * 24, r = k * 3; if (y < H && !this.land(x, y)) { this.half(x - r, y, white); this.half(x + r, y, white); } }
  }
  land() { return false; }
  /* fireflies over the grass on a summer night */
  flies(t, X, Y) { const c = pack([1, .95, .5]); for (let i = 0; i < 16; i++) { const k = Math.sin(t * (.7 + rnd(i) * .8) + i * 2.3); if (k < .15) continue; const x = mod(rnd(i + 40) * 420 - X * 1 + Math.sin(t * .31 + i) * 16, 420) * this.W / 420, y = 92 + rnd(i + 80) * 60 - Y + Math.sin(t * .47 + i * 3) * 7; this.dot(x, y, c); if (k > .7) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) this.half(x + a, y + b, c); } }
}
