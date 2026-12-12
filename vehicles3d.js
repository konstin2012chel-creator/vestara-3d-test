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

function vmat(){return VMAT||(VMAT=new T.MeshLambertMaterial({vertexColors:true}));}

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
function cyl(r,len){return new T.CylinderGeometry(r,r,len,14);}
function ball(r){return new T.SphereGeometry(r,12,9);}
function cone(r,h){return new T.ConeGeometry(r,h,12);}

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
function wmat(c){return WM[c]||(WM[c]=new T.MeshLambertMaterial({color:c}));}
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
  var g=mesh(model('car'+c,function(L){
    bake(L,body(2.3,1.05,.3,.5),c,0,0,.2);
    bake(L,body(1.25,.92,.3,.42),0x9fb6c8,-.12,0,.66);
  }));
  g.userData.wh=wheels(g,[[.8,.55,.22],[.8,-.55,.22],[-.8,.55,.22],[-.8,-.55,.22]],.22,.2);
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
      /* паровоз с котлом, трубой, кабиной и вагонами */
      bake(L,body(4.2,1.9,.45,.9),0x1d1d1d,.2,0,.35);
      bake(L,cyl(.55,3.2),0x2a2a2a,.6,0,1.4,0,0,HALF);
      bake(L,cyl(.18,.8),0x111111,2.2,0,2.35,HALF);
      bake(L,body(1.5,1.9,.3,1.5),0x2a2a2a,-2.0,0,.35);
      for(var i=1;i<=3;i++){
        var wx=-3.9-(i-1)*2.9;
        bake(L,body(2.5,1.9,.2,.9),i%2?0x7a5233:c,wx,0,.35);
      }
    }else{
      /* современный поезд: белые вагоны с цветной полосой */
      [0,-8.6,-17.2,-25.8].forEach(function(cx,k){
        var len=k?8.0:9.0;
        bake(L,body(len,2.1,.9,1.1),0xf5f5f5,cx,0,.4);
        bake(L,body(len-.4,.3,.12,.1),c,cx,1.1,1.0,HALF);
        bake(L,body(len-.4,.3,.12,.1),c,cx,-1.0,1.0,HALF);
      });
    }
  }));
  g.userData.wh=wheels(g,trainWheels(e),.3,.22);
  return g;
}

/* ---------- самолёты ---------- */
function plane(e,kind,c){
  var g=mesh(model('pl'+e+kind+c,function(L){
    var bomber=kind==='b',transport=kind==='c',col=transport?0xe2e1dc:c;
    if(e===1){
      /* 1914: двухкрылый деревянно-полотняный самолёт */
      bake(L,cyl(.38,6.2),c,0,0,.62,0,0,HALF);
      bake(L,cone(.38,.8),c,3.5,0,.62,0,0,-HALF);
      bake(L,body(1.65,11.5,.16,.18),0xc8b995,.1,0,.22);
      bake(L,body(1.65,11.5,.16,.18),0xc8b995,.1,0,1.42);
      bake(L,body(1.0,3.0,.12,.16),c,-2.9,0,.62);
      bake(L,body(.8,.2,.08,.6),c,-3.15,0,.95);
      [-3.1,3.1].forEach(function(x){[-.65,.65].forEach(function(y){bake(L,cyl(.035,1.18),0x554936,x,y,.82,0,0,.22);});});
      bake(L,ball(.22),0x354c59,-.35,0,1.0,0,0,0,1.4,.8,.6);
      bake(L,cyl(.08,.14),0x252525,.0,.55,.08,HALF);
      bake(L,cyl(.08,.14),0x252525,.0,-.55,.08,HALF);
    }else if(e<4){
      /* 1936/1945: цельнометаллические поршневые самолёты */
      var span=bomber?16:11.5,bodyLen=bomber?9.5:8.2,rad=bomber?.46:.36;
      bake(L,cyl(rad,bodyLen),col,0,0,.62,0,0,HALF);
      bake(L,cone(rad,.9),col,bodyLen/2+.45,0,.62,0,0,-HALF);
      bake(L,cone(rad*.72,1.0),col,-bodyLen/2-.45,0,.62,0,0,HALF);
      bake(L,body(2.5,span,.32,.28),col,.1,0,.35);
      bake(L,body(1.1,3.6,.15,.18),col,-3.4,0,.62);
      bake(L,body(1.1,2.1,.12,.18),col,-3.45,0,1.02,HALF);
      bake(L,ball(.34),0x29495b,-.55,0,1.0,0,0,0,1.5,.8,.6);
      bake(L,body(.42,.9,.1,.22),0x527080,-.5,0,1.05);
      if(bomber){
        [-4,4].forEach(function(y){
          bake(L,cyl(.38,1.35),0x383b3c,.3,y,.4,0,0,HALF);
          bake(L,ball(.3),0x222629,.3,y,.4);
          bake(L,cyl(.035,.75),0x222222,.3,y,.4,0,0,HALF);
        });
      }else{
        [-.62,.62].forEach(function(y){bake(L,cyl(.04,1.1),0x252525,.9,y,.43,0,0,HALF);});
      }
      [-.85,.85].forEach(function(y){bake(L,cyl(.05,.8),0x343434,1.15,y,.12);});
    }else{
      /* 2024: реактивный истребитель либо многодвигательный транспортник */
      var len=transport?15:10,span=transport?8.5:6.3,rad=transport?.62:.46;
      bake(L,cyl(rad,len),col,0,0,.7,0,0,HALF);
      bake(L,cone(rad,1.5),col,len/2+.65,0,.7,0,0,-HALF);
      bake(L,cone(rad*.8,1.0),col,-len/2-.5,0,.7,0,0,HALF);
      bake(L,body(2.8,span,.28,.28),col,-.4,0,.35,0,0,.42);
      bake(L,body(2.8,span,.28,.28),col,-.4,0,.35,0,0,-.42);
      bake(L,body(1.0,3.0,.15,.18),col,-len/2+1,0,.7);
      bake(L,body(.85,2.0,.12,.18),col,-len/2+1,0,1.0,HALF);
      bake(L,ball(.4),0x24495d,-.65,0,1.08,0,0,0,1.5,.75,.55);
      bake(L,body(.8,1.2,.15,.28),0x416b7c,-.65,0,1.1);
      if(transport){
        [-3,-1,1,3].forEach(function(y){bake(L,cyl(.3,1.5),0x4c5054,-.15,y,.32,0,0,HALF);});
      }else{
        bake(L,cyl(.32,.8),0x25292d,-len/2-.15,0,.7,0,0,HALF);
        bake(L,cyl(.38,.7),0x363b40,len/2-.05,0,.7,0,0,HALF);
        [-1.25,1.25].forEach(function(y){bake(L,cyl(.06,1.4),0x41464a,-.1,y,.16,0,0,HALF);});
      }
    }
  }));
  if(e<4){
    var pk='blade',bg=WG[pk]||(WG[pk]=body(.12,2.4,.05,.06));
    var bl=new T.Mesh(bg,wmat(0x222222));bl.position.set(e===1?3.35:4.85,0,.62);g.add(bl);g.userData.pr=bl;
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
