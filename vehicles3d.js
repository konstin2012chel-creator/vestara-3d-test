/* VESTARA — гладкие 3D-модели техники для карты: машины, конные повозки, поезда, самолёты, войска.
   Подключать ДО world3d.js (после three.min.js). Вместо кубиков:
   - кузова со скруглёнными углами (ExtrudeGeometry с фаской);
   - колёса, стволы, трубы и ноги — цилиндры с 12–14 гранями, сферы для голов;
   - каждая модель склеивается в ОДИН меш с цветами вершин (один draw-call на машину).
   Модели кэшируются по типу и цвету, поэтому тысячи машин не создают тысячи геометрий. */
(function(){'use strict';
var T=window.THREE;
if(!T){window.V3D=null;return;}

var PI=Math.PI,HALF=PI/2,MD={},VMAT=null;

function vmat(){return VMAT||(VMAT=new T.MeshPhongMaterial({vertexColors:true,specular:0x4c5055,shininess:34}));}

/* скруглённый кузов: footprint w×h по осям X/Y, высота d по оси Z, радиус углов r */
function body(w,h,r,d){
  var bs=Math.max(.01,Math.min(r*.6,d*.3,h*.3,w*.3));
  var ww=w-2*bs,hh=h-2*bs,rr=Math.max(.01,Math.min(r-bs,ww/2-.01,hh/2-.01));
  var x0=-ww/2,y0=-hh/2,s=new T.Shape();
  s.moveTo(x0+rr,y0);
  s.lineTo(x0+ww-rr,y0);s.quadraticCurveTo(x0+ww,y0,x0+ww,y0+rr);
  s.lineTo(x0+ww,y0+hh-rr);s.quadraticCurveTo(x0+ww,y0+hh,x0+ww-rr,y0+hh);
  s.lineTo(x0+rr,y0+hh);s.quadraticCurveTo(x0,y0+hh,x0,y0+hh-rr);
  s.lineTo(x0,y0+rr);s.quadraticCurveTo(x0,y0,x0+rr,y0);
  return new T.ExtrudeGeometry(s,{depth:Math.max(.02,d-2*bs),bevelEnabled:true,bevelThickness:bs,bevelSize:bs,bevelSegments:2,curveSegments:5}).translate(0,0,bs);
}
/* цилиндр по оси Y (вращением переводится в нужную ось) */
function cyl(r,len){return new T.CylinderGeometry(r,r,len,32,1);}
function ball(r){return new T.SphereGeometry(r,24,16);}
function cone(r,h){return new T.ConeGeometry(r,h,24);}

/* ---------- high-detail surface kit: metallic paint, glass, rubber, steel ---------- */
var MAT={};
function pm(name,color,opts){
 var k=name+'|'+color+'|'+(opts?JSON.stringify(opts):'');
 if(!MAT[k])MAT[k]=new T.MeshPhongMaterial({color:color,specular:opts&&opts.specular!==undefined?opts.specular:0x55585c,shininess:opts&&opts.shine!==undefined?opts.shine:48,transparent:!!(opts&&opts.transparent),opacity:opts&&opts.opacity!==undefined?opts.opacity:1,side:T.DoubleSide});
 return MAT[k];
}
function detailBox(g,w,h,d,c,x,y,z,matName){
 var m=new T.Mesh(new T.BoxGeometry(w,h,d),pm(matName||'paint',c,matName==='glass'?{transparent:true,opacity:.76,shine:110,specular:0xffffff}:undefined));
 m.position.set(x,y,z);g.add(m);return m;
}
function detailCyl(g,r1,r2,len,c,x,y,z,axis,segments,matName){
 var m=new T.Mesh(new T.CylinderGeometry(r1,r2,len,segments||24,1),pm(matName||'metal',c));
 if(axis==='x')m.rotation.z=-HALF;else if(axis==='z')m.rotation.x=HALF;
 m.position.set(x,y,z);g.add(m);return m;
}
function detailSphere(g,rx,ry,rz,c,x,y,z,matName){
 var m=new T.Mesh(new T.SphereGeometry(1,24,16),pm(matName||'glass',c,{transparent:matName==='glass',opacity:matName==='glass'?.72:1,shine:95}));
 m.scale.set(rx,ry,rz);m.position.set(x,y,z);g.add(m);return m;
}
function detailTorus(g,r,t,c,x,y,z,axis){
 var m=new T.Mesh(new T.TorusGeometry(r,t,12,32),pm('rubber-trim',c,{shine:28}));
 if(axis==='y')m.rotation.x=HALF;else if(axis==='x')m.rotation.y=HALF;
 m.position.set(x,y,z);g.add(m);return m;
}
function detailLine(g,a,b,r,c,matName){
 var A=new T.Vector3(a[0],a[1],a[2]),B=new T.Vector3(b[0],b[1],b[2]),d=new T.Vector3().subVectors(B,A);
 var m=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),10),pm(matName||'steel',c,{shine:75}));
 m.position.copy(A).add(B).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());g.add(m);return m;
}
function wheelDetail(g,x,y,z,r,era){
 var tire=detailCyl(g,r,r,.22,0x17191b,x,y,z,'y',32,'rubber');
 detailTorus(g,r*.78,.035,0x34383b,x,y+(y>0?.116:-.116),z,'y');
 detailCyl(g,r*.62,r*.62,.235,era===4?0x9ca5ad:0x68645d,x,y,z,'y',24,'rim');
 detailCyl(g,r*.18,r*.18,.25,0x25282b,x,y,z,'y',20,'hub');
 for(var i=0;i<8;i++){var a=i*Math.PI/4;detailCyl(g,.018,.018,.245,0xc0c3c4,x+Math.cos(a)*r*.4,y,z+Math.sin(a)*r*.4,'y',8,'bolt');}
 return tire;
}
function glassPanel(g,w,h,d,x,y,z){
 var m=detailBox(g,w,h,d,0x385568,x,y,z,'glass');
 m.material=pm('glass',0x385568,{transparent:true,opacity:.78,shine:120,specular:0xffffff});
 return m;
}


/* добавить деталь в список модели: геометрия + цвет + положение/поворот/масштаб */
function bake(L,g,c,x,y,z,rx,ry,rz,sx,sy,sz){
  var o=new T.Object3D();
  o.position.set(x||0,y||0,z||0);
  o.rotation.set(rx||0,ry||0,rz||0);
  if(sx!==undefined)o.scale.set(sx,sy,sz);
  o.updateMatrix();
  L.push({g:g.clone().applyMatrix4(o.matrix),c:c});
}

/* склеить детали в одну геометрию с цветами вершин */
function merge(L){
  var P=[],N=[],C=[];
  L.forEach(function(p){
    var ng=p.g.index?p.g.toNonIndexed():p.g,pa=ng.attributes.position,na,col=new T.Color(p.c),i;
    if(!ng.attributes.normal)ng.computeVertexNormals();
    na=ng.attributes.normal;
    for(i=0;i<pa.count;i++){
      P.push(pa.getX(i),pa.getY(i),pa.getZ(i));
      N.push(na.getX(i),na.getY(i),na.getZ(i));
      C.push(col.r,col.g,col.b);
    }
  });
  var g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
  g.setAttribute('color',new T.Float32BufferAttribute(C,3));
  return g;
}

function model(key,fn){
  if(!MD[key]){var L=[];fn(L);MD[key]=merge(L);}
  return MD[key];
}
function mesh(geo){
  var g=new T.Group();
  g.add(new T.Mesh(geo,vmat()));
  return g;
}

/* ---------- колёса и винты: отдельные меши, чтобы крутились ---------- */
var WG={},WM={};
function wmat(c){return WM[c]||(WM[c]=new T.MeshPhongMaterial({color:c,specular:0x343434,shininess:38}));}
function wheels(g,list,r,th,c){
  var k='w'+r+'_'+th,geo=WG[k]||(WG[k]=cyl(r,th)),out=[];
  list.forEach(function(p){
    var m=new T.Mesh(geo,wmat(c||0x1b1b1b));
    m.position.set(p[0],p[1],p[2]);
    g.add(m);out.push(m);
  });
  return out;
}

/* ---------- машины (1925+) ---------- */
function car(c){
 var era=4,g=mesh(model('car'+c,function(L){
  /* original body silhouette retained; layered panels give it a proper stamped-metal form */
  bake(L,body(2.42,1.12,.34,.48),c,0,0,.24);
  bake(L,body(1.38,.94,.27,.46),0x263b4a,-.12,0,.68);
  bake(L,body(1.18,.88,.22,.035),0x1b2b35,-.12,0,.91);
 }));
 wheelDetail(g,.82,.59,.25,.27,era);wheelDetail(g,.82,-.59,.25,.27,era);
 wheelDetail(g,-.82,.59,.25,.27,era);wheelDetail(g,-.82,-.59,.25,.27,era);
 /* glazing, pillars, chrome trim, door seams, mirrors */
 glassPanel(g,.62,.025,.32,-.1,.0,1.02);
 detailBox(g,.72,.035,.28,0x263f50,-.76,0,.99,'glass');
 [-.48,.26].forEach(function(x){detailLine(g,[x,-.48,.78],[x,.48,.78],.018,0x9da5aa,'chrome');});
 [-.53,.48].forEach(function(x){detailLine(g,[x,-.565,.32],[x,-.565,.72],.009,0x292d30,'rubber');detailLine(g,[x,.565,.32],[x,.565,.72],.009,0x292d30,'rubber');});
 detailBox(g,.11,1.16,.11,0x9da4aa,1.18,0,.19,'chrome');
 detailBox(g,.11,1.16,.11,0x9da4aa,-1.18,0,.19,'chrome');
 [-.37,.37].forEach(function(y){
  detailSphere(g,.11,.07,.07,0xffe6a3,1.19,y,.48,'lamp');
  detailSphere(g,.09,.07,.07,0xc83225,-1.19,y,.45,'lamp');
  detailBox(g,.16,.035,.045,0x17191b,.1,y*1.52,.83,'rubber');
  detailBox(g,.13,.09,.08,0x263f50,.35,y*1.53,.77,'glass');
 });
 detailBox(g,.5,.035,.05,0x202428,-1.23,0,.35,'rubber');
 detailBox(g,.42,.035,.05,0x202428,1.23,0,.35,'rubber');
 detailBox(g,.18,.04,.12,0xd7d8d6,-1.245,0,.47,'chrome');
 /* grille slats */
 for(var i=0;i<7;i++)detailBox(g,.012,.34,.018,0x9ba2a6,1.225,-.17+i*.056,.28,'chrome');
 /* mirrors, handles, fuel cap, exhaust */
 [-.48,.48].forEach(function(y){detailLine(g,[.52,y*1.1,.76],[.58,y*1.48,.88],.018,0x34393c,'steel');detailSphere(g,.065,.045,.045,0x273b48,.58,y*1.48,.89,'glass');});
 [-.42,.42].forEach(function(y){detailBox(g,.13,.025,.025,0xd2d5d7,-.12,y*1.02,.58,'chrome');});
 detailCyl(g,.035,.035,.28,0x4b5053,-.88,.45,.13,'x',12,'steel');
 return g;
}

/* ---------- конные повозки (1914) ---------- */
function cart(c){
  var g=mesh(model('cart'+c,function(L){
    bake(L,body(1.9,1.1,.15,.22),0x7a5233,-.35,0,.5);
    bake(L,body(1.8,1.0,.25,.45),c,-.4,0,.72);
    bake(L,ball(.5),0x6b4a2b,1.2,0,.8,0,0,0,1.3,.6,.7);
    bake(L,ball(.18),0x6b4a2b,1.8,0,1.05);
    var lg=cyl(.05,.55);
    [[.9,.2],[.9,-.2],[1.5,.2],[1.5,-.2]].forEach(function(p){bake(L,lg,0x3a2a1a,p[0],p[1],.275,HALF);});
  }));
  g.userData.wh=wheels(g,[[-.4,.62,.5],[-.4,-.62,.5]],.5,.14,0x3a2a1a);
  return g;
}

/* ---------- поезда ---------- */
function trainWheels(e){
  var P=[];
  function bog(x){
    [.85,-.85].forEach(function(y){
      [.8,-.8].forEach(function(dx){P.push([x+dx,y,.3]);});
    });
  }
  if(e<4){
    bog(1.4);bog(-1.0);
    for(var i=1;i<=3;i++)bog(-3.9-(i-1)*2.9-.2);
  }else{
    [0,-8.6,-17.2,-25.8].forEach(function(cx){bog(cx+2.8);bog(cx-2.8);});
  }
  return P;
}
function train(e,c){
 var g=mesh(model('tr'+e+'_'+c,function(L){
  if(e<4){
   bake(L,body(4.4,2.0,.42,1.0),0x202326,.15,0,.36);
   bake(L,cyl(.62,3.55),0x25292c,.55,0,1.42,0,0,HALF);
   bake(L,cone(.62,.95),0x25292c,2.8,0,1.42,0,0,-HALF);
   bake(L,cyl(.2,.9),0x151719,2.18,0,2.45,HALF);
   bake(L,body(1.55,2.0,.28,1.55),0x24282b,-2.05,0,.38);
   for(var i=1;i<=3;i++)bake(L,body(2.55,1.95,.18,.92),i%2?0x79553a:c,-3.9-(i-1)*2.9,0,.36);
  }else{
   [0,-8.6,-17.2,-25.8].forEach(function(cx,k){
    var len=k?8.0:9.0;
    bake(L,body(len,2.15,.85,1.18),0xe5e8e8,cx,0,.4);
    bake(L,body(len-.4,.22,.08,.08),c,cx,1.12,1.02,HALF);
    bake(L,body(len-.4,.22,.08,.08),c,cx,-1.12,1.02,HALF);
   });
  }
 }));
 g.userData.wh=wheels(g,trainWheels(e),.3,.22);
 if(e<4){
  /* riveted steam boiler, smoke stack, headlamp, buffers, connecting rods */
  detailCyl(g,.57,.57,3.55,0x34383b,.55,0,1.43,'x',40,'steel');
  detailCyl(g,.61,.61,.12,0x171a1c,2.34,0,1.43,'x',40,'steel');
  detailCyl(g,.2,.16,.82,0x17191b,2.12,0,2.44,'z',24,'steel');
  detailCyl(g,.25,.19,.14,0x414548,2.12,0,2.86,'z',24,'steel');
  detailCyl(g,.16,.16,.12,0xffe6a8,2.32,0,1.92,'x',24,'lamp');
  detailBox(g,.08,.08,.48,0x17191b,-2.15,-.55,1.18,'rubber');
  detailBox(g,.08,.08,.48,0x17191b,-2.15,.55,1.18,'rubber');
  for(var side=-1;side<=1;side+=2){
   detailLine(g,[-1.3,side*.99,.28],[1.45,side*.99,.28],.035,0x8a8e90,'steel');
   detailLine(g,[-1.3,side*.99,.28],[-1.3,side*.99,.58],.025,0xb0b3b4,'steel');
   detailLine(g,[1.45,side*.99,.28],[1.45,side*.99,.58],.025,0xb0b3b4,'steel');
   for(var j=0;j<12;j++){var x=-1.05+j*.25;detailSphere(g,.025,.025,.025,0x9a9da0,x,side*.97,1.1,'steel');}
   detailBox(g,1.2,.025,.24,0x182023,-2.02,side*.93,1.32,'glass');
   for(var q=0;q<3;q++)detailBox(g,.035,.04,.28,0x9ca4a7,-2.58+q*.5,side*.94,.9,'chrome');
  }
  /* passenger coach windows and roof equipment */
  for(var carIndex=0;carIndex<3;carIndex++){
   var xx=-3.9-carIndex*2.9;
   for(var side2=-1;side2<=1;side2+=2)for(var win=0;win<4;win++){
    detailBox(g,.34,.035,.24,0x263e50,xx-.8+win*.48,side2*.99,.94,'glass');
    detailBox(g,.025,.04,.29,0x9b9b95,xx-.56+win*.48,side2*1.01,.94,'chrome');
   }
  }
 }else{
  /* electric high-speed train: continuous dark window band, doors, bogies, lights */
  [-1,1].forEach(function(side){
   [0,-8.6,-17.2,-25.8].forEach(function(cx,k){
    var len=k?8:9;
    detailBox(g,len-.65,.035,.31,0x182a38,cx,side*1.09,1.03,'glass');
    for(var win=0;win<Math.floor(len/1.1);win++)detailBox(g,.025,.04,.34,0x77838a,cx-len/2+.7+win*1.05,side*1.12,1.03,'chrome');
    detailBox(g,.72,.04,.75,0xc4c9cc,cx+len*.22,side*1.1,.63,'paint');
   });
  });
  for(var bog=0;bog<8;bog++)detailCyl(g,.36,.36,.12,0x292d30,-2-bog*3.1,0,.32,'y',24,'rubber');
 }
 return g;
}

/* ---------- самолёты ---------- */
function plane(e,kind,c){
 var g=mesh(model('pl'+e+kind+c,function(L){
  var bomber=kind==='b',transport=kind==='c',col=transport?0xe2e1dc:c;
  if(e===1){
   bake(L,cyl(.38,6.2),c,0,0,.62,0,0,HALF);
   bake(L,cone(.38,.8),c,3.5,0,.62,0,0,-HALF);
   bake(L,body(1.65,11.5,.16,.18),0xc8b995,.1,0,.22);
   bake(L,body(1.65,11.5,.16,.18),0xc8b995,.1,0,1.42);
   bake(L,body(1.0,3.0,.12,.16),c,-2.9,0,.62);
   bake(L,body(.8,.2,.08,.6),c,-3.15,0,.95);
   [-3.1,3.1].forEach(function(x){[-.65,.65].forEach(function(y){bake(L,cyl(.035,1.18),0x554936,x,y,.82,0,0,.22);});});
   bake(L,ball(.22),0x354c59,-.35,0,1.0,0,0,0,1.4,.8,.6);
  }else if(e<4){
   var span=bomber?16:11.5,bodyLen=bomber?9.5:8.2,rad=bomber?.46:.36;
   bake(L,cyl(rad,bodyLen),col,0,0,.62,0,0,HALF);
   bake(L,cone(rad,.9),col,bodyLen/2+.45,0,.62,0,0,-HALF);
   bake(L,cone(rad*.72,1.0),col,-bodyLen/2-.45,0,.62,0,0,HALF);
   bake(L,body(2.5,span,.32,.28),col,.1,0,.35);
   bake(L,body(1.1,3.6,.15,.18),col,-3.4,0,.62);
   bake(L,body(1.1,2.1,.12,.18),col,-3.45,0,1.02,HALF);
   bake(L,ball(.34),0x29495b,-.55,0,1.0,0,0,0,1.5,.8,.6);
   if(bomber)[-4,4].forEach(function(y){bake(L,cyl(.38,1.35),0x383b3c,.3,y,.4,0,0,HALF);bake(L,ball(.3),0x222629,.3,y,.4);});
  }else{
   var len=transport?15:10,sp=transport?8.5:6.3,rad2=transport?.62:.46;
   bake(L,cyl(rad2,len),col,0,0,.7,0,0,HALF);
   bake(L,cone(rad2,1.5),col,len/2+.65,0,.7,0,0,-HALF);
   bake(L,cone(rad2*.8,1.0),col,-len/2-.5,0,.7,0,0,HALF);
   bake(L,body(2.8,sp,.28,.28),col,-.4,0,.35,0,0,.42);
   bake(L,body(2.8,sp,.28,.28),col,-.4,0,.35,0,0,-.42);
   bake(L,body(1.0,3.0,.15,.18),col,-len/2+1,0,.7);
   bake(L,body(.85,2.0,.12,.18),col,-len/2+1,0,1.0,HALF);
   bake(L,ball(.4),0x24495d,-.65,0,1.08,0,0,0,1.5,.75,.55);
  }
 }));
 if(e===1){
  /* exposed wood struts, rigging wires, canvas ribs, pilot cockpit and landing gear */
  glassPanel(g,.5,.025,.18,-.45,0,1.05);
  for(var side=-1;side<=1;side+=2){
   detailLine(g,[-1.9,side*.66,.32],[.8,side*.66,1.48],.025,0x6a5437,'wood');
   detailLine(g,[1.0,side*.66,.32],[-1.9,side*.66,1.48],.025,0x6a5437,'wood');
   detailLine(g,[-2.8,side*.12,.58],[-2.8,side*.12,.08],.035,0x252525,'rubber');
   detailLine(g,[-2.8,side*.12,.08],[-1.5,side*.12,.08],.025,0x252525,'steel');
  }
  for(var rib=0;rib<9;rib++){var yy=-5+rib*1.25;detailLine(g,[-.72,yy,.34],[.88,yy, .34],.012,0x9a8764,'wood');detailLine(g,[-.72,yy,1.51],[.88,yy,1.51],.012,0x9a8764,'wood');}
 }else if(e<4){
  /* metal aircraft: canopy glazing, framed panels, control surfaces, landing gear */
  glassPanel(g,.95,.48,.46,-.55,0,1.02);
  for(var side3=-1;side3<=1;side3+=2){
   detailLine(g,[-2.9,side3*.3,.5],[-2.9,side3*.3,.08],.035,0x242729,'rubber');
   detailLine(g,[-2.9,side3*.3,.08],[-1.9,side3*.3,.08],.025,0x34383b,'steel');
   detailLine(g,[-.2,side3*2,.49],[1.0,side3*5,.49],.018,0x656a6c,'steel');
   if(kind==='b'){detailCyl(g,.22,.22,.85,0x414649,.25,side3*4,.42,'y',20,'steel');detailSphere(g,.18,.18,.18,0x202426,.25,side3*4,.42,'rubber');}
  }
 }else{
  /* modern jet: dark framed panoramic canopy, intake lips, exhaust and nav lights */
  glassPanel(g,1.45,.52,.62,-.65,0,1.13);
  detailCyl(g,.3,.38,.32,0x252a2e,-4.9,0,.7,'x',32,'steel');
  detailCyl(g,.27,.27,.34,0x121619,-5.08,0,.7,'x',32,'rubber');
  for(var side4=-1;side4<=1;side4+=2){
   detailBox(g,1.2,.16,.22,0x333a40,-.2,side4*1.6,.32,'steel');
   detailSphere(g,.09,.07,.07,0xff3434,3.2,side4*3,.48,'lamp');
   detailSphere(g,.07,.07,.07,0x39a9ff,-3.2,side4*3,.48,'lamp');
  }
 }
 if(e<4){
  var blade=detailBox(g,.09,.11,2.15,0x222629,e===1?3.2:4.7,0,.62,'steel');
  blade.rotation.x=.18;
  detailBox(g,.07,.1,2.15,0x222629,e===1?3.2:4.7,0,.62,'steel').rotation.x=HALF+.18;
 }
 g.userData.era=e;g.userData.kind=kind;return g;
}

/* ---------- сухопутные войска ---------- */
function unit(k,c,e){
  var g=mesh(model('u'+k+'_'+c+'_'+e,function(L){
    var skin=0xc99b78,leather=0x493a2b,dark=0x25292a;
    if(k==='inf'){
      /* Полноценная фигура: ноги, сапоги, торс, руки, голова и экипировка */
      bake(L,body(.72,.55,.14,.35),0x343b32,0,0,.43);
      bake(L,body(.7,.4,.14,.78),c,0,0,1.0);
      [-.23,.23].forEach(function(x){
        bake(L,cyl(.13,.62),c,x,0,.31,0,0,x*.12);
        bake(L,body(.27,.45,.06,.18),leather,x,0,.06);
      });
      [-.43,.43].forEach(function(x){
        bake(L,ball(.19),c,x,0,1.35);
        bake(L,cyl(.095,.55),c,x*1.12,0,1.05,0,0,x*.16);
        bake(L,ball(.09),skin,x*1.12,0,.78);
      });
      bake(L,cyl(.13,.22),skin,0,0,1.58);
      bake(L,ball(.24),skin,0,0,1.82);
      if(e===1){
        bake(L,body(.52,.48,.16,.16),0x4b5143,0,0,2.02);
        bake(L,body(.6,.52,.1,.06),0x4b5143,0,0,1.98);
      }else if(e===2){
        bake(L,ball(.28),0x4b5143,0,0,2.04,0,0,0,1.08,1,.62);
      }else if(e===3){
        bake(L,ball(.3),0x4b5143,0,0,2.04,0,0,0,1.08,1,.72);
      }else{
        bake(L,ball(.29),0x343a3e,0,0,2.04,0,0,0,1.08,1,.65);
        bake(L,body(.56,.48,.1,.07),0x343a3e,0,0,1.97);
      }
      /* Ремни, подсумки, ранец и эпохальное снаряжение */
      bake(L,body(.4,.26,.06,.42),0x49483c,-.36,0,1.0);
      [-.27,.27].forEach(function(x){bake(L,body(.18,.15,.04,.2),leather,x,.27,.98);});
      bake(L,body(.07,.55,.02,.68),leather,-.16,.22,1.1,0,0,-.2);
      bake(L,body(.07,.55,.02,.68),leather,.16,.22,1.1,0,0,.2);
      bake(L,body(.16,.1,.03,.09),0xb49b64,0,.29,.96);
      if(e===4)bake(L,body(.72,.46,.1,.24),0x454d4d,0,.25,1.08);
      /* Винтовка с прикладом, цевьём и длинным стволом */
      bake(L,body(.11,.12,.03,.55),0x5b4631,.48,.34,1.08,0,0,-.1);
      bake(L,cyl(.03,1.0),dark,.88,.34,1.38,0,0,HALF);
      bake(L,cyl(.022,.32),dark,1.38,.34,1.38,0,0,HALF);
    }else if(k==='tank'){
      if(e===1){
        /* В 1914 году танков ещё нет: ранний бронеавтомобиль на колёсах */
        bake(L,body(3.6,1.8,.22,.85),c,0,0,.75);
        bake(L,body(2.0,1.65,.2,.55),c,-.1,0,1.42);
        bake(L,body(1.0,1.0,.14,.38),0x303638,.3,0,1.88);
        bake(L,cyl(.11,1.2),0x292d2f,1.1,0,2.0,0,0,HALF);
        [-1,1].forEach(function(s){[-1.2,1.2].forEach(function(x){bake(L,cyl(.4,.18),dark,x,s*1.0,.42,HALF);});});
      }else{
        var w=e===4?5.3:4.6;
        bake(L,body(w,2.7,.32,.88),c,0,0,.58);
        bake(L,body(w-.35,2.35,.24,.25),c,-.05,0,1.12);
        bake(L,body(1.9,1.7,.28,.65),c,-.3,0,1.55);
        bake(L,cyl(.16,2.8),0x292d2f,1.35,0,1.72,0,0,HALF);
        bake(L,cone(.16,.25),0x292d2f,2.8,0,1.72,0,0,-HALF);
        [-1,1].forEach(function(side){
          bake(L,body(w+.1,.42,.18,.82),dark,0,side*1.48,.4);
          for(var i=0;i<6;i++){
            var x=-w/2+.48+i*(w-.96)/5;
            bake(L,cyl(.27,.2),0x55585a,x,side*1.55,.36,HALF);
            bake(L,cyl(.1,.22),0x25282a,x,side*1.57,.36,HALF);
          }
          [-1,1].forEach(function(end){bake(L,cyl(.39,.2),0x17191b,end*(w/2-.3),side*1.55,.36,HALF);});
        });
        bake(L,cyl(.4,.12),0x33383a,-.3,0,2.0);
        bake(L,cyl(.12,.2),0x202426,-.3,0,2.14);
        bake(L,body(.28,.2,.06,.12),0xb6a66c,1.8,.45,1.2);
        if(e===4)bake(L,body(.7,.7,.12,.24),0x333a3e,-.3,0,2.0);
      }
    }else if(k==='cav'){
      bake(L,ball(.5),0x6b4a2b,0,0,.92,0,0,0,1.6,.7,.9);
      bake(L,body(.35,.38,.1,.72),0x6b4a2b,.58,0,1.32,0,0,-.4);
      bake(L,ball(.22),0x6b4a2b,.95,0,1.62);
      [[.62,.25],[.62,-.25],[-.62,.25],[-.62,-.25]].forEach(function(p){bake(L,cyl(.075,.68),0x493326,p[0],p[1],.4,HALF);});
      bake(L,body(.62,.56,.1,.14),leather,-.05,0,1.38);
      bake(L,body(.55,.4,.1,.58),c,-.05,0,1.95);
      bake(L,ball(.22),skin,-.05,0,2.45);
      bake(L,ball(.25),e===1?0x4b5143:0x55594a,-.05,0,2.64,0,0,0,1,1,.6);
      bake(L,cyl(.03,1.0),dark,.4,.2,2.05,0,0,HALF);
    }else{
      /* Полевое орудие: щит, станина, ствол, ступицы и колёса */
      bake(L,body(2.1,1.4,.16,.28),0x4a4f55,-.4,0,.48);
      bake(L,body(.12,1.4,.04,.9),0x555a5c,-.25,0,1.0);
      bake(L,cyl(.16,3.2),0x34383a,.9,0,1.2,0,0,HALF);
      [-.8,.8].forEach(function(y){bake(L,cyl(.46,.16),0x252525,-.4,y,.5,HALF);bake(L,cyl(.12,.18),0x777777,-.4,y,.5,HALF);});
    }
  }));
  if(k==='tank'&&e===1){
    g.userData.wh=wheels(g,[[-1.2,1,.42],[-1.2,-1,.42],[1.2,1,.42],[1.2,-1,.42]],.4,.18,0x202020);
    g.userData.kind='armoured-car';
  }else if(k==='tank'){
    var wp=[];[-1,1].forEach(function(side){for(var i=0;i<6;i++)wp.push([-1.85+i*.74,side*1.55,.36]);});
    g.userData.wh=wheels(g,wp,.25,.16,0x55585a);g.userData.kind='tank';
  }
  if(k==='art')g.userData.wh=wheels(g,[[-.4,.8,.5],[-.4,-.8,.5]],.46,.18,0x2a2a2a);
  g.userData.era=e;return g;
}

window.V3D={car:car,cart:cart,train:train,plane:plane,unit:unit};
})();
