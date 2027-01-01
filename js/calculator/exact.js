/* Numbers kept exactly, the way a calculator with a textbook display keeps them: fractions, roots and multiples of π, added together.
   Each is a list of parts [p, q, n, k], meaning (p ÷ q) × √n × π to the k. p and q are whole numbers of any size (BigInt), in their
   lowest terms with q above nought, and n has no square in it. The list for nought is empty. Anything that can't be written like
   this is null, and then only the decimal is kept (js/calculator/work.js). */

const abs = a => a < 0n ? -a : a;
export const gcd = (a, b) => { a = abs(a); b = abs(b); while (b) [a, b] = [b, a % b]; return a; };
const BIG = 10n ** 110n, ROOT = 10n ** 12n;      // past these it isn't worth keeping exactly
const huge = (...L) => L.some(a => a > BIG || a < -BIG);

/* in order: no π first, then whole parts before roots, and the bigger root first, as calculators write them */
const order = (a, b) => a[3] - b[3] || (a[2] === 1n ? b[2] === 1n ? 0 : -1 : b[2] === 1n ? 1 : a[2] > b[2] ? -1 : a[2] < b[2] ? 1 : 0);
/* puts like parts together and tidies each */
function gather(L) {
  const M = new Map();
  for (const [p, q, n, k] of L) { const id = n + '|' + k, o = M.get(id); M.set(id, o ? [o[0] * q + p * o[1], o[1] * q, n, k] : [p, q, n, k]); }
  const out = []; for (let [p, q, n, k] of M.values()) { if (!p) continue; if (q < 0n) { p = -p; q = -q; } const g = gcd(p, q); p /= g; q /= g; if (huge(p, q)) return null; out.push([p, q, n, k]); }
  return out.length > 6 ? null : out.sort(order);
}
export const frac = (p, q = 1n) => gather([[BigInt(p), BigInt(q), 1n, 0]]);
export const ZERO = [], ONE = frac(1), PI = [[1n, 1n, 1n, 1]];
/* "12.50" or "0.003" or ".5": what's typed is exactly what's meant */
export function typed(s) { const m = /^(\d*)\.?(\d*)$/.exec(s); if (!m || !(m[1] + m[2])) return null; return frac(BigInt(m[1] + m[2] || '0'), 10n ** BigInt(m[2].length)); }

export const isZero = a => !a.length;
/* is it a plain fraction? Then [p, q] */
export const ratio = a => !a ? null : !a.length ? [0n, 1n] : a.length === 1 && a[0][2] === 1n && a[0][3] === 0 ? [a[0][0], a[0][1]] : null;
export const whole = a => { const r = ratio(a); return r && r[1] === 1n ? r[0] : null; };

export const add = (a, b) => a && b ? gather([...a, ...b]) : null;
export const neg = a => a && a.map(([p, q, n, k]) => [-p, q, n, k]);
export const sub = (a, b) => add(a, neg(b));
export function mul(a, b) {
  if (!a || !b) return null; const L = [];
  for (const [p, q, n, k] of a) for (const [r, s, m, j] of b) { const g = gcd(n, m); L.push([p * r * g, q * s, (n / g) * (m / g), k + j]); }
  return gather(L);
}
/* one over it. A part by itself turns over; two are multiplied top and bottom by what clears the root, 1/(1 + √2) = √2 − 1 */
export function inv(a) {
  if (!a || !a.length) return null;
  if (a.length === 1) { const [p, q, n, k] = a[0]; return gather([[q, p * n, n, -k]]); }
  if (a.length === 2 && a[0][3] === 0 && a[1][3] === 0) { const other = [a[0], [-a[1][0], ...a[1].slice(1)]], low = mul(a, other); return low?.length === 1 ? mul(other, inv(low)) : null; }
  return null;
}
export const div = (a, b) => a && b ? mul(a, inv(b)) : null;
/* to a whole power */
export function power(a, n) {
  if (!a) return null; if (n < 0) return power(inv(a), -n); let r = ONE, b = a; if (n > 400 || a.length > 1 && n > 12) return null;
  for (let e = n; e; e >>= 1) { if (e & 1) r = mul(r, b); if (e > 1) b = mul(b, b); if (!r || !b) return null; } return r;
}
/* takes the squares out of a whole number: 72 = 6² × 2 */
function squares(big) { let n = Number(big), out = 1, rest = 1; for (let d = 2; d * d <= n; d += d === 2 ? 1 : 2) { let c = 0; while (n % d === 0) { n /= d; c++; } if (c) { out *= d ** (c >> 1); if (c & 1) rest *= d; } } return [BigInt(out), BigInt(rest * n)]; }
/* the nth root of a whole number, if it's whole */
export function wholeRoot(a, n) { if (a < 0n) { if (n % 2 === 0) return null; const r = wholeRoot(-a, n); return r === null ? null : -r; } if (a < 2n) return a; let x = BigInt(Math.round(Number(a) ** (1 / n))) || 1n; if (!Number.isFinite(Number(a))) return null; for (let i = 0; i < 60; i++) { const y = ((BigInt(n) - 1n) * x + a / x ** BigInt(n - 1)) / BigInt(n); if (y === x) break; x = y; } for (const c of [x - 1n, x, x + 1n]) if (c > 0n && c ** BigInt(n) === a) return c; return null; }
/* the square root of a fraction: √(3/8) = √6/4 */
export function sqrt(a) { const r = ratio(a); if (!r || r[0] < 0n) return null; if (!r[0]) return ZERO; const n = r[0] * r[1]; if (n > ROOT) { const w = wholeRoot(r[0], 2), d = wholeRoot(r[1], 2); return w !== null && d !== null ? frac(w, d) : null; } const s = squares(n); return gather([[s[0], r[1], s[1], 0]]); }
export function root(a, n) { if (n === 2) return sqrt(a); const r = ratio(a); if (!r) return null; const p = wholeRoot(r[0], n), q = wholeRoot(r[1], n); return p !== null && q !== null ? frac(p, q) : null; }

/* p ÷ q as a decimal number, whatever size they are */
export function over(p, q) { const s = p < 0n ? -1 : 1; p = abs(p); if (p < 9007199254740992n && q < 9007199254740992n) return s * Number(p) / Number(q); const up = BigInt(Math.max(0, 70 - (p.toString(2).length - q.toString(2).length))); return s * Number((p << up) / q) / 2 ** Number(up); }
/* the whole square root of a big whole number, rounded down */
function low(n) { if (n < 2n) return n; let x = 1n << BigInt((n.toString(2).length + 1) >> 1); for (;;) { const y = (x + n / x) >> 1n; if (y >= x) return x; x = y; } }
/* the same again to 50 more figures, for when parts nearly cancel: 362 − 209√3 */
const S = 10n ** 50n, PI50 = 314159265358979323846264338327950288419716939937510n;
const finely = a => over(a.reduce((t, [p, q, n, k]) => { let x = p * low(n * S * S) / q; for (; k > 0; k--) x = x * PI50 / S; for (; k < 0; k++) x = x * S / PI50; return t + x; }, 0n), S);
/* an exact number as a decimal */
export const number = a => { let t = 0, big = 0; for (const [p, q, n, k] of a) { const x = over(p, q) * (n === 1n ? 1 : Math.sqrt(Number(n))) * Math.PI ** k; t += x; big = Math.max(big, Math.abs(x)); } return a.length > 1 && Math.abs(t) < big * 1e-2 ? finely(a) : t; };
export const same = (a, b) => { const d = sub(a, b); return !!d && isZero(d); };
/* the fraction a decimal is so close to that it must be meant, if its bottom is small enough: 0.333333333333333 → 1/3 */
export function near(v, most = 9999, off = 2e-14) {
  if (!Number.isFinite(v) || Math.abs(v) > 1e9) return null; let x = Math.abs(v), a = Math.floor(x), [p0, q0, p1, q1] = [1, 0, a, 1];
  for (let i = 0; i < 24; i++) { if (Math.abs(Math.abs(v) - p1 / q1) <= off * Math.max(1e-3, Math.abs(v))) return frac(Math.sign(v) * p1, q1); const f = x - a; if (f < 1e-15) return null; x = 1 / f; a = Math.floor(x); [p0, q0, p1, q1] = [p1, q1, a * p1 + p0, a * q1 + q0]; if (q1 > most) return null; }
  return null;
}
