/* The privacy page's tick box for the daily count and faults, and its form for sending a message (js/post.js). */
import { counting, setCounting, askedNotTo, canPost, report, browser } from './post.js';
const $ = id => document.getElementById(id);

const box = $('pgCount'), say = () => { $('pgCountSay').textContent = askedNotTo() ? 'Your browser asks sites not to track you, so this is off.' : box.checked ? '' : 'Neither is sent from this device any more.'; };
box.checked = counting(); box.disabled = askedNotTo(); say();
box.addEventListener('change', () => { setCounting(box.checked); say(); });

$('pgForm').addEventListener('submit', async e => {
  e.preventDefault(); const note = $('pgNote').value.trim(), mail = $('pgMail').value.trim(), b = e.target.querySelector('button'); if (!note || !canPost()) return;
  b.disabled = true; const gone = await report({about:'message', problem:'message', note:note + (mail ? '\nReply to: ' + mail : ''), words:browser()}); b.disabled = false; $('pgNote').value = '';
  $('pgSaid').textContent = gone ? 'Thanks. Your message has been sent.' : 'Thanks. Your message is saved here, and will be sent the next time you open Swotbook with the internet on.';
});
