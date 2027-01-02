/* "Report a mistake", under a flashcard, quiz question, quick practice question or exam question once its answer is showing. What it
   said goes with the report (js/post.js), so whoever runs the site can see what you saw. Not on your own cards: those you can change.
   "Send a message" ([data-feedback], in Settings and at the foot of the page) goes the same way, for anything else. */
import { $, esc } from '../util.js';
import { popUp, popDown } from '../router.js';
import { notice } from '../xp.js';
import { canPost, report, browser } from '../post.js';
import { FEEDBACK_URL } from '../config.js';

const WHY = [['answer', 'The answer is wrong'], ['question', 'The question doesn’t make sense'], ['typo', 'There’s a typo, or it’s drawn wrongly'], ['course', 'It isn’t on my course'], ['other', 'Something else']];
const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="px" d="M4 4h4v2h-4zM16 4h4v2h-4zM6 6h4v2h-4zM14 6h4v2h-4zM8 8h8v2h-8zM10 10h4v4h-4zM8 14h8v2h-8zM6 16h4v2h-4zM14 16h4v2h-4zM4 18h4v2h-4zM16 18h4v2h-4z"/></svg>';
let dlg = null, at = {id:'', words:''};

const can = id => canPost() && /^[bpqk]:/.test(id || '');
/* id: a card's or question's, or 'k:' and what makes the same quick practice question again · words: what it says */
export function reportButton(id, words) { if (!can(id)) return ''; at = {id, words}; return '<button type="button" class="lk" data-report>Report a mistake</button>'; }
export const reportLine = (id, words) => (b => b && `<p class="under">${b}</p>`)(reportButton(id, words));
/* what a flashcard says. opts: the answers there were to choose from */
export const cardWords = (c, opts) => [c.q, 'Answer: ' + c.a, opts && 'Choices: ' + opts.join(' / ')].filter(Boolean).join('\n');
export const questionWords = q => [q.q, q.d && 'Data: ' + (typeof q.d === 'string' ? q.d : JSON.stringify(q.d)), 'Mark scheme: ' + q.ms.map(x => x.join(' ')).join(' / ')].filter(Boolean).join('\n');

const head = t => `<div class="sh-top"><div class="sh-head"><h2 id="rpTitle" tabindex="-1">${t}</h2><button type="button" class="hicon" data-x aria-label="Close">${X}</button></div></div>`;
function body() {
  const first = at.words.split('\n')[0];
  return `${head('Report a mistake')}
    <p class="rp-what">${esc(first.length > 160 ? first.slice(0, 157).trimEnd() + '…' : first)}</p>
    <form><fieldset class="rp-why"><legend>What’s wrong with it?</legend>${WHY.map(([v, t]) => `<label><input type="radio" name="rpWhy" value="${v}" required> ${t}</label>`).join('')}</fieldset>
      <label class="full">Anything to add? (optional)<textarea id="rpNote" rows="2" maxlength="1000" placeholder="What should it say?"></textarea></label>
      <div class="row"><button type="submit">Send</button></div></form>
    <p class="note">It goes to the student who runs Swotbook, with what the question said. Nothing about you is sent, so you won’t get a reply.</p>`;
}
const talk = () => `${head('Send a message')}
    <p class="rp-what">An idea, something that isn’t working, or anything else. It goes to the student who runs Swotbook.</p>
    <form data-talk><label class="full">Your message<textarea id="rpNote" rows="5" maxlength="850" required></textarea></label>
      <label class="full">Your email address, if you’d like a reply<input type="email" id="rpMail" autocomplete="email" maxlength="120"></label>
      <div class="row"><button type="submit">Send</button></div></form>
    <p class="note">The kind of browser you’re using goes with it, to help find the problem.</p>`;
const open = html => { dlg.innerHTML = html; popUp(dlg); $('rpTitle').focus({preventScroll:true}); };

export function initReport() {
  if (!canPost()) { document.querySelectorAll('[data-feedback]').forEach(a => { a.href = FEEDBACK_URL; a.target = '_blank'; a.rel = 'noopener'; }); return; }
  dlg = document.createElement('dialog'); dlg.className = 'sheet rp'; dlg.setAttribute('aria-labelledby', 'rpTitle'); document.body.append(dlg);
  document.addEventListener('click', e => {
    if (e.target.closest('[data-report]') && at.id) open(body());
    else if (e.target.closest('[data-feedback]') && !e.ctrlKey && !e.metaKey) { e.preventDefault(); open(talk()); }
  });
  dlg.addEventListener('click', e => {
    if (e.target.closest('[data-x]')) return popDown(dlg);
    if (e.target !== dlg) return; const r = dlg.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) popDown(dlg);
  });
  dlg.addEventListener('submit', e => {
    e.preventDefault(); const msg = e.target.hasAttribute('data-talk'), problem = msg ? 'message' : new FormData(e.target).get('rpWhy'), note = $('rpNote').value.trim(), mail = $('rpMail')?.value.trim(); if (!problem || (msg && !note)) return;
    report(msg ? {about:'message', problem, note:note + (mail ? '\nReply to: ' + mail : ''), words:`${browser()} · ${document.body.dataset.tab}`} : {about:at.id, problem, note, words:at.words}); popDown(dlg);
    notice(navigator.onLine ? msg ? 'Thanks for your message.' : 'Thanks. That helps everyone who uses it.' : 'Thanks. It’ll be sent when you’re back online.');
  });
}
