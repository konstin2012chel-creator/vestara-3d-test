/* VESTARA — 3D-мир на карте: города, машины, поезда, самолёты, армии, а в современности дроны и ракеты.
   Всё появляется при приближении карты. Нужен three.min.js (лежит рядом). Подключается после army.js. */
(function(){'use strict';
var T=window.THREE;if(!T){console.warn('[3D] three.js не загружен');return;}
var TL=.62,COS=Math.cos(TL),SIN=Math.sin(TL),D=3000;
var RT=[],bd_,M=null,cv,rd,sc,cam,raf=0,t0=0,cw=0,ch=0,sig='',ownC={},ownT=-1,cities=[],C={},PL=[],TR=[],WR=[],DR=[],ST=[],FX=[],WP=[],spT=0,rails,ENV=null;
var UB=new T.BoxGeometry(1,1,1),UC=new T.CylinderGeometry(.5,.5,1,10).rotateX(Math.PI/2),US=new T.SphereGeometry(.5,8,6),MT={};
function mat(c,e){var k=c+(e?'e':'');return MT[k]||(MT[k]=e?new T.MeshBasicMaterial({color:c}):new T.MeshLambertMaterial({color:c}));}
function bx(g,w,d,h,c,x,y,z,e){var m=new T.Mesh(UB,mat(c,e));m.scale.set(w,d,h);m.position.set(x||0,y||0,(z||0)+h/2);g.add(m);return m;}
function cy(g,r,h,c,x,y,z){var m=new T.Mesh(UC,mat(c));m.scale.set(r*2,r*2,h);m.position.set(x||0,y||0,(z||0)+h/2);g.add(m);return m;}
function sp(g,r,c,x,y,z){var m=new T.Mesh(US,mat(c,1));m.scale.setScalar(r*2);m.position.set(x,y,z);g.add(m);return m;}
var GT={},WM={};
function tex(f,w,h){var c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);var t=new T.CanvasTexture(c);t.anisotropy=4;return t;}
function gmat(e){return GT[e]||(GT[e]=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:tex(function(x,w,h){var m=e===4,g=x.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
 g.addColorStop(0,m?'rgba(52,56,64,.8)':'rgba(70,64,52,.75)');g.addColorStop(.65,m?'rgba(52,56,64,.5)':'rgba(70,64,52,.45)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,w,h);
 x.strokeStyle=m?'rgba(190,195,205,.35)':'rgba(200,185,150,.3)';x.lineWidth=2;for(var i=1;i<10;i++){x.beginPath();x.moveTo(i*w/10,0);x.lineTo(i*w/10,h);x.moveTo(0,i*h/10);x.lineTo(w,i*h/10);x.stroke();}},256,256)}));}
function wmat(e,c,hc){var k=e+'|'+c+'|'+hc;return WM[k]||(WM[k]=new T.MeshLambertMaterial({map:tex(function(x,w,h){x.fillStyle='#'+('000000'+c.toString(16)).slice(-6);x.fillRect(0,0,w,h);var cl=e===4?4:3,rw=hc*2+2,i,j;
 for(i=0;i<cl;i++)for(j=0;j<rw;j++){x.fillStyle=Math.random()<.18?'#ffe9a0':e===4?'#243447':'#3b3a36';x.fillRect(i*w/cl+w/cl*.2,j*h/rw+h/rw*.2,w/cl*.55,h/rw*.5);}},64,128)}));}
function hs(s){var h=7;s=String(s);for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return h;}
function rg(s){return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
function era(){var y=parseInt(String(window.G&&G.date||'').slice(0,4),10);if(!y)y=({'1914':1914,'1936':1936,'1945':1945})[window.G&&G.scenario]||2024;return y<1925?1:y<1940?2:y<1990?3:4;}
function cen(n){try{var c=getCountryCenter(n);return c&&isFinite(c[0])?c:null;}catch(e){return null;}}
function col(n){try{return new T.Color(countryOwnColor(findCanonicalName(n))).getHex();}catch(e){return 0x888888;}}
function wars(){try{return G.strategicSystems.world.wars||[];}catch(e){return[];}}
function R(a,b){return a+Math.random()*(b-a);}

/* ---------- владелец города (цвет крыш) ---------- */
function ring(r,x,y){var c=false;for(var i=0,j=r.length-1;i<r.length;j=i++){var a=r[i],b=r[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
function hit(g,x,y){var P=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];return P.some(function(p){return ring(p[0],x,y)&&!p.slice(1).some(function(h){return ring(h,x,y);});});}
function ownCol(c){if(ownT!==G.turn){ownC={};ownT=G.turn;}if(ownC[c.n]!==undefined)return ownC[c.n];var r=-1;
 try{if(window.geoLayer){var ll=L.latLng(c.lat,c.lng);geoLayer.eachLayer(function(l){if(r>=0||!l.feature||!l.getBounds||!l.getBounds().contains(ll))return;if(hit(l.feature.geometry,c.lng,c.lat)&&l.options.fillColor)r=new T.Color(l.options.fillColor).getHex();});}}catch(e){}
 if(r<0)r=0xc8b070;return(ownC[c.n]=r);}

/* ---------- модели ---------- */
/* ---------- процедурный генератор городов: один слитый меш на город, окна через UV-атлас ---------- */
var FL=.5,TX,CM,TP=Math.PI*2;
function atlas(){if(!TX){TX=tex(function(x,w,h){x.fillStyle='#e9e6df';x.fillRect(0,0,w,h);x.fillStyle='#6f7f92';x.fillRect(16,14,32,34);x.fillStyle='#a9b8c8';x.fillRect(16,14,32,10);x.fillStyle='#d2cec4';x.fillRect(0,56,w,8);},64,64);TX.wrapS=TX.wrapT=T.RepeatWrapping;}return TX;}
function cmat(){return CM||(CM=new T.MeshLambertMaterial({map:atlas(),vertexColors:true,side:T.DoubleSide}));}
function GB(r){this.p=[];this.c=[];this.u=[];this.r=r;}
GB.prototype={
 k:function(h,j){var c=new T.Color(h),f=1+(this.r()-.5)*(j===undefined?.16:j);return[c.r*f,c.g*f,c.b*f];},
 t:function(a,b,c,k,ua,ub,uc){var v=[a,b,c],uu=[ua||[.1,.1],ub||[.1,.1],uc||[.1,.1]];for(var i=0;i<3;i++){this.p.push(v[i][0],v[i][1],v[i][2]);this.c.push(k[0],k[1],k[2]);this.u.push(uu[i][0],uu[i][1]);}},
 q:function(a,b,c,d,k,u,v){if(u){this.t(a,b,c,k,[0,0],[u,0],[u,v]);this.t(a,c,d,k,[0,0],[u,v],[0,v]);}else{this.t(a,b,c,k);this.t(a,c,d,k);}},
 box:function(x,y,z,w,d,h,a,k,rep){var s=Math.sin(a),co=Math.cos(a),hw=w/2,hd=d/2,i,C=[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map(function(q){return[x+q[0]*co-q[1]*s,y+q[0]*s+q[1]*co];});
  for(i=0;i<4;i++){var A=C[i],B=C[(i+1)%4],L=Math.hypot(B[0]-A[0],B[1]-A[1]);this.q([A[0],A[1],z],[B[0],B[1],z],[B[0],B[1],z+h],[A[0],A[1],z+h],k,rep?Math.max(1,Math.round(L*rep)):0,Math.max(1,Math.round(h/FL)));}
  this.q([C[0][0],C[0][1],z+h],[C[1][0],C[1][1],z+h],[C[2][0],C[2][1],z+h],[C[3][0],C[3][1],z+h],k);return C;},
 gable:function(x,y,z,w,d,rh,a,kr,kw){var s=Math.sin(a),co=Math.cos(a),hw=w/2,hd=d/2;function P(lx,ly,lz){return[x+lx*co-ly*s,y+lx*s+ly*co,z+lz];}
  this.q(P(-hw,-hd,0),P(hw,-hd,0),P(hw,0,rh),P(-hw,0,rh),kr);this.q(P(hw,hd,0),P(-hw,hd,0),P(-hw,0,rh),P(hw,0,rh),kr);this.t(P(-hw,hd,0),P(-hw,-hd,0),P(-hw,0,rh),kw);this.t(P(hw,-hd,0),P(hw,hd,0),P(hw,0,rh),kw);},
 pyr:function(x,y,z,w,d,h,a,k){var s=Math.sin(a),co=Math.cos(a),hw=w/2,hd=d/2,T0=[x,y,z+h];function P(lx,ly){return[x+lx*co-ly*s,y+lx*s+ly*co,z];}var C=[P(-hw,-hd),P(hw,-hd),P(hw,hd),P(-hw,hd)];for(var i=0;i<4;i++)this.t(C[i],C[(i+1)%4],T0,k);},
 lathe:function(x,y,z,pr,sg,k){for(var i=0;i<pr.length-1;i++){var r0=pr[i][0],z0=pr[i][1],r1=pr[i+1][0],z1=pr[i+1][1];for(var j=0;j<sg;j++){var a0=j/sg*TP,a1=(j+1)/sg*TP,c0=Math.cos(a0),s0=Math.sin(a0),c1=Math.cos(a1),s1=Math.sin(a1);
   this.q([x+r0*c0,y+r0*s0,z+z0],[x+r0*c1,y+r0*s1,z+z0],[x+r1*c1,y+r1*s1,z+z1],[x+r1*c0,y+r1*s0,z+z1],k);}}},
 fr:function(x,y,z,w0,w1,h,k,rep){var a=[[-1,-1],[1,-1],[1,1],[-1,1]],i;for(i=0;i<4;i++){var A=a[i],B=a[(i+1)%4];this.q([x+A[0]*w0/2,y+A[1]*w0/2,z],[x+B[0]*w0/2,y+B[1]*w0/2,z],[x+B[0]*w1/2,y+B[1]*w1/2,z+h],[x+A[0]*w1/2,y+A[1]*w1/2,z+h],k,rep?Math.round(w0*rep):0,Math.max(1,Math.round(h/FL)));}},
 poly:function(pts,z,k){var cx=0,cy=0,n=pts.length,i;pts.forEach(function(p){cx+=p[0]/n;cy+=p[1]/n;});for(i=0;i<n;i++)this.t([cx,cy,z],[pts[i][0],pts[i][1],z],[pts[(i+1)%n][0],pts[(i+1)%n][1],z],k);},
 rib:function(x1,y1,x2,y2,w,z,k){var dx=x2-x1,dy=y2-y1,l=Math.hypot(dx,dy)||1,nx=-dy/l*w/2,ny=dx/l*w/2;this.q([x1-nx,y1-ny,z],[x2-nx,y2-ny,z],[x2+nx,y2+ny,z],[x1+nx,y1+ny,z],k);},
 disc:function(x,y,rad,z,k,n){var p=[],i;for(i=0;i<(n||12);i++)p.push([x+Math.cos(i/(n||12)*TP)*rad,y+Math.sin(i/(n||12)*TP)*rad]);this.poly(p,z,k);},
 mesh:function(mt){var g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(this.p),3));g.setAttribute('color',new T.BufferAttribute(new Float32Array(this.c),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(this.u),2));g.computeVertexNormals();var m=new T.Mesh(g,mt||cmat());m.userData.own=1;return m;}};
var MEGA={'Москва':1,'Лондон':1,'Париж':1,'Берлин':1,'Нью-Йорк':1,'Токио':1,'Пекин':1,'Шанхай':1,'Стамбул':1,'Санкт-Петербург':1,'Каир':1,'Мехико':1,'Сан-Паулу':1,'Мумбаи':1,'Дели':1,'Чикаго':1,'Вена':1,'Лос-Анджелес':1,'Буэнос-Айрес':1,'Калькутта':1};
function tier(c){return MEGA[c.n]?3:c.cap?2:(hs(c.n)%3?1:0);}
var PW={1:[0xd8c8a8,0xc9b48c,0xb8a58a,0xcdb59a,0xa89478,0x9a5b45],2:[0xd2c6ae,0xc2b69e,0xb4aa96,0xcdbfa4,0xa39a88,0x95604c],3:[0xb8b4aa,0xa6a095,0xc2b9a5,0x9aa0a0,0xaaa59a],4:[0xc9ced3,0xaab2ba,0xd5cfc4,0xb8b0a3,0xbcc4cc]},
 PR={1:[0xa5532f,0x8f4a30,0x6c5a52,0x7a7a80],2:[0x9a5033,0x7d4a38,0x6c6a6a],3:[0x6e6a66,0x8a8580,0x5c5a58],4:[0x6e6a66,0x8a8580,0x5c5a58]},GL=[0x7f98ab,0x8fb0c8,0x6f8ea8,0x9bb0c0];
function pk(a,r){return a[(r()*a.length)|0];}
GB.prototype.mans=function(x,y,z,w,d,h,a,k,ins){var s=Math.sin(a),co=Math.cos(a),hw=w/2,hd=d/2,iw=hw-ins,id=hd-ins,i,j;function P(lx,ly,lz){return[x+lx*co-ly*s,y+lx*s+ly*co,z+lz];}
 var o=[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]],n=[[-iw,-id],[iw,-id],[iw,id],[-iw,id]];for(i=0;i<4;i++){j=(i+1)%4;this.q(P(o[i][0],o[i][1],0),P(o[j][0],o[j][1],0),P(n[j][0],n[j][1],h),P(n[i][0],n[i][1],h),k);}
 this.q(P(n[0][0],n[0][1],h),P(n[1][0],n[1][1],h),P(n[2][0],n[2][1],h),P(n[3][0],n[3][1],h),k);};
var TM;function tmat(){return TM||(TM=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:(function(){var t=tex(function(x,w,h){x.fillStyle='#e6dcc4';x.fillRect(0,0,w,h);x.fillStyle='#4a3626';x.fillRect(0,0,w,5);x.fillRect(0,h-5,w,5);x.fillRect(0,0,5,h);x.fillRect(w-5,0,5,h);x.fillRect(0,h/2-2,w,4);x.fillRect(w/2-2,0,4,h);x.fillStyle='#5a6a7a';x.fillRect(12,10,16,14);x.fillRect(36,10,16,14);x.fillRect(12,36,16,14);x.fillRect(36,36,16,14);},64,64);t.wrapS=t.wrapT=T.RepeatWrapping;return t;})()}));}
/* сплайн Катмулла-Рома по точкам [a,b] */
function crs(P,n){var out=[],i,k,t,t2,t3;for(i=0;i<P.length-1;i++){var p0=P[Math.max(0,i-1)],p1=P[i],p2=P[i+1],p3=P[Math.min(P.length-1,i+2)];for(k=0;k<n;k++){t=k/n;t2=t*t;t3=t2*t;out.push([0,1].map(function(c){return .5*(2*p1[c]+(-p0[c]+p2[c])*t+(2*p0[c]-5*p1[c]+4*p2[c]-p3[c])*t2+(-p0[c]+3*p1[c]-3*p2[c]+p3[c])*t3);}));}}out.push(P[P.length-1]);return out;}
function mkRoute(a,b,sd){var r=rg(sd),dx=b.lng-a.lng,dy=b.lat-a.lat,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L,n=L>3?3:L>1.2?2:1,P=[[a.lat,a.lng]],k,i,cum=[0],bb=[1e9,1e9,-1e9,-1e9];
 for(k=1;k<=n;k++){var t=k/(n+1),o=(r()-.5)*L*.38;P.push([a.lat+dy*t+ny*o,a.lng+dx*t+nx*o]);}P.push([b.lat,b.lng]);var pts=crs(P,8);
 for(i=0;i<pts.length;i++){if(i)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));bb=[Math.min(bb[0],pts[i][0]),Math.min(bb[1],pts[i][1]),Math.max(bb[2],pts[i][0]),Math.max(bb[3],pts[i][1])];}
 return{pts:pts,cum:cum,len:cum[cum.length-1],a:a,b:b,bb:bb};}
/* тип города: страна + эпоха + размер + индивидуальный хеш */
var PASS={'Берлин':'berlin','berlin':'berlin','Париж':'paris','paris':'paris','Лондон':'london','london':'london','Москва':'moscow','moscow':'moscow'};
function styleOf(c,e,tr){if(PASS[c.n])return PASS[c.n];var cn=(c.cn||'').toLowerCase(),h=hs(c.n);
 if(/russia|soviet|ussr/.test(cn))return e>=3?'soviet':(tr===0||h%3===0?'medi':'central');
 if(/united states|america|usa|canada|australia|zealand/.test(cn))return e===1&&tr<2&&h%2?'central':'amer';
 if(/franc|belg/.test(cn))return'paris';
 if(/britain|kingdom|england|scotland|ireland|wales/.test(cn))return'brit';
 if(e>=4&&tr>=2)return'modern';
 if(tr>=1&&e>=2&&h%4===0)return'indus';
 if(tr===0||(e===1&&h%3===0&&tr<2))return'medi';
 return h%3===1&&tr<2?'medi':'central';}
var STY={berlin:{t1:[20,20,20,20,20,10,0],t2:[20,7,7,10,0],pw:[0xd2c6ae,0xc2b69e,0xb59a7e,0x9a5b45,0xcdbfa4],pr:[0x55555a,0x4d4a48,0x5a5058]},
 london:{t1:[21],t2:[21,21,7,0],pw:[0xb89a6a,0xa88a5a,0x9a5b45,0xb08a60],pr:[0x4d5058,0x5c5f66]},
 moscow:{t1:[22,22,22,22,12,2,5],t2:[22,7,7,8,19],pw:[0xe8d9a0,0xe0cf8f,0xd8d2b8,0xc9b48c,0xe6c9a0],pr:[0x4a8a6a,0x5e8a72,0x7a8088]},
medi:{t1:[0,0,11,11,10,3,2,1],t2:[0,7,7,8,1],pw:[0xd8c8a8,0xc9b48c,0xb8a58a,0xcdb59a,0xa89478,0x9a5b45],pr:[0xa5532f,0x8f4a30,0x7a4a3a,0x5a4a44]},
 central:{t1:[10,10,10,14,2,0,13,1,6,12],t2:[7,7,8,10,0],pw:[0x9a5b45,0xc8b894,0xb8a58a,0xd2c6ae,0x8f5545,0xc9b48c],pr:[0xa5532f,0x8f4a30,0x6c5a52,0x5a4a44]},
 paris:{t1:[14,14,14,14,14,14,12],t2:[14,14,7,9],pw:[0xe3d9c3,0xdcd2bb,0xd2c8b0,0xe8e0cc],pr:[0x8a919c,0x7e8590,0x969da8]},
 brit:{t1:[15,15,15,15,0,4,1],t2:[15,15,7,0],pw:[0x9a5b45,0x8a4f3c,0xa6664e,0x7d4a3a],pr:[0x4d5058,0x5c5f66,0x6a4a40]},
 amer:{t1:[0,10,1,4,18],t2:[7,9,8,0,1],pw:[0xa9604a,0xc9c0b0,0xd8d0c0,0xb8a58a],pr:[0x6c6a68,0x5a5856]},
 indus:{t1:[10,15,0,18,7],t2:[7,8,18,0],pw:[0x7a4a3a,0x8a5a48,0x6a6058,0x8f5545],pr:[0x5a5856,0x6c6a68]},
 soviet:{t1:[10,0,14,2],t2:[7,7,8,19],pw:[0xc9c2b0,0xb8b2a4,0xd0c8b0,0xaaa59a],pr:[0x6a6a66,0x7a4a3a]},
 modern:{t1:[10,0,14],t2:[9,9,7,1,0,8],pw:null,pr:null}};
function mkCity(c,e,lod){var r=rg(hs(c.n)),tr=tier(c),Rr=[14,22,32,48][tr],B=new GB(r),Bt=new GB(r),i,j,sty=styleOf(c,e,tr),S=STY[sty],lay=({medi:'org',brit:'org',london:'org',paris:'rad',moscow:'rad',soviet:'plan'})[sty]||'grid',rad=lay==='rad',ang=r()*TP,ca=Math.cos(ang),sa=Math.sin(ang),nz=[r()*9,r()*9,r()*9],
 W=(e<=2||sty==='paris'||sty==='moscow'&&e<=3)&&S.pw?S.pw:PW[e],RF=(e<=2||sty==='moscow'&&e<=3)&&S.pr?S.pr:PR[e],hi=lod>=1,hh=lod>=2,ia=r()*TP,iw=(sty==='indus'?2.2:.9)+r()*.8,parks=[],sp=[],paths=[],blocks=[],bnd=[],rings=[],OV=null,road=B.k(e<=2?0x8a8272:0x5e5e60,.03),SW=0xb0aa9c,fach=/germ|austr|czech|pol|swit|neth|denm|belg/i.test(c.cn||''),
 hv=hs(c.n+'v'),T1=(e<=2?S.t1:S.t2).map(function(t){return t===11&&!fach?10:t;}),gs=(({amer:9.6,modern:7.6,berlin:8.4})[sty]||6.4)*(.9+(hv%5)*.05);
 function fn(x,y){return(Math.sin(x*.21+nz[0])+Math.sin(y*.19+nz[1])+Math.sin((x+y)*.13+nz[2]))/3;}
 function inPark(x,y,m){return parks.some(function(p){return Math.hypot(x-p[0],y-p[1])<p[2]+m;});}
 function pol(a,q){return[Math.cos(a)*q,Math.sin(a)*q];}
 function pt(){return pk(T1,r);}
 for(i=0;i<tr+2;i++){var pa=r()*TP,pd=(.25+r()*.55)*Rr;parks.push([Math.cos(pa)*pd,Math.sin(pa)*pd,2+r()*(2+tr)]);}
 /* --- железная дорога: сплайны с поворотами, несколько веток к вокзалу, ответвление в промзону --- */
 var as=r()*TP,sr=Math.max(Rr*.3,8.5),S0=pol(as,sr),RS=[],lines=[],nl=tr>=3?3:tr>=2?2:1,YC=null,sm;
 for(i=0;i<nl;i++){var sg=i%2?-1:1,w1=1+i*.35;sm=crs([pol(as-1.25*sg*w1,Rr*1.5),pol(as-.6*sg*w1,Rr*.8),pol(as-.2*sg,sr*1.12),S0,pol(as+.22*sg,sr*1.12),pol(as+.65*sg*w1,Rr*.85),pol(as+1.3*sg*w1,Rr*1.5)],6);lines.push(sm);RS=RS.concat(sm);}
 if(tr>=1||sty==='indus'){YC=pol(ia+iw/2,Rr*.72);var j0=lines[0][Math.floor(lines[0].length*.25)];sm=crs([j0,[(j0[0]+YC[0])/2-(YC[1]-j0[1])*.25,(j0[1]+YC[1])/2+(YC[0]-j0[0])*.25],YC],6);lines.push(sm);RS=RS.concat(sm);}
 function dRail(x,y){var m=1e9,k;for(k=0;k<RS.length;k++){var q=Math.hypot(x-RS[k][0],y-RS[k][1]);if(q<m)m=q;}if(YC)m=Math.min(m,Math.hypot(x-YC[0],y-YC[1])-5);return m;}
 /* --- каркас кварталов зависит от типа города --- */
 if(rad){var ns=sty==='paris'?12+tr:sty==='moscow'?6:8+(hv%3)+tr*2,step=sty==='moscow'?6:5;for(i=0;i<ns;i++)sp.push((i+r()*.5)/ns*TP);
  for(var rho=step*.9;rho<Rr*1.35;rho+=step*(rho<Rr*.3?1:1.12)){var st=step*(rho<Rr*.3?1:1.12),m=Math.max(5,Math.round(TP*rho/6.2));rings.push([rho,st]);
   for(j=0;j<m;j++){var th=(j+.5+(r()-.5)*.3)/m*TP,bad=sp.some(function(s){var q=((th-s)%TP+TP)%TP;return Math.min(q,TP-q)*rho<2.7;}),x=rho*Math.cos(th),y=rho*Math.sin(th);
    if(bad||rho>Rr*(1+.35*fn(x,y)))continue;blocks.push({x:x,y:y,w:Math.min(6.2,Math.max(2.6,TP*rho/m-1.5)),d:st-1.4,a:th+Math.PI/2});bnd.push([rho,st,j/m*TP]);}}
  sp.forEach(function(s){paths.push([s,0]);});}
 else if(lay==='org'){var cs=4.0,no=Math.ceil(Rr*1.4/cs);for(i=-no;i<=no;i++)for(j=-no;j<=no;j++){var X=i*cs+Math.sin(j*1.7+nz[0])*.8,Y=j*cs+Math.sin(i*1.3+nz[1])*.8,x3=X*ca-Y*sa,y3=X*sa+Y*ca;if(Math.hypot(x3,y3)>Rr*(1+.35*fn(x3,y3))||r()<.03)continue;
   blocks.push({x:x3,y:y3,w:2.6+r()*1.0,d:2.4+r()*.9,a:ang+fn(x3*1.3,y3*1.3)*.5});}paths.push([ang,0,1.5]);paths.push([ang+Math.PI/2,0,1.5]);}
 else if(lay==='plan'){var mw=15,md=11,np=Math.ceil(Rr*1.4/mw);for(i=-np;i<=np;i++)for(j=-np;j<=np;j++){var X2=i*mw,Y2=j*md,x4=X2*ca-Y2*sa,y4=X2*sa+Y2*ca;if(Math.hypot(x4,y4)>Rr*(1+.25*fn(x4,y4)))continue;blocks.push({x:x4,y:y4,w:mw-3.6,d:md-3.6,a:ang,big:1});}
  for(i=-np;i<=np;i++){paths.push([ang,(i+.5)*md,3.4]);paths.push([ang+Math.PI/2,(i+.5)*mw,3.4]);}paths.push([ang,0,4.2]);}
 else{var n=Math.ceil(Rr*1.4/gs);for(i=-n;i<=n;i++)for(j=-n;j<=n;j++){var av=sty==='berlin'&&(j===0||j===1),X3=i*gs,Y3=j*gs+(av?(j?.7:-.7):0),x2=X3*ca-Y3*sa,y2=X3*sa+Y3*ca;if(Math.hypot(x2,y2)>Rr*(1+.35*fn(x2,y2)))continue;blocks.push({x:x2,y:y2,w:gs-1.5,d:gs-1.5-(av?1.4:0),a:ang});}
  for(i=-n;i<=n;i++){var aw=i%4===0?(sty==='amer'?3.2:2.4):1.5;paths.push([ang,(i+.5)*gs,sty==='berlin'&&i===0?4.2:aw]);paths.push([ang+Math.PI/2,(i+.5)*gs,aw]);}}
 function fls(core,d){var t=r(),f=sty==='berlin'?(core?5:4)+(t*2|0):sty==='london'?3+(t*2|0):sty==='moscow'&&e<=2?(core?4:3)+(t*2|0):sty==='paris'?(core?6:5)+(t*2|0):sty==='brit'?2+(t*2|0):sty==='medi'?2+(t*3|0):0;if(f&&e<=2)return f;
  if(e===1)return core?3+(t*3|0):2+(t*3|0);if(e===2)return core?(t<.12&&tr>=2?9+(r()*6|0):4+(t*4|0)):3+(t*3|0);if(e===3)return core?(t<.1&&tr>=2?10+(r()*10|0):5+(t*4|0)):4+(t*5|0);
  return core?(tr>=3?8+(Math.pow(Math.max(0,1-d/.3),1.5)*38*t|0):tr===2?6+(t*t*20|0):4+(t*8|0)):(tr>=2?4+(t*10|0):3+(t*5|0));}
 /* --- библиотека архитектуры: 20 типов зданий --- */
 function bld(t,x,y,w,d,a,fl){var h=fl*FL,wc=OV?OV[0]:B.k(pk(W,r)),rf=OV?OV[1]:B.k(pk(RF,r)),z=.2+h,lw=Math.max(w,d),sw=Math.min(w,d),al=w>=d?a:a+1.5708,co=Math.cos(a),si=Math.sin(a),k,dk=B.k(0xe6dfce,.03),ca2=Math.cos(al),sa2=Math.sin(al);
  if(t===9){B.box(x,y,.2,w,d,h,a,B.k(pk(GL,r),.08),2.2);B.box(x,y,z,w*.6,d*.6,.5,a,B.k(0x70767d),0);return;}
  if(t===11){Bt.box(x,y,.2,w,d,h,a,B.k(0xffffff,.05),1);B.gable(x,y,z,lw,sw,sw*.6,al,rf,B.k(0xe6dcc4));return;}
  if(t===18){B.box(x,y,.2,w,d,h*.6,a,wc,.5);for(k=0;k<3;k++)B.gable(x+(k-1)*lw/3*ca2,y+(k-1)*lw/3*sa2,.2+h*.6,sw,lw/3,.6,al+1.5708,rf,wc);return;}
  if(t===19){B.box(x,y,.2,w*1.5,d*.55,h,a,wc,1.6);B.box(x,y,.2,w*.25,d*.7,h+.6,a,dk,0);return;}
  B.box(x,y,.2,w,d,h,a,wc,1.2);
  if(t===20){B.box(x,y,.2,w+.08,d+.08,.4,a,B.k(0x6a6258),0);B.box(x,y,z-.1,w+.12,d+.12,.1,a,dk,0);B.pyr(x,y,z,w*1.02,d*1.02,sw*.22,a,rf);if(hh)B.box(x+w*.2*co,y+w*.2*si,z+sw*.1,.35,.35,.8,0,B.k(0x7a3b2c),0);return;}
  if(t===21){B.box(x,y,.2,w+.05,d+.05,FL*1.1,a,B.k(0xe8e2d4,.03),0);B.box(x,y,z,w,d,.16,a,B.k(0x55555a),0);if(hh){for(k=-1;k<=1;k+=2)B.box(x+k*w*.22*co-(-d*.3)*si,y+k*w*.22*si+(-d*.3)*co,z+.1,.3,.3,.7,0,B.k(0x7a3b2c),0);if(fl>=3)B.box(x+(d/2+.12)*si,y-(d/2+.12)*co,.2+FL*1.2,w*.6,.26,FL*2,a,B.k(0xe8e2d4,.03),0);}return;}
  if(t===22){B.box(x,y,z-.14,w+.1,d+.1,.14,a,dk,0);B.pyr(x,y,z,w*1.03,d*1.03,sw*.3,a,rf);if(hh&&w>2)B.gable(x,y,z-.05,w*.38,.5,.45,a,rf,wc);return;}
  if(t===7||t===8){B.box(x,y,z,w,d,.12,a,B.k(0x5c5a58),0);if(t===8||r()<.4)B.box(x+w*.2*co,y+w*.2*si,z+.12,1,.8,.6,a,B.k(0x6e6a66),0);return;}
  if(e<=3&&(t===10||t===12||t===14||t===13)){B.box(x,y,.2,w+.1,d+.1,.22,a,B.k(0x8a8478),0);B.box(x,y,z-.12,w+.12,d+.12,.12,a,dk,0);}
  if(t===1||t===4)B.pyr(x,y,z,w*1.04,d*1.04,sw*(t===4?.55:.5),a,rf);
  else if(t===14){B.mans(x,y,z,w+.1,d+.1,1.1,a,rf,.65);if(hh)for(k=-1;k<=1;k+=2)B.box(x+k*w*.3*co,y+k*w*.3*si,z+.9,.3,.3,.7,0,B.k(0xcfc2a8),0);}
  else if(t===13){B.gable(x,y,z,lw,sw,sw*.95,al,rf,wc);[[1,1],[-1,1],[1,-1],[-1,-1]].forEach(function(q){B.pyr(x+(q[0]*w/2*.95)*co-(q[1]*d/2*.95)*si,y+(q[0]*w/2*.95)*si+(q[1]*d/2*.95)*co,z,.7,.7,2.2,a,B.k(0x4a4a50));});}
  else if(t===12){B.gable(x,y,z,lw,sw,sw*.4,al,rf,wc);B.lathe(x,y,z+sw*.35,[[sw*.35,0],[sw*.35,.3],[sw*.22,1.1],[0,1.8]],8,B.k(0x5d8a6a,0));}
  else if(t===5){B.gable(x,y,z,lw,sw,sw*.35,al,rf,wc);if(hh)for(k=0;k<4;k++){var cx=(k-1.5)*w*.22,cy2=-d/2-.35;B.lathe(x+cx*co-cy2*si,y+cx*si+cy2*co,.2,[[.2,0],[.17,h*.9]],6,B.k(0xe4dfd2,.03));}}
  else if(t===6){B.gable(x,y,z,lw,sw,sw*.4,al,rf,wc);B.gable(x,y,z-.05,sw*.8,sw*.8,sw*.5,al+1.5708,rf,wc);}
  else B.gable(x,y,z,lw,sw,sw*(e===1?.55:.45),al,rf,wc);
  if(t===2){var tx=x+(w/2-.35)*co-(d/2-.35)*si,ty=y+(w/2-.35)*si+(d/2-.35)*co;B.lathe(tx,ty,.2,[[.4,0],[.4,h+.9],[.55,h+.9],[0,h+2.4]],7,B.k(0xcfc3a8,.05));}
  if(t===4&&hi)B.box(x,y,.18,w+1,d+1,.05,a,B.k(0x86a063,.1),0);
  if(hh){for(k=1;k<fl&&fl>=3&&t!==15;k+=2)B.box(x+(d/2+.12)*si,y-(d/2+.12)*co,.2+k*FL,w*.55,.28,.07,a,B.k(0xcfc9ba,.04),0);
   if(e<=3&&(r()<.6||t===15))B.box(x+lw*.25*ca2,y+lw*.25*sa2,z+sw*.2,.35,.35,.9,0,B.k(0x7a3b2c),0);}}
 function perim(b,core,d){var al=b.a,co=Math.cos(al),si=Math.sin(al),f0=fls(core,d),ter=sty==='london',cont=sty==='paris'||sty==='berlin',bdp=Math.min(cont?2.5:2.2,b.d*(cont?.48:.44)),s,xx,lx,ly,w,px,py,fl,tp,nw=sty==='medi'?.9+r()*1.1:1.3+r()*1.3;
  B.box(b.x,b.y,.2,b.w+.5,b.d+.5,.07,al,B.k(SW,.05),0);
  if(f0>=9||(e===4&&core&&tr>=2&&f0>=8)){tower(b.x,b.y,b.w*.75,b.d*.75,al,f0);return;}
  B.box(b.x,b.y,.27,b.w-.1,b.d-bdp*2,.02,al,B.k(ter||r()<.5?0x7d8a60:0x8d887a,.1),0);
  for(s=-1;s<=1;s+=2){ly=s*(b.d/2-bdp/2);xx=-b.w/2;tp=ter?21:sty==='paris'?14:sty==='berlin'?20:pt();OV=(tp===15||tp===19||tp===21||(tp===14&&sty==='paris'))?[B.k(pk(W,r),.06),B.k(pk(RF,r),.04)]:null;fl=Math.max(2,f0);
   while(xx<b.w/2-.7){w=Math.min(ter?1.05:sty==='medi'?.9+r()*1.1:(cont?1.6+r()*.6:(tp===15?1.15:1.3+r()*1.3)),b.w/2-xx);lx=xx+w/2;px=b.x+lx*co-ly*si;py=b.y+lx*si+ly*co;bld(OV||sty==='berlin'?tp:pt(),px,py,w-(ter?.02:.08),bdp,al+(s>0?Math.PI:0),Math.max(2,fl+(OV?0:(r()<.25?1:0)-(r()<.2?1:0))));xx+=w;}OV=null;}
  if(b.d>3.8&&b.w>3.2&&!ter)for(s=-1;s<=1;s+=2){lx=s*(b.w/2-bdp/2);xx=-b.d/2+bdp;while(xx<b.d/2-bdp-.7){w=Math.min(cont?1.7:nw,b.d/2-bdp-xx);ly=xx+w/2;px=b.x+lx*co-ly*si;py=b.y+lx*si+ly*co;bld(cont?(sty==='paris'?14:20):pt(),px,py,w-.08,bdp,al+s*1.5708,Math.max(2,f0));xx+=w;}}
  if(hh&&cont&&b.w>3.6&&b.d>3.6)bld(7,b.x,b.y,b.w*.3,b.d*.22,al,3);
  if(hh&&b.d>3.4)for(s=0;s<(ter?3:2);s++)B.lathe(b.x+(r()-.5)*b.w*.6*co,b.y+(r()-.5)*b.w*.6*si,.3,[[.5,0],[.35,.9],[0,2]],5,B.k(0x3f6e34,.3));}
 function micro(b,core,d){var al=b.a,co=Math.cos(al),si=Math.sin(al),s,k;B.box(b.x,b.y,.2,b.w+.5,b.d+.5,.07,al,B.k(SW,.05),0);B.box(b.x,b.y,.27,b.w-.2,b.d-.2,.02,al,B.k(0x7d8a60,.1),0);
  if(core&&e>=3&&r()<.5){tower(b.x,b.y,b.w*.45,b.d*.45,al,12+(r()*6|0));return;}
  for(s=-1;s<=1;s++){var ly=s*b.d*.3;for(k=0;k<(hi?2:1);k++){var lx=(k-.5)*b.w*.5;bld(r()<.5?7:19,b.x+lx*co-ly*si,b.y+lx*si+ly*co,b.w*.38,1.7,al,5+(r()*4|0));}}
  if(hi)B.box(b.x+b.w*.3*co,b.y+b.w*.3*si,.28,2.4,1.8,1,al,B.k(0xd0c8b0),1);if(hh)for(k=0;k<6;k++)B.lathe(b.x+(r()-.5)*b.w*.8*co,b.y+(r()-.5)*b.w*.8*si,.3,[[.5,0],[.35,.9],[0,2]],5,B.k(0x3f6e34,.3));}
 function subur(b,d){var al=b.a,co=Math.cos(al),si=Math.sin(al);if(r()<(d-.8)*1.5)return;B.box(b.x,b.y,.2,b.w+.4,b.d+.4,.04,al,B.k(0x86a063,.12),0);
  var rn=hi&&b.d>3.4?2:1,s,xx,w,ly,lx;for(s=0;s<rn;s++){ly=rn===2?(s?1:-1)*b.d*.27:0;xx=-b.w/2+.6;while(xx<b.w/2-.6){w=1.2+r()*.7;if(r()<.85){lx=xx+w/2;bld(r()<.8?0:4,b.x+lx*co-ly*si,b.y+lx*si+ly*co,w,1.2+r()*.5,al,2+(r()<.25?1:0));}
   if(hh&&r()<.5)B.lathe(b.x+(xx+w+.3)*co-ly*si,b.y+(xx+w+.3)*si+ly*co,.24,[[.5,0],[.35,.9],[0,2]],5,B.k(0x3f6e34,.3));xx+=w+.5+r()*.5;}}}
 function church(b){var al=b.a,k0=B.k(e<=2&&fach?0x8f5545:0xd8cfb8,.05),co=Math.cos(al),si=Math.sin(al),tx=b.x-b.w*.3*co,ty=b.y-b.w*.3*si;B.box(b.x,b.y,.2,b.w+.5,b.d+.5,.07,al,B.k(SW,.04),0);B.box(b.x,b.y,.27,b.w*.55,b.d*.45,3.2,al,k0,1);B.gable(b.x,b.y,3.47,b.w*.55,b.d*.45,1.2,al,B.k(0x7a4a38),k0);B.box(tx,ty,.27,1.2,1.2,6.5,al,k0,1);
  if(/russia/i.test(c.cn||'')&&e<=3)B.lathe(tx,ty,6.77,[[.5,0],[1.1,.9],[.8,1.9],[0,3.3]],8,B.k(0xd4af37,0));else B.pyr(tx,ty,6.77,1.3,1.3,3,al,B.k(0x4a5a52));}
 function ratusha(b){var al=b.a,k0=B.k(0xcfc2a8,.04);B.box(b.x,b.y,.2,b.w+.5,b.d+.5,.07,al,B.k(SW,.04),0);B.box(b.x,b.y,.27,b.w*.9,b.d*.6,2.6,al,k0,1.1);B.gable(b.x,b.y,2.87,b.w*.9,b.d*.6,1.1,al,B.k(0x7a4a38),k0);B.box(b.x,b.y,.27,1.4,1.4,8,al,k0,1);B.pyr(b.x,b.y,8.27,1.5,1.5,2.4,al,B.k(0x4a5a52));}
 function tower(x,y,w,d,a,fl){var h=fl*FL,gc=B.k(pk(GL,r),.1);B.box(x,y,.2,w*1.25,d*1.25,.3,a,B.k(0xaab2ba),0);
  if(e===4){B.box(x,y,.2,w,d,h*.7,a,gc,2.4);B.box(x,y,.2+h*.7,w*.72,d*.72,h*.22,a,gc,2.4);B.box(x,y,.2+h*.92,w*.45,d*.45,h*.08,a,gc,2.4);B.box(x,y,.2+h,w*.2,d*.2,.9,a,B.k(0x70767d),0);if(r()<.5)B.lathe(x,y,.2+h+.9,[[.12,0],[.06,3]],4,B.k(0xcccccc,0));}
  else{var wc=B.k(pk(W,r));B.box(x,y,.2,w,d,h*.55,a,wc,1.3);B.box(x,y,.2+h*.55,w*.75,d*.75,h*.25,a,wc,1.3);B.box(x,y,.2+h*.8,w*.5,d*.5,h*.2,a,wc,1.3);B.pyr(x,y,.2+h,w*.5,d*.5,2.2,a,B.k(0x5a6a5a));}}
 function indus(b){var k,nn=1+(r()*2|0);B.box(b.x,b.y,.2,b.w+.5,b.d+.5,.05,b.a,B.k(0x77736c,.06),0);
  for(k=0;k<nn;k++){var hx=b.x+(r()-.5)*b.w*.5,hy=b.y+(r()-.5)*b.d*.5,w=b.w*.7,d=b.d*(.5+.2*r());if(r()<.4)bld(18,hx,hy,w,d,b.a,3);else{var h=(2+r()*2)*FL*2,wc=B.k(r()<.5?0x8a5a48:0x9a9086);B.box(hx,hy,.2,w,d,h,b.a,wc,.7);
   if(e<=3)B.gable(hx,hy,.2+h,w,d,.7,b.a,B.k(0x6c6a68),wc);else B.box(hx,hy,.2+h,w*.9,d*.9,.15,b.a,B.k(0x5c5a58),0);}}
  if(r()<.55)B.lathe(b.x+b.w*.3,b.y,.2,[[.45,0],[.3,6+r()*4],[.4,6.4+r()*4]],8,B.k(0x8a4a38,.1));if(e>=3&&hh&&r()<.5)B.lathe(b.x-b.w*.3,b.y,.2,[[1,0],[1,2],[0,2.3]],8,B.k(0xa0a4a8));}
 var chs={},rat=-1;for(i=0;i<1+tr*2;i++)chs[(r()*blocks.length*.7)|0]=1;
 blocks.forEach(function(b,ix){var x=b.x,y=b.y,d=Math.hypot(x,y)/Rr;if(d>1.45||inPark(x,y,1.2)||dRail(x,y)<2.4)return;
  if(sty==='moscow'&&Math.hypot(x,y)<12)return;var core=d<.26+(tr>=2?.06:0),ind=e>=2&&tr>=1&&((Math.atan2(y,x)-ia+TP*2)%TP)<iw&&d>.42&&d<1.1;
  if(rat<0&&tr>=1&&e<=3&&d>.12&&d<.4){rat=ix;return ratusha(b);}
  if(chs[ix]&&e<=3&&d<.9)return church(b);if(ind)return indus(b);if(b.big||(sty==='moscow'&&e>=3&&d>.5))return micro(b,core,d);
  if(sty==='amer'&&!core&&d>.4)return subur(b,.62);
  var sb=tr>=2?.88:.62;if(d>sb||(tr===0&&d>.5))return subur(b,Math.max(d,sb));
  if(!hi){B.box(b.x,b.y,.2,b.w+.5,b.d+.5,.07,b.a,B.k(SW,.05),0);bld(pt(),b.x,b.y,b.w,b.d*.85,b.a,fls(core,d)+1);}else perim(b,core,d);});
 if(sty==='moscow'&&e===3)for(i=0;i<4;i++){var qa=pol(i*TP/4+.4,Rr*.5);tower(qa[0],qa[1],3.2,3.2,0,22);}
 if(sty==='moscow'&&e===4){var cb=pol(as+Math.PI,Rr*.55);for(i=0;i<9;i++)tower(cb[0]+(r()-.5)*9,cb[1]+(r()-.5)*9,2+r()*1.3,2+r()*1.3,r()*3,24+(r()*22|0));}
 for(i=0;i<Rr*1.3;i++){var fa=r()*TP,fd=Rr*(1.1+r()*.8),fx=Math.cos(fa)*fd,fy=Math.sin(fa)*fd,fq=r();if(dRail(fx,fy)<3)continue;
  if(fq<.3){bld(0,fx,fy,1.8,1.3,fa,2);B.box(fx+2,fy,.2,2.4,1.6,1.2,fa,B.k(0x8a6a4a),.6);B.gable(fx+2,fy,1.4,2.4,1.6,.8,fa,B.k(0x6a4a3a),B.k(0x8a6a4a));if(hi)B.disc(fx,fy,2.4,.14,B.k(0x9c8f6a,.1),8);}
  else if(hi&&fq<.75)B.box(fx,fy,.1,4+r()*6,3+r()*4,.04,fa,B.k(pk([0xb9a86a,0x8aa05a,0x9c8f5a,0xa8b070],r),.1),0);
  else if(hh)B.lathe(fx,fy,.1,[[.6,0],[.4,1.2],[0,2.6]],5,B.k(0x3f6e34,.3));}
 /* --- улицы, рельсы, вокзал, депо, сортировочная --- */
 if(hi){var zr=sty==='berlin'&&e<=3?1.3:0;function avn(A,o,wd,t0,t1,st){var cA=Math.cos(A),sA=Math.sin(A),t,sd;for(t=t0;t<=t1;t+=st)for(sd=-1;sd<=1;sd+=2){var oo=o+sd*(wd/2+.5);B.lathe(cA*t-sA*oo,sA*t+cA*oo,.2,[[.55,0],[.4,1.1],[0,2.3]],5,B.k(0x3f6e34,.3));}}
  lines.forEach(function(sm2){var k;for(k=0;k<sm2.length-1;k++){var A=sm2[k],Bq=sm2[k+1],dx=Bq[0]-A[0],dy=Bq[1]-A[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;B.rib(A[0],A[1],Bq[0],Bq[1],1.7,.15+zr,B.k(0x6a6258,.04));if(zr)B.box((A[0]+Bq[0])/2,(A[1]+Bq[1])/2,.2,l+.15,2.3,zr,Math.atan2(dy,dx),B.k(0x8a5a48,.05),.7);
   [-.5,.5].forEach(function(o){B.rib(A[0]+nx*o,A[1]+ny*o,Bq[0]+nx*o,Bq[1]+ny*o,.14,.19+zr,B.k(0xb8b0a8,0));});}});
  var l0=lines[0],ks=0,bs=1e9;l0.forEach(function(p,k){var q=Math.hypot(p[0]-S0[0],p[1]-S0[1]);if(q<bs&&k>0&&k<l0.length-1){bs=q;ks=k;}});
  var tx=l0[ks+1][0]-l0[ks-1][0],ty=l0[ks+1][1]-l0[ks-1][1],tl=Math.hypot(tx,ty)||1,ta=Math.atan2(ty,tx),nx2=-ty/tl,ny2=tx/tl,sk0=B.k(0xcfc2a8),sk1=B.k(0x6e7a80);
  [-1,1].forEach(function(sd){B.box(S0[0]+nx2*2.4*sd,S0[1]+ny2*2.4*sd,.2,11,1.1,.35,ta,B.k(0xb5aea0),0);});
  B.box(S0[0]+nx2*5.4,S0[1]+ny2*5.4,.2,10,3.4,2.6,ta,sk0,.9);B.gable(S0[0]+nx2*5.4,S0[1]+ny2*5.4,2.8,10,3.4,1.3,ta,sk1,sk0);
  if(tr>=2){B.box(S0[0]-nx2*5.4,S0[1]-ny2*5.4,.2,10,3.4,2.2,ta,sk0,.9);B.gable(S0[0]-nx2*5.4,S0[1]-ny2*5.4,2.4,10,3.4,1.1,ta,sk1,sk0);B.box(S0[0]+nx2*5.4,S0[1]+ny2*5.4,.2,1.3,1.3,7,ta,sk0,1);B.pyr(S0[0]+nx2*5.4,S0[1]+ny2*5.4,7.2,1.5,1.5,2,ta,B.k(0x4a5a52));}
  if(YC){var ya=ia+iw/2+1.5708,yc=Math.cos(ya),ys=Math.sin(ya),nt=sty==='indus'?4:2,k;
   for(k=-nt;k<=nt;k++){var ox=-ys*k*1.2,oy=yc*k*1.2;B.rib(YC[0]+ox-yc*5,YC[1]+oy-ys*5,YC[0]+ox+yc*5,YC[1]+oy+ys*5,1.0,.15,B.k(0x6a6258,.04));B.rib(YC[0]+ox-yc*5,YC[1]+oy-ys*5,YC[0]+ox+yc*5,YC[1]+oy+ys*5,.14,.19,B.k(0xb8b0a8,0));
    if(hh&&r()<.6){var wg=(r()-.5)*7;B.box(YC[0]+ox+yc*wg,YC[1]+oy+ys*wg,.2,2.2,.9,.8,ya,B.k(pk([0x7a5233,0x4a4a4a,0x8a3a2a],r),.1),0);}}
   B.box(YC[0]-ys*(nt+2)*1.2,YC[1]+yc*(nt+2)*1.2,.2,8,3,1.6,ya+1.5708,B.k(0x8a5a48),.6);B.gable(YC[0]-ys*(nt+2)*1.2,YC[1]+yc*(nt+2)*1.2,1.8,8,3,.9,ya+1.5708,B.k(0x5c5a58),B.k(0x8a5a48));}
  bnd.forEach(function(q){var th=q[2],c0=Math.cos(th),s0=Math.sin(th),r0=q[0]-q[1]/2,r1=q[0]+q[1]/2;B.rib(c0*r0,s0*r0,c0*r1,s0*r1,1.1,.12,road);});
  rings.forEach(function(q){var rr=q[0]+q[1]/2,a0,a1;for(j=0;j<32;j++){a0=j/32*TP;a1=(j+1)/32*TP;B.rib(rr*Math.cos(a0),rr*Math.sin(a0),rr*Math.cos(a1),rr*Math.sin(a1),sty==='moscow'?2.6:1.5,.12,road);}});
  sp.forEach(function(s){var sw2=sty==='paris'?3.2:2.2;B.rib(Math.cos(s)*(sty==='moscow'?13:sty==='paris'?5:0),Math.sin(s)*(sty==='moscow'?13:sty==='paris'?5:0),Math.cos(s)*Rr*1.4,Math.sin(s)*Rr*1.4,sw2,.13,road);if(sty==='paris'||sty==='moscow')avn(s,0,sw2,5,Rr*1.3,hh?2.6:4.8);});
  if(!rad)paths.forEach(function(p){var A=p[0],o=p[1],cA=Math.cos(A),sA=Math.sin(A),Lg=Rr*1.45;B.rib(-cA*Lg-sA*o,-sA*Lg+cA*o,cA*Lg-sA*o,sA*Lg+cA*o,p[2],.12,road);if(sty==='berlin'&&p[2]>=4)avn(A,o,p[2],-Lg,Lg,hh?2.6:4.8);});
  if(lay==='org'){var pp=[],q2;for(j=0;j<26;j++){q2=Rr*.6*(1+.2*fn(Math.cos(j/26*TP)*9,Math.sin(j/26*TP)*9));pp.push([Math.cos(j/26*TP)*q2,Math.sin(j/26*TP)*q2]);}B.poly(pp,.11,road);}
  B.disc(0,0,tr>=2?5.5:3.8,.3,B.k(0xbdb6a4,.04),10);
  parks.forEach(function(p){B.disc(p[0],p[1],p[2],.23,B.k(0x6f8f4a,.12),12);var nt2=hh?Math.round(p[2]*p[2]*.8):Math.round(p[2]*.8),k;
   for(k=0;k<nt2;k++){var ta2=r()*TP,td=Math.sqrt(r())*p[2]*.9;B.lathe(p[0]+Math.cos(ta2)*td,p[1]+Math.sin(ta2)*td,.2,[[.55,0],[.4,1.1],[0,2.3]],5,B.k(0x3f6e34,.3));}});}
 /* --- достопримечательности --- */
 var kind=({'Париж':'eiffel','Лондон':'clock','Москва':'kremlin','Берлин':e>=3?'tv':'cath','Вашингтон':'obelisk'})[c.n]||(tr>=2?['cath','palace','clock','obelisk'][hs(c.n+'l')%4]:'church'),sc_=tr>=2?1:.7,k0=B.k(0xd8cfb8,.05);
 if(kind==='eiffel'){B.fr(0,0,.2,8,2.6,13,B.k(0x6b5b4a,.04),0);B.fr(0,0,13.2,2.6,1,7,B.k(0x6b5b4a,.04),0);B.lathe(0,0,20.2,[[.4,0],[.12,5]],6,B.k(0x6b5b4a,0));}
 else if(kind==='clock'){B.box(0,0,.2,2.4,2.4,13,0,k0,.9);B.pyr(0,0,13.2,2.8,2.8,3.5,0,B.k(0x5a6a5a));B.box(-6,0,.2,12,3.2,3,0,k0,1.2);B.gable(-6,0,3.2,12,3.2,1.2,0,B.k(0x6a727a),k0);}
 else if(kind==='obelisk'){B.fr(0,0,.2,1.8,.9,16,B.k(0xf0ede4,0),0);B.pyr(0,0,16.2,.9,.9,1.3,0,B.k(0xf0ede4,0));B.box(7,0,.2,9,4,3,0,k0,1);B.lathe(7,0,3.2,[[2.2,0],[2.2,.5],[1.6,1.6],[.5,2.6],[0,3]],10,B.k(0xe8e4da,0));}
 else if(kind==='kremlin'){var rd=B.k(0xa8402f,.05),gr=B.k(0x4a8a6a,0),gd=B.k(0xd4af37,0),cm=B.k(0xe6dcb4,.03);B.poly([[-11,-8],[11,-8],[11,8],[-11,8]],.12,B.k(0xbdb6a4,.05));
  [[0,-8,22,.9],[0,8,22,.9],[-11,0,.9,16],[11,0,.9,16]].forEach(function(q){B.box(q[0],q[1],.2,q[2],q[3],2.6,0,rd,.5);});
  [[-11,-8],[11,-8],[11,8],[-11,8],[0,-8],[-11,0]].forEach(function(q){B.box(q[0],q[1],.2,1.5,1.5,4.2,0,rd,.8);B.pyr(q[0],q[1],4.4,1.9,1.9,3.2,0,gr);});
  B.box(-3,-1,.2,1.6,1.6,10,0,cm,1);B.lathe(-3,-1,10.2,[[1.2,0],[1.2,.5],[.7,1.6],[0,2.6]],8,gd);
  [[2.5,1],[5,3],[1,3.5]].forEach(function(q){B.box(q[0],q[1],.2,2.2,2.2,3.4,0,cm,1);B.lathe(q[0],q[1],3.6,[[.5,0],[1.1,.9],[.8,1.9],[0,3.3]],8,gd);});
  B.box(6,-4.5,.2,10,3.6,3.2,0,cm,1.2);B.gable(6,-4.5,3.4,10,3.6,1.1,0,gr,cm);}
 else if(kind==='tv'){B.lathe(0,0,.2,[[.7,0],[.5,13],[.9,14],[2.3,16],[2.3,17.4],[.5,18.5],[.12,28]],8,B.k(0xcfd2d6,0));}
 else if(kind==='palace'){B.box(0,0,.2,16*sc_,4.4,3,0,k0,1.1);B.gable(0,0,3.2,16*sc_,4.4,1.3,0,B.k(0x5d7a68),k0);B.lathe(0,0,3.2,[[1.8,0],[1.8,.4],[1.3,1.8],[.4,2.8],[0,3.2]],10,B.k(0x5d8a6a,0));}
 else if(kind==='church'){B.box(0,0,.2,4,2,2,0,k0,1);B.gable(0,0,2.2,4,2,1,0,B.k(0x8f4a30),k0);B.box(-2.4,0,.2,1.3,1.3,5,0,k0,1);B.pyr(-2.4,0,5.2,1.3,1.3,2.4,0,B.k(0x5a6a5a));}
 else{var on_=kind==='onion',cols=on_?[0xd4af37,0x3a6ab0,0xb03a3a,0x3a8a4a,0xd4af37]:[0x5d8a6a];B.box(0,0,.2,7*sc_,7*sc_,3.4,0,k0,.9);
  [[0,0],[2.4,2.4],[-2.4,2.4],[2.4,-2.4],[-2.4,-2.4]].forEach(function(q,k){if(!on_&&k>0)return;var s=k?.7:1;B.lathe(q[0]*sc_,q[1]*sc_,3.6,on_?[[.5*s,0],[1.1*s,.9],[.8*s,1.9],[0,3.3]]:[[2.6,0],[2.6,.4],[1.9,1.9],[.7,3],[0,3.5]],10,B.k(cols[k%cols.length],0));});
  if(!on_)[[3,3],[-3,3],[3,-3],[-3,-3]].forEach(function(q){B.box(q[0],q[1],.2,1.2,1.2,6.5,0,k0,1);B.pyr(q[0],q[1],6.7,1.2,1.2,2.2,0,B.k(0x5a6a5a));});}
 if(tr>=2&&kind!=='tv'&&kind!=='eiffel')B.disc(0,0,6,.22,B.k(0xcfc6b2,.04),10);
 if(sty==='paris'&&sp.length){var ap=pol(sp[0],7),pc=Math.cos(sp[0]+1.5708)*1.8,ps=Math.sin(sp[0]+1.5708)*1.8,st0=B.k(0xd8cfb8,.04);B.box(ap[0]+pc,ap[1]+ps,.2,1.6,1.6,4.2,sp[0],st0,.5);B.box(ap[0]-pc,ap[1]-ps,.2,1.6,1.6,4.2,sp[0],st0,.5);B.box(ap[0],ap[1],4.4,1.8,5.2,1.2,sp[0],st0,.5);}
 var g=new T.Group();g.add(B.mesh());if(Bt.p.length)g.add(Bt.mesh(tmat()));var CC=[0xdd3333,0x3399cc,0xeeeeee,0x333333,0xeeaa44,0x33aa55],nc=hh?(e===1?5:e===4?18:11):0,cars=[],cr;
 for(i=0;i<nc&&paths.length;i++){cr=window.V3D?(e===1?V3D.cart(CC[i%6]):V3D.car(CC[i%6],e)):new T.Group();if(!window.V3D)bx(cr,2.2,1.1,.9,e===1?0x2a2a2a:CC[i%6],0,0,0);cr.u={s:(r()*2-1)*Rr*.9,v:(r()<.5?1:-1)*(3+r()*4),p:(r()*paths.length)|0,L:Rr*.9};g.add(cr);cars.push(cr);}
 g.userData.cars=cars;g.userData.paths=paths;g.userData.sty=sty;return g;}
function freeCity(g){sc.remove(g);g.traverse(function(o){if(o.userData&&o.userData.own&&o.geometry)o.geometry.dispose();});}
function mkPlane(e,kind,c){if(window.V3D)return V3D.plane(e,kind,c);var g=new T.Group();
 if(e===1){bx(g,7,1.2,1.2,c,0,0,0);bx(g,1.8,10,.25,0xd9cfae,.5,0,.2);bx(g,1.8,10,.25,0xd9cfae,.5,0,1.9);bx(g,1,4,.2,c,-3.3,0,.4);bx(g,1,.2,1.8,c,-3.3,0,.4);}
 else if(e<4){var w=kind==='b'?16:11;bx(g,8,1.5,1.5,c,0,0,0);bx(g,2.6,w,.35,c,.5,0,.4);bx(g,1.2,5,.25,c,-3.6,0,.5);bx(g,1.2,.25,2,c,-3.7,0,.5);cy(g,.6,.4,0x222222,4.1,0,.2);if(kind==='b'){cy(g,.5,2,0x333333,.5,4,0);cy(g,.5,2,0x333333,.5,-4,0);}}
 else{var big=kind==='c',cc=big?0xf2f2f2:c,L=big?14:9,a,b;bx(g,L,1.4,1.4,cc,0,0,0);
  a=bx(g,3.2,big?8:6,.25,cc,-.5,big?3.8:3,.3);a.rotation.z=.6;b=bx(g,3.2,big?8:6,.25,cc,-.5,big?-3.8:-3,.3);b.rotation.z=-.6;
  bx(g,1.6,4,.2,cc,-L/2+1,0,.5);bx(g,1.6,.25,2.2,big?0x3366cc:cc,-L/2+1,0,.5);}
 return g;}
function mkTrain(e,c){if(window.V3D)return V3D.train(e,c);var g=new T.Group(),i;
 if(e<4){bx(g,6,2.2,2.2,0x1d1d1d,0,0,.4);var b=cy(g,1.2,5,0x2a2a2a,.5,0,1.2);b.rotation.y=Math.PI/2;cy(g,.5,2,0x111111,1.8,0,2.4);for(i=1;i<4;i++)bx(g,5,2,2,i%2?0x7a5233:c,-i*6.2,0,.4);}
 else{bx(g,9,2.2,2.2,0xf5f5f5,0,0,.4);bx(g,2.5,1.8,1.6,0xf5f5f5,5.2,0,.4);for(i=1;i<5;i++){bx(g,8,2.1,2.1,0xf5f5f5,-i*8.4,0,.4);bx(g,8,2.15,.5,c,-i*8.4,0,1.2);}}
 return g;}
function mkUnit(k,c,e){if(window.V3D)return V3D.unit(k,c,e);var g=new T.Group();
 if(k==='inf'){cy(g,.5,1.4,c,0,0,0);sp(g,.45,0xe8c39e,0,0,1.8);bx(g,1.4,.2,.2,0x222222,.6,.3,1);}
 else if(k==='tank'){bx(g,e===4?5:4.4,2.8,1.1,c,0,0,.3);bx(g,2.2,1.9,.9,c,-.2,0,1.4);bx(g,3.4,.4,.4,0x222222,2.2,0,1.6);bx(g,5,.5,.5,0x1a1a1a,0,1.5,0).scale.z=.7;bx(g,5,.5,.5,0x1a1a1a,0,-1.5,0).scale.z=.7;}
 else if(k==='cav'){bx(g,2.6,.9,1.2,0x6b4a2b,0,0,.6);bx(g,.8,.5,1,0x6b4a2b,1.5,0,1.4);cy(g,.45,1.2,c,0,0,1.8);}
 else{bx(g,3,1.6,.5,0x3a3a3a,0,0,.5);bx(g,3.6,.5,.5,0x222222,1.8,0,1.2).rotation.y=-.3;cy(g,.9,.3,0x222222,-.2,1,.4).rotation.x=Math.PI/2;}
 return g;}
function mkMis(kind){var g=new T.Group(),m;
 if(kind==='m'){m=cy(g,.7,7,0xeeeeee,0,0,0);m.rotation.y=Math.PI/2;m=new T.Mesh(new T.ConeGeometry(.7,2,8).rotateX(Math.PI/2),mat(0xcc3333));m.rotation.y=Math.PI/2;m.position.set(3.9,0,0);g.add(m);sp(g,1.1,0xff9922,-4.2,0,0);}
 else{bx(g,3,.5,.3,0x4a4f55,0,0,0);var a=bx(g,2.4,5,.2,0x4a4f55,-.6,2.2,0);a.rotation.z=.9;a=bx(g,2.4,5,.2,0x4a4f55,-.6,-2.2,0);a.rotation.z=-.9;sp(g,.5,0xff5522,-2,0,0);}
 return g;}
function mkQuad(){var g=new T.Group();bx(g,1.8,1.8,.6,0x2b2f36,0,0,0);var p=[[1.6,1.6],[-1.6,1.6],[1.6,-1.6],[-1.6,-1.6]];g.userData.rot=p.map(function(q){var r=cy(g,1,.12,0x888888,q[0],q[1],.5);return r;});g.userData.led=sp(g,.4,0xff2222,0,0,.2);return g;}

/* ---------- построение динамики ---------- */
function clear(a){a.forEach(function(o){sc.remove(o.g||o);if(o.s)sc.remove(o.s);if(o.t)sc.remove(o.t);});a.length=0;}
function warPts(){var W=[],p=window.G&&G.player&&cen(G.player),pc=p?col(G.player):0x3a9bb8;
 wars().slice(0,4).forEach(function(n){var q=cen(n);if(p&&q)W.push({n:n,p:p,q:q,f:[(p[0]+q[0])/2,(p[1]+q[1])/2],pc:pc,ec:col(n)});});
 (G.mapMarkers||[]).forEach(function(m){if(m&&(m.type==='unit'||m.type==='battle')){var c=cen(m.target);if(c&&p)W.push({n:'m'+m.target,p:p,q:c,f:c,pc:pc,ec:/^#[0-9a-f]{6}$/i.test(m.color||'')?new T.Color(m.color).getHex():0xcc3333});}});
 return W.slice(0,8);}
function build(){var e=era();clear(PL);clear(TR);clear(WR);clear(DR);clear(ST);clear(FX);if(rails){sc.remove(rails);rails=null;}
 WP=warPts();var w=WP.length>0,i,civ=e===1?2:e===2?5:e===3?4:10;
 var pc=[0x6b7a8f,0x8a6a4a,0xb03a3a,0x3a6aa0];
 for(i=0;i<civ&&cities.length;i++){var g=mkPlane(e,e===4?'c':'a',e===1?pc[i%4]:e===4?0xf2f2f2:[0x9aa6b3,0xcfd5da,0x8f9a6a][i%3]),p={g:g,k:1,a:null,b:null,t:Math.random(),v:R(1.6,2.6),c:1};pick(p);addP(p);}
 if(w){var n=e===1?4:e===2?6:e===3?10:8;for(i=0;i<n;i++){var W=WP[i%WP.length],mine=i%2===0,cc=mine?W.pc:W.ec,k=e===3&&i%3===0?'b':'f';
   var q={g:mkPlane(e,k,e===4?(mine?0x4a5058:0x3a3f46):cc),k:1,a:mine?W.p:W.q,b:mine?W.q:W.p,t:Math.random(),v:R(2.2,3.4),W:W,mine:mine};addP(q);}}
 RT=[];var by={};cities.forEach(function(c){(by[c.cn]=by[c.cn]||[]).push(c);});
 Object.keys(by).forEach(function(k){var Lc=by[k];if(Lc.length<2)return;var a=Lc.filter(function(c){return c.cap;})[0]||Lc[0],o=Lc.filter(function(c){return c!==a;}).map(function(c){return[c,Math.hypot(c.lat-a.lat,c.lng-a.lng)];}).sort(function(p,q){return p[1]-q[1];}).filter(function(p){return p[1]>.3&&p[1]<25;});
  if(!o.length)return;var m=mkRoute(a,o[0][0],hs(a.n+o[0][0].n));RT.push(m);
  [1,2].forEach(function(n){if(!o[n]||o[n][1]>18)return;var jp=m.pts[Math.floor(m.pts.length*(n===1?.4:.7))];RT.push(mkRoute(o[n][0],{lat:jp[0],lng:jp[1],n:'j'+n},hs(o[n][0].n)));});});
 var tot=0;RT.forEach(function(R){R.off=tot;tot+=R.pts.length-1;});
 RT.forEach(function(R){var cnt=R.len>5?2:1;for(var q=0;q<cnt;q++){var tg=mkTrain(e,ownCol(R.a));sc.add(tg);TR.push({g:tg,R:R,s:Math.random()*R.len,dir:q?-1:1,v:e===4?.05:.03});}});
 if(tot){var geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(tot*6),3));rails=new T.LineSegments(geo,new T.LineBasicMaterial({color:0x2a2420}));rails.frustumCulled=false;sc.add(rails);}
 WP.forEach(function(W){var g=new T.Group(),r=rg(hs(W.n)),sd=[[W.pc,-1],[W.ec,1]],j;
  sd.forEach(function(s){for(j=0;j<9;j++){var k=j<5?'inf':e===1?(j<7?'cav':'art'):(j<8?'tank':'art'),u=mkUnit(k,s[0],e);u.position.set(s[1]*(8+r()*9),(r()-.5)*22,0);u.rotation.z=s[1]>0?Math.PI:0;g.add(u);}});
  g.userData.fl=[];for(j=0;j<5;j++)g.userData.fl.push(sp(g,1.1,0xffaa33,(r()-.5)*16,(r()-.5)*20,2));
  sc.add(g);WR.push({g:g,W:W});
  if(e===4){for(j=0;j<2;j++){var q=mkQuad();sc.add(q);DR.push({g:q,W:W,ph:r()*6.28,w:R(.5,.9)});}}});}
function addP(p){var s=new T.Mesh(UB,new T.MeshBasicMaterial({color:0,transparent:true,opacity:.25}));s.scale.set(8,5,.1);p.s=s;sc.add(s);sc.add(p.g);PL.push(p);}
function pick(p){var c=cities[(Math.random()*cities.length)|0],d=cities[(Math.random()*cities.length)|0];p.a=[c.lat,c.lng];p.b=[d.lat,d.lng];}

/* ---------- кадр ---------- */
function pt(la,ln){var p=M.latLngToContainerPoint([la,ln]);return[p.x,-p.y/COS];}
function put(o,la,ln,k,z){var q=pt(la,ln);o.position.set(q[0],q[1],z||0);o.scale.setScalar(k);return q;}
function strike(kind){var W=WP[(Math.random()*WP.length)|0];if(!W)return;var mine=Math.random()<.4,from=mine?W.p:W.q,to=mine?W.q:W.p,tg=cities.filter(function(c){return Math.hypot(c.lat-to[0],c.lng-to[1])<7;}),c=tg[(Math.random()*tg.length)|0],g=mkMis(kind);
 sc.add(g);var tl=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:kind==='m'?0xffcc88:0xaaaaaa,transparent:true,opacity:.8}));tl.frustumCulled=false;sc.add(tl);
 ST.push({g:g,t:tl,a:[from[0]+R(-.5,.5),from[1]+R(-.5,.5)],b:c?[c.lat,c.lng]:[to[0]+R(-1,1),to[1]+R(-1,1)],u:0,dur:kind==='m'?6:11,H:kind==='m'?60:18,tr:[],kind:kind});}
function boom(la,ln){var m=new T.Mesh(US,new T.MeshBasicMaterial({color:0xff8822,transparent:true,opacity:.95}));sc.add(m);FX.push({g:m,la:la,ln:ln,u:0});}
function bad(e){console.error('[3D]',e);if(bd_)bd_.textContent='3D ошибка: '+(e&&e.message||e);bd_&&(bd_.style.color='#ff8080');}
function frame(ts){raf=requestAnimationFrame(frame);try{draw(ts);}catch(e){bad(e);}}
function draw(ts){var dt=Math.min(.1,(ts-t0)/1000||0);t0=ts;if(!M||!window.G||!G.player)return;
 var ct=M.getContainer(),w=ct.clientWidth,h=ct.clientHeight;if(w!==cw||h!==ch){cw=w;ch=h;rd.setSize(w,h);cam.left=-w/2;cam.right=w/2;cam.top=h/2;cam.bottom=-h/2;var Yc=-h/(2*COS);cam.position.set(w/2,Yc-D*SIN,D*COS);cam.lookAt(w/2,Yc,0);cam.updateProjectionMatrix();}
 var z=M.getZoom(),mp=156543.03*Math.cos(M.getCenter().lat*Math.PI/180)/Math.pow(2,z),k=250/mp,kv=Math.min(2.4,Math.max(.8,k*3)),kw=Math.min(4,Math.max(1.3,k*3.5)),e=era(),bd=M.getBounds().pad(.25),tt=ts/1000,bb=3,lod=z<9?0:z<11?1:2,i;
 /* города и машины */
 for(i=0;i<cities.length;i++){var c=cities[i],on=z>=7&&bd.contains([c.lat,c.lng]),g=C[c.n];
  if(!on){if(g)g.visible=false;continue;}
  if(!g||g.userData.era!==e||g.userData.lod!==lod){if(bb<=0){if(!g)continue;}else{bb--;if(g)freeCity(g);g=C[c.n]=mkCity(c,e,lod);g.userData.era=e;g.userData.t=G.turn;g.userData.lod=lod;sc.add(g);}}
  g.visible=true;put(g,c.lat,c.lng,k,0);var cs=g.userData.cars,ph=g.userData.paths;for(var j=0;j<cs.length;j++){var q=cs[j],u=q.u;q.visible=z>=9;if(!q.visible)continue;u.s+=u.v*dt;if(u.s>u.L)u.s=-u.L;if(u.s<-u.L)u.s=u.L;
  var pa=ph[u.p],A=pa[0],o=pa[1];q.position.set(Math.cos(A)*u.s-Math.sin(A)*o,Math.sin(A)*u.s+Math.cos(A)*o,.25);q.rotation.z=A+(u.v<0?3.1416:0);q.scale.setScalar(Math.min(18,Math.max(3,k*6))/k);if(q.userData.wh)for(var w0=0;w0<q.userData.wh.length;w0++)q.userData.wh[w0].rotation.y+=u.v*dt/.22;}}
 /* поезда */
 var arr=rails&&rails.geometry.attributes.position.array,bd2=M.getBounds();
 RT.forEach(function(R){var on=z>=7&&!(R.bb[2]<bd2.getSouth()||R.bb[0]>bd2.getNorth()||R.bb[3]<bd2.getWest()||R.bb[1]>bd2.getEast()),n=R.pts.length-1,o=R.off*6,q;R.on=on;
  if(!on){if(arr)arr.fill(0,o,o+n*6);return;}R.sp=R.pts.map(function(p){return pt(p[0],p[1]);});
  if(arr)for(q=0;q<n;q++){var A=R.sp[q],B2=R.sp[q+1],u=o+q*6;arr[u]=A[0];arr[u+1]=A[1];arr[u+2]=.3;arr[u+3]=B2[0];arr[u+4]=B2[1];arr[u+5]=.3;}});
 TR.forEach(function(r){var R=r.R;r.g.visible=!!R.on;if(!R.on)return;r.s+=r.dir*r.v*dt;if(r.s>R.len){r.s=R.len;r.dir=-1;}if(r.s<0){r.s=0;r.dir=1;}
  var cu=R.cum,ix=1;while(ix<cu.length-1&&cu[ix]<r.s)ix++;var f=(r.s-cu[ix-1])/((cu[ix]-cu[ix-1])||1),A=R.sp[ix-1],B2=R.sp[ix];
  r.g.position.set(A[0]+(B2[0]-A[0])*f,A[1]+(B2[1]-A[1])*f,.3);r.g.scale.setScalar(kv*1.3);r.g.rotation.z=Math.atan2(B2[1]-A[1],B2[0]-A[0])+(r.dir<0?Math.PI:0);if(r.g.userData.wh)for(var w1=0;w1<r.g.userData.wh.length;w1++)r.g.userData.wh[w1].rotation.y+=r.dir*dt*5;});
 if(rails){rails.visible=z>=7;rails.geometry.attributes.position.needsUpdate=true;}
 /* самолёты */
 PL.forEach(function(p){var vis=z>=7;p.g.visible=p.s.visible=vis;if(!vis)return;var L=Math.hypot(p.b[0]-p.a[0],p.b[1]-p.a[1])||1;p.t+=p.v*dt/L;
  if(p.t>=1){p.t=0;if(p.W){var t=p.a;p.a=p.b;p.b=t;}else{p.a=p.b;var d=cities[(Math.random()*cities.length)|0];p.b=[d.lat,d.lng];}}
  var f=function(t){return[p.a[0]+(p.b[0]-p.a[0])*t,p.a[1]+(p.b[1]-p.a[1])*t];},P=f(p.t),P2=f(Math.min(1,p.t+.02)),A=pt(P[0],P[1]),B=pt(P2[0],P2[1]),al=(8+16*Math.sin(Math.PI*p.t))*kv*p.k;
  p.g.position.set(A[0],A[1],al);p.g.scale.setScalar(kv*p.k);p.g.rotation.z=Math.atan2(B[1]-A[1],B[0]-A[0]);p.s.position.set(A[0],A[1],.2);p.s.scale.set(8*kv*p.k,5*kv*p.k,.1);p.s.rotation.z=p.g.rotation.z;if(p.g.userData.pr)p.g.userData.pr.rotation.x+=dt*18;});
 /* армии */
 WR.forEach(function(r){var on=z>=7;r.g.visible=on;if(!on)return;put(r.g,r.W.f[0],r.W.f[1],kw,0);r.g.userData.fl.forEach(function(m){m.visible=Math.random()<.07;});});
 /* дроны и ракеты (современность, только война) */
 DR.forEach(function(d){var on=z>=7;d.g.visible=on;if(!on)return;var la=d.W.f[0]+.9*Math.sin(tt*d.w+d.ph),ln=d.W.f[1]+1.4*Math.cos(tt*d.w+d.ph);put(d.g,la,ln,kv*1.6,16*kv);d.g.userData.rot.forEach(function(r){r.rotation.z=tt*30;});d.g.userData.led.visible=Math.floor(tt*2)%2===0;});
 if(e===4&&WP.length&&z>=7){spT-=dt;if(spT<=0){spT=R(2,4.5);strike(Math.random()<.55?'m':'d');}}
 for(i=ST.length-1;i>=0;i--){var s=ST[i];s.u+=dt/s.dur;var tf=Math.min(1,s.u),la=s.a[0]+(s.b[0]-s.a[0])*tf,ln=s.a[1]+(s.b[1]-s.a[1])*tf,Q=pt(la,ln),zz=s.H*Math.sin(Math.PI*tf)*kv*.6,
   Q2=pt(s.a[0]+(s.b[0]-s.a[0])*Math.min(1,tf+.02),s.a[1]+(s.b[1]-s.a[1])*Math.min(1,tf+.02));
  s.g.position.set(Q[0],Q[1],zz);s.g.scale.setScalar(kv*1.3);s.g.rotation.z=Math.atan2(Q2[1]-Q[1],Q2[0]-Q[0]);
  s.tr.push(Q[0],Q[1],zz);if(s.tr.length>45)s.tr.splice(0,3);s.t.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(s.tr),3));s.t.geometry.setDrawRange(0,s.tr.length/3);
  if(s.u>=1){boom(s.b[0],s.b[1]);sc.remove(s.g);sc.remove(s.t);s.t.geometry.dispose();ST.splice(i,1);}}
 for(i=FX.length-1;i>=0;i--){var f2=FX[i];f2.u+=dt/1.1;var P3=pt(f2.la,f2.ln);f2.g.position.set(P3[0],P3[1],4*kv);f2.g.scale.setScalar(Math.max(.1,Math.sin(Math.min(1,f2.u)*Math.PI*.8)*26*kv));f2.g.material.opacity=Math.max(0,1-f2.u);
  if(f2.u>=1){sc.remove(f2.g);f2.g.material.dispose();FX.splice(i,1);}}
 rd.render(sc,cam);}

/* ---------- жизненный цикл ---------- */
function load(){cities=[];try{Object.keys(CITIES_DATA).forEach(function(cn){CITIES_DATA[cn].forEach(function(c){cities.push({n:c.name,lat:c.lat,lng:c.lng,cap:!!c.capital,cn:cn});});});}catch(e){}}
function detach(){if(raf)cancelAnimationFrame(raf);raf=0;if(cv&&cv.parentNode)cv.parentNode.removeChild(cv);try{rd&&rd.dispose();}catch(e){}try{ENV&&ENV.dispose();}catch(e){}ENV=null;M=null;rd=null;C={};PL=[];TR=[];WR=[];DR=[];ST=[];FX=[];rails=null;sig='';cw=ch=0;}
function makeQualityEnvironment(){
  var canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=512;
  var ctx=canvas.getContext('2d');
  if(!ctx)return null;
  var grad=ctx.createLinearGradient(0,0,0,canvas.height);
  grad.addColorStop(0,'#52677c');grad.addColorStop(.28,'#aab4bb');grad.addColorStop(.48,'#d7cdb7');
  grad.addColorStop(.55,'#8a8273');grad.addColorStop(1,'#292a2b');
  ctx.fillStyle=grad;ctx.fillRect(0,0,canvas.width,canvas.height);
  function softbox(x,y,w,h){
    ctx.save();ctx.translate(x,y);
    var glow=ctx.createRadialGradient(0,0,Math.min(w,h)*.08,0,0,Math.max(w,h));
    glow.addColorStop(0,'rgba(255,250,235,.96)');glow.addColorStop(.22,'rgba(255,246,225,.62)');
    glow.addColorStop(1,'rgba(255,245,225,0)');
    ctx.fillStyle=glow;ctx.scale(1,h/w);ctx.beginPath();ctx.arc(0,0,w,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  softbox(170,105,100,34);softbox(520,82,150,48);softbox(835,145,115,36);
  softbox(350,265,80,24);softbox(760,300,105,30);
  ctx.fillStyle='rgba(255,255,255,.14)';
  for(var i=0;i<18;i++){var x=(i*173)%canvas.width,y=320+(i*47)%150;ctx.fillRect(x,y,2,2);}
  var texture=new T.CanvasTexture(canvas);
  texture.mapping=T.EquirectangularReflectionMapping;
  if(texture.encoding!==undefined)texture.encoding=T.sRGBEncoding;
  texture.needsUpdate=true;
  return texture;
}
function attach(m){M=m;cv=document.createElement('canvas');cv.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;z-index:450;pointer-events:none;display:none';m.getContainer().appendChild(cv);bd_=document.createElement('div');bd_.style.cssText='position:absolute;left:8px;bottom:8px;z-index:460;font:10px system-ui;color:#9fd;background:rgba(0,0,0,.45);padding:2px 6px;border-radius:4px;pointer-events:none';bd_.textContent='3D: ожидание';m.getContainer().appendChild(bd_);
 rd=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true,powerPreference:'high-performance'});rd.setPixelRatio(Math.min(2,window.devicePixelRatio||1));rd.setClearColor(0,0);if(rd.outputEncoding!==undefined)rd.outputEncoding=T.sRGBEncoding;if(rd.toneMapping!==undefined)rd.toneMapping=T.ACESFilmicToneMapping;rd.toneMappingExposure=1.12;
 sc=new T.Scene();ENV=makeQualityEnvironment();if(ENV)sc.environment=ENV;cam=new T.OrthographicCamera(-1,1,1,-1,1,9000);sc.add(new T.HemisphereLight(0xe4efff,0x36312a,1.05));var dl=new T.DirectionalLight(0xfff1d8,1.05);dl.position.set(-.5,-.4,.8);sc.add(dl);var fill=new T.DirectionalLight(0x9db8d8,.32);fill.position.set(.6,.35,.55);sc.add(fill);
 m.on('zoomstart',function(){cv.style.display='none';});m.on('zoomend',chk);if(!cities.length)load();}
function chk(){if(!M||!cv)return;var on=M.getZoom()>=7&&window.G&&G.player;cv.style.display=on?'block':'none';if(on&&!raf){t0=performance.now();raf=requestAnimationFrame(frame);}if(!on&&raf){cancelAnimationFrame(raf);raf=0;}}
setInterval(function(){try{var m=window.map;if(!m||!window.L||!window.G||!G.player){if(M)detach();return;}
 if(m!==M){if(M)detach();attach(m);}chk();if(bd_&&bd_.style.color!=='rgb(255, 128, 128)')bd_.textContent='3D: зум '+M.getZoom()+(M.getZoom()<7?' (приблизьте до 7)':' · городов '+cities.length);
 var s=era()+'|'+G.player+'|'+wars().join(',')+'|'+(G.mapMarkers||[]).filter(function(x){return x&&(x.type==='unit'||x.type==='battle');}).length;
 if(s!==sig&&cities.length){sig=s;build();}}catch(e){bad(e);}},700);
window.VESTARA3D={_mk:mkCity,_route:mkRoute,_sty:styleOf,rebuild:function(){sig='';}};
})();
