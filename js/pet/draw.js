/* Puts a companion together from its drawings (js/pet/art.js): a body, a head, a face, arms, what it's wearing and holding, on a sheet of
   squares. figure() says which square is which colour and ink() paints them. Nothing here knows about time: js/pet.js decides what happens when. */
import { ANIMALS, COLOURS, EYES, MOUTHS, ARMS, SCARF, KNOT, BOW, SIDE_SCARF, HATS, BAND, LENS, READERS, CUP, BOOK, LEDGE, CANOPY, BITS, STAR } from './art.js';

export const SIZE = 80, GROUND = 64, MID = 38;      // the sheet: 80 squares each way, where its feet stand, and the middle of its body
const NAMES = '.' + Object.keys(COLOURS).join(''), {floor, round, max, min, abs, tan, PI} = Math, of = c => NAMES.indexOf(c), K = of('K'), SHADE = 255;
export const TONGUE = of('P');
/* a drawing as numbers, with some rows and columns left out for a smaller animal. Each is worked out once and kept */
const made = new Map();
function cut(rows, fur = '', R = [], C = []) {
  let by = made.get(rows); if (!by) made.set(rows, by = new Map()); const key = fur + R + '/' + C; let s = by.get(key); if (s) return s;
  const L = rows.filter((_, i) => !R.includes(i)).map(r => [...r].filter((_, i) => !C.includes(i))), w = L[0].length, h = L.length, d = new Uint8Array(w * h);
  L.forEach((r, y) => r.forEach((c, x) => { d[y * w + x] = max(0, of(c >= '1' && c <= '5' ? fur[c - 1] : c)); })); by.set(key, s = {w, h, d}); return s;
}
function put(to, s, x, y, flip) {
  for (let j = 0; j < s.h; j++) { const Y = y + j; if (Y < 0 || Y >= SIZE) continue; for (let i = 0; i < s.w; i++) { const c = s.d[j * s.w + (flip ? s.w - 1 - i : i)], X = x + i; if (c && X >= 0 && X < SIZE) to[Y * SIZE + X] = c; } }
}
const dot = (S, x, y, c) => { if (x >= 0 && y >= 0 && x < SIZE && y < SIZE) S[y * SIZE + x] = c; }, less = (v, L) => v - L.filter(q => q < v).length;

/* how much smaller than a grown-up each age is: rows and columns off the head, and columns off the body from the side (rows off the body are in art.js) */
const AGE = [{r:2, c:4, side:3}, {r:1, c:2, side:2}, {r:0, c:0, side:1}, {r:0, c:0, side:0}, {r:0, c:0, side:0}];
/* how tall it is, in squares */
export const tall = (kind, age) => { const A = ANIMALS[kind]; return A.head.length - AGE[age].r + A.up.length - A.less[age] - 3; };

/* o: kind, age 0 to 4, pose ('sit', 'up', 'hang', 'walk'), frame (of a walk), tail (0 to 2, or -1 for none), eyes, mouth, brow, low (ears down), dx dy (where the
   face looks: -2 to 2 across, -1 to 1 down), hx hy (the head, moved), squash (rows), left right (arms: a name from ARMS, or none), hold (an otter's stone), wear, book,
   chute (how far open, 0 to 1), blush, flip (facing left), turn (quarter turns), swing (degrees, from pivot squares above the ground), sway (degrees, from the ground) */
export function figure(o) {
  const A = ANIMALS[o.kind], a = AGE[o.age ?? 3], f = A.fur, big = o.kind === 'frog', S = new Uint8Array(SIZE * SIZE), low = o.low || HATS[o.wear] || o.wear === 'phones', hang = o.pose === 'hang', small = o.age < 3 ? A.less[o.age] : 0;
  const hr = A.headCut.rows.slice(0, a.r), hc = A.headCut.cols.slice(0, a.c), H = cut(low && A.low ? A.low : A.head, f, hr, hc); let X, Y, neck;      // the top left of the head, and the middle of the neck
  if (o.pose === 'walk') {
    const mid = (big ? [7, 8, 9] : [8, 9, 7]).slice(0, a.side), i = o.frame || 0, T = cut(A.side, f, [], mid), L = cut(A.legs[i % A.legs.length], f, [], mid), up = big ? 0 : i & 1, x = MID - (T.w >> 1) + 1, y = GROUND - L.h - T.h - up;
    if (A.sideTail) { const t = cut(A.sideTail[(o.tail || 0) % A.sideTail.length], f, [], o.age < 1 ? [4, 5] : []); put(S, t, x - t.w + 2, y); }
    if (up) put(S, {w:L.w, h:1, d:L.d.subarray(0, L.w)}, x, y + T.h); put(S, L, x, y + T.h + up); put(S, T, x, y);
    X = x + T.w - 11 + (hc.length >> 1); Y = y - H.h + 5 + (o.hy || 0); neck = [X + (H.w >> 1), y]; if (o.wear !== 'bow') put(S, cut(SIDE_SCARF), X + 2, y + 1);
  } else {
    const B = cut(hang || o.pose === 'up' || !A.sit ? A.up : A.sit, f, A.cut.slice(0, small + (o.squash || 0))), x = MID - (B.w >> 1), y = GROUND - B.h - (hang ? 3 : 0);
    if (A.tail && o.tail !== -1) { const t = cut(A.tail[(o.tail || 0) % 3], f, o.age < 1 ? [5, 6] : o.age < 2 ? [6] : [], o.age < 1 ? [5] : []); put(S, t, x + A.tailAt - 2, GROUND - t.h - (hang ? 1 : 0)); }
    put(S, B, x, y); if (hang) for (const s of [0, 1]) put(S, cut(A.feet, f), MID - 6 + s * 8 - (big ? 1 : 0), GROUND - 6 - (s === (o.kick || 0) ? 0 : 1), !!s);
    X = MID - (H.w >> 1) + (o.hx || 0); Y = y - H.h + 3 + (o.hy || 0); neck = [MID, y + 2];
  }
  if (o.chute) parachute(S, o.chute, X + (H.w >> 1), Y, H.h);
  /* what a frog wears on its head goes on first, behind its eyes; then the head, its face, its scarf, and what's in front */
  if (big) topper(S, o, A, X, Y, hr, hc, true); put(S, H, X, Y); face(S, o, A, X, Y, hr, hc, o.dx || 0, o.dy || 0, big);
  if (o.pose !== 'walk') {
    if (o.wear === 'bow') put(S, cut(BOW), MID - 6 + (o.hx || 0), neck[1] - 1);
    else { const k = cut(KNOT[(o.knot || 0) % 2]), n = max(0, min(k.h, GROUND - 1 - neck[1] - 3)); put(S, cut(SCARF), MID - 9, neck[1]); put(S, {w:k.w, h:n, d:k.d}, MID + 1, neck[1] + 3); if (o.age > 3) put(S, cut(STAR), MID - 3, neck[1]); }
  }
  const up5 = max(0, neck[1] + 12 - GROUND);      // a small one's arms are higher up
  if (o.book) put(S, cut(BOOK), MID - 11, GROUND - 11);
  for (const [n, s] of [[o.left, 0], [o.right, 1]]) if (ARMS[n]) { const [ax, ay, rows] = ARMS[n], r = cut(rows, f); put(S, r, s ? MID - ax - r.w : MID + ax, neck[1] + (n === 'hold' && o.book ? GROUND - 9 - neck[1] : ay > 3 ? ay - up5 : ay), !!s); }
  if (o.hold && A.stone && o.pose === 'up') put(S, cut(A.stone), MID - 4, neck[1] + 6 - up5);
  let out = S; if (o.flip) out = mirror(out); if (o.turn) out = spin(out, o.turn); if (o.swing) out = shear(out, o.swing, GROUND - (o.pivot || 0)); if (o.sway) out = shear(out, -o.sway, GROUND); return out;
}
/* opening, it gets wider; its strings come down to the shoulders */
function parachute(S, open, cx, Y, h) {
  const C = [], n = round((1 - min(1, open)) * 11), w = CANOPY[0].length; for (let i = 0; i < n; i++) C.push(4 + i, w - 5 - i); const c = cut(CANOPY, '', [], C), top = Y - 17 + round((1 - min(1, open)) * 6), half = c.w >> 1, ink = of('m');
  for (const s of [-1, 1]) for (const r of [half - 2, half - 9, 3]) if (r > 0) { const x0 = cx + s * r, y0 = top + 12, x1 = cx + s * 8, y1 = Y + h + 1, n2 = max(abs(x1 - x0), y1 - y0); for (let i = 0; i <= n2; i++) dot(S, round(x0 + (x1 - x0) * i / n2), round(y0 + (y1 - y0) * i / n2), ink); }
  put(S, c, cx - half, top);
}
function face(S, o, A, X, Y, hr, hc, dx, dy, big) {
  const at = (x, y) => [X + less(x, hc), Y + less(y, hr)], named = (n, L, pre) => L[pre + n[0].toUpperCase() + n.slice(1)], e = o.eyes || 'open', E = cut(big ? named(e, EYES, 'big') : EYES[e]), H = {shut:2, happy:1, sad:1, tight:1, wide:-1}[e] || 0, wide = E.w - (big ? 5 : 2);
  if (o.blush) for (const s of [0, 1]) { const [x, y] = at(A.blush[s], A.blush[2]); for (const q of [0, 1]) dot(S, x + q + dx, y + dy, of('P')); }
  if (A.nostrils) for (const s of [0, 1]) { const [x, y] = at(A.nostrils[0] + s * 3, A.nostrils[1]); dot(S, x + dx, y + dy, of('G')); }
  if (A.hair) for (const [hx, hy] of A.hair) { const [x, y] = at(hx, hy); dot(S, x, y, of('n')); }
  if (A.nose) { const [x, y] = at(...A.noseAt); put(S, cut(A.nose), x + dx, y + dy); }
  const m = o.mouth || 'rest', M = big ? cut(named(m, MOUTHS, 'wide'), '', [], [8, 9, 7, 10].slice(0, hc.length)) : cut(MOUTHS[m]), [mx, my] = at(...A.mouthAt); put(S, M, mx - (M.w >> 1) + dx, my + dy + (m === 'flat' && !big ? 1 : 0));
  for (const s of [0, 1]) { const [x, y] = at(A.eyes[s], A.eyeY); put(S, E, x + dx - (s ? floor((wide + 1) / 2) : floor((wide + (big ? 0 : 1)) / 2)), y + dy + H, e === 'tight' && !!s); }
  if (o.brow && !big) for (const s of [0, 1]) { const [x, y] = at(A.eyes[s], A.eyeY); for (let i = 0; i < 3; i++) dot(S, x + dx + i - (s ? 0 : 1), y + dy - 2, K); }
  if (o.wear === 'specs' && big) { const [x, y] = at(...A.noseAt); put(S, cut(READERS), x - 7 + dx, y + dy); }      // on the end of its nose: its eyes are above them
  else if (o.wear === 'specs') {
    const L = cut(LENS), [x0, y0] = at(A.eyes[0], A.eyeY), [x1] = at(A.eyes[1], 0); for (const x of [x0, x1]) put(S, L, x + dx - 2, y0 + dy - 2); for (let x = x0 + dx - 2 + L.w; x < x1 + dx - 2; x++) dot(S, x, y0 + dy, K);
  }
  if (!big) topper(S, o, A, X, Y, hr, hc);
  if (o.wear === 'phones') { const c = cut(CUP), y = Y + (big ? 3 : less(A.ear, hr)); put(S, c, X - 2, y); put(S, c, X + A.head[0].length - hc.length - 3, y, true); }
}
/* hats, and the band of the headphones */
function topper(S, o, A, X, Y, hr, hc, behind) {
  const hat = HATS[o.wear], cx = X + less(A.hat[0], hc), hy = Y + less(A.hat[1], hr); if (hat) { const h = cut(hat); put(S, h, cx - (h.w >> 1), hy - h.h + (behind ? -1 : 3)); }
  if (o.wear === 'phones') { const b = cut(BAND, '', [], [12, 13, 11, 14].slice(0, hc.length)); put(S, b, cx - (b.w >> 1), behind ? Y - 3 : hy - 2); }
}
const mirror = S => { const r = new Uint8Array(S.length); for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const q = 2 * MID - 1 - x; if (q >= 0 && q < SIZE) r[y * SIZE + x] = S[y * SIZE + q]; } return r; };
/* a quarter turn at a time, the way old games did a somersault */
function spin(S, n) { const r = new Uint8Array(S.length), cx = MID - .5, cy = GROUND - 15.5; for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { let u = x - cx, v = y - cy; for (let i = 0; i < n; i++) [u, v] = [v, -u]; const X = round(cx + u), Y = round(cy + v); if (X >= 0 && Y >= 0 && X < SIZE && Y < SIZE) r[y * SIZE + x] = S[Y * SIZE + X]; } return r; }
/* leaning or swinging: each row moves across a whole number of squares, more the further it is from the row that stays put */
function shear(S, deg, still) { const r = new Uint8Array(S.length), k = tan(max(-60, min(60, deg)) * PI / 180); for (let y = 0; y < SIZE; y++) { const d = round((y - still) * k); for (let x = 0; x < SIZE; x++) { const q = x - d; if (q >= 0 && q < SIZE) r[y * SIZE + x] = S[y * SIZE + q]; } } return r; }

/* the small things in the air round it */
export const bit = (S, k, x, y) => put(S, cut(BITS[k]), x, y);
/* its paws on the edge it's looking over, and how far up one is when it's tapping */
export const paws = (S, kind, x, y, tap, age) => { const s = AGE[age].c >> 1, P = cut(LEDGE, ANIMALS[kind].fur); put(S, P, x - 11 + s, y); put(S, P, x + 5 - s, y - tap); };
/* its shadow where it meets the ground, smaller as it goes up */
export const shadow = (S, half, up) => { const w = max(4, half - (up >> 1)); for (let x = -w; x < w; x++) { dot(S, MID + x, GROUND - 1, SHADE); if (abs(x + .5) < w - 2) dot(S, MID + x, GROUND, SHADE); } };

/* ---------- colours ---------- */
const rgb = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => a.map((x, i) => round(x + (b[i] - x) * k)), pack = (c, a = 255) => (a << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0;
/* with the scarf in your accent colour: [r, g, b] */
export function palette(accent) {
  const p = new Uint32Array(256); [...NAMES].forEach((n, i) => { if (i) p[i] = pack(rgb(COLOURS[n])); }); p[SHADE] = pack([24, 20, 56], 76); if (!accent) return p;
  p[of('S')] = pack(mix(accent, [255, 255, 255], .34)); p[of('s')] = pack(accent); p[of('z')] = pack(mix(accent, [22, 20, 52], .42)); return p;
}
export const ink = (S, p, out) => { for (let i = 0; i < S.length; i++) out[i] = p[S[i]]; return out; };
