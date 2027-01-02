/* the website won't run inside someone else's page, where it could be hidden under something you're tapping: js/main.js stops and offers
   a link instead. The copy in Claude does run inside a page, and doesn't have the content policy tag */
if(self!==top&&document.querySelector('meta[http-equiv="Content-Security-Policy"]'))document.documentElement.setAttribute('data-framed','');
/* the saved look (Settings > Appearance), applied before the page draws; js/look.js keeps it in step */
try{var s=(JSON.parse(localStorage.getItem('alevel-revision-v1'))||{}).prefs||{},o=s.look||{},r=document.documentElement,t=o.theme||'auto',h=r.getAttribute('data-theme');
r.setAttribute('data-look',t==='dark'||(t==='auto'&&(h?h==='dark':matchMedia('(prefers-color-scheme: dark)').matches))?'dark':'light');
if(s.course||window.claude)r.setAttribute('data-in','');   /* been before: no intro page */
if(/^#take=/.test(location.hash))r.setAttribute('data-take','');   /* nor for someone who's just come from a subject's page */
if(o.accent)r.setAttribute('data-accent',o.accent);if(o.font&&o.v>=4)r.setAttribute('data-font',o.font);if(o.motion)r.setAttribute('data-motion',o.motion);
var z={s:.92,l:1.1,xl:1.2}[o.size];if(z)r.style.zoom=z;
var k=localStorage.getItem('swotbook-sky');if(k&&/^(#[0-9a-f]{6}){2}$/.test(k)){r.style.setProperty('--sky',k.slice(0,7));r.style.setProperty('--turf',k.slice(7));}   /* the sky and the grass as they were last time, until the picture's ready (js/world/world.js) */
}catch(e){}
/* Part of the site didn't arrive, or the browser is too old to run it: say so, instead of leaving a page that does nothing. The
   first time, it just tries again by itself. data-tab is there once the app has started (js/router.js) */
(function(){
  var SAFE=' Nothing you\u2019ve saved is lost.',wait=0,SAY={
    lost:'Swotbook didn\u2019t finish loading. Check your internet, then try again.'+SAFE,
    mixed:'Swotbook was being updated just as you opened it. Wait a minute, then try again.'+SAFE,
    stuck:'Swotbook didn\u2019t start. Try again, or open it in another browser.'+SAFE,
    old:'This browser is too old to run Swotbook. Update it, or open '+location.host+' in a newer one.'};
  function say(k){
    var b=document.getElementById('bar'),p=document.createElement('p'),x=document.createElement('button');
    b.textContent='';b.hidden=false;p.textContent=SAY[k];b.appendChild(p);if(k==='old')return;
    x.type='button';x.textContent='Try again';x.onclick=function(){x.disabled=true;again(k,0);};b.appendChild(x);
  }
  /* mixed: some of its files are from before an update and some from after, so they're all fetched afresh before it's opened again */
  function again(k,ms){
    var L=k==='mixed'&&self.fetch?document.querySelectorAll('link[rel=modulepreload]'):[],n=L.length+1,i,done=function(){if(!--n)location.reload();};
    for(i=0;i<L.length;i++)fetch(L[i].href,{cache:'reload'}).then(done,done);
    setTimeout(done,ms);
  }
  var up=function(){return document.body&&document.body.getAttribute('data-tab');};
  addEventListener('error',function(e){
    var m=e.message||'',K='swotbook-again',k=e.target&&e.target.tagName==='SCRIPT'?'lost':/export named|binding name/i.test(m)?'mixed':/SyntaxError/.test(m)?'old':'stuck';
    if(!document.getElementById('bar')||up())return;
    /* a fault in the site's own code, which may still start: give it a few seconds */
    if(k==='stuck'){if(!wait&&(e.filename||'').indexOf(location.origin+'/')===0)wait=setTimeout(function(){if(!up())say(k);},4000);return;}
    if(k!=='old')try{if(!sessionStorage.getItem(K)){sessionStorage.setItem(K,'1');again(k,1500);return;}}catch(err){}
    say(k);
  },true);
})();
/* A button tapped on the intro page before the app was ready: it's pressed as soon as it can be (js/main.js says when) */
(function(){var tap='',D=document;
  D.addEventListener('click',function(e){
    var b=!D.body.getAttribute('data-tab')&&e.target.closest&&e.target.closest('[data-start],[data-acc]');if(!b)return;
    if(tap)D.querySelector(tap).removeAttribute('aria-busy');tap=b.hasAttribute('data-start')?'[data-start]':'[data-acc='+b.getAttribute('data-acc')+']';b.setAttribute('aria-busy','true');
  },true);
  D.addEventListener('swot-ready',function(){var L=D.querySelectorAll('[aria-busy=true]'),i,b;for(i=0;i<L.length;i++)L[i].removeAttribute('aria-busy');b=tap&&D.querySelector('#wlc '+tap);tap='';if(b)b.click();});
})();
