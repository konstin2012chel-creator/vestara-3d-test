/* VESTARA — модуль армии v1. Подключается одной строкой <script src="army.js"></script>.
   Строит иерархию (армия > корпус > дивизия > полк > батальон) из существующих армий Генштаба,
   офицеров с портретами, и делит новости на общие (без названий частей) и новости страны. */
(function(){
'use strict';
var LV=[{n:'Батальон',x:'I',r:2},{n:'Полк',x:'III',r:3},{n:'Дивизия',x:'XX',r:4},{n:'Корпус',x:'XXX',r:5},{n:'Армия',x:'XXXX',r:6}];
var RK=['Лейтенант','Капитан','Майор','Полковник','Генерал-майор','Генерал-лейтенант','Генерал','Фельдмаршал'];
var TY={inf:'пехотн',art:'артиллерийск',cav:'кавалерийск',arm:'танков'};
var NM={ru:{f:['Александр','Николай','Пётр','Иван','Михаил','Сергей','Дмитрий','Георгий'],s:['Волков','Орлов','Громов','Соколов','Ветров','Зубов','Резников','Краснов','Беляев','Суворин']},
 de:{f:['Карл','Фридрих','Эрих','Вильгельм','Георг','Генрих','Пауль','Отто'],s:['фон Брандт','Кремер','Лютц','Штайнер','фон Рихтер','Хартман','Вебер','Нойманн','Бауэр','Кессель']},
 fr:{f:['Жан','Луи','Анри','Шарль','Пьер','Андре','Жорж','Морис'],s:['Дюваль','Леклер','Моро','Бертран','Фурнье','Рене','Лефевр','Дюбуа','Ришар','Гаспар']},
 en:{f:['Джон','Уильям','Джеймс','Чарльз','Эдвард','Томас','Артур','Генри'],s:['Хартли','Беннет','Уокер','Грэм','Фостер','Престон','Кларк','Эллис','Мэйсон','Томпсон']}};
var open={}, tab='oob', box=null, layer=null, mk={}, anim=null;
function pick(a){return a[Math.floor(Math.random()*a.length)];}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function lang(c){c=String(c||'');if(/Герман|рейх|ФРГ|ГДР|Австр/.test(c))return'de';if(/Франц/.test(c))return'fr';if(/Британ|Великобр|США|Австрал/.test(c))return'en';return'ru';}
function hue(s){var h=0;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return h%360;}
function gen(c){c=String(c||'');if(/^[А-ЯЁ]{2,}$/.test(c))return c;if(/ая империя$/.test(c))return c.replace(/ая империя$/,'ой империи');
 if(/ия$/.test(c))return c.replace(/ия$/,'ии');if(/а$/.test(c))return c.replace(/а$/,'ы');if(/я$/.test(c))return c.replace(/я$/,'и');
 if(/[ьй]$/.test(c))return c.slice(0,-1)+'я';return /[бвгджзклмнпрстфхцчшщ]$/.test(c)?c+'а':c;}
function canMutate(){if(window.isMultiplayer&&!window.isHost){window.toast&&toast('Изменения доступны хосту');return false;}return true;}
function persist(){try{window.persistPax&&persistPax();}catch(e){}}

/* ---------- данные ---------- */
function officer(rank,c){var L=NM[lang(c)];return{id:'o'+(S().seq++),nm:pick(L.f)+' '+pick(L.s),rk:rank,sd:Math.floor(Math.random()*1e6),c:c};}
function S(){return G&&G.player?(G.armyx||(G.armyx=init())):null;}
function init(){
 var x=G.gov&&G.gov.x&&G.gov.x.ar||[{n:'1-я армия'},{n:'2-я армия'},{n:'3-я армия'}];
 var s=G.armyx={u:[],o:[],seq:1,cnt:[0,0,0,0,0],mode:'managed',news:[]};
 var men=Math.round(300+(G.stats&&G.stats.military||50)*5),types=['inf','inf','art','cav','arm'];
 s.cic=officer(7,G.player);s.o.push(s.cic);
 x.forEach(function(a){var ar=node(4,null,'inf',0,a.n);
  for(var k=0;k<3;k++){var kp=node(3,ar.id,'inf');
   for(var d=0;d<3;d++){var dv=node(2,kp.id,'inf');
    for(var r=0;r<3;r++){var t=types[(r+d+k)%5],rg=node(1,dv.id,t);
     for(var b=0;b<3;b++)node(0,rg.id,t,men);}}}});
 return s;}
function node(l,p,t,men,name){var s=G.armyx,n=++s.cnt[l],fem=l===2||l===4;
 var nm=name||(n+'-'+(fem?'я ':'й ')+(l<4&&l>0&&l!==3?TY[t]+(fem?'ая ':'ый '):'')+LV[l].n.toLowerCase());
 var o=officer(LV[l].r,G.player);s.o.push(o);
 var u={id:'u'+(s.seq++),n:nm,l:l,p:p,t:t,m:men||0,o:o.id,nh:0};s.u.push(u);return u;}
function kids(id){return S().u.filter(function(u){return u.p===id;});}
function men(u){return u.l===0?u.m:kids(u.id).reduce(function(a,k){return a+men(k);},0);}
function off(id){return S().o.filter(function(o){return o.id===id;})[0];}

/* ---------- изображения ---------- */
function portrait(o,sz){var h=hue(o.c||''),sd=o.sd,sk=['#e8c39e','#d9a679','#c68e63','#f1d3b3'][sd%4],uc='hsl('+h+',35%,'+(o.rk>=6?28:36)+'%)',st='';
 for(var i=0;i<Math.max(0,Math.min(5,o.rk-2));i++)st+='<circle cx="'+(10+i*5)+'" cy="57" r="1.8" fill="#f2c94c"/><circle cx="'+(54-i*5)+'" cy="57" r="1.8" fill="#f2c94c"/>';
 var mus=sd%2?'<path d="M25 40q7-4 14 0" stroke="#3a2a1c" stroke-width="2.4" fill="none"/>':'',
  cap=o.rk>=7?'#f2c94c':o.rk>=4?'#caa23a':'#6d5d3a';
 return '<svg width="'+sz+'" height="'+sz+'" viewBox="0 0 64 64" style="border-radius:8px;background:hsl('+h+',25%,18%);border:'+(o.rk>=7?'2px solid #f2c94c':'1px solid #555')+'">'
 +'<path d="M6 64q2-18 26-18t26 18z" fill="'+uc+'"/>'+st+'<rect x="29" y="40" width="6" height="8" fill="'+sk+'"/>'
 +'<ellipse cx="32" cy="29" rx="11" ry="13" fill="'+sk+'"/><circle cx="27.5" cy="29" r="1.4" fill="#222"/><circle cx="36.5" cy="29" r="1.4" fill="#222"/>'+mus
 +'<path d="M19 22q13-14 26 0z" fill="'+uc+'"/><rect x="18" y="21" width="28" height="4" rx="2" fill="'+cap+'"/></svg>';}
function emblem(u){var c='hsl('+hue(G.player)+',45%,35%)',sh={inf:'<path d="M4 6L36 22M36 6L4 22" stroke="#fff" fill="none"/>',art:'<circle cx="20" cy="14" r="4" fill="#fff"/>',cav:'<path d="M4 22L36 6" stroke="#fff"/>',arm:'<ellipse cx="20" cy="14" rx="9" ry="5" fill="none" stroke="#fff"/>'};
 return '<svg width="40" height="30" viewBox="0 0 40 30"><text x="20" y="7" font-size="7" fill="#ccc" text-anchor="middle">'+LV[u.l].x+'</text><rect x="3" y="8" width="34" height="20" fill="'+c+'" stroke="#fff"/><g transform="translate(0,6)">'+(u.l===4?'<path d="M4 6L36 22M36 6L4 22" stroke="#fff" fill="none"/>':sh[u.t])+'</g></svg>';}

/* ---------- интерфейс ---------- */
function row(u,d){var o=off(u.o),k=kids(u.id),op=open[u.id];
 var h='<div style="display:flex;gap:8px;align-items:center;padding:6px 4px 6px '+(4+d*14)+'px;border-bottom:1px solid #2a2f3a">'
 +(k.length?'<span data-a="tog" data-i="'+u.id+'" style="cursor:pointer;width:14px">'+(op?'▾':'▸')+'</span>':'<span style="width:14px"></span>')
 +emblem(u)+'<div style="flex:1;min-width:0"><b>'+esc(u.n)+'</b><div style="font-size:12px;color:#9aa3b2">'+men(u).toLocaleString('ru')+' чел.'+(o?' · '+RK[o.rk]+' '+esc(o.nm):'')+'</div></div>'
 +(o?portrait(o,34):'')+'<span style="white-space:nowrap">'
 +(u.l>0?'<button data-a="add" data-i="'+u.id+'" title="Добавить подчинённого">＋</button>':'')
 +'<button data-a="ren" data-i="'+u.id+'" title="Переименовать">✎</button><button data-a="cmd" data-i="'+u.id+'" title="Сменить командира">🎖</button>'
 +'<button data-a="nw" data-i="'+u.id+'" title="Упоминать в новостях страны">'+(u.nh?'🔕':'📰')+'</button>'
 +'<button data-a="del" data-i="'+u.id+'" title="Расформировать">🗑</button></span></div>';
 if(op)k.forEach(function(c){h+=row(c,d+1);});return h;}
function render(){var s=S();if(!box||!s)return;var b;
 if(tab==='oob')b=s.u.filter(function(u){return u.p===null;}).map(function(u){return row(u,0);}).join('');
 else if(tab==='off'){b='<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px">'
  +s.o.filter(function(o){return o.rk>=4;}).sort(function(a,c){return c.rk-a.rk;}).map(function(o){
   return '<div style="text-align:center;background:#1b1f29;padding:8px;border-radius:8px">'+portrait(o,72)+'<div><b>'+esc(o.nm)+'</b></div><div style="font-size:12px;color:#9aa3b2">'+RK[o.rk]+'</div></div>';}).join('')+'</div>';}
 else if(tab==='op')b=opHtml();
 else if(tab==='hp')b=helpHtml();
 else if(tab==='sm')b=smHtml();
 else b='<div style="margin-bottom:8px">Режим новостей: <button data-a="mode">'+(s.mode==='free'?'🆓 свободные (ИИ пишет как хочет)':'🎛 управляемые (общие без названий частей)')+'</button></div>'
  +'<div style="color:#9aa3b2;font-size:12px;margin-bottom:6px">Новости страны (конкретные части):</div>'
  +(s.news.length?s.news.map(function(n){return '<div style="padding:6px 0;border-bottom:1px solid #2a2f3a"><span style="color:#9aa3b2">'+esc(n.date)+'</span> '+esc(n.text)+'</div>';}).join(''):'<i>Пока пусто</i>');
 box.querySelector('#armyBody').innerHTML=b;
 ['oob','off','op','sm','nws','hp'].forEach(function(t){box.querySelector('[data-t="'+t+'"]').style.background=t===tab?'#3a4a7a':'#252b38';});}
function build(){box=document.createElement('div');box.style.cssText='position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,.6);display:none;color:#e6e9f0;font:14px system-ui,sans-serif';
 box.innerHTML='<div style="max-width:720px;height:100%;margin:0 auto;background:#12151c;display:flex;flex-direction:column"><div style="display:flex;flex-wrap:wrap;gap:6px;padding:10px;align-items:center;border-bottom:1px solid #2a2f3a"><b style="flex:1">🪖 Армия</b>'
 +'<button data-t="oob">Структура</button><button data-t="off">Командиры</button><button data-t="op">Операции</button><button data-t="sm">Сводка</button><button data-t="nws">Новости</button><button data-t="hp">Справка</button><button data-a="help" title="Обучение">❓</button><button data-a="x">✕</button></div><div id="armyBody" style="flex:1;overflow:auto;padding:8px"></div></div>';
 box.addEventListener('click',function(e){var t=e.target.closest('[data-t],[data-a]');if(!t)return;var s=S(),i=t.dataset.i,u=i&&s.u.filter(function(q){return q.id===i;})[0];
  if(t.dataset.t){tab=t.dataset.t;return render();}var a=t.dataset.a;
  if(a==='x'){tourEnd();box.style.display='none';return;}
  if(a==='help')return tourGo(0);if(a==='tn')return tourGo(tour.i+1);if(a==='tp')return tourGo(tour.i-1);if(a==='tc')return tourEnd();if(a==='tog'){open[i]=!open[i];return render();}
  if(!canMutate())return;
  if(a==='mode')s.mode=s.mode==='free'?'managed':'free';
  else if(a==='add'){var c=node(u.l-1,u.id,u.t,u.l===1?Math.round(300+(G.stats.military||50)*5):0);open[u.id]=true;}
  else if(a==='ren'){var n=prompt('Новое название',u.n);if(n&&n.trim())u.n=n.trim().slice(0,40);}
  else if(a==='cmd'){var no=officer(LV[u.l].r,G.player);s.o.push(no);u.o=no.id;}
  else if(a==='nw')u.nh=u.nh?0:1;
  else if(a==='mob'||a==='dem')mobilize(a==='mob'?1:-1);
  else if(a==='wp'){if(window.PAX_WP&&PAX_WP.open){box.style.display='none';PAX_WP.open();}else window.toast&&toast('«Планы войны» недоступны');return;}
  else if(a==='opgo'){}
  else if(a==='opx')s.op=(s.op||[]).filter(function(o){return o.id!==i;});
  else if(a==='del'){if(!confirm('Расформировать «'+u.n+'» со всеми подчинёнными?'))return;var rm={};(function f(id){rm[id]=1;kids(id).forEach(function(k){f(k.id);});})(u.id);s.u=s.u.filter(function(q){return!rm[q.id];});}
  persist();render();});
 document.body.appendChild(box);
 var b=document.createElement('button');b.textContent=tourSeen()?'🪖 Армия':'🪖 Армия ❗';b.style.cssText='position:fixed;left:10px;bottom:70px;z-index:9000;padding:8px 12px;border-radius:20px;border:1px solid #556;background:#1b2130;color:#fff;display:none';
 b.onclick=function(){if(!S())return;box.style.display='block';render();if(!tourSeen())setTimeout(function(){tourGo(0);},250);};document.body.appendChild(b);
 var T0K='vestara_army_btn_t0',t0m=0;
 function btnT0(){try{var v=localStorage.getItem(T0K);if(v)return+v;var n=Date.now();localStorage.setItem(T0K,String(n));return n;}catch(e){return t0m||(t0m=Date.now());}}
 var biv=setInterval(function(){var on=!!(window.G&&G.player);if(on&&Date.now()-btnT0()>600000){clearInterval(biv);b.remove();return;}b.style.display=on?'block':'none';},700);}

/* ---------- новости: общие без названий, детали — в новости страны ---------- */
function rx(g){return new RegExp('\\d{1,3}-(?:я|й|е|го|му)\\s+(?:[А-Яа-яЁё-]+\\s+)?(?:армия|армии|армию|армией|дивизия|дивизии|дивизию|дивизией|корпус|корпуса|полк|полка|батальон|батальона)',g?'gi':'i');}
function afterTurn(res){var s=S();if(!s||s.mode==='free')return;var n=G.news&&G.news[0],g='войска '+gen(G.player);
 if(n&&/^np_/.test(n.id)&&n.text){var det=[];n.text=n.text.split(/(?<=[.!?])\s+/).map(function(t){if(rx().test(t))det.push(t);return t.replace(rx(true),function(m,off){return off===0?'В'+g.slice(1):g;});}).join(' ');
  det.forEach(function(t){s.news.unshift({date:G.date,text:t});});}
 var pubs=(n&&n.text)||'';
 var caps=(res&&Array.isArray(res.territory)?res.territory:[]).filter(function(t){return t&&t.owner===G.player&&t.region;}).map(function(t){return t.region;}).concat(s._caps||[]);s._caps=[];
 caps.forEach(function(rg){var ds=s.u.filter(function(u){return u.l===2&&!u.nh;});if(ds.length){var d=pick(ds),o=off(d.o);s.news.unshift({date:G.date,text:d.n+(o?' (командир — '+RK[o.rk].toLowerCase()+' '+o.nm+')':'')+' заняла регион «'+rg+'».'});}
  if(pubs.indexOf(rg)<0)G.news.unshift({id:'ar_'+Date.now()+Math.random(),date:G.date,type:'general',text:'Войска '+gen(G.player)+' взяли регион «'+rg+'».'});});
 if(s.news.length>60)s.news.length=60;persist();}
function hook(){if(typeof window.applyResponseDataCore!=='function')return false;var core=window.applyResponseDataCore;
 window.applyResponseDataCore=function(res){try{guard(res);}catch(e){}var r=core.apply(this,arguments);try{commit();afterTurn(res);}catch(e){console.error('[army]',e);}return r;};return true;}
function start(){build();var t=0,iv=setInterval(function(){var a=hook(),b=hookAI();if((a&&b)||++t>40)clearInterval(iv);},250);}

/* ---------- наступление: невидимые точки захвата + движение дивизий ---------- */
var NPTS=8;
function ops(){var s=S();return s?(s.op||(s.op=[])):[];}
function nk(x){return String(x||'').trim().toLowerCase();}
function ctr(n){try{var c=getCountryCenter(n);return c&&isFinite(c[0])&&isFinite(c[1])?c:null;}catch(e){return null;}}
function enemyMil(n){try{if(G.nations&&G.nations[n]&&G.nations[n].stats)return G.nations[n].stats.military;}catch(e){}
 try{if(COUNTRY_DEFAULTS[n])return COUNTRY_DEFAULTS[n].military;}catch(e){}return 50;}
function opArmies(o){return(o.as&&o.as.length?o.as:[o.a]);}
function inOp(u,o){return opArmies(o).some(function(a){return inTree(u,a);});}
function power(op){var as=S().u.filter(function(u){return opArmies(op).indexOf(u.id)>=0;});if(!as.length)return{r:0};var own=as.reduce(function(t,a){return t+men(a);},0)*(0.6+(G.stats.military||50)/125),en=enemyMil(op.t)*600*(1+(((S().enemy||{})[op.t])||0)*0.6);return{own:own,en:en,r:own/(own+en+1)};}
function advance(op){var r=power(op).r,v=0.5*Math.pow(r,1.5)*(0.8+Math.random()*0.4);return r<0.25?v-0.05:v;}
function opStart(t,a,q){var s=S();if(!t||!a)return;if(ops().some(function(o){return nk(o.t)===nk(t);}))return window.toast&&toast('Наступление на неё уже идёт');
 var pc=ctr(G.player),tc=ctr(t),pts=[];if(pc&&tc)for(var i=1;i<=NPTS;i++){var f=i/(NPTS+1);pts.push([pc[0]+(tc[0]-pc[0])*f+(Math.random()-.5)*.6,pc[1]+(tc[1]-pc[1])*f+(Math.random()-.5)*.6]);}
 var no={id:'op'+(s.seq++),t:t,a:a,p:0,pts:pts,q:q||[]};ops().push(no);try{zBind(no);}catch(e){}persist();}
function guard(res){if(!res||!Array.isArray(res.territory))return;var s=S();if(!s)return;
 res.territory=res.territory.filter(function(x){return!(x&&x.owner===G.player&&ops().some(function(o){return nk(o.t)===nk(x.region)||(o.q||[]).some(function(z){return nk(z)===nk(x.region);});}));});}

/* ---------- единственное место приказов: «📋 Планы войны» (стратегическая карта). Здесь операции только создаются из этих планов ---------- */
function plansArr(){try{return(G.gov&&G.gov.plans)||[];}catch(e){return[];}}
function planId(p){if(!p.id)p.id='pl'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);return p.id;}
function planOf(o){if(!o||!o.pl)return null;return plansArr().filter(function(p){return p.id===o.pl;})[0]||null;}
function armiesL(){return S().u.filter(function(u){return u.l===4;});}
function planTargets(p){var out=[];if(p.target)out.push(p.target);
 ((p.geo&&p.geo.axes)||[]).forEach(function(a){(a.regions||[]).forEach(function(r){var n=r&&r.n;if(!n||r.own||nk(n)===nk(G.player))return;if(!out.some(function(x){return nk(x)===nk(n);}))out.push(n);});});
 return out.slice(0,6);}
function syncPlans(){var s=S();if(!s)return;if(window.isMultiplayer&&!window.isHost)return;
 var P=plansArr(),ids={},ar=armiesL(),ch=false;
 P.forEach(function(p){if(!p||p.type!=='off'||!p.target)return;var id=planId(p);ids[id]=1;
  if(p.done||ops().some(function(o){return o.pl===id;}))return;
  var us=((p.arm&&p.arm.length)?p.arm:[0]).map(function(i){return ar[+i];}).filter(Boolean);if(!us.length&&ar[0])us=[ar[0]];if(!us.length)return;
  var tg=planTargets(p),t=tg.shift();if(!t||ops().some(function(o){return nk(o.t)===nk(t);}))return;
  var no={id:'op'+(s.seq++),t:t,a:us[0].id,as:us.map(function(u){return u.id;}),p:0,pts:[],q:tg,pl:id};ops().push(no);try{zBind(no);}catch(e){}ch=true;});
 var n0=ops().length;s.op=ops().filter(function(o){return!o.pl||ids[o.pl];});if(s.op.length!==n0)ch=true;
 if(ch)persist();}
function planStatus(p){var s=S();if(!s||!p)return'';var h='<br>';
 if(p.type!=='off')return h+'🛡 Оборонительный план: армии удерживают рубеж';
 if(p.done)return h+'✔ Выполнен: цель захвачена · 🛡 армия стоит в обороне и ждёт приказа';
 var o=ops().filter(function(x){return x.pl===p.id;})[0];if(!o)return h+'⏳ Приказ будет отдан армиям при следующем ходе';
 var z=zInfo(o.t);return h+'⚔️ Идёт: '+esc(o.t)+' · продвижение '+Math.round(o.p*100)+'%'+(z?' · оккупировано зон '+z:'');}
function totalMen(){var s=S();return s.u.filter(function(u){return u.l===4;}).reduce(function(a,u){return a+men(u);},0);}
function commit(){var s=S();if(!s)return;try{syncPlans();}catch(e){}var done=[],lines=[],m0=totalMen(),seen={};s.enemy=s.enemy||{};s.log=s.log||[];
 ops().forEach(function(o){var d=o.pend!=null?o.pend:advance(o),old=o.p;o.pend=null;o.p=Math.max(0,Math.min(1,o.p+d));try{var zz=zInit(o.t);if(zz)zz.c=o.p*zz.s.length;}catch(e){}
  s.enemy[o.t]=Math.min(1,(s.enemy[o.t]||0)+0.15);seen[o.t]=1;
  var pw=power(o),loss=Math.max(.002,.03*(1-pw.r));s.u.forEach(function(u){if(u.l===0&&inOp(u,o))u.m=Math.max(50,Math.round(u.m*(1-loss)));});
  lines.push('➡️ '+o.t+': '+Math.round(old*100)+'% → '+Math.round(o.p*100)+'%, соотношение сил '+Math.round(pw.r*100)+'%'+(s.enemy[o.t]>.3?', враг мобилизован на '+Math.round(s.enemy[o.t]*100)+'%':'')+(zInfo(o.t)?', оккупировано зон: '+zInfo(o.t):''));
  if(pw.r<.5&&o.p>.05&&o.p<1&&Math.random()<.3){o.p=Math.max(0,o.p-.1);lines.push('⚠️ '+o.t+': контратака, фронт отброшен на 10%');s.news.unshift({date:G.date,text:'Противник ('+o.t+') контратаковал на нашем направлении.'});}
  if(o.p>=1)done.push(o);});
 Object.keys(s.enemy).forEach(function(k){if(!seen[k])s.enemy[k]=Math.max(0,s.enemy[k]-.1);});
 done.forEach(function(o){var _pp=planOf(o);if(_pp&&!(o.q&&o.q.length))_pp.done=1;lines.push('🏁 Захвачено: '+o.t);try{delete zn()[nk(o.t)];}catch(e){}try{PAX_setTerritoryOwner(o.t,G.player);renderMapColors();}catch(e){}s._caps=(s._caps||[]).concat([o.t]);if(o.q&&o.q.length){o.t=o.q.shift();o.p=0;o.pend=null;o.pts=[];o.keep=1;try{zBind(o);}catch(e){}}else{var hc=ctr(o.t),HH=holdOf(s);opArmies(o).forEach(function(id){HH[id]={ll:hc?[hc[0],hc[1]]:((HH[id]||{}).ll||null),t:o.t};});lines.push('🛡 План выполнен: армия встала в оборону в «'+o.t+'» и ждёт приказа');}});
 s.op=ops().filter(function(o){var k=o.keep;o.keep=0;return done.indexOf(o)<0||k;});
 var up=Math.round(totalMen()*.0004);if(G.stats&&up){G.stats.treasury-=up;lines.push('💰 Содержание армии: −'+up+' казны');}
 var lost=Math.round(m0-totalMen());if(lost>0)lines.push('☠️ Потери: '+lost.toLocaleString('ru')+' чел.');
 if(lines.length){s.log.unshift({date:G.date,lines:lines});s.log.length=Math.min(s.log.length,20);window.toast&&toast('📋 Сводка хода: 🪖 Армия → Сводка');}
 anim=null;sync();}
function mobilize(dir){var s=S(),m=s.mob||0;if(dir>0&&m>=50)return window.toast&&toast('Мобилизация уже максимальна');if(dir<0&&m<=0)return;
 s.u.forEach(function(u){if(u.l===0)u.m=Math.round(dir>0?u.m*1.08:u.m/1.08);});s.mob=m+dir*10;
 if(G.stats){if(dir>0){G.stats.stability=Math.max(0,G.stats.stability-2);G.stats.treasury-=150;}else G.stats.stability=Math.min(100,G.stats.stability+1);}}
function smHtml(){var s=S(),m=s.mob||0,tot=totalMen();
 var h='<div style="padding:8px;background:#1b1f29;border-radius:8px;margin-bottom:8px"><b>Мобилизация: '+m+'%</b> · армия '+tot.toLocaleString('ru')+' чел. · содержание ≈ '+Math.round(tot*.0004)+' казны за ход<div style="margin-top:6px"><button data-a="mob">＋ Мобилизовать (−2 стабильности, −150 казны)</button> <button data-a="dem">− Демобилизовать</button></div></div>';
 var lg=s.log||[];return h+(lg.length?lg.map(function(e,i){return'<details'+(i===0?' open':'')+' style="background:#1b1f29;border-radius:8px;padding:8px;margin-bottom:6px"><summary><b>'+esc(e.date)+'</b></summary>'+e.lines.map(function(l){return'<div style="margin-top:4px">'+esc(l)+'</div>';}).join('')+'</details>';}).join(''):'<i>Сводок пока нет: они появятся после первого хода.</i>');}
/* состояние фронта для ИИ, чтобы новости не опережали события */
function frontBlock(){var s=S();if(!s)return'';var l=['ВОЕННАЯ ОБСТАНОВКА (точные данные игры, не противоречь им):','Численность армии: '+totalMen()+' чел., мобилизация '+(s.mob||0)+'%.'];
 ops().forEach(function(o){var pw=power(o);l.push('Наступление на «'+o.t+'»: продвижение '+Math.round(o.p*100)+'%'+(zInfo(o.t)?', оккупировано зон '+zInfo(o.t):'')+', соотношение сил '+Math.round(pw.r*100)+'%'+(o.q&&o.q.length?', далее: '+o.q.join(', '):'')+'.');});
 if(!ops().length)l.push('Активных наступлений нет.');
 var ia=armiesL().filter(function(a){return!opOf(a);});if(ia.length)l.push('Армий в обороне без приказа: '+ia.length+' из '+armiesL().length+'. Они стоят на месте и сами не наступают, не продвигаются и ничего не захватывают, пока игрок не утвердит новый план в «Планы войны». Описывай их только как держащие позиции.');
 l.push('Планы наступления, обороны и контрнаступления игрок задаёт ТОЛЬКО в разделе «Планы войны» на стратегической карте. Если в текстовом действии игрок пытается отдать такой приказ, не исполняй его и не меняй фронт: напиши в news_report, что приказ нужно оформить через «Планы войны».');
 l.push('Правила: земля считается захваченной только когда игра её передаёт (при 100%). До этого описывай бои, продвижение и контратаки, но не пиши, что территория или город взяты, и не добавляй эти регионы в territory. В news_report не называй номера и названия частей и командиров: пиши «войска <страна>».');
 return l.join('\n');}
function hookAI(){if(typeof window.fetchAIResponse!=='function'||window.fetchAIResponse._army)return typeof window.fetchAIResponse==='function';var f=window.fetchAIResponse;
 window.fetchAIResponse=function(p){try{if(typeof p==='string'&&p.indexOf('=== VESTARA — ХОД')>=0&&window.G&&G.player)p+='\n\n'+frontBlock();}catch(e){}return f.call(this,p);};window.fetchAIResponse._army=1;return true;}
function inTree(u,root){while(u){if(u.id===root)return true;var p=u.p;u=S().u.filter(function(q){return q.id===p;})[0];}return false;}
function opHtml(){var s=S();
 var h='<div style="padding:10px;background:#1b1f29;border-radius:8px;margin-bottom:10px">Приказы о наступлении, обороне и контрнаступлении отдаются только в одном месте: <b>📋 Планы войны</b> (стратегическая карта). Здесь можно следить за ходом операций.<div style="margin-top:8px"><button data-a="wp">📋 Открыть «Планы войны»</button></div></div>';
 return h+(ops().length?ops().map(function(o){var pw=power(o),pc=Math.round(o.p*100),z=zInfo(o.t);
  return'<div style="padding:8px;background:#1b1f29;border-radius:8px;margin-bottom:6px"><b>'+esc(o.t)+'</b>'+((o.q&&o.q.length)?' <span style="color:#9aa3b2">→ '+o.q.map(esc).join(' → ')+'</span>':'')+' · '+esc(opArmies(o).map(function(id){return(s.u.filter(function(u){return u.id===id;})[0]||{}).n||'?';}).join(', '))+'<div style="height:8px;background:#2a2f3a;border-radius:4px;margin:6px 0"><div style="height:8px;width:'+pc+'%;background:#52c07a;border-radius:4px"></div></div>'
  +'<span style="font-size:12px;color:#9aa3b2">Продвижение '+pc+'%'+(z?' · зон оккупировано '+z:'')+' · соотношение сил '+Math.round(pw.r*100)+'% '+(pw.r<.25?'(отступаем!)':'')+'</span>'+(o.pl?' <span style="font-size:12px;color:#9aa3b2">· план отменяется в «Планы войны»</span>':' <button data-a="opx" data-i="'+o.id+'">Отменить</button>')+'</div>';}).join(''):'<i>Операций нет. Создайте наступление в «Планы войны».</i>')+idleHtml();}
/* путь движения: старт — центр своей страны, цель — центр цели; progress 0..1 по второй части пути */
function pos(o,p,k){var zz=zn()[nk(o.t)];if(zz&&zz.s&&zz.s.length){var K=zz.s.length,i=Math.min(K-1,Math.floor(p*K)+(k%2)),q=zz.s[i];if(q)return[q[0]+(k-1.5)*.05,q[1]+(k%2?.07:-.07)];}
 var pc=ctr(G.player),tc=ctr(o.t);if(!pc||!tc)return null;var f=0.25+0.6*Math.max(0,Math.min(1,p));
 return[pc[0]+(tc[0]-pc[0])*f+(k-1.5)*.18,pc[1]+(tc[1]-pc[1])*f+(k%2?.12:-.12)];}
function divs(o){var s=S();return s.u.filter(function(u){return u.l===2&&inOp(u,o);}).slice(0,4);}

/* ---------- зоны оккупации: цель режется на мелкие участки, дивизии берут их по частям ---------- */
/* core: seeds + cells (pure, uses global turf) */
function rng(seed){var a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function hs(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function zSimp(fs){return fs.map(function(f){try{return turf.simplify({type:'Feature',properties:{},geometry:f.geometry},{tolerance:0.04,highQuality:false});}catch(e){return f;}});}
function zSeeds(fs,origin,key){
 var sf=zSimp(fs),area=0;sf.forEach(function(f){try{area+=turf.area(f)/1e6;}catch(e){}});
 var K=Math.max(6,Math.min(24,Math.round(Math.sqrt(area)/45)));
 var bb=turf.bbox(turf.featureCollection(sf)),R=rng(hs(key)),cand=[],tries=0;
 while(cand.length<500&&tries++<4000){var x=bb[0]+R()*(bb[2]-bb[0]),y=bb[1]+R()*(bb[3]-bb[1]),p=turf.point([x,y]),ok=false;
  for(var i=0;i<sf.length&&!ok;i++){try{ok=turf.booleanPointInPolygon(p,sf[i]);}catch(e){}}
  if(ok)cand.push([x,y]);}
 if(!cand.length)return null;K=Math.min(K,cand.length);
 var cl=Math.cos((bb[1]+bb[3])/2*Math.PI/180);function d2(a,b){var dx=(a[0]-b[0])*cl,dy=a[1]-b[1];return dx*dx+dy*dy;}
 var ch=[cand[0]],md=cand.map(function(c){return d2(c,cand[0]);});
 while(ch.length<K){var bi=0,bv=-1;for(var j=0;j<cand.length;j++)if(md[j]>bv){bv=md[j];bi=j;}ch.push(cand[bi]);for(var j2=0;j2<cand.length;j2++)md[j2]=Math.min(md[j2],d2(cand[j2],cand[bi]));}
 /* порядок захвата: от стороны наступающего; небольшой шум, чтобы фронт был неровным */
 var o=origin||[(bb[0]+bb[2])/2,(bb[1]+bb[3])/2];
 ch.forEach(function(c){c.k=Math.sqrt(d2(c,o))*(0.85+R()*0.3);});
 ch.sort(function(a,b){return a.k-b.k;});
 return ch.map(function(c){return [c[1],c[0]];}); /* [lat,lng] */
}
function zCellsOf(fs,seeds){
 var sf=zSimp(fs),bb=turf.bbox(turf.featureCollection(sf));
 bb=[bb[0]-1,bb[1]-1,bb[2]+1,bb[3]+1];
 var pts=turf.featureCollection(seeds.map(function(c){return turf.point([c[1],c[0]]);}));
 var vor=turf.voronoi(pts,{bbox:bb}),out=[];
 for(var i=0;i<seeds.length;i++){var cell=vor&&vor.features&&vor.features[i],co=[];
  if(cell&&cell.geometry){sf.forEach(function(f){try{var r=turf.intersect(cell,f);if(r&&r.geometry){if(r.geometry.type==='Polygon')co.push(r.geometry.coordinates);else r.geometry.coordinates.forEach(function(q){co.push(q);});}}catch(e){}});}
  out.push(co.length?{type:'MultiPolygon',coordinates:co}:null);}
 return out;
}

var zc={},zl=null,zsig='',ztry={};
function zn(){var s=S();return s?(s.zn||(s.zn={})):{};}
function tgtFeats(t){var out=[];if(!window.geoLayer||!geoLayer.eachLayer)return out;
 var tn=nk(t),tc=nk(findCanonicalName(t)),te=nk(enOf(t)),pl=nk(findCanonicalName(G.player)),rc=null;
 try{if(window.REGION_COUNTRIES&&REGION_COUNTRIES[t])rc=REGION_COUNTRIES[t].map(nk);}catch(e){}
 geoLayer.eachLayer(function(l){var f=l.feature,p=f&&f.properties||{};if(!f||!f.geometry||p.PAX_OVERLAY)return;
  var en=String(p.NAME||p.name||p.NAME_EN||p.ADMIN||'').trim(),ru=(window.RU_NAMES&&RU_NAMES[en])||'',own='';
  try{own=getOwnerForCountry(en,p)||'';}catch(e){}
  if(nk(own)===nk(G.player)||nk(findCanonicalName(own))===pl)return;
  var nm=[en,ru,own,findCanonicalName(own)].map(nk);
  if(nm.indexOf(tn)>=0||nm.indexOf(tc)>=0||nm.indexOf(te)>=0||(rc&&rc.indexOf(nk(en))>=0))out.push(f);});
 if(!out.length&&window.turf){var c=ctr(t);if(c){var pt=turf.point([c[1],c[0]]);
  geoLayer.eachLayer(function(l){var f=l.feature;if(out.length||!f||!f.geometry||(f.properties||{}).PAX_OVERLAY)return;try{if(turf.booleanPointInPolygon(pt,f))out.push(f);}catch(e){}});}}
 return out;}
function zInit(t){var k=nk(t),z=zn();if(z[k]&&z[k].s&&z[k].s.length)return z[k];if(!window.turf||!turf.voronoi)return null;
 if((ztry[k]||0)>=3)return null;var fs=tgtFeats(t);if(!fs.length)return null;ztry[k]=(ztry[k]||0)+1;
 var oc=ctr(G.player),sd=null;try{sd=zSeeds(fs,oc?[oc[1],oc[0]]:null,(G.date||'')+k+(S().seq));}catch(e){console.warn('[army] zones',e);}
 if(!sd||!sd.length)return null;z[k]=z[k]||{t:t,c:0};z[k].s=sd;z[k].t=t;return z[k];}
function zBind(o){var z=zInit(o.t);if(z&&z.c>0&&o.p===0)o.p=Math.min(1,z.c/z.s.length);return z;}
function zCells(z){if(!z||!z.s)return null;var k=nk(z.t)+'|'+z.s.length;if(zc[k])return zc[k];
 var fs=tgtFeats(z.t);if(!fs.length)return null;var cs=null;try{cs=zCellsOf(fs,z.s);}catch(e){console.warn('[army] cells',e);}
 if(cs&&cs.some(Boolean))zc[k]=cs;return zc[k]||null;}
function zRender(disp){if(!window.map||!window.L||!G||!G.player)return;
 if(zl&&zl._map!==window.map){zl=null;zsig='';}
 var Z=zn(),keys=Object.keys(Z),cur={},sig=[G.player];
 keys.forEach(function(k){var z=Z[k];if(!z||!z.s)return;var c=z.c||0;
  ops().forEach(function(o){if(nk(o.t)===k){var p=disp&&disp[o.id]!=null?disp[o.id]:o.p;c=p*z.s.length;}});
  cur[k]=c;sig.push(k+':'+Math.round(c*6));});
 sig=sig.join('|');if(sig===zsig&&zl)return;
 if(!window.map.getPane('occz')){var pn=window.map.createPane('occz');pn.style.zIndex=412;pn.style.pointerEvents='none';}
 if(!zl)zl=L.layerGroup().addTo(window.map);zl.clearLayers();zsig=sig;
 var col=countryOwnColor(findCanonicalName(G.player));
 keys.forEach(function(k){var z=Z[k],cells=zCells(z);if(!cells)return;var c=cur[k]||0;
  cells.forEach(function(cell,i){if(!cell)return;var f=Math.max(0,Math.min(1,c-i));if(f<=0)return;var full=f>=0.999;
   L.geoJSON({type:'Feature',properties:{},geometry:cell},{pane:'occz',interactive:false,
    style:{fillColor:col,fillOpacity:full?0.72:0.18+0.4*f,color:'#fff',weight:full?1:1.4,opacity:full?0.6:0.95,dashArray:full?null:'5 4'}}).addTo(zl);});});}
function zInfo(t){var z=zn()[nk(t)];if(!z||!z.s)return'';var K=z.s.length;return Math.floor(z.c+1e-6)+' из '+K;}
function opOf(a){return ops().filter(function(o){return opArmies(o).indexOf(a.id)>=0;})[0]||null;}
function holdOf(s){return s.hold||(s.hold={});}
function holdPos(a,i){var s=S(),h=holdOf(s)[a.id],b=(h&&h.ll&&isFinite(h.ll[0])&&isFinite(h.ll[1]))?h.ll:ctr(G.player);if(!b)return null;var j=(i%3)-1;return[b[0]+j*.14,b[1]+j*.22];}
function armyLbl(a){var m=String(a.n||'').match(/^\d+/);return esc(m?m[0]:String(a.n||'?').slice(0,3));}
function mkIcon(kind,txt){var c='hsl('+hue(G.player)+',50%,35%)';
 if(kind==='def')return L.divIcon({className:'',iconSize:[46,24],iconAnchor:[23,12],html:'<div style="width:42px;height:20px;background:'+c+';border:2px solid #6aa9ff;color:#fff;font:700 10px system-ui;text-align:center;line-height:20px;box-shadow:0 0 6px #6aa9ff">🛡 '+txt+'</div>'});
 return L.divIcon({className:'',iconSize:[34,24],iconAnchor:[17,12],html:'<div style="width:34px;height:22px;background:'+c+';border:1px solid #fff;color:#fff;font:700 10px system-ui;text-align:center;line-height:22px">XX '+txt+'</div>'});}
function mvTo(m,ps,tip){var k=ps[0].toFixed(4)+','+ps[1].toFixed(4);if(m._k!==k){m._k=k;m.setLatLng(ps);}if(tip!=null&&m._tip!==tip){m._tip=tip;m.setTooltipContent(tip);}}
function idleHtml(){var s=S(),H=holdOf(s),ia=armiesL().filter(function(a){return!opOf(a);});if(!ia.length)return'';
 return'<div style="padding:8px;background:#1b1f29;border-radius:8px;margin-top:10px;border-left:3px solid #6aa9ff"><b>🛡 В обороне, ждут приказа</b>'+ia.map(function(a){var h=H[a.id];return'<div style="margin-top:4px">'+esc(a.n)+' · '+men(a).toLocaleString('ru')+' чел.'+(h&&h.t?' · удерживает «'+esc(h.t)+'»':'')+'</div>';}).join('')+'<div style="margin-top:6px;font-size:12px;color:#9aa3b2">Новый приказ — в «📋 Планы войны». Сами эти армии не двигаются.</div></div>';}
function sync(disp){if(!window.map||!window.L)return;if(!layer)layer=L.layerGroup().addTo(window.map);var live={},s=S(),H=holdOf(s);
 ops().forEach(function(o){var p=disp&&disp[o.id]!=null?disp[o.id]:o.p;divs(o).forEach(function(d,k){var ps=pos(o,p,k);if(!ps)return;live[d.id]=1;
  var tip=d.n+' — ⚔️ наступает: '+o.t+', '+Math.round(p*100)+'%';
  if(!mk[d.id]){mk[d.id]=L.marker(ps,{icon:mkIcon('mv',esc(d.n.split('-')[0])),zIndexOffset:900}).addTo(layer);mk[d.id].bindTooltip(tip);mk[d.id]._tip=tip;mk[d.id]._k=ps[0].toFixed(4)+','+ps[1].toFixed(4);}
  else mvTo(mk[d.id],ps,tip);});
  var q=pos(o,p,0);if(q)opArmies(o).forEach(function(id){H[id]={ll:[q[0],q[1]],t:null};});});
 /* армии без приказа стоят на месте в обороне: синий значок 🛡 и пунктирный круг */
 armiesL().forEach(function(a,i){if(opOf(a))return;var ps=holdPos(a,i);if(!ps)return;var h=H[a.id],key='a'+a.id,rk='r'+a.id,
  tip=a.n+' — 🛡 в обороне, ждёт приказа'+(h&&h.t?' (удерживает «'+h.t+'»)':'')+' · '+men(a).toLocaleString('ru')+' чел.';live[key]=1;live[rk]=1;
  if(!mk[key]){mk[key]=L.marker(ps,{icon:mkIcon('def',armyLbl(a)),zIndexOffset:800}).addTo(layer);mk[key].bindTooltip(tip);mk[key]._tip=tip;mk[key]._k=ps[0].toFixed(4)+','+ps[1].toFixed(4);
   mk[rk]=L.circle(ps,{radius:90000,color:'#6aa9ff',weight:1.5,dashArray:'6 5',fillColor:'#6aa9ff',fillOpacity:.08,interactive:false}).addTo(layer);}
  else{mvTo(mk[key],ps,tip);if(mk[rk])mvTo(mk[rk],ps,null);}});
 Object.keys(mk).forEach(function(id){if(!live[id]){layer.removeLayer(mk[id]);delete mk[id];}});
 ops().forEach(function(o){try{zBind(o);}catch(e){}});try{zRender(disp);}catch(e){console.warn('[army] zRender',e);}}
function hasKey(){return !!(window.apiConfig&&apiConfig.key);}
function loading(){var e=document.getElementById('loading');return !!(e&&e.classList.contains('show'));}
function tick(){if(!window.G||!G.player){return;}try{syncPlans();}catch(e){console.warn('[army] plans',e);}if(!ops().length){sync();return;}
 var ld=loading();
 if(ld&&!anim&&hasKey()){anim={t0:Date.now()};ops().forEach(function(o){o.pend=advance(o);});}
 if(anim&&ld){var e=Date.now()-anim.t0,d={};ops().forEach(function(o){d[o.id]=o.p+(o.pend||0)*(1-Math.exp(-e/6000));});sync(d);return;}
 if(anim&&!ld){anim=null;ops().forEach(function(o){o.pend=null;});}
 sync();}
setInterval(tick,120);

/* ---------- обучение и справка ---------- */
var tour=null,seenMem=false;
function tourSeen(){try{return localStorage.getItem('vestara_army_tour')==='1';}catch(e){return seenMem;}}
var STEPS=[
 {tab:'oob',title:'👋 Добро пожаловать в армию',text:'Теперь армия устроена как настоящая: мелкие части складываются в крупные. Обучение займёт около минуты. Его можно закрыть в любой момент и вернуться по кнопке ❓.'},
 {tab:'oob',exp:1,sel:'#armyBody',title:'🧱 Иерархия',text:'Армия → корпус → дивизия → полк → батальон. Батальон — самая мелкая часть, в нём живые люди. Численность всех частей выше — просто сумма подчинённых.'},
 {tab:'oob',exp:1,sel:'[data-a="tog"]',title:'▸ Раскрыть и свернуть',text:'Нажмите стрелку ▸ рядом с частью, чтобы увидеть её состав. ▾ — свернуть. Значок слева — условное обозначение: римские цифры показывают уровень (I батальон, III полк, XX дивизия, XXX корпус, XXXX армия).'},
 {tab:'oob',exp:1,sel:'[data-a="add"]',title:'＋ Добавить часть',text:'Кнопка ＋ создаёт подчинённую часть на уровень ниже: у армии — корпус, у корпуса — дивизию и так до полка. Новая часть получает людей и командира автоматически.'},
 {tab:'oob',exp:1,sel:'[data-a="cmd"]',title:'🎖 Командир',text:'У каждой части есть командир, его звание зависит от уровня: майор у батальона, полковник у полка, генерал-майор у дивизии, генерал-лейтенант у корпуса, генерал у армии. Над всеми — фельдмаршал. Кнопка 🎖 назначает нового.'},
 {tab:'oob',exp:1,sel:'[data-a="nw"]',title:'📰 Новости страны',text:'📰 — часть может упоминаться в новостях страны по имени. 🔕 — не упоминать. На общие новости это не влияет: там названий частей не будет вообще.'},
 {tab:'oob',exp:1,sel:'[data-a="del"]',title:'🗑 Расформирование',text:'Удаляет часть вместе со всеми подчинёнными. Игра спросит подтверждение, но вернуть часть потом нельзя. Переименовать можно через ✎.'},
 {tab:'off',sel:'#armyBody',title:'👤 Командиры',text:'Здесь портреты всех генералов и фельдмаршала. У старших офицеров больше звёзд на погонах, а у фельдмаршала золотая рамка.'},
 {tab:'op',sel:'[data-a="wp"]',title:'⚔️ Приказы — в «Планы войны»',text:'Наступление, оборону и контрнаступление можно задать только в «📋 Планы войны» (кнопка 📋 вверху или здесь). Нажмите «Новый план на стратегической карте», выберите тип (наступление, контрнаступление, оборона), отметьте землю, назначьте армии и нажмите «Утвердить план».'},
 {tab:'op',sel:'#armyBody',title:'🎯 Операция запускается сама',text:'Утверждённый план наступления сразу превращается в операцию: армии идут к цели, а затем по землям, которые вы отметили на стратегической карте. Ход операции виден в этой вкладке. Чтобы остановить её, удалите план в «Планы войны».'},
 {tab:'op',sel:'#armyBody',title:'📍 Зоны оккупации',text:'Цель делится на небольшие зоны оккупации, они видны на карте. Каждый ход дивизии занимают часть зон (чем сильнее армия по сравнению с врагом, тем больше), занятые зоны красятся в ваш цвет. Когда заняты все, территория ваша. Пока идёт наступление, ИИ не может отдать вам эту территорию мгновенно.'},
 {tab:'op',sel:'#armyBody',title:'⚖️ Скорость и риск',text:'Скорость зависит от соотношения сил: ваша армия против армии противника. Чем оно выше, тем быстрее продвижение. Если ваша доля меньше 25%, вас начнут отбрасывать назад. Каждый ход часть людей гибнет, и тем больше, чем слабее вы. Слабо? Добавьте части (＋) или выберите другую цель.'},
 {tab:'op',sel:'#armyBody',title:'🗺 Движение на карте',text:'Пока ИИ думает, дивизии наступающей армии идут по карте к новой позиции. Это работает только при вписанном API-ключе. Без ключа вы сразу видите их итоговое положение.'},
 {tab:'sm',sel:'[data-a="mob"]',title:'📋 Сводка и мобилизация',text:'После каждого хода здесь появляется сводка: продвижение, контратаки, потери, захваты и расходы. Мобилизация увеличивает армию, но снижает стабильность и стоит денег. Армия всегда стоит денег: расход виден в сводке. Враг тоже мобилизуется, когда вы наступаете, и иногда контратакует.'},
 {tab:'nws',sel:'[data-a="mode"]',title:'📰 Два вида новостей',text:'Общие новости пишут просто «войска такой-то страны взяли регион…». Новости страны (эта вкладка) называют конкретную дивизию и командира. Кнопка переключает режим: «управляемые» — так, как описано, «свободные» — ИИ пишет как хочет, без правок.'},
 {tab:'hp',sel:'#armyBody',title:'✅ Готово',text:'Это всё. Если что-то забудете, откройте «Справку»: там ответы на частые вопросы. Удачных кампаний!'}];
function clearHl(){if(tour&&tour.el){tour.el.style.outline='';tour.el=null;}}
function tourGo(i){var s=S();if(!s)return;if(!tour)tour={};clearHl();if(i<0)i=0;if(i>=STEPS.length)return tourEnd();
 tour.i=i;var st=STEPS[i];tab=st.tab||tab;var top=s.u.filter(function(u){return u.p===null;})[0];if(st.exp&&top)open[top.id]=true;render();
 var bd=box.querySelector('#armyBody');bd.style.paddingBottom='210px';
 var pop=box.querySelector('#armyTour');if(!pop){pop=document.createElement('div');pop.id='armyTour';pop.style.cssText='position:absolute;left:0;right:0;bottom:0;background:#1d2433;border-top:2px solid #f2c94c;padding:12px;z-index:5';box.firstChild.style.position='relative';box.firstChild.appendChild(pop);}
 pop.innerHTML='<div style="font-size:12px;color:#9aa3b2">Шаг '+(i+1)+' из '+STEPS.length+'</div><b>'+st.title+'</b><div style="margin:4px 0">'+st.text+'</div><div style="display:flex;gap:6px;margin-top:8px"><button data-a="tp">← Назад</button><button data-a="tn" style="flex:1">'+(i===STEPS.length-1?'Готово ✓':'Далее →')+'</button><button data-a="tc">Закрыть</button></div>';
 if(st.sel){var e=box.querySelector(st.sel);if(e){try{e.scrollIntoView({block:'center'});}catch(x){}if(st.sel!=='#armyBody'){e.style.outline='3px solid #f2c94c';e.style.outlineOffset='2px';tour.el=e;}}}}
function tourEnd(){if(!box)return;clearHl();var p=box.querySelector('#armyTour');if(p)p.remove();var bd=box.querySelector('#armyBody');if(bd)bd.style.paddingBottom='';tour=null;seenMem=true;
 try{localStorage.setItem('vestara_army_tour','1');}catch(e){}render();}
var FAQ=[
 ['Как устроена армия?','Пять уровней: армия, корпус, дивизия, полк, батальон. Люди есть только в батальонах, численность остальных частей считается суммой подчинённых. Командир есть у каждой части, а над всеми стоит фельдмаршал.'],
 ['Как начать наступление?','Только на стратегической карте: «📋 Планы войны» → «Новый план на стратегической карте». Выберите тип (наступление, контрнаступление или оборона), отметьте землю, назначьте армии и утвердите план. Одновременно на одну цель можно вести только одно наступление. Остановить операцию можно, удалив план.'],
 ['От чего зависит скорость захвата?','От соотношения сил: численность выбранной армии (с поправкой на ваш показатель «Армия») против силы противника. Чем сильнее вы, тем больше точек берёте за ход. Меньше 25% — вас отбрасывают. Небольшой разброс случайный.'],
 ['Что такое зоны оккупации?','Цель делится на небольшие зоны, они видны на карте. Занятые зоны окрашиваются в ваш цвет. Когда заняты все, территория переходит к вам.'],
 ['ИИ пишет, что город взят, а территория не моя. Почему?','Территория переходит к вам только после 100% продвижения. Текст новостей пишет ИИ, и он пока не знает про ваши точки, поэтому может опережать события. Ориентируйтесь на процент в панели.'],
 ['Почему дивизии не двигаются на карте?','Движение показывается только пока горит «ИИ думает…» и только если вписан API-ключ. Без ключа дивизии сразу встают на итоговое место. Идут они по прямой от центра вашей страны к центру цели.'],
 ['Чем отличаются общие новости и новости страны?','В общих нет названий частей: «войска такой-то страны взяли регион…». В новостях страны названа конкретная дивизия и её командир. Режим «свободные» отключает правку, и ИИ пишет как хочет.'],
 ['Что делают армии, когда план выполнен?','Армия останавливается там, где закончила план, и стоит в обороне, пока вы не утвердите новый план в «Планы войны». На карте такая армия отмечена синим значком 🛡 и пунктирным кругом, а во вкладке «Операции» она числится как «в обороне, ждёт приказа». Сама она не наступает.'],
 ['Что делает враг?','Пока вы наступаете, он мобилизуется (сила растёт до +60%) и может контратаковать, если вы слабее: фронт откатится на 10%. Если вы перестанете на него давить, мобилизация постепенно спадает.'],
 ['Сколько стоит армия?','Содержание списывается каждый ход (около 0,04% от численности). Мобилизация стоит 150 казны и −2 стабильности за шаг, но даёт +8% людей в батальонах. Всё видно во вкладке «Сводка».'],
 ['Какие у армии потери?','Каждый ход наступающая армия теряет людей, и тем больше, чем слабее вы по сравнению с противником. Усиливайте армию добавлением частей (＋).'],
 ['А в мультиплеере?','Менять состав и запускать наступления может только хост. Остальные игроки получают состояние от хоста.'],
 ['Можно ли отменить расформирование?','Нет. Игра спрашивает подтверждение, но вернуть часть потом нельзя. Операцию можно остановить, удалив её план в «Планы войны», без потери частей.']];
function helpHtml(){return '<div style="margin-bottom:8px"><button data-a="help">▶ Пройти обучение заново</button></div>'+FAQ.map(function(f){return'<details style="background:#1b1f29;border-radius:8px;padding:8px;margin-bottom:6px"><summary><b>'+esc(f[0])+'</b></summary><div style="margin-top:6px;color:#c3c9d6">'+esc(f[1])+'</div></details>';}).join('');}

/* ---------- приказ на карте: тапаете земли по порядку, дивизии идут к ним ---------- */
var pk=null;
function pickStart(a){if(!a)return;if(!window.geoLayer||!geoLayer.eachLayer||!window.map||!window.L)return window.toast&&toast('Карта ещё не загружена');
 pk={a:a,lands:[],fns:[],mk:L.layerGroup().addTo(window.map),bar:null};box.style.display='none';
 var b=document.createElement('div');b.style.cssText='position:fixed;left:8px;right:8px;top:8px;z-index:9600;background:#1d2433;border:2px solid #f2c94c;border-radius:10px;padding:10px;color:#fff;font:14px system-ui';
 b.innerHTML='<div id="pkT"></div><div style="display:flex;gap:6px;margin-top:8px"><button data-k="ok" style="flex:1">Готово ✓</button><button data-k="rs">Сбросить</button><button data-k="no">Отмена</button></div>';
 b.addEventListener('click',function(e){var k=e.target.dataset&&e.target.dataset.k;if(k==='rs'){pk.lands=[];pickDraw();}else if(k)pickEnd(k==='ok');});
 document.body.appendChild(b);pk.bar=b;pickDraw();
 geoLayer.eachLayer(function(l){var fn=function(){pickTap(l);};l.on('click',fn);pk.fns.push([l,fn]);});}
function pickTap(l){if(!pk)return;var pr=(l.feature||{}).properties||{},en=String(pr.NAME||'').trim(),ru=(window.RU_NAMES&&RU_NAMES[en])||en,c=document.getElementById('pax-country-card');if(c)c.style.display='none';
 if(!ru)return;if(ru===G.player)return window.toast&&toast('Это ваша земля');var i=pk.lands.indexOf(ru);if(i>=0)pk.lands.splice(i,1);else pk.lands.push(ru);pickDraw();}
function pickDraw(){pk.mk.clearLayers();var pts=[],o=ctr(G.player);if(o)pts.push(o);
 pk.lands.forEach(function(n,i){var c=ctr(n);if(!c)return;pts.push(c);L.marker(c,{interactive:false,icon:L.divIcon({className:'',iconSize:[26,26],iconAnchor:[13,13],html:'<div style="width:26px;height:26px;border-radius:50%;background:#f2c94c;color:#000;font:700 14px system-ui;text-align:center;line-height:26px;border:2px solid #fff">'+(i+1)+'</div>'})}).addTo(pk.mk);});
 if(pts.length>1)L.polyline(pts,{color:'#f2c94c',weight:2,dashArray:'6 6',interactive:false}).addTo(pk.mk);
 pk.bar.querySelector('#pkT').innerHTML='🎯 <b>Тапайте земли по порядку</b>, до которых наступать. Выбрано: '+pk.lands.length+(pk.lands.length?' ('+pk.lands.map(esc).join(' → ')+')':'')+'. Повторный тап снимает выбор.';}
function pickEnd(ok){var p=pk;pk=null;p.fns.forEach(function(f){try{f[0].off('click',f[1]);}catch(e){}});try{window.map.removeLayer(p.mk);}catch(e){}p.bar.remove();
 if(ok&&p.lands.length&&canMutate()){var ex=ops().filter(function(o){return nk(o.t)===nk(p.lands[0]);})[0];if(!ex)opStart(p.lands[0],p.a,p.lands.slice(1));persist();}
 tab='op';box.style.display='block';render();}
window.VESTARA_ARMY={planStatus:planStatus,sync:syncPlans,ensure:S,open:function(){if(S()){box.style.display='block';render();if(!tourSeen())setTimeout(function(){tourGo(0);},250);}}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
