/* The database setup page: copies schema.sql, opens the right pages of the project in js/config.js, and says whether it worked. */
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../js/config.js';
const $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms));
/* the last table schema.sql makes: once that's there, so is everything else */
const LAST = 'faults';

const at = `https://supabase.com/dashboard/project/${new URL(SUPABASE_URL).hostname.split('.')[0]}/`;
$('dbOpen').href = at + 'sql/new'; $('dbLimits').href = at + 'auth/rate-limits';

fetch('schema.sql', {cache:'no-cache'}).then(r => { if (!r.ok) throw r; return r.text(); }).then(t => { $('dbText').value = t; $('dbCopy').disabled = false; })
  .catch(() => { $('dbSaid').textContent = 'The setup didn’t load. Check your internet, then open this page again.'; });
$('dbCopy').addEventListener('click', async () => {
  const said = t => { $('dbSaid').textContent = t; }, t = $('dbText');
  try { await navigator.clipboard.writeText(t.value); said('Copied. Now do step 2.'); }
  catch (e) { t.closest('details').open = true; t.focus(); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (_) {} said(ok ? 'Copied. Now do step 2.' : 'It’s selected in the box below. Copy it from there.'); }
});

/* 'yes', 'no', or '' if there's no telling. It asks for a table that nobody is allowed to read: the answer is "not allowed" when it's
   there, and "no such table" when it isn't. Nothing is changed or counted */
async function there() {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${LAST}?limit=1`, {headers:{apikey:SUPABASE_ANON_KEY}, cache:'no-store'}), code = r.ok ? '' : (await r.json()).code;
    return r.ok || code === '42501' ? 'yes' : code === 'PGRST205' || code === '42P01' ? 'no' : '';
  } catch (e) { return ''; }
}
const NOW = {yes:'It’s all there. Deleting an account, reports, the daily count and faults are switched on, and there’s nothing to do on this page.', no:'It isn’t there yet. Follow the steps below.', '':'The database didn’t answer. Check your internet. If that’s fine, the project may be paused: open Supabase and look.'};
const say = x => { $('dbNow').textContent = NOW[x]; $('dbNow').dataset.is = x || 'lost'; };
$('dbCheck').addEventListener('click', async () => {
  const b = $('dbCheck'); b.disabled = true; $('dbNow').textContent = 'Checking…'; let x = 'no';
  for (let i = 0; i < 5 && x === 'no'; i++) { if (i) await sleep(2000); x = await there(); }   // a new table takes a few seconds to be noticed
  say(x); if (x === 'no') $('dbNow').textContent = 'It isn’t there yet. Copy it again, paste it, press Run, and look for “Success. No rows returned”.';
  b.disabled = false; $('dbNow').scrollIntoView({block:'center'});
});
say(await there());
