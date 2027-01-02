/* Gets a release ready: run it after changing anything, before committing.
     node tools/release.mjs 48        for version 48
     node tools/release.mjs --check   only says whether everything is up to date
   It writes sw.js's list of files and their fingerprints (a file that doesn't match its fingerprint is never kept on anyone's device,
   so if this isn't run, nobody's offline copy updates), the version in js/config.js, three parts of index.html (the version, the list of the
   code to start downloading straight away, and the intro page's words), what there is to do in each topic for the path (js/data/stock.js,
   from tools/stock.mjs), and the pages for search engines (tools/pages.mjs). */
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), at = f => path.join(ROOT, f), read = f => fs.readFileSync(at(f), 'utf8');
const check = process.argv.includes('--check'), version = process.argv.slice(2).find(x => /^\d+$/.test(x));
if (!check && !version) { console.error('Which version? For example: node tools/release.mjs 48'); process.exit(2); }

const walk = dir => fs.readdirSync(at(dir), {withFileTypes:true}).flatMap(d => d.isDirectory() ? walk(`${dir}/${d.name}`) : [`${dir}/${d.name}`]).sort();
/* only kept once it's been used: what one subject needs, the sign-in library, the fonts for other alphabets */
const later = [/^js\/data\/(cards|questions|wrong|practice)-/, /^js\/(data\/)?weak\.js$/, /^js\/lib\//, /^fonts\/.*latin-ext/, /^fonts\/(space-grotesk|source-serif-4-greek)/];
const all = ['index.html', 'manifest.json', ...walk('css'), 'img/logo.png', 'img/icons.png', ...walk('fonts').filter(f => f.endsWith('.woff2')), ...walk('js').filter(f => f.endsWith('.js') && f !== 'js/page.js' && (!f.startsWith('js/lib/') || f === 'js/lib/supabase.js')), ...walk('js/lib').filter(f => /\/(pdf|photo)\//.test(f))];
const isLater = f => later.some(r => r.test(f));

/* the code the page starts with: main.js and everything it imports, in the order it's needed */
const seen = new Set(); (function follow(f) {
  if (seen.has(f)) return; seen.add(f);
  for (const m of read(f).matchAll(/^(?:import|export)\b(?:[^;'"]*?\bfrom)?\s*['"](\.[^'"]+\.js)['"]/gm)) follow(path.posix.normalize(path.posix.join(path.posix.dirname(f), m[1])));
})('js/main.js');
for (const f of seen) if (!fs.existsSync(at(f))) { console.error(`${f} is imported but isn’t there`); process.exit(1); }

/* the version, which goes with reports of mistakes */
const V = version || /revision-v(\d+)/.exec(read('sw.js'))?.[1], conf = read('js/config.js').replace(/(export const VERSION = ')[^']*/, `$1${V}`), late = conf !== read('js/config.js');
if (!check && late) fs.writeFileSync(at('js/config.js'), conf);

/* what there is to do in each topic, which the path's steps are made from */
const { stock } = await import('./stock.mjs'), STOCK = 'js/data/stock.js', list2 = await stock(), moved = read(STOCK) !== list2;
if (!check && moved) fs.writeFileSync(at(STOCK), list2);

const between = (text, a, b, put) => { const i = text.indexOf(a), j = text.indexOf(b, i); if (i < 0 || j < 0) throw new Error(`can’t find ${a}`); return text.slice(0, i + a.length) + put + text.slice(j); };
/* the intro page, ready to read before any code has loaded. Lines are cut at the tags, only to keep the file readable */
const { intro } = await import('../js/views/intro.js');
let page = between(read('index.html'), '<!-- code -->\n', '<!-- end of code -->', [...seen].map(f => `<link rel="modulepreload" href="${f}" fetchpriority="low">\n`).join(''));
page = page.replace(/<html lang="en-GB"[^>]*>/, `<html lang="en-GB" data-v="${V}">`);   // js/same.js
page = between(page, '<!-- intro -->\n', '<!-- end of intro -->', intro().replace(/^\s+/gm, '').trim() + '\n');
const print = body => crypto.createHash('sha256').update(body).digest('hex').slice(0, 16);
const list = fs => '{\n' + fs.map(f => `  '${f}':'${print(f === 'index.html' ? page : fsRead(f))}'`).join(',\n') + '\n}', fsRead = f => fs.readFileSync(at(f));
const core = list(all.filter(f => !isLater(f))), more = list(all.filter(isLater)), was = read('sw.js'), v = V;
const sw = between(was, '/* list */\n', '/* end of list */', `const CACHE = 'revision-v${v}-${print(core + more).slice(0, 6)}';\nconst CORE = ${core};\nconst MORE = ${more};\n`);

/* the pages for each subject and exam board. One for a course that's gone goes too */
const { pages } = await import('./pages.mjs'), P = await pages(), gone = fs.existsSync(at('revise')) ? walk('revise').filter(f => !P.has(f)) : [], old = [...P].filter(([f, t]) => !fs.existsSync(at(f)) || read(f) !== t).map(([f]) => f);
const stale = [late && 'js/config.js', moved && STOCK, page !== read('index.html') && 'index.html', sw !== was && 'sw.js', (old.length || gone.length) && `${old.length + gone.length} of the subject pages`].filter(Boolean);
if (check) { console.log(stale.length ? `Out of date: ${stale.join(' and ')}. Run node tools/release.mjs ${v}` : `Up to date: version ${v}, ${all.length} files`); process.exit(stale.length ? 1 : 0); }
fs.writeFileSync(at('index.html'), page); fs.writeFileSync(at('sw.js'), sw);
for (const f of old) { fs.mkdirSync(path.dirname(at(f)), {recursive:true}); fs.writeFileSync(at(f), P.get(f)); }
for (const f of gone) fs.rmSync(at(f));
console.log(`Version ${v}: ${all.length} files, ${all.filter(f => !isLater(f)).length} for everyone and ${all.filter(isLater).length} when they’re needed. ${seen.size} start downloading straight away. ${P.size} files for search engines, ${old.length} of them new or changed.`);
