/* The sums behind the calculator's other modes: statistics, distributions, equations and tables. Everything here is plain numbers in
   and out, so it can be checked on its own (tools/test/calculator.mjs). */
import * as X from './exact.js'; import { Oops, exact, dec } from './work.js';

const no = say => { throw new Oops('Math ERROR', say); };
const total = L => { let t = 0, c = 0; for (const v of L) { const y = v - c, u = t + y; c = u - t - y; t = u; } return t; };      // adding up without losing the small parts

/* ---------- statistics: one variable ---------- */
/* L: [[x, how many]]. The quartiles are the ones these calculators use: the middle of each half, leaving the middle number out */
export function oneVar(L) {
  L = L.filter(([x, f]) => Number.isFinite(x) && f > 0).sort((a, b) => a[0] - b[0]); const n = total(L.map(a => a[1])); if (!n) no('Put some numbers in first.');
  const sx = total(L.map(([x, f]) => x * f)), sxx = total(L.map(([x, f]) => x * x * f)), m = sx / n, S = total(L.map(([x, f]) => f * (x - m) ** 2)), whole = L.every(a => Number.isInteger(a[1]));
  const at = k => { let c = 0; for (const [x, f] of L) { c += f; if (k <= c) return x; } return L.at(-1)[0]; }, mid = (from, count) => count % 2 ? at(from + (count + 1) / 2) : (at(from + count / 2) + at(from + count / 2 + 1)) / 2;
  const half = Math.floor(n / 2), q = whole ? n === 1 ? [L[0][0], L[0][0], L[0][0]] : [mid(0, half), mid(0, n), mid(n - half, half)] : null;
  return {n, mean:m, sx, sxx, var:S / n, sd:Math.sqrt(S / n), svar:n > 1 ? S / (n - 1) : null, s:n > 1 ? Math.sqrt(S / (n - 1)) : null, min:L[0][0], q1:q?.[0], med:q?.[1], q3:q?.[2], max:L.at(-1)[0]};
}
/* ---------- statistics: two variables ---------- */
export const FITS = {line:'y = a + bx', expo:'y = ab^x', power:'y = ax^b', quad:'y = a + bx + cx²'};
/* L: [[x, y, how many]] */
export function twoVar(L) {
  L = L.filter(([x, y, f = 1]) => Number.isFinite(x) && Number.isFinite(y) && f > 0).map(([x, y, f = 1]) => [x, y, f]); const n = total(L.map(a => a[2])); if (!n) no('Put some pairs of numbers in first.');
  const sum = f => total(L.map(a => f(a[0], a[1]) * a[2])), sx = sum(x => x), sy = sum((x, y) => y), mx = sx / n, my = sy / n, Sxx = sum(x => (x - mx) ** 2), Syy = sum((x, y) => (y - my) ** 2), Sxy = sum((x, y) => (x - mx) * (y - my));
  return {n, mx, my, sx, sy, sxx:sum(x => x * x), syy:sum((x, y) => y * y), sxy:sum((x, y) => x * y), sdx:Math.sqrt(Sxx / n), sdy:Math.sqrt(Syy / n), ssx:n > 1 ? Math.sqrt(Sxx / (n - 1)) : null, ssy:n > 1 ? Math.sqrt(Syy / (n - 1)) : null, Sxx, Syy, Sxy, minx:Math.min(...L.map(a => a[0])), maxx:Math.max(...L.map(a => a[0])), miny:Math.min(...L.map(a => a[1])), maxy:Math.max(...L.map(a => a[1]))};
}
/* the line or curve of best fit: {a, b, c, r, y(x), x(y)} */
export function fit(L, kind = 'line') {
  L = L.filter(([x, y, f = 1]) => Number.isFinite(x) && Number.isFinite(y) && f > 0).map(([x, y, f = 1]) => [x, y, f]);
  if (kind === 'quad') {
    const n = total(L.map(a => a[2])), mx = total(L.map(a => a[0] * a[2])) / n, s = k => total(L.map(a => (a[0] - mx) ** k * a[2])), t = k => total(L.map(a => (a[0] - mx) ** k * a[1] * a[2])); if (new Set(L.map(a => a[0])).size < 3) no('It needs at least three different x values for that.');
    const [A, B, C] = linear([[n, s(1), s(2), t(0)], [s(1), s(2), s(3), t(1)], [s(2), s(3), s(4), t(2)]].map(r => r.map(num))).v.map(a => a.v), c = C, b = B - 2 * C * mx, a = A - B * mx + C * mx * mx; return {a, b, c, y:x => a + b * x + c * x * x};
  }
  const lx = kind === 'power', ly = kind !== 'line'; if (lx && L.some(a => a[0] <= 0) || ly && L.some(a => a[1] <= 0)) no(lx ? 'Every x and y has to be above 0 for that curve.' : 'Every y has to be above 0 for that curve.');
  const T = twoVar(L.map(([x, y, f]) => [lx ? Math.log(x) : x, ly ? Math.log(y) : y, f])); if (!(T.Sxx > 0)) no('It needs at least two different x values.');
  const b = T.Sxy / T.Sxx, a = T.my - b * T.mx, r = T.Syy > 0 ? Math.max(-1, Math.min(1, T.Sxy / Math.sqrt(T.Sxx * T.Syy))) : null;
  if (kind === 'line') return {a, b, r, y:x => a + b * x, x:y => (y - a) / b};
  const A = Math.exp(a); return kind === 'expo' ? {a:A, b:Math.exp(b), r, y:x => A * Math.exp(b * x), x:y => Math.log(y / A) / b} : {a:A, b, r, y:x => A * x ** b, x:y => (y / A) ** (1 / b)};
}

/* ---------- distributions ---------- */
/* ln Γ, for factorials too big to multiply out */
const G = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7], HALF = Math.log(2 * Math.PI) / 2, LF = [0];
export function lnFact(n) { if (n < LF.length) return LF[n]; if (n <= 2000) { for (let i = LF.length; i <= n; i++) LF[i] = LF[i - 1] + Math.log(i); return LF[n]; } const x = n + 1; return (x - .5) * Math.log(x) - x + HALF + 1 / (12 * x) - 1 / (360 * x ** 3) + 1 / (1260 * x ** 5); }
/* the area under the normal curve to the right of z, to nearly 16 figures: by adding up a series in the middle, and as a fraction inside a fraction in the tail */
function tail(z) {
  if (z < 0) return 1 - tail(-z); const p = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI); if (z < 2.5) { let t = z, s = z; for (let k = 1; k < 200 && t > 1e-18 * s; k++) { t *= z * z / (2 * k + 1); s += t; } return .5 - p * s; }
  let f = 0; for (let k = 120; k > 0; k--) f = k / (z + f); return p / (z + f);
}
const big = 1e99;
/* P(a < X < b). Each end as far from the middle as it can be worked out without losing figures */
export function normalCD(a, b, m, s) { if (!(s > 0)) no('σ has to be above 0.'); if (a > b) return -normalCD(b, a, m, s); const z = a <= -big ? -Infinity : (a - m) / s, w = b >= big ? Infinity : (b - m) / s; return z > 0 ? tail(z) - tail(w) : w < 0 ? tail(-w) - tail(-z) : 1 - tail(w) - tail(-z); }
export const normalPD = (x, m, s) => { if (!(s > 0)) no('σ has to be above 0.'); return Math.exp(-(((x - m) / s) ** 2) / 2) / (s * Math.sqrt(2 * Math.PI)); };
/* the x with this much area to its left */
export function normalInv(p, m, s) {
  if (!(s > 0)) no('σ has to be above 0.'); if (!(p > 0 && p < 1)) no('The area has to be between 0 and 1.'); if (p === .5) return m;
  const low = Math.min(p, 1 - p); let z = Math.sqrt(-2 * Math.log(low)); z -= (2.515517 + .802853 * z + .010328 * z * z) / (1 + 1.432788 * z + .189269 * z * z + .001308 * z ** 3);
  for (let i = 0; i < 8; i++) { const e = (tail(z) - low) / (Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI)), d = e / (1 - z * e / 2); z += d; if (Math.abs(d) < 1e-16 * z) break; } return m + s * (p < .5 ? -z : z);
}
const whole = (x, what) => { if (!Number.isInteger(x) || x < 0) no(`${what} has to be a whole number, 0 or more.`); };
function binCheck(n, p) { whole(n, 'N'); if (!(p >= 0 && p <= 1)) no('p has to be between 0 and 1.'); if (n > 1e6) no('N is too big.'); }
export function binomPD(x, n, p) { binCheck(n, p); whole(x, 'x'); if (x > n) return 0; if (p === 0) return x ? 0 : 1; if (p === 1) return x === n ? 1 : 0; if (n <= 60) { let c = 1; for (let i = 1; i <= Math.min(x, n - x); i++) c = c * (n - i + 1) / i; return Math.round(c) * p ** x * (1 - p) ** (n - x); } return Math.exp(lnFact(n) - lnFact(x) - lnFact(n - x) + x * Math.log(p) + (n - x) * Math.log1p(-p)); }
/* adds up P(X = a) to P(X = b), from the middle outwards and no further than makes a difference */
function between(f, a, b, middle) { const L = [], go = (i, step) => { for (let t = 0; i >= a && i <= b; i += step) { const q = f(i); L.push(q); t += q; if (q < t * 1e-19 && (i - middle) * step > 0) break; } }, m = Math.min(b, Math.max(a, Math.round(middle))); go(m, 1); go(m - 1, -1); return Math.min(1, total(L.sort((x, y) => x - y))); }
const ends = (a, b) => { if (!Number.isInteger(a) || b < big && !Number.isInteger(b)) no('Lower and upper have to be whole numbers.'); };
/* P(a ≤ X ≤ b) */
export function binomCD(a, b, n, p) { binCheck(n, p); ends(a, b); a = Math.max(0, a); b = Math.min(n, b); return a > b ? 0 : between(i => binomPD(i, n, p), a, b, n * p); }
/* the smallest x with P(X ≤ x) at least this much */
export function binomInv(area, n, p) { binCheck(n, p); if (!(area >= 0 && area <= 1)) no('The area has to be between 0 and 1.'); let t = 0; for (let x = 0; x < n; x++) { t += binomPD(x, n, p); if (t >= area - 1e-13) return x; } return n; }
function poiCheck(m) { if (!(m > 0)) no('λ has to be above 0.'); if (m > 1e6) no('λ is too big.'); }
export function poissonPD(x, m) { poiCheck(m); whole(x, 'x'); return Math.exp(x * Math.log(m) - m - lnFact(x)); }
export function poissonCD(a, b, m) { poiCheck(m); ends(a, b); a = Math.max(0, a); return a > b ? 0 : between(i => poissonPD(i, m), a, b, m); }

/* ---------- equations ---------- */
/* a number that's exact if it can be: what was typed, or a decimal from somewhere else */
export const num = v => typeof v === 'number' ? (e => e ? {x:e, v} : {x:null, v})(Number.isInteger(v) && Math.abs(v) < 1e15 ? X.frac(v) : null) : v;
const make = (x, v) => x ? exact(x) : dec(v), plus = (a, b) => make(X.add(a.x, b.x), a.v + b.v), minus = (a, b) => make(X.sub(a.x, b.x), a.v - b.v), times = (a, b) => make(X.mul(a.x, b.x), a.v * b.v), by = (a, b) => make(X.div(a.x, b.x), a.v / b.v), neg = a => ({x:X.neg(a.x), v:-a.v || 0}), nought = a => a.x ? X.isZero(a.x) : a.v === 0;
/* simultaneous equations: each row is the numbers in front of x, y, z …, then what it equals. {v: [x, y, …]} or {none} or {many} */
export function linear(M) {
  M = M.map(r => r.map(num)); const n = M.length, most = Math.max(...M.flat().map(a => Math.abs(a.v)), 1e-300), tiny = a => nought(a) || !a.x && Math.abs(a.v) < most * 1e-12;
  for (let c = 0, r = 0; c < n; c++) {
    let p = -1; for (let i = r; i < n; i++) if (!tiny(M[i][c]) && (p < 0 || Math.abs(M[i][c].v) > Math.abs(M[p][c].v))) p = i;
    if (p < 0) continue; [M[r], M[p]] = [M[p], M[r]]; for (let i = 0; i < n; i++) if (i !== r && !tiny(M[i][c])) { const k = by(M[i][c], M[r][c]); M[i] = M[i].map((a, j) => j === c ? num(0) : minus(a, times(k, M[r][j]))); } r++;
  }
  const empty = M.filter(r => r.slice(0, n).every(tiny)); if (empty.length) return empty.some(r => !tiny(r[n])) ? {none:true} : {many:true};
  return {v:M.map((_, c) => { const r = M.find(r => !tiny(r[c])); return by(r[n], r[c]); })};
}

/* roots of a polynomial, biggest power first: [1, −3, 2] is x² − 3x + 2. Each is {x, v} for a real one, or {re, im} */
export function poly(L) {
  const c = L.map(num); if (nought(c[0])) no('The number in front of the highest power can’t be 0.');
  const g = c.length - 1; if (g === 1) return [neg(by(c[1], c[0]))]; if (g === 2) return quadratic(c);
  /* take out the whole-number and fraction roots first, so what's left can often be done exactly */
  const q = clear(c); if (q) { const r = nice(q); if (r) { const rest = divide(c, r); return tidy([r, ...poly(rest)]); } if (g === 4) { const two = pairs(q); if (two) return tidy(two.flatMap(quadratic)); } }
  return tidy(numbers(c.map(a => a.v)));
}
/* whole numbers in front, if they're all fractions */
function clear(c) { const F = c.map(a => a.x && X.ratio(a.x)); if (F.some(f => !f)) return null; const low = F.reduce((t, [, q]) => t * q / X.gcd(t, q), 1n), W = F.map(([p, q]) => p * (low / q)), g = W.reduce((a, b) => X.gcd(a, b), 0n) || 1n; return W.map(w => w / g); }
const value = (W, p, q) => { const n = W.length - 1; return W.reduce((t, w, i) => t + w * p ** BigInt(n - i) * q ** BigInt(i), 0n); };
function nice(W) {
  if (W.at(-1) === 0n) return num(0); const rough = numbers(W.map(Number)).filter(r => r.v !== undefined), top = W[0] < 0n ? -W[0] : W[0]; if (top > 1000000n) return null;
  for (const r of rough) for (let q = 1n; q <= top && q <= 5000n; q++) { if (top % q) continue; const p = BigInt(Math.round(r.v * Number(q))); if (value(W, p, q) === 0n) return exact(X.frac(p, q)); } return null;
}
/* divides out x − r */
function divide(c, r) { const out = [c[0]]; for (let i = 1; i < c.length - 1; i++) out.push(plus(c[i], times(out[i - 1], r))); return out; }
/* a quartic that's really a quadratic in x²: x⁴ − 5x² + 6 */
function pairs(W) { if (W[1] !== 0n || W[3] !== 0n) return null; const r = quadratic([W[0], W[2], W[4]].map(w => exact(X.frac(w)))); if (r.some(a => a.im || !a.x || !X.ratio(a.x))) return null; return r.map(a => [num(1), num(0), neg(a)]); }
function quadratic([a, b, c]) {
  const d = minus(times(b, b), times(num(4), times(a, c))), two = times(num(2), a), mid = by(neg(b), two); if (nought(d) || !d.x && Math.abs(d.v) < 1e-13 * b.v * b.v) return [mid, mid];
  const s = (size => { const x = size.x && X.sqrt(size.x); return x ? exact(x) : dec(Math.sqrt(size.v)); })({x:d.v < 0 ? X.neg(d.x) : d.x, v:Math.abs(d.v)}), off = by(s, two), up = off.v < 0 ? neg(off) : off;
  if (d.v < 0) return [{re:mid, im:up}, {re:mid, im:neg(up)}];
  if (mid.x && up.x) return [plus(mid, up), minus(mid, up)]; const big = mid.v >= 0 ? mid.v + up.v : mid.v - up.v, small = c.v / a.v / big; return [dec(Math.max(big, small)), dec(Math.min(big, small))];
}
/* all the roots at once as decimals, closing in on them together, then each polished */
function numbers(c) {
  const n = c.length - 1, a = c.map(x => x / c[0]), size = 1 + Math.max(...a.slice(1).map(Math.abs)); let z = Array.from({length:n}, (_, i) => [size * .6 * Math.cos(2 * Math.PI * i / n + .4), size * .6 * Math.sin(2 * Math.PI * i / n + .4)]);
  const mul = ([a, b], [c, d]) => [a * c - b * d, a * d + b * c], div = ([a, b], [c, d]) => { const m = c * c + d * d; return [(a * c + b * d) / m, (b * c - a * d) / m]; }, at = x => a.reduce((t, k) => { const u = mul(t, x); return [u[0] + k, u[1]]; }, [0, 0]);
  for (let k = 0; k < 400; k++) { let move = 0; z = z.map((x, i) => { let low = [1, 0]; for (let j = 0; j < n; j++) if (j !== i) low = mul(low, [x[0] - z[j][0], x[1] - z[j][1]]); if (!low[0] && !low[1]) return [x[0] + 1e-9, x[1]]; const d = div(at(x), low); move = Math.max(move, Math.hypot(...d)); return [x[0] - d[0], x[1] - d[1]]; }); if (move < 1e-16 * size) break; }
  return z.map(([x, y]) => { if (Math.abs(y) < 1e-6 * Math.max(1, Math.abs(x))) { let t = x; for (let i = 0; i < 4; i++) { let f = 0, d = 0; for (const k of a) { d = d * t + f; f = f * t + k; } if (!d) break; const s = t - f / d; if (!Number.isFinite(s) || Math.abs(s - t) > 1e-3 * Math.max(1, Math.abs(t))) break; t = s; } return dec(Math.abs(t) < 1e-13 * size ? 0 : t); } return {re:dec(Math.abs(x) < 1e-13 * size ? 0 : x), im:dec(y)}; });
}
/* real ones first, biggest first, then pairs with an i */
const tidy = L => L.sort((a, b) => !!a.im - !!b.im || (a.im ? b.re.v - a.re.v || b.im.v - a.im.v : b.v - a.v)).map(a => a.im ? a : a);
/* where ax² + bx + c turns: {x, y, low: whether it's the lowest point} */
export function turning(L) { const [a, b, c] = L.map(num), x = neg(by(b, times(num(2), a))); return {x, y:minus(c, by(times(b, b), times(num(4), a))), low:a.v > 0}; }

/* ---------- tables ---------- */
/* the x values from start to end: up to 45 of them, as on the real ones */
export function steps(from, to, by) { if (!(by.v !== 0)) no('The step can’t be 0.'); const n = Math.floor((to.v - from.v) / by.v + 1e-9) + 1; if (!(n >= 1)) no('The end has to come after the start.'); if (n > 45) throw new Oops('Range ERROR', 'That’s more than 45 rows. Use a bigger step, or start and end closer together.'); return Array.from({length:n}, (_, i) => make(X.add(from.x, X.mul(by.x, X.frac(i))), from.v + by.v * i)); }
