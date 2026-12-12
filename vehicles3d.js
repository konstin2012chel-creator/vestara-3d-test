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
    var big=kind==='c';
    if(e===1){
      bake(L,cyl(.55,6.6),c,0,0,.6,0,0,HALF);
      bake(L,cone(.55,.9),c,3.75,0,.6,0,0,-HALF);
      bake(L,body(1.8,10,.25,.25),0xd9cfae,.5,0,.2);
      bake(L,body(1.8,10,.25,.25),0xd9cfae,.5,0,1.9);
      bake(L,body(1.0,4,.2,.2),c,-3.3,0,.4);
    }else if(e<4){
      var span=kind==='b'?16:11;
      bake(L,cyl(.5,8),c,0,0,.6,0,0,HALF);
      bake(L,cone(.5,.8),c,4.4,0,.6,0,0,-HALF);
      bake(L,body(2.6,span,.35,.3),c,.5,0,.4);
      bake(L,body(1.2,5,.25,.25),c,-3.6,0,.5);
      bake(L,body(1.4,2.2,.15,.2),c,-3.4,0,1.5,HALF);
      if(kind==='b'){
        bake(L,cyl(.45,1.4),0x333333,.5,4,.3,0,0,HALF);
        bake(L,cyl(.45,1.4),0x333333,.5,-4,.3,0,0,HALF);
      }
    }else{
      var len=big?14:9,r=big?.7:.55,sp=big?8:6,cc=big?0xf2f2f2:c,wy=big?3.8:3;
      bake(L,cyl(r,len),cc,0,0,.6,0,0,HALF);
      bake(L,cone(r,1.2),cc,len/2+.6,0,.6,0,0,-HALF);
      bake(L,body(3.2,sp,.25,.25),cc,-.5,wy,.3,0,0,.6);
      bake(L,body(3.2,sp,.25,.25),cc,-.5,-wy,.3,0,0,-.6);
      bake(L,body(1.6,4,.2,.2),cc,-len/2+1,0,.5);
      bake(L,body(1.6,2.2,.2,.25),big?0x3366cc:cc,-len/2+1,0,1.6,HALF);
    }
  }));
  if(e<4){
    /* двухлопастный винт в носу: вращается в анимации */
    var pk='blade',bg=WG[pk]||(WG[pk]=body(.12,2.4,.05,.06));
    var bl=new T.Mesh(bg,wmat(0x222222));
    bl.position.set(e===1?3.35:4.85,0,.6);
    g.add(bl);
    g.userData.pr=bl;
  }
  return g;
}

/* ---------- сухопутные войска ---------- */
function unit(k,c,e){
  var g=mesh(model('u'+k+'_'+c+'_'+e,function(L){
    if(k==='inf'){
      /* пехотинец: туловище, голова, винтовка */
      bake(L,cyl(.5,1.4),c,0,0,.7,HALF);
      bake(L,ball(.45),0xe8c39e,0,0,1.8);
      bake(L,body(1.4,.18,.1,.12),0x222222,.6,.3,1.0);
    }else if(k==='tank'){
      var hw=e===4?5:4.4;
      bake(L,body(hw,2.8,.5,.9),c,0,0,.3);
      bake(L,body(2.2,1.9,.45,.6),c,-.2,0,1.2);
      bake(L,cyl(.13,2.4),0x222222,1.9,0,1.5,0,0,HALF);
      bake(L,body(hw-.4,.55,.25,.7),0x1a1a1a,0,1.5,0);
      bake(L,body(hw-.4,.55,.25,.7),0x1a1a1a,0,-1.5,0);
    }else if(k==='cav'){
      /* конный кавалерист */
      bake(L,ball(.5),0x6b4a2b,0,0,.9,0,0,0,1.5,.6,.9);
      bake(L,ball(.22),0x6b4a2b,1.2,0,1.3);
      [[.8,.25],[.8,-.25],[-.8,.25],[-.8,-.25]].forEach(function(p){
        bake(L,cyl(.08,.6),0x3a2a1a,p[0],p[1],.3,HALF);
      });
      bake(L,cyl(.35,1.0),c,-.1,0,1.8,HALF);
      bake(L,ball(.2),0xe8c39e,-.1,0,2.5);
    }else{
      /* артиллерия: лафет и ствол */
      bake(L,body(2.2,1.6,.2,.3),0x4a4f55,-.4,0,.35);
      bake(L,cyl(.16,3.0),0x3a3a3a,.9,0,1.0,0,0,HALF);
    }
  }));
  if(k==='art')g.userData.wh=wheels(g,[[-.4,.8,.5],[-.4,-.8,.5]],.5,.2,0x2a2a2a);
  return g;
}

window.V3D={car:car,cart:cart,train:train,plane:plane,unit:unit};
})();
