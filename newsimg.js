/* VESTARA — загрузка картинок новостей. Подключается одной строкой <script src="newsimg.js"></script> после army.js.
   Сервер картинок при перегрузке отдаёт картинку с английским текстом «подождите N секунд» (для браузера это обычная
   картинка, ошибки нет). Модуль запрашивает картинку сам, видит отказ (код 429/5xx), ждёт и пробует снова,
   а пока показывает вращающийся индикатор вместо английской надписи. */
(function(){
'use strict';
var RX=/^https:\/\/image\.pollinations\.ai\/prompt\//,CACHE={},FLY={},MAXWAIT=170000,GATE=12000;
function sleep(ms){return new Promise(function(r){setTimeout(r,ms);});}
function aspectOK(u,src){var m=/width=(\d+)&height=(\d+)/.exec(u);if(!m)return Promise.resolve(true);
 return new Promise(function(res){var im=new Image();im.onload=function(){var a=im.naturalWidth/(im.naturalHeight||1),b=(+m[1])/(+m[2]);res(Math.abs(a-b)/b<.15);};im.onerror=function(){res(false);};im.src=src;});}
/* запасной путь, если браузер не даёт читать ответ сервера: грузим как обычную картинку и сверяем пропорции */
async function viaImage(u,t0){var n=0;while(Date.now()-t0<MAXWAIT){var v=u+(u.indexOf('?')<0?'?':'&')+'_r='+(n++);
 if(await aspectOK(u,v)||Date.now()-t0>100000)return v;await sleep(8000);}return null;}
async function fetchOne(u){var t0=Date.now(),w=5000,tn=0;
 while(Date.now()-t0<MAXWAIT){var r=null;
  try{r=await fetch(u,{cache:'no-store'});}catch(e){if(++tn<2){await sleep(3000);continue;}return await viaImage(u,t0);}
  if(r.ok&&/^image\//.test(r.headers.get('content-type')||'')){var bu=URL.createObjectURL(await r.blob());
   if(await aspectOK(u,bu)||Date.now()-t0>100000)return bu;URL.revokeObjectURL(bu);}
  else{var ra=parseInt(r.headers.get('retry-after')||'0',10);w=ra>0?Math.min(ra,60)*1000+1000:Math.min(w*1.4,15000);}
  await sleep(w);}
 return null;}
function get(u){return FLY[u]||(FLY[u]=fetchOne(u).then(function(r){if(r)CACHE[u]=r;else delete FLY[u];return r;}));}

/* индикатор в рамке картинки */
var st=document.createElement('style');st.textContent='.pxl{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:110px;font:12px system-ui,sans-serif;opacity:.85;position:relative;z-index:3}'
 +'.pxl i{width:26px;height:26px;border:3px solid rgba(128,128,128,.3);border-top-color:currentColor;border-radius:50%;animation:pxs 1s linear infinite}@keyframes pxs{to{transform:rotate(360deg)}}.np-pic.pxw::before{display:none!important}';
document.head.appendChild(st);
function watch(img){if(!img||img.dataset.sl)return;var u=img.getAttribute('src')||'';if(!RX.test(u))return;img.dataset.sl='1';
 if(CACHE[u]){img.src=CACHE[u];return;}
 img.removeAttribute('src');clearTimeout(img._t);
 var box=img.closest('.np-pic'),sp=null;
 if(box||img.classList.contains('tb-img')){sp=document.createElement('div');sp.className='pxl';sp.innerHTML='<i></i><span>Загружаем изображение…</span>';img.parentNode.insertBefore(sp,img);if(box)box.classList.add('pxw');}
 get(u).then(function(r){if(sp)sp.remove();if(box)box.classList.remove('pxw');if(!img.isConnected)return;
  if(r)img.src=r;else{img.dataset.st='3';if(window.paxImgFallback)paxImgFallback(img);}});}
if(window.MutationObserver)new MutationObserver(function(ms){ms.forEach(function(m){if(m.type==='attributes'){if(m.target.tagName==='IMG')watch(m.target);return;}
 m.addedNodes.forEach(function(n){if(n.nodeType!==1)return;if(n.tagName==='IMG')watch(n);else if(n.querySelectorAll)n.querySelectorAll('img').forEach(watch);});});})
 .observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});

/* общая «закрутка»: пока готовится фото, новость не выскакивает с английской надписью */
var busyS=null;
function busy(msg){var L=document.getElementById('loading'),tx=L&&L.lastElementChild;if(!L||!tx||busyS)return;busyS={was:L.classList.contains('show'),t:tx.textContent};tx.textContent=msg;L.classList.add('show');}
function idle(){var L=document.getElementById('loading'),tx=L&&L.lastElementChild;if(!busyS||!L||!tx){busyS=null;return;}tx.textContent=busyS.t;if(!busyS.was)L.classList.remove('show');busyS=null;}
function wrap(){var o=window.showBreakingNews;if(typeof o!=='function')return false;if(o._px)return true;
 window.showBreakingNews=function(text,url){var self=this,a=arguments,done=false;
  if(!url||!RX.test(String(url))||CACHE[url])return o.apply(self,a);
  busy('Печатаем выпуск… готовим фото');
  function go(){if(done)return;done=true;idle();o.apply(self,a);}
  get(url).then(go,go);setTimeout(go,GATE);};
 window.showBreakingNews._px=1;return true;}
var t=0,iv=setInterval(function(){if(wrap()||++t>40)clearInterval(iv);},250);wrap();
window.PAX_NEWSIMG={get:get,cache:CACHE};
})();
