/* Looks at the live site the way a visitor's browser does, and says if anything is wrong:
     node tools/live.mjs            everything, in about a minute
     node tools/live.mjs quick      without opening it in a browser
   It only reads. It never signs in, and nobody it pretends to be is added to the count of visitors. The browser part needs
   Playwright (npm install -g playwright, then npx playwright install chromium) and is left out without it.
   It works on its own, outside this folder. It ends with "All good", or with a list of what's wrong. */
import { createRequire } from 'node:module'; import { createHash } from 'node:crypto'; import { execSync } from 'node:child_process'; import path from 'node:path';
const SITE = 'https://swotbook.github.io/', NEWEST = 'https://raw.githubusercontent.com/Swotbook/swotbook.github.io/claude/laughing-curie-b3pgzm/sw.js', quick = process.argv.includes('quick'), wrong = [], sleep = ms => new Promise(r => setTimeout(r, ms));
const good = (ok, yes, no) => { if (!ok) wrong.push(no); console.log(ok ? '✓ ' + yes : '✗ ' + no); return ok; }, print = b => createHash('sha256').update(b).digest('hex').slice(0, 16);
/* asks up to four times, so a moment of bad internet isn't taken for a broken site */
const get = async (url, o) => { let why; for (let i = 0; i < 4; i++) { if (i) await sleep(4000 * i); try { const r = await fetch(url, {...o, signal:AbortSignal.timeout(30000)}), body = Buffer.from(await r.arrayBuffer()); if (r.status < 500) return {status:r.status, body, text:body.toString('utf8')}; why = 'it answered ' + r.status; } catch (e) { why = e.cause?.code || e.message; } } return {status:0, body:Buffer.alloc(0), text:'', why}; };

/* 1. the pages */
const home = await get(SITE), h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(home.text)?.[1].replace(/<[^>]+>/g, '').trim();
good(home.status === 200 && /Swotbook/.test(home.text) && h1, `The first page opens: “${h1}”`, `The first page doesn’t open properly (${home.why || home.status})`);
const sw = await get(SITE + 'sw.js?' + Date.now()), cache = s => /const CACHE = '([^']+)'/.exec(s)?.[1], live = cache(sw.text), files = [...sw.text.matchAll(/^\s+'([^']+)':'([0-9a-f]{16})'/gm)].map(m => m.slice(1));
if (good(live && files.length > 100, `It’s version ${/v(\d+)/.exec(live || '')?.[1]}, with ${files.length} files`, 'The list of the site’s files is missing (sw.js)')) {
  const newest = cache((await get(NEWEST)).text); if (newest) good(newest === live, 'That’s the newest version', `GitHub has a newer version than the live site: ${newest}, not ${live}. If it was sent more than an hour ago, GitHub Pages is stuck`);
  const todo = [...files], bad = []; await Promise.all([1, 2, 3, 4].map(async () => { for (let f; f = todo.shift();) { const r = await get(SITE + f[0]); if (r.status !== 200 || print(r.body) !== f[1]) bad.push(f[0]); } })); good(!bad.length, 'Every file is there, and none has changed', `${bad.length} of its files are missing or aren’t the ones that were released: ${bad.slice(0, 6).join(', ')}`);
}
const map = [...(await get(SITE + 'sitemap.xml')).text.matchAll(/<loc>([^<]+)/g)].map(m => m[1]), shut = []; for (const u of new Set([...map, SITE + 'privacy.html', SITE + 'supabase/'])) if ((await get(u)).status !== 200) shut.push(u); good(map.length > 15 && !shut.length, `The privacy page and the ${map.length} pages search engines are told about all open`, shut.length ? 'These pages don’t open: ' + shut.slice(0, 5).join(', ') : 'The list of pages for search engines is missing (sitemap.xml)');

/* 2. the accounts. The address and the public key are the ones in the site's own code */
const conf = (await get(SITE + 'js/config.js')).text, DB = /SUPABASE_URL = '([^']+)'/.exec(conf)?.[1], KEY = /SUPABASE_ANON_KEY = '([^']+)'/.exec(conf)?.[1];
if (DB && KEY) { const headers = {apikey:KEY}, say = await get(DB + '/auth/v1/settings', {headers}); let set; try { set = JSON.parse(say.text); } catch (e) {}
  if (good(say.status === 200 && set, 'Accounts are working', `Accounts aren’t working (${say.why || say.status}). On the free plan Supabase puts a project to sleep after a week when nobody uses it: open it in Supabase and press Restore`)) {
    good(!set.disable_signup, 'New people can sign up', 'Sign-ups are turned off in Supabase');
    const peek = await get(DB + '/rest/v1/items?select=*&limit=1', {headers}); let rows; try { rows = JSON.parse(peek.text); } catch (e) {} good(!(Array.isArray(rows) && rows.length), 'A stranger can’t read anybody’s progress', 'A STRANGER CAN READ STUDENTS’ PROGRESS. This is urgent: run supabase/schema.sql again'); good(peek.status && peek.status < 500, 'The database answers', `The database doesn’t answer (${peek.why || peek.status})`);
    const setup = await get(DB + '/rest/v1/rpc/save', {method:'POST', headers:{...headers, 'content-type':'application/json'}, body:'{"things":[]}'}); if (/PGRST202/.test(setup.text)) console.log('  (The database set-up at ' + SITE + 'supabase/ hasn’t been done yet. That’s not a fault.)');
  } }

/* 3. a first visit, on a phone */
let pw; if (!quick) { const need = createRequire(import.meta.url); for (const from of ['playwright', () => path.join(execSync('npm root -g').toString().trim(), 'playwright')]) try { pw ||= need(typeof from === 'string' ? from : from()); } catch (e) {} if (!pw) console.log('  (No Playwright here, so it wasn’t opened in a browser.)'); }
if (pw) { const b = await pw.chromium.launch(), visit = async () => { const c = await b.newContext({viewport:{width:390, height:844}, isMobile:true, hasTouch:true}), p = await c.newPage(), errs = []; p.setDefaultTimeout(25000); p.on('pageerror', e => errs.push(e.message)); await c.route(/supabase\.co/, r => r.fulfill({status:200, contentType:'application/json', body:'{}', headers:{'access-control-allow-origin':'*', 'access-control-allow-headers':'*'}}));
    let at = 'opening it'; try { await p.goto(SITE); await p.waitForFunction(() => document.body?.dataset.tab === 'welcome'); at = 'picking subjects'; await p.click('[data-start]'); for (const [k, x] of [['ma', 'edexcel'], ['ph', 'aqa'], ['ge', 'edexcel']]) await p.click(`[data-k="${k}"][data-b="${x}"]`); await p.click('.years button >> nth=0'); await p.click('#wGo'); await p.click('[data-from="made"]'); await p.click('#wOpt'); at = 'the plan on Today'; await p.waitForFunction(() => document.body.dataset.tab === 'today' && /flashcards/i.test(document.getElementById('dayPlan').textContent));
      at = 'a flashcard'; await p.evaluate(() => import('/js/views/study.js').then(m => m.startSession('t:ma-proof'))); await p.waitForFunction(() => document.getElementById('sQ')?.textContent.trim().length > 5); at = 'opening it with no internet'; await p.waitForFunction(async () => (await caches.keys()).some(k => /^revision-v/.test(k)) && (await navigator.serviceWorker.ready).active?.state === 'activated', null, {timeout:60000}); await sleep(1500); await c.setOffline(true); await p.reload().catch(() => {}); await p.waitForFunction(() => !!document.body?.dataset.tab); return errs.length ? 'there were errors: ' + errs.slice(0, 2).join('; ') : ''; } catch (e) { return `it stopped at ${at}: ${e.message.split('\n')[0]}${errs.length ? ' (' + errs[0] + ')' : ''}`; } finally { await c.close(); } };
  let say = await visit(); if (say) { await sleep(8000); say = await visit(); } good(!say, 'A new student can pick subjects, get a plan, turn over a flashcard, and open it with no internet', 'A first visit goes wrong: ' + say); await b.close(); }

console.log(wrong.length ? `\n${wrong.length} thing${wrong.length > 1 ? 's' : ''} wrong:\n- ${wrong.join('\n- ')}` : '\nAll good'); process.exit(wrong.length ? 1 : 0);
