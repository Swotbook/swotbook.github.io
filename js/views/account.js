/* Accounts: sign in, create a free account, or get a sign-in link by email, so your progress backs up and
   follows you to your other devices. It only appears when cloud sync is set up in js/config.js; the copy
   inside Claude saves to the Claude account instead.
   - Passwords go straight to Supabase over HTTPS. This site never stores or sees them afterwards.
   - Any [data-acc] button opens it: data-acc="signin", "signup" or "magic" ("account" when signed in).
   - When an account that already has subjects signs in on the intro page, those subjects load and Today opens.
   - Signing out can also clear this device, for a computer other people use.
   - Changing your password asks for the one you have now, unless you came in with a link from an email because you've forgotten it.
   - Deleting your account is at the bottom of the sheet, and asks for your password. */
import { $, esc, T0, dayDiff } from '../util.js';
import { S, replaceS, saveLocal, reloaded } from '../store.js';
import { go, popUp, popDown } from '../router.js';
import { applyCourse } from '../setup.js';
import { merge } from '../merge.js';
import { read, write } from '../local.js';
import { notice } from '../xp.js';
import { bar, unbar } from '../bar.js';
import { inside, usual } from '../inside.js';
import { other, dropOther, unclaimed } from '../sync/items.js';
import { cloud, onCloud, configured, signIn, signInPassword, signUp, byLink, setPassword, signOut, deleteAccount, syncNow, flush, pendingCount } from '../sync/cloud.js';
import { sfx } from '../sound.js';
import { saveFile } from '../backup.js';

let dlg = null, mode = 'signin', email = '', msg = '', bad = false, sentTo = '', busy = false;
let stuck = false;   // you don't know your password, and the site can't send you an email about it
const needsOld = () => !byLink() && !stuck;
let had = 'null', wiping = false;   // wiping: clear this device too, when deleting your account
const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="px" d="M4 4h4v2h-4zM16 4h4v2h-4zM6 6h4v2h-4zM14 6h4v2h-4zM8 8h8v2h-8zM10 10h4v4h-4zM8 14h8v2h-8zM6 16h4v2h-4zM14 16h4v2h-4zM4 18h4v2h-4zM16 18h4v2h-4z"/></svg>';
const USER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="px" d="M8 2h8v2h-8zM6 4h2v6h-2zM16 4h2v6h-2zM8 10h8v2h-8zM4 14h16v2h-16zM2 16h2v4h-2zM20 16h2v4h-2zM2 20h20v2h-20z"/></svg>';
const MIN = 8, NEW = `At least ${MIN} characters. Three random words are easy to remember and hard to guess.`;
const things = n => `${n} change${n === 1 ? '' : 's'}`;

/* a new password has to be long enough, and not one that's easy to guess (js/weak.js, which is only loaded for this) */
const weak = () => import('../weak.js');
async function check(pw, mail) {
  if (pw.length < MIN) throw new Error('password too short');
  if (await weak().then(w => w.guessable(pw, mail)).catch(() => { throw new Error('network'); })) throw new Error('password easy');
}

/* Supabase's own email service only writes to the site owner's address, until the site has its own (supabase/SETUP.md) */
const NOMAIL = /not authori[sz]ed|error sending|unable to send/i;
/* what Supabase says, in plain words */
function why(e, f) {
  const m = e?.message || String(e);
  if (NOMAIL.test(m)) return f === 'signup'
    ? 'This site can’t send the email that confirms a new account to that address yet. (If you run this site: turn off Confirm email in Supabase, as supabase/SETUP.md explains.)'
    : 'This site can’t send emails to that address yet. If you’re still signed in on another phone or computer, open Account there and set a new password.';
  if (f === 'pass' && e?.code === 'current_password_required') { stuck = false; return 'It needs your current password as well.'; }
  if (f === 'pass' && (/invalid login credentials/i.test(m) || /^current_password/.test(e?.code))) return 'That isn’t the password you have now. Check it, then try again.';
  if (f === 'delete') {
    if (/invalid login credentials/i.test(m)) return 'That isn’t your password. Check it, then try again.';
    if (e?.status === 404 || e?.code === 'PGRST202') return 'Deleting accounts isn’t switched on yet. Please try again in a few days.';
  }
  if (/invalid login credentials/i.test(m)) return 'That email and password don’t match. Check them, or get a sign-in link by email instead.';
  if (/email not confirmed/i.test(m)) return 'Confirm your email first: open the link we sent when you created your account.';
  if (/already registered|already been registered|already exists/i.test(m)) return 'There’s already an account with that email. Sign in instead.';
  /* Supabase counts tries by internet address, and everyone on a school's wifi shares one */
  if (/email rate limit/i.test(m) || e?.code === 'over_email_send_rate_limit') return 'Too many emails have been asked for in the last hour. Try again later, or sign in with your password.';
  if (e?.status === 429 || /rate limit|too many|security purposes/i.test(m)) return f === 'signup' ? 'A lot of people on this wifi are making accounts right now. Try again in about 5 minutes, or use your phone’s own data. What you do meanwhile is saved on this device.' : 'Too many tries from this wifi for now. Wait a few minutes, then try again.';
  if (/password easy|password.*(weak|guess|pwned)/i.test(m)) return 'That password would be easy to guess. Try three random words, like a colour, an animal and a food.';
  if (/password/i.test(m) && /least|short|characters/i.test(m)) return `Choose a longer password: at least ${MIN} characters.`;
  if (/same.*password|different from the old/i.test(m)) return 'That’s your current password. Choose a new one.';
  if (!navigator.onLine) return 'You’re offline, and this needs an internet connection.';
  if (e?.status >= 500 || /internet|network|fetch|load failed|offline|timed? ?out/i.test(m)) return 'Couldn’t reach your account just now. Check your internet, then try again in a minute.';
  return m;
}
const time = d => d.toLocaleTimeString('en-GB', {hour:'2-digit', minute:'2-digit'});
export function syncStatus() {
  const wait = pendingCount() - cloud.big;
  return {loading:'Connecting…', syncing:'Syncing…', synced:(cloud.lastSync ? `Synced at ${time(cloud.lastSync)}` : 'Synced') + (cloud.big ? `, except for ${things(cloud.big)} too big to upload` : wait > 0 ? `. ${things(wait)} since then will upload within a minute` : ''),
    offline:'Offline. Changes are saved here and upload when you’re back online.', busy:'Your account is busy just now. Changes are saved here and will upload by themselves.', error:'Couldn’t sync: ' + esc(cloud.error)}[cloud.state] || '';
}

const head = t => `<div class="sh-top"><div class="sh-head"><h2 id="acctTitle" tabindex="-1">${t}</h2><button type="button" class="hicon" data-x aria-label="Close">${X}</button></div></div>`;
const mail = () => `<label class="full">Email<input id="aEmail" type="email" autocomplete="email" inputmode="email" spellcheck="false" required value="${esc(email)}"></label>`;
const pass = (id, lab, ac) => `<label class="full">${lab}<span class="acct-pw"><input id="${id}" type="password" autocomplete="${ac}" ${ac === 'new-password' ? `minlength="${MIN}"` : ''} required><button type="button" class="acct-eye" data-eye aria-pressed="false">Show</button></span></label>`;
const note = () => msg ? `<p class="acct-msg${bad ? ' bad' : ''}" role="${bad ? 'alert' : 'status'}">${msg}</p>` : '';
const link = (m, t) => `<button type="button" class="acct-link" data-m="${m}">${t}</button>`;
const option = (v, t, s) => `<button type="button" class="ghost acct-opt" data-out="${v}"><b>${t}</b><small>${s}</small></button>`;
/* anything worth keeping on this device */
const begun = () => S.sess.length + S.my.length + S.hw.length + S.exq.length + Object.keys(S.srs).length + Object.keys(S.conf).length;

function body() {
  if (mode === 'signup') return `${head('Create your free account')}
    <p class="acct-lede">Your progress backs up as you go, and you can carry on from your phone, laptop or a school computer.</p>
    <form class="acct-form" data-f="signup">${mail()}${pass('aPass', 'Password', 'new-password')}<p class="acct-hint">${NEW}</p>
      <button type="submit" class="acct-go">Create account</button></form>${note()}
    <p class="acct-fine">Your email and your revision progress are stored with Supabase, the database this site uses, so they can sync: <a href="privacy.html" target="_blank">what’s kept, and how to delete it</a>. You need to be 13 or over.${begun() && unclaimed() ? ' Progress already on this device is added to your account.' : ''}</p>
    <p class="acct-alt">Already have an account? ${link('signin', 'Sign in')}</p>`;
  if (mode === 'magic') return `${head('Get a sign-in link')}
    <p class="acct-lede">We’ll email you a link that signs you in, with no password needed. Open it in this browser. Once you’re in, you can set a new password.</p>
    <form class="acct-form" data-f="magic">${mail()}<button type="submit" class="acct-go">Email me a link</button></form>${note()}
    <p class="acct-alt">${link('signin', 'Back to sign in')}</p>`;
  if (mode === 'sent') return `${head('Check your email')}
    <p class="acct-lede">We sent a link to <b>${esc(sentTo)}</b>. Open it in this browser to finish signing in: it won’t work anywhere else.</p>
    <p class="acct-fine">It can take a minute to arrive. If it doesn’t, check your spam folder, or ${link('magic', 'send another link')}.</p>
    <div class="row acct-row"><button type="button" data-x>Done</button></div>`;
  if (mode === 'account') return `${head('Your account')}
    <div class="acct-who"><span class="acct-av">${USER}</span><div><b>${esc(cloud.email || '…')}</b><span class="acct-status" role="status">${syncStatus()}</span></div></div>${note()}
    <div class="row acct-row"><button type="button" class="ghost" data-do="sync">Sync now</button><button type="button" class="ghost" data-m="out">Sign out</button></div>
    <p class="acct-alt acct-more">${link('pass', 'Change password')}${link('delete', 'Delete your account')}</p>`;
  if (mode === 'pass') return `${head(needsOld() ? 'Change password' : 'Set a new password')}${needsOld() ? '' : note()}
    <form class="acct-form" data-f="pass"><input type="text" class="sr" autocomplete="username" tabindex="-1" aria-hidden="true" readonly value="${esc(cloud.email)}">${needsOld() ? pass('aNow', 'Current password', 'current-password') : ''}${pass('aNew', 'New password', 'new-password')}<p class="acct-hint">${NEW}</p>
      <button type="submit" class="acct-go">Save password</button></form>${needsOld() ? note() + '<p class="acct-alt"><button type="button" class="acct-link" data-do="forgot">Don’t know your current password?</button></p>' : ''}
    <p class="acct-alt">${link('account', needsOld() ? 'Back' : 'Not now')}</p>`;
  if (mode === 'delete') return `${head('Delete your account')}
    <p class="acct-lede">This deletes your account and everything saved in it, straight away. It can’t be undone.</p>
    <form class="acct-form" data-f="delete"><input type="text" class="sr" autocomplete="username" tabindex="-1" aria-hidden="true" readonly value="${esc(cloud.email)}">${pass('aPass', 'Your password', 'current-password')}
      <label class="lchk"><input type="checkbox" id="aWipe"${wiping ? ' checked' : ''}> Clear this device as well</label>
      <button type="submit" class="ghost danger">Delete my account</button></form>${note()}
    <p class="acct-fine">Unless you clear it, what’s on this device stays here. It just won’t be backed up any more.</p>
    <p class="acct-alt">Want to keep a copy? <button type="button" class="acct-link" data-do="save">Save it as a file</button></p>
    <p class="acct-alt">Never had a password? ${link('pass', 'Set one first')}</p>
    <p class="acct-alt">${link('account', 'Back')}</p>`;
  if (mode === 'gone') return `${head('Your account is deleted')}
    <p class="acct-lede">Everything saved in it has gone. What’s on this device is still here, and it’s only here now.</p>
    <div class="row acct-row"><button type="button" data-x>Done</button></div>`;
  if (mode === 'out') return `${head('Sign out')}${note()}
    <div class="acct-opts">${option('here', 'Sign out', 'Your progress stays on this device too, ready for when you sign back in.')}
      ${option('clear', 'Sign out and clear this device', 'For a computer other people use. Your progress stays safe in your account.')}</div>
    <p class="acct-alt">Left it signed in somewhere? <button type="button" class="acct-link" data-out="all">Sign out on every device</button></p>
    <p class="acct-alt">${link('account', 'Back')}</p>`;
  if (mode === 'lose') return `${head('Not everything has uploaded')}
    <p class="acct-lede">${things(pendingCount())} you’ve made on this device ${pendingCount() === 1 ? 'hasn’t' : 'haven’t'} reached your account${navigator.onLine ? '' : ', because you’re offline'}. If you clear it now, you’ll lose ${pendingCount() === 1 ? 'it' : 'them'}.</p>
    <div class="row acct-row"><button type="button" data-out="clear">Try again</button><button type="button" class="ghost" data-out="lose">Clear it anyway</button></div>
    <p class="acct-alt">${link('out', 'Back')}</p>`;
  return `${head('Sign in')}
    <p class="acct-lede">Back up your progress and pick up where you left off on any device.${begun() && unclaimed() ? ' What you’ve done on this one is added to your account.' : ''}</p>
    <form class="acct-form" data-f="signin">${mail()}${pass('aPass', 'Password', 'current-password')}
      <button type="submit" class="acct-go">Sign in</button></form>${note()}
    <p class="acct-alt">${link('magic', 'Forgot your password? Get a sign-in link')}</p>
    <p class="acct-alt">New to Swotbook? ${link('signup', 'Create a free account')}</p>`;
}
function render() { if (!dlg) return; dlg.innerHTML = body(); if (['signup', 'pass'].includes(mode)) weak().then(w => w.start()).catch(() => {}); }
/* the first empty box; once signed in (or waiting for an email), the heading, so a phone doesn't open its keyboard on Change password */
function focusFirst() {
  if (!['signin', 'signup', 'magic', 'pass', 'delete'].includes(mode)) return dlg.querySelector('#acctTitle')?.focus({preventScroll:true});
  (dlg.querySelector('form input:not([value]), form input[value=""]') || dlg.querySelector('form input') || dlg.querySelector('.acct-go, .acct-row button'))?.focus();
}

export function openAccount(m = 'signin', say = '', wrong = false) {
  if (!configured || !dlg) return;
  mode = cloud.email ? (m === 'pass' ? m : 'account') : ['signup', 'magic'].includes(m) ? m : 'signin';
  msg = say; bad = wrong; stuck = false; render();
  popUp(dlg);
  focusFirst();
}

/* the sidebar button: Sign in, or Account once you're signed in */
function renderBtn() {
  const b = $('acctBtn'); if (!b) return;
  b.hidden = !configured;
  b.querySelector('.lbl').textContent = cloud.email ? 'Account' : 'Sign in';
  b.title = cloud.email ? 'Signed in as ' + cloud.email : 'Sign in to back up your progress';
  b.setAttribute('aria-label', b.title);
  b.dataset.acc = cloud.email ? 'account' : 'signin'; $('moreAcct').textContent = cloud.email ? 'Account' : 'Sign in'; $('moreAcct').parentNode.hidden = !configured;
}

/* Everyone on a school's wifi looks like one person to Supabase, which only lets one person make, or sign in to, so many accounts in a
   few minutes. When a whole class starts together, the last ones wait here for a space, rather than being told to come back later */
let turn = 0, waiting = false; const STOPPED = Symbol();
async function inLine(go, btn) {
  const mine = ++turn, end = Date.now() + 10 * 60000;
  for (;;) {
    try { return await go(); } catch (e) { if (e?.status !== 429 || e.code === 'over_email_send_rate_limit' || Date.now() > end) throw e; }
    if (!waiting && mine === turn) {
      waiting = true; btn.textContent = 'Waiting for a space…'; dlg.querySelector('.acct-msg')?.remove();
      btn.closest('form').insertAdjacentHTML('afterend', '<p class="acct-msg" role="status">Lots of people on this wifi are doing this at once, so there’s a queue. Keep this open and it’ll go through by itself, usually within a few minutes. <button type="button" class="acct-link" data-do="stop">Stop waiting</button></p>');
    }
    await new Promise(ok => setTimeout(ok, 4000 + Math.random() * 5000)); if (mine !== turn) throw STOPPED;
  }
}
function stopWaiting() { turn++; if (waiting) { waiting = busy = false; return true; } }

async function submit(e) {
  e.preventDefault(); if (busy) return;
  const f = e.target.dataset.f, btn = e.target.querySelector('[type=submit]');
  const em = $('aEmail')?.value.trim() || '', pw = $('aPass')?.value || '', more = begun() && unclaimed();
  if (em) email = em;
  const typed = [...e.target.querySelectorAll('input[type=password], .acct-pw input')].map(i => [i.id, i.value]), was = mode;
  busy = true; btn.disabled = true; btn.textContent = {signin:'Signing in…', signup:'Creating your account…', magic:'Sending…', pass:'Saving…', delete:'Deleting…'}[f];
  msg = ''; bad = false;
  try {
    if (f === 'signin') { await inLine(() => signInPassword(em, pw), btn); await settle(); mode = 'account'; msg = more ? 'You’re signed in. Your progress on this device is being added to your account.' : 'You’re signed in.'; sfx('goal'); }
    else if (f === 'signup') {
      await check(pw, em);
      const r = await inLine(() => signUp(em, pw), btn);
      if (r.confirm) { sentTo = em; mode = 'sent'; } else { await settle(); mode = 'account'; msg = more ? 'Your account’s ready, and your progress is backing up now.' : 'Your account’s ready, and your progress backs up as you go.'; sfx('goal'); }
    } else if (f === 'magic') { await signIn(em); sentTo = em; mode = 'sent'; }
    else if (f === 'pass') { const np = $('aNew').value; await check(np, cloud.email); await setPassword(np, $('aNow')?.value); mode = 'account'; msg = 'Your password’s changed. Any other device you’re signed in on will ask you to sign in again.'; }
    else if (f === 'delete') { wiping = $('aWipe').checked; await deleteAccount(pw, wiping); mode = 'gone'; sfx('pause'); }
  } catch (err) { if (err === STOPPED) return; msg = esc(why(err, f)); bad = true; }
  busy = waiting = false; render();
  if (bad && mode === was) for (const [id, v] of typed) if ($(id)) $(id).value = v;   // so it can be put right, not typed all over again
  focusFirst(); if (bad) document.activeElement?.select?.();
}
/* sign-in is reported a moment later (cloud.js hands it off), so wait for it before drawing the account */
const settle = () => new Promise(ok => setTimeout(ok, 30));

/* You don't know your password: a link by email lets you set a new one. If the site can't send emails yet, being signed in here is the
   only way anyone has of getting back in, so it's allowed without */
async function forgot(btn) {
  if (busy) return; busy = true; btn.disabled = true; btn.textContent = 'Sending you a link…'; msg = ''; bad = false;
  try { await signIn(cloud.email); sentTo = cloud.email; mode = 'sent'; }
  catch (err) { if (NOMAIL.test(err?.message)) { stuck = true; msg = 'You’re signed in on this device, so you can set a new one here.'; } else { msg = esc(why(err)); bad = true; } }
  busy = false; render(); focusFirst();
}
/* the ways to sign out. Clearing this device waits until everything has uploaded, or asks */
async function leave(how, btn) {
  if (busy) return; busy = true; msg = ''; bad = false;
  dlg.querySelectorAll('button').forEach(b => { b.disabled = true; }); const b = btn.querySelector('b') || btn; b.textContent = how === 'clear' ? 'Checking it’s all uploaded…' : 'Signing out…';
  try {
    if (how === 'clear' && await flush()) mode = 'lose';
    else {
      await signOut({everywhere:how === 'all', clear:how === 'clear' || how === 'lose'});
      mode = 'signin'; msg = how === 'all' ? 'You’re signed out here, and on your other devices.' : 'You’re signed out. Your progress is still on this device.'; sfx('pause');
    }
  } catch (err) { msg = esc(why(err)); bad = true; }
  busy = false; render(); focusFirst();
}

/* the account's subjects arrived on a device that had none: load them */
async function courseArrived() {
  if (cloud.state !== 'synced') return;
  const now = JSON.stringify(S.prefs.course || null);
  if (now === had) return;
  had = now;
  await applyCourse();
  if (S.prefs.course && !$('p-welcome').hidden) go('today');
}

/* ---------- messages that stay at the top of the page until you've dealt with them ---------- */
/* what was on this device belongs to a different account, so it's been kept out of this one (sync/items.js) */
function apart() {
  if (!other()) return;
  bar('apart', `You’re signed in${cloud.email ? ` as <b>${esc(cloud.email)}</b>` : ''}. The progress that was on this device belongs to a different account, so it hasn’t been added to this one.`, [['OK', dropOther], ['It’s mine too, add it', () => {
    const was = JSON.stringify(S), o = other(); if (!o) return; dropOther();
    const done = () => { saveLocal(); had = JSON.stringify(S.prefs.course || null); reloaded(); };
    merge(S, {}, o); done(); notice('Added to this account.', () => { replaceS(JSON.parse(was)); done(); });
  }]], dropOther);
}
/* Safari deletes what a website has saved if you go a week without opening it. Someone without an account would lose everything, so
   once there's something to lose they're told, and again a month later. The browser inside another app (js/inside.js) is worse: what's
   saved there can't be seen from anywhere else */
const SK = 'swotbook-safari';
function safari() {
  const ua = navigator.userAgent, is = inside || (/^((?!Chrom|CriOS|FxiOS|EdgiOS|Android).)*Safari/.test(ua) && !navigator.standalone), seen = read(SK);
  if (!is || cloud.state !== 'signed-out' || !S.prefs.course || begun() < (inside ? 5 : 15) || (seen && dayDiff(seen) > -30)) return unbar('keep');
  bar('keep', inside ? `You’re using Swotbook inside ${inside}, so your progress won’t be there if you open it in ${usual}. A free account brings it with you.` :
    'Safari clears a website’s data if you don’t open it for a week, and your progress is only saved here. A free account keeps it safe.', [['Create a free account', () => { write(SK, T0()); openAccount('signup'); }], ['Not now', () => write(SK, T0())]], () => write(SK, T0()));
}
function messages() {
  if (cloud.email) apart();
  if (cloud.lost) bar('lost', 'You’ve been signed out, so your progress has stopped backing up. It’s still saved on this device.', [['Sign in', () => { cloud.lost = false; openAccount('signin'); }]], () => { cloud.lost = false; }); else unbar('lost');
  safari();
  if (cloud.link && cloud.state !== 'loading') {
    const l = cloud.link; cloud.link = ''; if (l === 'in' && other()) return;
    if (l === 'in') openAccount('pass', `You’re signed in as ${esc(cloud.email)}. If you’ve forgotten your password, set a new one here.`);
    else openAccount('signin', l === 'old' ? 'That link has run out, or it’s been used already. Sign in with your password, or get a new link.' : 'That link only works in the browser you asked for it in. Sign in here with your password, or get a new link.', true);
  }
}

export function initAccount() {
  if (!configured) { renderBtn(); return; }
  had = JSON.stringify(S.prefs.course || null);
  dlg = document.createElement('dialog'); dlg.className = 'sheet acct'; dlg.id = 'acctSheet'; dlg.setAttribute('aria-labelledby', 'acctTitle');
  document.body.append(dlg);
  dlg.addEventListener('submit', submit);
  dlg.addEventListener('click', e => {
    if (e.target === dlg) {   // a tap on the dimmed backdrop closes it
      const r = dlg.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) popDown(dlg);
      return;
    }
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.do === 'stop') { stopWaiting(); msg = ''; return render(); }
    if (b.hasAttribute('data-x')) popDown(dlg);
    else if (b.hasAttribute('data-eye')) {
      const i = b.previousElementSibling, show = i.type === 'password';
      i.type = show ? 'text' : 'password'; b.textContent = show ? 'Hide' : 'Show'; b.setAttribute('aria-pressed', show);
    } else if (b.dataset.m) { stopWaiting(); wiping = false; const em = $('aEmail')?.value.trim(); if (em) email = em; mode = b.dataset.m; msg = ''; bad = false; render(); focusFirst(); }
    else if (b.dataset.do === 'sync') syncNow();
    else if (b.dataset.do === 'save') saveFile();
    else if (b.dataset.do === 'forgot') forgot(b);
    else if (b.dataset.out) leave(b.dataset.out, b);
  });
  dlg.addEventListener('close', () => { stopWaiting(); dlg.querySelectorAll('.acct-pw input').forEach(i => { i.value = ''; }); });
  /* any [data-acc] button on the page opens it */
  document.addEventListener('click', e => { const b = e.target.closest('[data-acc]'); if (b && !dlg.contains(b)) openAccount(b.dataset.acc); });
  onCloud(() => {
    renderBtn(); courseArrived(); messages();
    if (!dlg.open || busy) return;
    if (cloud.email && !['account', 'pass', 'sent', 'out', 'lose', 'delete'].includes(mode)) { mode = 'account'; render(); }
    else if (!cloud.email && ['account', 'pass', 'out', 'lose', 'delete'].includes(mode)) { mode = 'signin'; render(); }
    else { const s = dlg.querySelector('.acct-status'); if (s) s.innerHTML = syncStatus(); }
  });
  document.addEventListener('swot', e => { if (/-(done|end|marked)$/.test(e.detail.kind)) safari(); });   // it's at the top of the page you come back to
  renderBtn();
}
