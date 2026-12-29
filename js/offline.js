/* Keeps the site's files on the device, so it opens at once and works with no internet, and brings in new versions.
   sw.js does the work: this starts it, and tells it which subjects you take so that it keeps their cards and questions too. */
import { KEYS } from './course.js';
import { notice } from './xp.js';
import { afresh } from './same.js';

const NAMES = {ma:'maths', ph:'physics', ge:'geography', ch:'chemistry', bi:'biology', ps:'psychology'};
const can = () => 'serviceWorker' in navigator && !window.claude && (location.protocol === 'https:' || location.hostname === 'localhost');

export function keepSubjects() {
  if (!can()) return;
  const files = KEYS.filter(k => NAMES[k]).flatMap(k => ['cards', 'questions', 'wrong', 'practice'].map(x => `js/data/${x}-${NAMES[k]}.js`));
  if (files.length) navigator.serviceWorker.ready.then(r => r.active?.postMessage({keep:files})).catch(() => {});
}

/* When a new version has finished downloading: if you've only just opened the site it reloads straight into it, otherwise it
   offers to */
export function initOffline() {
  try { sessionStorage.removeItem('swotbook-again'); } catch (e) {}   // it has all loaded (js/look-boot.js)
  if (!can()) return;
  const sw = navigator.serviceWorker, had = !!sw.controller;
  let touched = false, done = false, checked = Date.now();
  for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchmove']) addEventListener(ev, () => { touched = true; }, {once:true, passive:true, capture:true});
  sw.register('sw.js').then(reg => {
    /* an app left open on a phone for days still hears about new versions */
    document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - checked > 36e5) { checked = Date.now(); reg.update().catch(() => {}); } });
  }).catch(() => {});
  sw.addEventListener('controllerchange', () => {
    if (!had || done) return;   // the very first visit: nothing to update
    done = true; const offer = () => notice('There’s a new version of Swotbook.', () => afresh(), 'Update');
    if (!touched) afresh(offer); else offer();
  });
}
