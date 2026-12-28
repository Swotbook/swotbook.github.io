/* A link tapped in Snapchat, Instagram, TikTok and so on opens in a small browser inside that app. What a website saves in there can't be
   seen from Safari or Chrome, so somebody who started in it and came back another way would think everything had gone. They're told before
   they start (js/views/welcome.js), and again once there's something to lose (js/views/account.js). */
const ua = navigator.userAgent;
const APPS = [[/Instagram/, 'Instagram'], [/Snapchat/i, 'Snapchat'], [/musical_ly|trill_|TikTok|Bytedance/i, 'TikTok'], [/MessengerForiOS|Orca-Android/, 'Messenger'],
  [/FBA[NV]|FB_IAB/, 'Facebook'], [/Twitter for/, 'X'], [/Pinterest/, 'Pinterest'], [/Reddit/, 'Reddit'], [/LinkedInApp/, 'LinkedIn'], [/GSA\//, 'the Google app']];
const own = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;   // on a home screen
/* 'Snapchat', or 'another app' if it doesn't say which. '' in an ordinary browser, and in the copy inside Claude */
export const inside = window.claude || own ? '' : APPS.find(([r]) => r.test(ua))?.[1] ||
  (/; wv\)/.test(ua) || (/iPhone|iPad|iPod/.test(ua) && !/Safari\//.test(ua)) ? 'another app' : '');
export const usual = /iPhone|iPad|iPod|Macintosh/.test(ua) ? 'Safari' : 'your usual browser';

/* the address this page was opened at, with the deck, challenge or subject in it if that's what the link was for */
const link = location.origin + location.pathname + (/^#(deck|beat|take)=/.test(location.hash) ? location.hash : '');
/* false if this browser won't let a page copy anything */
export async function copyLink() {
  try { await navigator.clipboard.writeText(link); return true; } catch (e) {}
  const t = document.createElement('textarea'); t.value = link; t.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
  document.body.append(t); t.select(); t.setSelectionRange(0, link.length);
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
  t.remove(); return ok;
}
