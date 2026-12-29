/* Is all the code from the same version as the page it's in? Safari goes on using code it already had in memory: after an update, even if
   you refresh, you can be left with a new page run by old code, or some of each. So whenever there's a new version everything is fetched
   again before the page reloads (js/offline.js). And if a page finds that it's a new one, or that the code isn't from its version, this
   does the same before the app has properly started.
   The page's version is on its <html> tag, and the code's is in js/config.js. tools/release.mjs writes both. */
import { VERSION } from './config.js';

const K = 'swotbook-same', page = document.documentElement.dataset.v, tab = () => { try { return sessionStorage; } catch (e) {} }, code = u => u.startsWith(location.origin + '/') && /\.(js|css)(\?|$)/.test(u);

/* Fetches the code this page started with, what it has loaded since, and everything that's kept for when there's no internet. Then it reloads.
   Give it `busy` if that can wait: it's called instead if they've started on something meanwhile (the next time the page opens it's all new) */
export async function afresh(busy) {
  const sw = navigator.serviceWorker, held = []; let used = false; for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => { used = true; }, {capture:true, passive:true});
  /* Nothing may start the helper for offline use (js/offline.js, perhaps the last version's) until the page has reloaded. If Safari is asked
     for one just before a page goes away, it can wait for that page for ever: no helper, and no updates, until it's closed and opened again */
  if (sw) sw.register = (...a) => new Promise((ok, no) => held.push(() => sw.register(...a).then(ok, no)));
  const all = new Set([...[...document.querySelectorAll('link[rel=modulepreload]')].map(l => l.href), ...performance.getEntriesByType('resource').map(r => r.name)].filter(code));
  try { for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) if (code(r.url)) all.add(r.url); } catch (e) {}
  await Promise.race([Promise.all([...all].map(u => fetch(u, {cache:'reload'}).then(r => r.arrayBuffer()).catch(() => {}))), new Promise(ok => setTimeout(ok, 8000))]);
  if (busy && used) { if (sw) delete sw.register; held.forEach(f => f()); return busy(); }
  try { tab().setItem(K, 'fresh'); } catch (e) {}
  location.reload();
}

/* once for each version. Only Safari's engine (every browser on an iPhone) needs it when the versions look right: `last` is the version
   this browser had before, and `just` the one this tab had */
if (page && !window.claude) try {
  const u = navigator.userAgent, safari = /AppleWebKit\//.test(u) && !/Chrome\//.test(u), last = localStorage.getItem(K), just = tab().getItem(K), used = last || localStorage.getItem('alevel-revision-v1');
  localStorage.setItem(K, page); tab().setItem(K, page);
  if (just !== 'fresh' && just !== page && tab().getItem(K) === page && (page !== VERSION || safari && used && (last !== page || just))) afresh(page === VERSION && (() => {}));
} catch (e) {}
