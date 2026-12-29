/* If the site gets a web address of its own, GitHub sends everyone from the old one to it. But a browser keeps what you've saved for
   one address apart from every other, so it would all stay behind, in a copy of the site that never changes again (sw.js opens it).
   At the old address, this notices and offers to take you to the new one with everything you've saved. It travels in the link itself,
   after the #, which browsers never send to a server. It arrives at move/index.html, which hands it to arrive() here.
   Your sign-in stays behind, so you sign in again. */
import { S, saveLocal, replaceS, addIn } from './store.js';
import { T0, esc } from './util.js';
import { read, write, drop, names, stopSaving } from './local.js';
import { pack, unpack } from './share.js';
import { print, unclaimed } from './sync/items.js';
import { configured, keptIn } from './sync/cloud.js';
import { openAccount } from './views/account.js';
import { saveFile } from './backup.js';
import { bar } from './bar.js';
import { notice } from './xp.js';

const LS = 'alevel-revision-v1', LOOKED = 'swotbook-moving', CAME = 'swotbook-came', BOX = 'swotbook-box';
/* about this address or this moment, or secret */
const STAY = ['alevel-auth', LOOKED, CAME, 'swotbook-cleared', 'swotbook-count', 'swotbook-faults', 'swotbook-reports', 'swotbook-same'];
const goes = k => /^(alevel|swotbook)-[\w-]+$/.test(k) && !STAY.includes(k);
const LONGEST = 9e5, BIGGEST = 2e7;   // letters in a link (some browsers stop at a million), and what it can unfold to

/* ---------- at the old address ---------- */
async function leave(to) {
  saveLocal(); const keys = {}; for (const k of names()) if (goes(k)) keys[k] = read(k);
  const code = await pack(JSON.stringify([1, {...keys, [LS]:JSON.stringify(S)}]));
  if (code.length < LONGEST) { location.href = to + 'move/#' + code; return; }
  saveFile(); bar('moved', 'You’ve saved too much to fit in a link, so it’s in a file with your downloads instead. At the new address, go to Settings, then Backup, then Restore, and choose it.', [['Go there', () => { location.href = to; }]]);
}
/* Has it moved? Looked up once a day by the part of the site that's kept on this device (sw.js), which only says so once the new address works */
function look() {
  const sw = navigator.serviceWorker?.controller, [day, at] = (read(LOOKED) || '').split(' '); if (window.claude || !sw || !navigator.onLine) return;
  if (day === T0()) { if (at) tell(at); return; }
  const {port1, port2} = new MessageChannel(); sw.postMessage('where', [port2]);
  port1.onmessage = ({data}) => { const to = data && data !== new URL('./', location.href).href ? data : ''; if (data) write(LOOKED, T0() + (to && ' ' + to)); if (to) tell(to); };
}
function tell(to) {
  const there = ['Go there', () => leave(to)], name = `<b>${esc(new URL(to).host)}</b>`;
  /* added to an iPhone's home screen, it keeps everything apart from Safari, and the new one will too: only an account joins them up */
  if (!navigator.standalone || !configured) return bar('moved', `Swotbook has a new address, ${name}. Everything you’ve saved will come with you.`, [there]);
  const say = `Swotbook has a new address, ${name}, so this icon won’t get new versions any more. `;
  if (keptIn()) bar('moved', say + 'Go there, add it to your home screen again, and sign in.', [there]);
  else bar('moved', say + 'Make a free account first, and everything will be there when you’ve added it to your home screen again.', [['Make a free account', () => openAccount('signup')], there]);
}

/* ---------- at the new one ---------- */
const nothing = () => !S.prefs.course && ![S.hw, S.ev, S.sess, S.my, S.decks, S.exq].some(L => L.length) && !Object.keys(S.srs).length;
let then = null;   // what to do once the page has started
/* before the page starts. move/arrive.js has left what came: a 1 if it's certain that the old address sent it, then the link's contents */
export async function arrive() {
  let box = ''; try { box = sessionStorage.getItem(BOX) || ''; sessionStorage.removeItem(BOX); } catch (e) {}
  if (!box) return;
  if (box === 'here') { then = here; return; }
  const sure = box[0] === '1', code = box.slice(1), id = print(code); if (read(CAME) === id) return;   // the same again, so it's all here already
  let keys, o; try { let v; [v, keys] = JSON.parse(await unpack(code, BIGGEST)); if (v !== 1) throw v; o = JSON.parse(keys[LS]); if (!Array.isArray(o.hw)) throw o; }
  catch (e) { then = () => bar('came', 'What you’d saved at Swotbook’s old address didn’t all arrive. It’s still there: go back and try again.', [['Go back', () => history.back()]]); return; }
  if (sure && nothing()) {
    write(CAME, id);
    if (!write(LS, keys[LS])) { replaceS(o); then = here; return; }   // this browser isn't saving anything: js/main.js says so
    for (const [k, v] of Object.entries(keys)) if (goes(k) && typeof v === 'string') write(k, v);
    stopSaving(); try { sessionStorage.setItem(BOX, 'here'); } catch (e) {}
    location.reload(); await new Promise(() => {});
  }
  /* anyone could have made the link, so ask. Only your progress is taken from it, checked like a backup */
  then = sure ? () => add(o, id) : () => bar('came', 'Have you just come from Swotbook’s old address? What you’d saved there can be added to what’s here.', [['Yes, add it', () => add(o, id)], ['No', null]]);
}
function here() {
  if (configured && !keptIn() && !unclaimed()) bar('came', 'Everything you’d saved has come with you. Sign in again, so that your devices stay in step.', [['Sign in', () => openAccount('signin')]]);
  else notice('Everything you’d saved has come with you.');
}
/* The same days are often in both: each keeps the bigger of its two counts, not one on top of the other */
function add(o, id) {
  const mine = S.stats.days; for (const [d, v] of Object.entries(o.stats?.days || {})) if (v && mine[d]) for (const n of ['n', 'ok', 'nw']) v[n] = Math.max(0, (+v[n] || 0) - (+mine[d][n] || 0));
  const undo = addIn(o); write(CAME, id); notice('What you’d saved at the old address has been added.', () => { drop(CAME); undo(); });
}

export function initMoved() { then?.(); then = null; look(); }
