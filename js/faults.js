/* When the site breaks on somebody's device, its owner gets to know what broke, where in the site's own code and in which kind of
   browser, so that it can be put right. Nothing says who it was, or what they'd typed: words in quotes are left out unless they're
   names from the code. The database only counts how many times each fault has happened (supabase/schema.sql). A device says the same
   thing once a day, and five things at the most, and it's turned off along with the count (js/post.js).
   js/main.js brings this in first, so that it hears about anything that goes wrong after it. */
import { VERSION } from './config.js';
import { canPost, counting, post } from './post.js';
import { load, keep } from './local.js';
import { T0 } from './util.js';

const FK = 'swotbook-faults', MOST = 5, said = new Set();
/* no internet, or something that was stopped half way: not faults */
const NOT = /fetch|network|internet|load failed|imported module|importing a module|abort|timed? ?out|interrupted|not allowed by the user agent|ResizeObserver/i;
const WHO = [['EdgA', 'Edge'], ['EdgiOS', 'Edge'], ['Edg', 'Edge'], ['OPR', 'Opera'], ['SamsungBrowser', 'Samsung Internet'], ['CriOS', 'Chrome'], ['FxiOS', 'Firefox'], ['Firefox', 'Firefox'], ['Chrome', 'Chrome'], ['Version', 'Safari']];

/* 'Safari 18, iPhone' */
export function kind(u = navigator.userAgent, touch = navigator.maxTouchPoints) {
  const [id, name] = WHO.find(([id]) => u.includes(id + '/')) || [], v = id && new RegExp(id + '/(\\d+)').exec(u)?.[1];
  const on = [['iPhone|iPod', 'iPhone'], ['iPad', 'iPad'], ['Android', 'Android'], ['CrOS', 'Chromebook'], ['Windows', 'Windows'], ['Macintosh', touch > 1 ? 'iPad' : 'Mac'], ['Linux', 'Linux']].find(([r]) => new RegExp(r).test(u))?.[1];
  return `${name || 'Another browser'}${v ? ' ' + v : ''}, ${on || 'something else'}`;
}
/* a message with nothing in it that somebody could have typed: it's cut short at the first thing in quotes that isn't a name from the code */
const PAIR = {'"':'"', "'":"'", '`':'`', '“':'”', '‘':'’'}, NAME = /^[\w$.[\]()#-]{1,60}$/;
export function plainly(m) {
  if (/JSON/i.test(m)) return 'text that isn’t JSON';
  let left = m.replace(/https?:\/\/\S+/g, 'an address'), s = '';
  for (let q; (q = /(?:^|\W)'|["`“‘]/.exec(left));) {   // an apostrophe inside a word isn't a quote
    const at = q.index + q[0].length - 1, end = left.indexOf(PAIR[left[at]], at + 1), name = end < 0 ? '' : left.slice(at + 1, end);
    if (!NAME.test(name)) { left = left.slice(0, at) + '…'; break; }
    s += left.slice(0, at) + `'${name}'`; left = left.slice(end + 1);
  }
  return (s + left).replace(/\s+/g, ' ').trim().slice(0, 160);
}
/* where: the first of the site's own files in the list of what was running, 'js/views/study.js:203'. '' if it wasn't the site's code */
const OURS = new RegExp(location.origin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '/(?:[\\w-]+/)*?(js/[\\w/.-]+\\.js)[^\\s:]*:(\\d+)');
const where = stack => /-extension:\/\//.test(stack) ? '' : (m => m ? `${m[1]}:${m[2]}` : '')(OURS.exec(stack));

const mixed = () => (v => !!v && v !== VERSION)(document.documentElement.dataset.v);   // about to be put right (js/same.js)
function fault(e) {
  const at = where(String(e?.stack || '')), m = String(e?.message || ''); if (!at || NOT.test(m) || e.name === 'AbortError' || !canPost() || !counting() || !navigator.onLine || mixed()) return;
  const what = `${e.name || 'Error'}: ${plainly(m)} · ${at} · ${document.body?.dataset.tab || 'starting'} · ${kind()}`, was = load(FK), told = was?.d === T0() && Array.isArray(was.w) ? was.w : [];
  if (said.has(what) || said.size >= MOST || told.includes(what) || told.length >= MOST) return;
  said.add(what); keep(FK, {d:T0(), w:[...told, what]}); post('rpc/count_fault', {fault:what, site:VERSION});
}
addEventListener('error', e => { if (e.error) fault(e.error); });
addEventListener('unhandledrejection', e => fault(e.reason));
