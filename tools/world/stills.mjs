/* Draws the still pictures of the valley, with the app's own code: behind the pages that don't run the app (privacy, 404, revise/, supabase/)
   by day and by night, the grass that carries on under them, and the picture for the preview of a link.
   node tools/world/stills.mjs [folder]   (the folder to write them to: img by default) */
import { writeFileSync } from 'fs'; import { join } from 'path'; import { fileURLToPath } from 'url';
import { Scene, open, LIGHTS, seasonAt } from '../../js/world/paint.js'; import { figure, palette, SIZE, MID, GROUND } from '../../js/pet/draw.js'; import valley from '../../js/world/valley.js'; import { png } from './png.mjs';
const to = process.argv[2] || join(fileURLToPath(import.meta.url), '../../../img'), world = await open(Uint8Array.from(atob(valley), c => c.charCodeAt(0))), JUNE = new Date('2026-06-20T13:00:00Z'), P = palette([40, 164, 98]);

/* one still: W by H squares, with its left edge at cx and its top at cy, and the companions in it: [figure, x, where its feet are] */
function still(W, H, light, cx, cy, who = [], {lv = 25, days = 100, t = 22, orb} = {}) {
  const s = new Scene(world), night = light === 'night'; s.wind.fill(0); s.size(W, H); s.home(lv, 12, days); s.orb = orb || {x:night ? .6 : .3, y:night ? 20 : 14, r:night ? 6 : 5, moon:night};
  s.light(LIGHTS[light], seasonAt(JUNE), {cloud:.3, wet:0, wind:.5}); s.draw(t, cx, cy); const T = s.tint || [255, 255, 255];
  for (const [o, x, foot] of who) { const F = figure(o); for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) { const k = F[j * SIZE + i], X = x - MID + i, Y = foot - GROUND + j; if (k && k < 255 && X >= 0 && Y >= 0 && X < W && Y < H) s.px[Y * W + X] = P[k]; } }
  return Array.from({length:H}, (_, y) => Array.from(s.px.subarray(y * W, (y + 1) * W)));
}
/* as few colours as asked for: the ones there's most of, and everything else goes to the nearest of them */
function few(g, n) {
  const many = new Map(); for (const r of g) for (const c of r) many.set(c, (many.get(c) || 0) + 1); const L = [...many].sort((a, b) => b[1] - a[1]).map(x => x[0]), rgb = c => [c & 255, c >> 8 & 255, c >> 16 & 255], far = (a, b) => 3 * (a[0] - b[0]) ** 2 + 6 * (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  const keep = []; for (const apart of [420, 60, 0]) for (const c of L) if (keep.length < n && !keep.includes(c) && keep.every(k => far(rgb(k), rgb(c)) > apart)) keep.push(c);
  const hex = c => '#' + rgb(c).map(x => x.toString(16).padStart(2, '0')).join(''), as = new Map(L.map(c => { const a = rgb(c); let b = keep[0], d = Infinity; for (const k of keep) { const e = far(a, rgb(k)); if (e < d) { d = e; b = k; } } return [c, hex(b)]; })); return g.map(r => r.map(c => as.get(c)));
}
const save = (f, d) => { writeFileSync(join(to, f), d); console.log(f, d.length, 'bytes'); };
export const EDGE = 225;      // below this the grass only repeats, 256 squares by 128
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const [light, end] of [['day', ''], ['night', '-night']]) {
  const all = still(1280, EDGE + 128, light, 0, 0); save(`valley${end}.png`, png(few(all.slice(0, EDGE), 128))); save(`grass${end}.png`, png(few(all.slice(EDGE).map(r => r.slice(0, 256)), 32)));
}
export { still, few };
