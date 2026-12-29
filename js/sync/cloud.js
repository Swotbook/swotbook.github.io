/* Cloud sync, part 2: Supabase sign-in, upload and download.
   This browser's storage stays the main copy, so the page works offline; changes queue here and
   upload when there's a connection. Only the public anon key is used, and it opens nothing by itself:
   the database only lets you call save() and load(), which only ever work on your own progress.

   How often it asks. Every request costs the server something, and a whole school can be revising at once, so:
   - the first few changes go up almost straight away. While you carry on, everything since then goes up together once a minute,
     and whatever is still waiting goes as you leave the page
   - what you did on your other devices comes down when you open Swotbook, when you come back to it, and every few minutes
     while you're using it
   - when the server is busy or can't be reached it waits longer and longer between tries, by a different amount on every
     device, so they don't all come back at the same moment */
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config.js';
import { onSave, saveLocal, refresh, catchUp } from '../store.js';
import { read, write, drop, wipe, changedHands } from '../local.js';
import { st, track, pending, markPushed, stampLegacy, switchUser, swap, owed, paid, applyRemote, pendingCount, pulled, disown } from './items.js';

/* the Supabase library, version 2.120.0, kept with the site's own files and checked against its fingerprint. It's only loaded
   when there's someone to sign in */
const LIB = 'js/lib/supabase.js', LIB_SRI = 'sha384-52qrr4g2otI6DO3GY9aVkrMvpcIQmZsUFXzMF3SqV/x7cWDxfdXmNBaNj1lio1MV';

/* the copy inside Claude saves to the Claude account instead */
export const configured = !!(SUPABASE_URL && SUPABASE_ANON_KEY) && !window.claude;

/* Where the sign-in is kept: this browser or, when it won't save anything, this page's memory until it closes. Once you've
   signed out nothing puts it back, however a request that was still on its way turns out */
const AUTH = 'alevel-auth', mem = {}; let out = false;
const vault = {
  getItem:k => out ? null : read(k) ?? mem[k] ?? null,
  setItem:(k, v) => { if (!out && !write(k, v)) mem[k] = v; },
  removeItem:k => { delete mem[k]; drop(k); },
};
/* signed in on this browser, even while there's no internet to check it with */
export const keptIn = () => !!vault.getItem(AUTH);
const kept = () => { try { return JSON.parse(vault.getItem(AUTH)) || {}; } catch (e) { return {}; } };
const keptMail = () => kept().user?.email || '';

/* in milliseconds: how soon a change goes up, and how far apart they go once the first few have · how often to look for changes from
   your other devices, how long since the last look before coming back to the page means another, and how long without a tap or a
   key before it stops looking · how long after a save to see what's changed · how long to wait for an answer */
const SOON = 1500, GAP = 60000, LOOK = 240000, BACK = 20000, IDLE = 600000, NOTICE = 800, WAIT = 30000, FEW = 3;
/* how long ago something was. If the clock has been put back it counts as a long time, so nothing waits for it to catch up */
const since = t => { const d = Date.now() - t; return d < 0 ? Infinity : d; };
/* how long to leave it after this many failures in a row: 5 to 15 seconds at first, 5 to 15 minutes at most */
const rest = n => Math.min(6e5, 5000 * 2 ** n) * (0.5 + Math.random());

let sb = null, user = null, busy = false, again = false, leaving = false, renewed = false;
let soon = null, noticing = null, spare = FEW, sentAt = 0, lookedAt = 0, triedAt = 0, usedAt = Date.now(), left = ['', 0], fails = 0, pause = 0;
/* what the database wouldn't take (a note that's too long, say), and which version of it: it isn't sent again until you change it */
const refusals = new Map(), stuck = k => refusals.get(k) === st.stamps[k], toSend = () => Object.keys(st.dirty).filter(k => !stuck(k)).length;
/* state: off | loading | signed-out | syncing | synced | offline | busy | error
   lost: the account signed out by itself · link: how a sign-in link went, 'in', 'old' or 'elsewhere' · big: how many things the
   database wouldn't take */
export const cloud = {state:configured ? 'loading' : 'off', email:'', error:'', lastSync:null, lost:false, link:'', big:0};
const listeners = [];
export const onCloud = f => listeners.push(f);
function set(state, error = '') { cloud.state = state; cloud.error = error; listeners.forEach(f => f()); }

/* the server's there but has too much to do, or is having trouble: nothing you can do about it, and it passes */
const isBusy = e => e?.status === 429 || e?.status >= 500;
const isNetwork = e => !navigator.onLine || (!isBusy(e) && /fetch|network|load failed|timed? ?out/i.test(e?.message || String(e)));

/* Every request the Supabase library makes goes through here. One with no answer after half a minute is given up on, or a bad
   connection could stop the syncing for good. And when the server is too busy to renew a sign-in (a whole school can share one
   internet address, and the limit on it), that counts as no connection: the library would take it as a no, and sign you out */
let noes = 0, saidNo = 0, holdOff = 0;
async function ask(url, o = {}) {
  const renew = /grant_type=refresh_token/.test(url), no = () => { noes++; saidNo = Date.now(); holdOff = rest(noes); };
  if (renew && noes && since(saidNo) < holdOff) throw new TypeError('network: not trying again yet');
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), WAIT); let r, text;
  o.signal?.addEventListener('abort', () => stop.abort());
  try { r = await fetch(url, {...o, signal:stop.signal}); text = await r.text(); }
  catch (e) { if (renew) no(); throw stop.signal.aborted ? new TypeError('network timed out') : e; }
  finally { clearTimeout(t); }
  if (renew && isBusy(r)) { no(); throw new TypeError('network: too busy'); }
  if (renew) noes = 0;
  return new Response([204, 205, 304].includes(r.status) ? null : text, {status:r.status, statusText:r.statusText, headers:r.headers});
}
function loadLib() {
  return new Promise((ok, no) => {
    if (window.supabase?.createClient) return ok();
    const s = document.createElement('script');
    s.src = LIB; s.integrity = LIB_SRI; s.crossOrigin = 'anonymous';
    s.onload = ok; s.onerror = () => { s.remove(); no(new Error('network')); };
    document.head.appendChild(s);
  });
}

/* A sign-in link brings you back with a code in the address. It only works in the browser that asked for it (PKCE), so nobody can
   send you a link that quietly signs you in to their account. Read before anything else changes the address */
const came = new URLSearchParams(location.search), after = new URLSearchParams(location.hash.slice(1));
const code = came.get('code'), failed = came.get('error_code') || came.get('error') || after.get('error_code') || after.get('error') || (after.get('access_token') ? 'old' : '');
/* takes the code, or what went wrong, out of the address */
const tidy = () => { try { const u = new URL(location.href); for (const k of ['code', 'sb_flow_id', 'error', 'error_code', 'error_description']) u.searchParams.delete(k); if (after.get('error') || after.get('access_token')) u.hash = ''; if (u.href !== location.href) history.replaceState(history.state, '', u.href); } catch (e) {} };

function setUser(u) {
  if (changedHands()) { location.reload(); return; }   // another tab has cleared this browser, or signed someone else in
  if ((u?.id || null) === (user?.id || null)) return;
  if (!u) { const was = user; user = null; cloud.email = ''; cloud.lost = !!was && !leaving; set('signed-out'); return; }   // signed out here, or by the account itself
  if (!switchUser(u.id)) { swap(u.id); location.reload(); return; }   // someone else's progress is here: start again with theirs
  user = u; cloud.email = u.email || ''; cloud.lost = false; sync();
}

export async function startCloud() {
  if (!configured) return;
  /* keep track of changes from the start, even before signing in or while offline. Seeing what has changed means going through
     everything that's saved, which takes a slow phone a moment once there are years of it, so it isn't done between one tap and the next */
  track();
  onSave(() => { noticing ||= setTimeout(notice, NOTICE); });
  /* a whole school's wifi can come back at once, so not everyone goes in the same second */
  window.addEventListener('online', () => setTimeout(() => { fails = noes = 0; if (user) sync(); else if (keptIn()) connect(); }, Math.random() * 2000));
  window.addEventListener('offline', () => { if (user) set('offline'); });
  /* signed in or out in another tab */
  window.addEventListener('storage', e => { if (e.key !== AUTH) return; if (e.newValue && !user) connect(); else if (!e.newValue && user) { leaving = true; setUser(null); leaving = false; } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); else back(); });
  window.addEventListener('focus', back); window.addEventListener('pagehide', leave);
  for (const e of ['pointerdown', 'keydown']) window.addEventListener(e, () => { const been = since(usedAt); usedAt = Date.now(); if (been > IDLE) back(); }, {capture:true, passive:true});
  setInterval(() => { if (!document.hidden && since(usedAt) < IDLE && since(lookedAt) > LOOK && (!fails || since(triedAt) > pause)) sync(); }, 30000);
  if (failed) { cloud.link = 'old'; tidy(); }
  if (!code && !keptIn()) { set('signed-out'); return; }
  cloud.email = keptMail(); set('loading');
  await connect();
  if (code) { if (user) cloud.link = 'in'; else if (cloud.state !== 'offline') cloud.link = 'elsewhere'; tidy(); set(cloud.state, cloud.error); }
}
async function connect() {
  out = false; const was = keptIn();
  try { await loadLib(); }
  catch (e) { set('offline'); return; }       // no internet yet: try again when it's back
  if (!sb) {
    sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth:{persistSession:true, autoRefreshToken:true, detectSessionInUrl:true, flowType:'pkce', storageKey:AUTH, storage:vault},
      global:{fetch:ask}
    });
    /* never wait on Supabase inside this callback (it can lock up), so hand off */
    sb.auth.onAuthStateChange((_e, session) => setTimeout(() => { if (!out) setUser(session?.user || null); }, 0));
  }
  try { const {data} = await sb.auth.getSession(); setUser(data.session?.user || null); if (!data.session) { cloud.email = keptMail(); cloud.lost = was && !keptIn(); set(keptIn() ? 'offline' : 'signed-out'); } }   // still kept here: it only couldn't be checked
  catch (e) { set(isNetwork(e) ? 'offline' : 'error', e.message); }
}

/* see what's changed since the last time, and send it */
function notice() { clearTimeout(noticing); noticing = null; if (track()) syncSoon(); }
/* You start with a few to spare, each one sent uses one up, and you get one back every minute. With none left, the next waits for one.
   Nothing goes while the server needs a rest */
const toSpare = () => Math.min(FEW, spare + since(sentAt) / GAP);
const sentOne = () => { spare = Math.max(0, toSpare() - 1); sentAt = Date.now(); };
function syncSoon() { if (!soon) later(Math.max(SOON, (1 - toSpare()) * GAP, fails ? pause - since(triedAt) : 0)); }
function later(ms) { clearTimeout(soon); soon = setTimeout(() => { soon = null; sync(true); }, ms); }
/* back on the page after a while */
function back() {
  if (document.hidden || since(triedAt) < BACK) return;
  if (user) { if (since(lookedAt) > BACK) sync(); }
  else if (keptIn() && cloud.state === 'offline') { triedAt = Date.now(); noes = 0; connect(); }
}
/* Leaving the page: what's waiting goes now, in one request that carries on after the page has gone (which is only allowed for up
   to 64 KB). It doesn't matter if it never arrives: until there's an answer, it's all still waiting */
function leave() {
  if (noticing) notice();
  const rows = user && navigator.onLine ? pending().filter(r => !stuck(r.key)) : []; if (!rows.length) return;
  const s = kept(), L = rows.map(({_t, ...r}) => r), body = JSON.stringify(straight ? L.map(r => ({...r, user_id:user.id})) : {things:L});
  if (body === left[0] && since(left[1]) < 5000) return;   // closing a tab says so twice
  if (rows.length > 200 || new Blob([body]).size > 60000 || !(s.expires_at * 1000 > Date.now() + 5000)) return void sync(true);
  left = [body, Date.now()];
  fetch(SUPABASE_URL + '/rest/v1/' + (straight ? 'items?on_conflict=user_id%2Ckey' : 'rpc/save'), {method:'POST', keepalive:true, body, headers:{apikey:SUPABASE_ANON_KEY, Authorization:'Bearer ' + s.access_token, 'Content-Type':'application/json', ...(straight && {Prefer:'resolution=merge-duplicates,return=minimal'})}})
    .then(r => { if (r.ok) { markPushed(rows); sentOne(); } }).catch(() => {});
}

/* sends rows, up to 200 or about 400 KB at a time. If the database won't take one of them (it's too big, say), the rest still go */
async function push(rows, sent) {
  let L = [], size = 0;
  for (const r of rows) {
    const n = JSON.stringify(r).length;
    if (L.length === 200 || (L.length && size + n > 4e5)) { await some(L, sent); L = []; size = 0; }
    L.push(r); size += n;
  }
  if (L.length) await some(L, sent);
}
const refused = (error, status) => Object.assign(new Error(error.message || 'network'), {code:error.code, status});
/* Progress goes in and out through two functions in the database, save() and load(), which look at what they're given before they do
   anything (supabase/schema.sql). A database that hasn't been set up with them yet lets you straight at your rows in its table. If one
   way is shut this tries the other, and remembers */
let straight = false;
async function ways(door, table) {
  let r; for (let i = 0; i < 2; i++) { r = await (straight ? table() : door()); if (r.error?.code !== (straight ? '42501' : 'PGRST202')) break; straight = !straight; }
  if (r.error) throw refused(r.error, r.status);
  return r.data;
}
/* saves some of it → when, by the server's clock */
async function store(rows) {
  const L = rows.map(({_t, ...r}) => r), d = await ways(() => sb.rpc('save', {things:L}), () => sb.from('items').upsert(L.map(x => ({...x, user_id:user.id})), {onConflict:'user_id,key'}).select('server_at'));
  return Array.isArray(d) ? d.map(x => x.server_at) : [d].filter(Boolean);
}
/* what the server has received since a moment, oldest first → {rows, more, now: its own time} */
const fetchSince = async (since, after) => {
  const d = await ways(() => sb.rpc('load', {since, after}), () => sb.from('items').select('key,value,deleted,updated_at,server_at').gte('server_at', since).order('server_at').order('key').limit(1000));
  return Array.isArray(d) ? {rows:d, more:d.length === 1000} : d;
};
async function some(rows, sent) {
  let error, data; try { data = await store(rows); } catch (e) { error = e; }
  if (!error) return sent(rows, data);
  if (!/^(23|22|54|P0)/.test(error.code || '') || error.code === GONE) throw error;   // no connection, or not signed in: nothing would go
  if (rows.length === 1) { refusals.set(rows[0].key, rows[0]._t); return; }
  const half = rows.length >> 1; await some(rows.slice(0, half), sent); await some(rows.slice(half), sent);
}

/* the database's word for "there's no such account": it's been deleted, on this device or another */
const GONE = '23503';
/* and for one of the limits in save() and load() (supabase/schema.sql). Nobody should ever meet them by revising */
const LIMIT = '53400', FULL = [[/sent/, 'it’s been downloaded as many times as it can be today. Everything’s saved on this device, and it will sync tomorrow.'], [/today/, 'it’s had as much as it can take today. Everything’s saved on this device, and the rest will upload tomorrow.'], [/room/, 'there’s no room for any more just now. Everything’s saved on this device, and it will upload when there is.'],
  [/./, 'your account is full, so new changes are only saved on this device.']];
/* Uploads what's waiting. Unless it's quick, what changed on your other devices comes down and is merged in first. Going without that
   for a few minutes is safe: the database never lets an older change replace a newer one (supabase/schema.sql) */
export async function sync(quick = false) {
  if (!sb || !user) return;
  quick = quick === true && !!st.lastPull && since(lookedAt) < LOOK;
  if (busy) { if (!quick) again = true; return; }
  if (!navigator.onLine) { set('offline'); return; }
  if (changedHands()) return location.reload();
  if (quick) { track(); if (!toSend()) return; }
  busy = true; triedAt = Date.now(); set('syncing'); const me = user.id;
  try {
    /* a sign-in has to be renewed every hour. If that can't be done just now, asking without one would only get a no */
    if (!(await sb.auth.getSession()).data.session) throw noes ? refused({}, 503) : new TypeError('network');
    /* anything this account did here before someone else signed in, and never had the chance to upload */
    const mine = owed(me); if (mine.length) { await push(mine, () => {}); paid(me); }
    track();
    const first = !st.lastPull;
    /* a minute of overlap so a change saved at the same moment isn't missed. Each page starts where the last one ended, by time
       rather than by counting, or something another device changes in between would push one out of sight */
    let newest = st.lastPull, from = first ? '1970-01-01T00:00:00Z' : new Date(Date.parse(st.lastPull) - 60000).toISOString(), after = '', asked; const got = new Map();
    while (!quick) {
      const {rows:page, more, now} = await fetchSince(from, after), had = got.size, last = page[page.length - 1]; asked ||= now;
      page.forEach(r => got.set(r.key, r)); if (!more || got.size === had) break;
      from = last.server_at; after = last.key;
    }
    const rows = [...got.values()];
    if (user?.id !== me) return;   // signed out while that was on its way
    const newer = (a, b) => !a || Date.parse(b) > Date.parse(a) ? b : a;
    rows.forEach(r => { newest = newer(newest, r.server_at); });
    /* what came down is saved straight away, before anything else can go wrong: this browser has just noted that it has it */
    const theirs = catchUp(), ours = !quick && applyRemote(rows); if (first) stampLegacy();
    if (theirs || ours) { saveLocal(); setTimeout(refresh); }
    const mineNow = pending().filter(r => !stuck(r.key)); await push(mineNow, (sent, data) => { markPushed(sent); data.forEach(t => { newest = newer(newest, t); }); });
    if (user?.id !== me) return;
    if (!quick) { pulled(newer(newest, asked) || '1970-01-01T00:00:00Z'); lookedAt = Date.now(); }   // after a quick one, there may be something from another device that this one hasn't seen
    if (mineNow.length) sentOne();
    const more = toSend(); cloud.big = pendingCount() - more;
    fails = 0; cloud.lastSync = new Date(); renewed = false; set('synced');
    if (more) syncSoon();   // changed while that was going up
  } catch (e) {
    /* the sign-in has run out but this device didn't think so, because its clock is wrong: renew it and try again, once. Or it's been
       ended from another device, by signing out everywhere or with a new password: then it can't be renewed either */
    const ended = /signed out/i.test(e.message || ''); let no = null;
    if ((ended || /jwt/i.test(e.message || '')) && !renewed) { renewed = true; no = (await sb.auth.refreshSession().catch(error => ({error}))).error; again = !no; if (again) return; }
    if (user?.id !== me) return;
    if (e.code === GONE || (ended && no?.status >= 400 && no.status < 429)) { renewed = false; return forget(); }
    pause = rest(++fails); later(pause);
    if (e.code === LIMIT) set('error', FULL.find(([r]) => r.test(e.message))[1]);
    else set(isNetwork(e) ? 'offline' : isBusy(e) ? 'busy' : 'error', e.message || String(e));
  } finally {
    busy = false;
    if (again) { again = false; sync(); }
  }
}

async function ready() {
  out = false; cloud.link = '';
  if (!sb) await connect();
  if (!sb) throw new Error('No internet connection');
}
const home = () => location.origin + location.pathname;
/* a sign-in link by email: no password needed (also the way back in if you forget your password) */
export async function signIn(email) {
  await ready();
  const {error} = await sb.auth.signInWithOtp({email, options:{emailRedirectTo:home(), shouldCreateUser:true}});
  if (error) throw error;
}
export async function signInPassword(email, password) {
  await ready();
  const {error} = await sb.auth.signInWithPassword({email, password});
  if (error) throw error;
}
/* returns {confirm:true} when the project asks new accounts to confirm their email first */
export async function signUp(email, password) {
  await ready();
  const {data, error} = await sb.auth.signUp({email, password, options:{emailRedirectTo:home()}});
  if (error) throw error;
  return {confirm:!data.session};
}
/* did you come in with a link from an email, rather than a password? The sign-in itself says */
export const byLink = () => { try { const p = kept().access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); return !JSON.parse(atob(p)).amr.some(a => a.method === 'password'); } catch (e) { return false; } };
/* If `now`, the password you have now, is given, it has to be right. Otherwise anybody who found this left open could change it and lock you out */
export async function setPassword(password, now) {
  if (!sb || !user) throw new Error('network');
  if (now !== undefined) { const {error:wrong} = await sb.auth.signInWithPassword({email:user.email, password:now}); if (wrong) throw wrong; }
  const {error} = await sb.auth.updateUser(now === undefined ? {password} : {password, current_password:now});
  if (error) throw error;
  sb.auth.signOut({scope:'others'}).catch(() => {});   // anyone who had the old one is signed out
}
/* this browser is signed out, whatever the server says */
function forget() { out = true; vault.removeItem(AUTH); vault.removeItem(AUTH + '-code-verifier'); setUser(null); }
/* Deletes the account and everything in it, for good (delete_account in supabase/schema.sql). It asks for the password again, in case
   it's been left signed in somewhere. What's on this device stays, and goes to whichever account signs in here next, unless clear is set */
export async function deleteAccount(password, clear) {
  if (!sb || !user) throw new Error('network');
  const {error:wrong} = await sb.auth.signInWithPassword({email:user.email, password});
  if (wrong) throw wrong;
  const {error, status} = await sb.rpc('delete_account');
  if (error) throw refused(error, status);
  leaving = true; forget(); leaving = false;
  if (clear) return clearHere();
  disown();
}
/* takes everyone's progress off this browser and starts again. Spared: what someone else here is still waiting to upload, reports that
   haven't gone yet, and whether to count this device */
function clearHere() { wipe('swotbook-aside', 'swotbook-reports', 'swotbook-count'); try { sessionStorage.clear(); } catch (e) {} location.replace(home()); return new Promise(() => {}); }
/* Signs out on this browser. everywhere: on all your devices, which needs the internet. clear: and removes your progress from this
   browser, for a computer that other people use (it stays in your account) */
export async function signOut({everywhere, clear} = {}) {
  leaving = true;
  try {
    if (everywhere) { const {error} = sb ? await sb.auth.signOut({scope:'global'}) : {error:new Error('network')}; if (error) throw error; }
    else if (sb) await Promise.race([sb.auth.signOut({scope:'local'}).catch(() => {}), new Promise(ok => setTimeout(ok, 4000))]);
    forget();
    if (clear) clearHere();
  } finally { leaving = false; }
}
/* the Sync now button: everything has another go, whatever happened to it last time */
export function syncNow() { refusals.clear(); return sync(); }
/* uploads what's waiting, before this browser is cleared. How many changes couldn't go */
export async function flush() { track(); await syncNow(); for (let i = 0; busy && i < 40; i++) await new Promise(ok => setTimeout(ok, 250)); return pendingCount(); }
export { pendingCount };
