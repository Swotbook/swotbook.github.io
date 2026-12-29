/* A password someone could guess in a few tries: one that's on the lists of leaked ones, a word or a name with a number on the end, a
   date, a run along the keyboard, the same thing over and over, or your email address. It's all worked out here, on your device: the
   list comes to you (js/data/weak.js) and your password doesn't go anywhere to be checked */
import { bring } from './util.js';

const RUNS = '01234567890 09876543210 qwertyuiopasdfghjklzxcvbnm abcdefghijklmnopqrstuvwxyz zyxwvutsrqponmlkjihgfedcba 1qaz2wsx3edc4rfv5tgb6yhn 1q2w3e4r5t6y7u8i9o0p q1w2e3r4t5y6u7i8o9p0 qazwsxedcrfvtgbyhnujm'.split(' ');
const LEET = {0:'o', 1:'i', 3:'e', 4:'a', 5:'s', 7:'t', '@':'a', $:'s', '!':'i'};
/* what's left without the numbers and signs: anywhere in it, at its ends, and once 0 is o and so on (p@55word) */
export const bases = p => { const bare = p.replace(/^[^a-z]+|[^a-z]+$/g, ''); return [p.replace(/[^a-z]/g, ''), bare, bare.replace(/[013457@$!]/g, c => LEET[c]), p.replace(/[013457@$!]/g, c => LEET[c]).replace(/[^a-z]+$/, '')]; };
/* the bits a word sets in the list, which is `size` bits long */
export function spots(s, n, size) {
  let a = 2166136261, b = 5381; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b, 33) ^ c; }
  a >>>= 0; b = (b | 1) >>> 0; return Array.from({length:n}, (_, i) => (a + i * b) % size);
}
export function plain(pw, mail = '') {
  const p = pw.toLowerCase(), letters = p.replace(/[^a-z]/g, ''), me = mail.toLowerCase().split('@')[0].replace(/[^a-z]/g, '');
  return new Set(p).size < 5 || /^(.{1,12})\1+$/.test(p) || RUNS.some(r => r.includes(p)) || (!letters && p.length < 14) || (me.length > 3 && letters.includes(me) && p.length < me.length + 7);
}
let list = null, bits = '';
/* fetches the list, so it's ready by the time you've thought of one */
export const start = () => list ||= bring('weak').then(m => { bits = atob(m.BITS); return m.K; }).catch(e => { list = null; throw e; });
export async function guessable(pw, mail) {
  if (plain(pw, mail)) return true;
  const k = await start(), p = pw.toLowerCase();
  return [p, ...(p.length < 14 ? bases(p) : [])].some(w => w.length > 3 && spots(w, k, bits.length * 8).every(i => bits.charCodeAt(i >> 3) >> (i & 7) & 1));
}
