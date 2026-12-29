/* What the site tells its owner: the mistakes people report and messages they send, and one count a day of how many devices opened it
   (the last parts of supabase/schema.sql, with js/faults.js). None of it needs an account, or says anything about who you are.
   - Reports wait on this device until they've gone, so sending one works with no internet too.
   - The count is skipped if you've turned it off on the privacy page, or your browser asks sites not to track you. */
import { SUPABASE_URL, SUPABASE_ANON_KEY, VERSION } from './config.js';
import { read, write, load, keep, drop } from './local.js';
import { T0 } from './util.js';

const RK = 'swotbook-reports', CK = 'swotbook-count';
export const canPost = () => !!(SUPABASE_URL && SUPABASE_ANON_KEY) && !window.claude;
/* what came back: 0 for no answer at all */
export async function post(path, body) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 15000);
  try { return (await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {method:'POST', headers:{apikey:SUPABASE_ANON_KEY, 'Content-Type':'application/json', Prefer:'return=minimal'}, body:JSON.stringify(body), credentials:'omit', signal:c.signal})).status; }
  catch (e) { return 0; } finally { clearTimeout(t); }
}

/* ---------- reports ---------- */
const waiting = () => (L => Array.isArray(L) ? L : [])(load(RK));
/* r: {about: the card or question's id, problem, note, words: what it said}. The version of the site goes with it */
export function report(r) {
  const cut = (s, n) => String(s || '').trim().slice(0, n);
  keep(RK, [...waiting().slice(-19), {about:cut(r.about, 200), problem:cut(r.problem, 40), note:cut(r.note, 1000) || null, words:cut(r.words, 3000) || null, version:VERSION}]);
  return sendReports();
}
/* true once there are none left to send. One the database won't take is dropped. If it's too busy, or isn't set up for them yet,
   they wait for the next time the site is opened */
let going = null;
export const sendReports = () => going ||= (async () => {
  for (let L = waiting(); L.length; L = waiting()) {
    const s = await post('rpc/report', L[0]);
    if (!s || s === 404 || s === 401 || s === 403 || s === 429 || s >= 500) return false;
    keep(RK, waiting().slice(1));
  }
  drop(RK); return true;
})().finally(() => { going = null; });

/* the kind of browser and the size of its window, to go with a message: most problems only happen in some */
export const browser = () => `${navigator.userAgent} · ${innerWidth}×${innerHeight}`;

/* ---------- the count ---------- */
const asked = () => navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
export const counting = () => !asked() && read(CK) !== 'off';
export const setCounting = on => on ? drop(CK) : write(CK, 'off');
export const askedNotTo = asked;
/* once a day for each device: all that's sent is "one more". The date is kept here, so that it isn't sent twice */
export async function count() {
  if (!canPost() || !counting() || document.hidden || !navigator.onLine || read(CK) === T0() || !write(CK, T0())) return;
  if (!await post('rpc/count_visit', {})) drop(CK);
}

export function initPost() {
  if (!canPost()) return;
  const go = () => { if (waiting().length) sendReports(); count(); };
  setTimeout(go, 4000); addEventListener('online', go); document.addEventListener('visibilitychange', () => { if (!document.hidden) count(); });
}
