/* A message at the top of the page that stays until you've dealt with it. It's for things that matter, like progress that isn't being
   saved, where one that went away by itself could be missed. One shows at a time, the most important first. */
import { $ } from './util.js';
const ORDER = ['save', 'files', 'came', 'apart', 'moved', 'lost', 'keep'], on = new Map();
const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="px" d="M4 4h4v2h-4zM16 4h4v2h-4zM6 6h4v2h-4zM14 6h4v2h-4zM8 8h8v2h-8zM10 10h4v4h-4zM8 14h8v2h-8zM6 16h4v2h-4zM14 16h4v2h-4zM4 18h4v2h-4zM16 18h4v2h-4z"/></svg>';
/* id: what it's about (ORDER) · html: what it says · acts: its buttons, [label, what it does]. Any of them closes it, and so does the
   cross: shut() is called when the cross is pressed */
export function bar(id, html, acts = [], shut) { on.set(id, {html, acts, shut}); draw(); }
export function unbar(id) { if (on.delete(id)) draw(); }
function draw() {
  const b = $('bar'), id = ORDER.find(x => on.has(x)), m = on.get(id); b.hidden = !m; if (!m) { b.innerHTML = ''; return; }
  b.innerHTML = `<p>${m.html}</p>${m.acts.length ? `<div class="row">${m.acts.map(([l], i) => `<button type="button" class="${i ? 'ghost' : ''}" data-bar="${i}">${l}</button>`).join('')}</div>` : ''}<button type="button" class="hicon" data-bar="x" aria-label="Close">${X}</button>`;
  b.onclick = e => { const x = e.target.closest('[data-bar]')?.dataset.bar; if (x === undefined) return; unbar(id); x === 'x' ? m.shut?.() : m.acts[+x][1]?.(); };
}
