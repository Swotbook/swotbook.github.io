/* Opens the bigger tools. Each is only downloaded the first time you open it, with its own styles, so they don't slow the page down for
   anyone who hasn't asked for them. */
import { notice } from '../xp.js';
import { kind } from '../maths.js';

const styles = {};
/* a tool's own stylesheet, once */
const dress = name => styles[name] ||= new Promise((ok, no) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `css/${name}.css`; l.onload = ok; l.onerror = () => { l.remove(); delete styles[name]; no(new Error('styles')); }; document.head.append(l); });
async function bringOut(name, file) { try { const [m] = await Promise.all([file(), dress(name)]); return m; } catch (e) { notice('That didn’t download. Check your internet and try again.'); return null; } }

/* the link beside Formulae on a question, in the subjects that have sums to do */
export const calcLink = k => k === 'bi' || kind(k) ? '<button type="button" class="lk" data-calc>Calculator</button>' : '';
export const openCalculator = async () => (await bringOut('calculator', () => import('./calculator.js')))?.openCalculator();

export function initOpeners() {
  document.addEventListener('click', e => { if (e.target.closest('[data-calc]')) openCalculator(); });
  document.addEventListener('mousedown', e => { if (e.target.closest('[data-calc]')) e.preventDefault(); });      // the cursor stays in your answer
}
