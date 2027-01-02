/* Draws img/preview.jpg, the picture shown with a link to the site: the valley at the end of the day, with the three companions on the shore.
   It needs Playwright to set the words.   node tools/world/preview.mjs [file] */
import { createRequire } from 'module'; import { readFileSync } from 'fs'; import { join } from 'path'; import { fileURLToPath, pathToFileURL } from 'url'; import { still, few } from './stills.mjs'; import { png } from './png.mjs';
const root = join(fileURLToPath(import.meta.url), '../../..'), { chromium } = createRequire(pathToFileURL(process.cwd() + '/'))('playwright'), b64 = f => readFileSync(join(root, f)).toString('base64');
const W = 240, H = 126, who = [[{kind:'otter', age:3, pose:'up', tail:1, wear:'cap'}, 146, 122], [{kind:'fox', age:3, pose:'up', tail:2}, 182, 124], [{kind:'frog', age:3, pose:'sit', wear:'specs'}, 217, 122]];
const pic = png(few(still(W, H, 'gold', 272, 8, who, {days:40, orb:{x:.2, y:40, r:5, moon:false}}), 250)).toString('base64');
const b = await chromium.launch(), p = await b.newPage({viewport:{width:1200, height:630}});
await p.setContent(`<style>@font-face{font-family:P;src:url(data:font/woff2;base64,${b64('fonts/swot-pixel.woff2')})}
*{margin:0;box-sizing:border-box}body{position:relative;width:1200px;height:630px;overflow:hidden;font-family:P;color:#fff}.w{position:absolute;inset:0;width:1200px;height:630px;image-rendering:pixelated}
.c{position:absolute;left:50px;top:50px;width:560px;padding:35px 40px 40px;background:#1a1f3d;box-shadow:0 -5px #1a1f3d,0 5px #1a1f3d,-5px 0 #1a1f3d,5px 0 #1a1f3d,0 15px rgb(14 18 42/.36)}
.b{display:flex;align-items:center;gap:18px;font-size:44px;line-height:1}.b img{width:64px;height:64px;image-rendering:pixelated}h1{margin:30px 0 24px;font:400 73.33px/1.02 P}p{color:#c3cbe8;font-size:36.67px;line-height:1.15}</style>
<img class="w" src="data:image/png;base64,${pic}"><div class="c"><div class="b"><img src="data:image/png;base64,${b64('img/logo.png')}">Swotbook</div><h1>Free A level flashcards and exam questions</h1><p>AQA, Edexcel and OCR</p></div>`);
await p.evaluate(() => document.fonts.ready); await p.screenshot({path:process.argv[2] || join(root, 'img/preview.jpg'), type:'jpeg', quality:88}); await b.close();
