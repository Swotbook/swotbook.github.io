/* Your valley as you've made it: what your level has built at home, and the animals that have moved in, each after so many days of
   revising. Both are worked out from your saved revision, so there's nothing extra to save. Names and levels are in list.js. */
import { BUILT, WILD } from './list.js';

const made = L => L.map(([at, name, pic]) => ({at, name, pic}));
export const HOME = made(BUILT), ANIMALS = made(WILD);
/* the days you've earned any XP on, from summary().m */
export const daysOf = m => Object.values(m).filter(x => x > 0).length;
const many = n => /s$/.test(n);
/* 'a log cabin', 'an owl', 'flower beds' */
export const named = n => (many(n) ? '' : /^[AEIOU]/.test(n) ? 'an ' : 'a ') + n.toLowerCase();
export const nextBuild = lv => HOME.find(h => h.at > lv);
export const nextAnimal = days => ANIMALS.find(a => a.at > days);
/* what's new between two levels, and between two numbers of days */
export const builtSince = (was, lv) => HOME.filter(h => h.at > was && h.at <= lv);
export const movedIn = (was, days) => ANIMALS.filter(a => a.at > was && a.at <= days);
/* 'An owl has moved into your valley.' */
export const arrived = a => { const n = named(a.name); return `${n[0].toUpperCase() + n.slice(1)} ${many(a.name) ? 'have' : 'has'} moved into your valley.`; };
