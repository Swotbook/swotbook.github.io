/* Draws the logo and the app icons: Ember the fox, in the same squares as in the app (js/pet/), under an evening sky.
   node tools/world/icons.mjs [folder]   (the folder to write them to: img by default) */
import { writeFileSync } from 'fs'; import { join } from 'path'; import { fileURLToPath } from 'url';
import { figure, palette, SIZE, MID, GROUND, tall } from '../../js/pet/draw.js'; import { png } from './png.mjs';
const to = process.argv[2] || join(fileURLToPath(import.meta.url), '../../../img'), hex = v => '#' + [v & 255, v >> 8 & 255, v >> 16 & 255].map(x => x.toString(16).padStart(2, '0')).join('');
const P = palette([40, 164, 98]), F = figure({kind:'fox', age:3, pose:'up', tail:2}), top = GROUND - tall('fox', 3);      // its green scarf, whatever accent you've picked
const SKY = ['#1b2050', '#232a63', '#2d3879', '#3a4b92', '#4b63ab'], STARS = [[2, 5], [28, 3], [25, 9], [6, 2], [30, 13], [1, 14], [16, 2]], HILL = '#27316f', HILL2 = '#1f2759';
/* n squares across; the fox's head starts `up` squares from the top; `notch`: see-through stepped corners */
function icon(n, up, notch) {
  const g = Array.from({length:n}, (_, y) => Array.from({length:n}, (_, x) => { const k = y / n * 4.2, a = Math.floor(k), f = k - a, d = [[0, 2], [3, 1]][y & 1][x & 1] / 4 + .125; return SKY[Math.min(4, a + (f > .5 + d / 2 ? 1 : 0))]; }));
  const o = (n - 32) >> 1; for (const [x, y] of STARS) if (g[y + o]) g[y + o][x + o] = '#dfe6ff';
  for (let x = 0; x < n; x++) { const a = n * .74 + Math.round(Math.sin(x * .42 + 1) * 1.6 + Math.sin(x * .17) * 1.4), b = n * .84 + Math.round(Math.sin(x * .3 + 2.4) * 1.5); for (let y = 0; y < n; y++) if (y >= b) g[y][x] = HILL2; else if (y >= a) g[y][x] = HILL; }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const c = F[(top + y - up) * SIZE + MID - n / 2 + x]; if (c) g[y][x] = hex(P[c]); }
  if (notch) [3, 2, 1].forEach((w, y) => { for (let x = 0; x < w; x++) g[y][x] = g[y][n - 1 - x] = g[n - 1 - y][x] = g[n - 1 - y][n - 1 - x] = null; }); return g;
}
const save = (f, d) => { writeFileSync(join(to, f), d); console.log(f, d.length, 'bytes'); };
save('logo.png', png(icon(32, 6, true), 6)); save('icon-192.png', png(icon(32, 6, true), 6)); save('icon-512.png', png(icon(32, 6, true), 16));
save('apple-touch-icon.png', png(icon(36, 8, false), 5)); save('icon-maskable.png', png(icon(40, 11, false), 16));      // the phone rounds these off itself
