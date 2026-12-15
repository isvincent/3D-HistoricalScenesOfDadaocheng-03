/* 人物系統：以骨架式構件實例化，所有人物共用十餘次繪製。
   每個人都有步態、服裝年代、可點選互動（停步、轉身、揮手、說話） */
import * as THREE from 'three';
import {scene,camera} from '../core/engine.js';
import {Kit} from '../core/kit.js';
import {S,IS_TOUCH} from '../core/state.js';
import {rng,pick,clamp} from '../core/util.js';
import {ERAS,eraOf} from '../data/eras.js';

const MAX=190,HP=Math.PI/2;
export const people=[];
const parts={};
let shown=[];

/* ---------- 構件 ---------- */
function part(name,build,per=1,rough=.85,cast=true,side=THREE.FrontSide){
  const k=new Kit();build(k);const gs=k.merge(),g=gs[Object.keys(gs)[0]];
  const m=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:rough,side}),MAX*per);
  m.castShadow=cast;m.receiveShadow=true;m.frustumCulled=false;m.count=0;
  m.setColorAt(0,new THREE.Color(1,1,1));m.instanceColor.setUsage(THREE.DynamicDrawUsage);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(m);parts[name]={m,n:0};
}
export function buildPeople(){
  part('torso',k=>{k.lathe('p',[[.02,-.04],[.145,-.03],[.15,.06],[.135,.22],[.165,.42],[.17,.5],[.12,.575],[.055,.61],[0,.61]],0,0,0,{s:[1.12,1,.74],seg:14});});
  part('robe',k=>{k.lathe('p',[[.02,-.62],[.215,-.62],[.185,-.2],[.15,.02],[.15,.06],[0,.06]],0,0,0,{s:[1.06,1,.86],seg:14});});
  part('skirt',k=>{k.lathe('p',[[.02,-.5],[.235,-.5],[.19,-.2],[.145,.03],[0,.04]],0,0,0,{s:[1.02,1,.86],seg:14});});
  part('head',k=>{
    k.sph('p',.108,0,.02,0,{s:[.94,1.18,1.02],seg:12,seg2:9}).cyl('p',.044,.05,.12,0,-.13,-.008,{seg:10}).sph('p',.02,0,-.005,.11,{s:[.8,1.1,1],seg:8});
    for(const s of [-1,1])k.sph('p',.0135,s*.038,.028,.1,{c:0x17120f,seg:8,seg2:6}).box('p',.034,.007,.01,s*.038,.056,.1,{c:0x2a1d15,rz:s*-.08}).sph('p',.021,s*.104,0,0,{s:[.5,1,.8],seg:8});
    k.box('p',.042,.008,.008,0,-.052,.104,{c:0x9c4a3a});
  },1,.62);
  part('hair',k=>{k.geo('p',new THREE.SphereGeometry(.118,16,8,0,Math.PI*2,0,Math.PI*.5),0,.03,-.008,{s:[.97,1.14,1.04],rx:-.22});});
  part('bun',k=>{k.geo('p',new THREE.SphereGeometry(.121,16,9,0,Math.PI*2,0,Math.PI*.58),0,.026,-.016,{s:[1,1.12,1.04],rx:-.38}).sph('p',.052,0,.02,-.135,{seg:10});});
  part('bob',k=>{k.geo('p',new THREE.SphereGeometry(.124,16,9,0,Math.PI*2,0,Math.PI*.64),0,.022,-.014,{s:[1.04,1.14,1.02],rx:-.42}).box('p',.2,.13,.07,0,-.06,-.075);});
  part('cone',k=>{k.geo('p',new THREE.ConeGeometry(.27,.155,20,2),0,.115,0).cyl('p',.272,.272,.008,0,.038,0,{c:0xa88a50,seg:20});},1,.9);
  part('fedora',k=>{k.cyl('p',.2,.2,.014,0,.075,0,{seg:20,s:[.92,1,1.1]}).cyl('p',.098,.118,.11,0,.13,0,{seg:16}).cyl('p',.12,.12,.026,0,.094,0,{c:0x222222,seg:16});});
  part('cap',k=>{k.geo('p',new THREE.SphereGeometry(.126,16,7,0,Math.PI*2,0,Math.PI*.48),0,.04,0).box('p',.16,.014,.12,0,.056,.145);});
  part('thigh',k=>{k.cyl('p',.079,.062,.43,0,-.21,0,{seg:9}).sph('p',.079,0,0,0,{seg:9,seg2:6});},2);
  part('shin',k=>{k.cyl('p',.06,.046,.4,0,-.2,0,{seg:9}).sph('p',.06,0,0,0,{seg:8,seg2:6}).box('p',.085,.062,.22,0,-.425,.045,{c:0x332a24});},2);
  part('arm',k=>{k.cyl('p',.053,.044,.27,0,-.135,0,{seg:8}).sph('p',.058,0,0,0,{seg:8,seg2:6});},2);
  part('fore',k=>{k.cyl('p',.043,.034,.235,0,-.115,0,{seg:8}).sph('p',.043,0,0,0,{seg:8,seg2:6});},2);
  part('hand',k=>{k.sph('p',.041,0,0,0,{s:[.72,1.25,.95],seg:8,seg2:6});},2,.62);
  part('pack',k=>{k.box('p',.27,.36,.14,0,0,0).box('p',.2,.16,.05,0,-.06,-.09).box('p',.05,.34,.02,-.09,.02,.1,{c:0x2a2a2a}).box('p',.05,.34,.02,.09,.02,.1,{c:0x2a2a2a});});
  part('tote',k=>{k.box('p',.1,.28,.28,0,-.3,0).torus('p',.09,.009,0,-.13,0,{ry:HP,arc:Math.PI,c:0x3a2c22});});
  part('yoke',k=>{k.cyl('p',.022,.022,1.65,0,0,0,{rx:HP,c:0x8a6a3c,seg:7});for(const z of [-.76,.76]){for(const a of [-.16,.16])k.cyl('p',.006,.006,.62,a*.6,-.31,z,{c:0x5a4224,seg:4,rz:a*.6});k.lathe('p',[[0,0],[.17,0],[.24,.2],[.22,.2],[.15,.03]],0,-.82,z,{c:0xb98f4e,seg:14}).sph('p',.2,0,-.66,z,{c:0xdcbc66,s:[1,.5,1]});}});
  part('brolly',k=>{k.geo('p',new THREE.ConeGeometry(.58,.24,12,1,true),0,.5,0).cyl('p',.009,.009,.86,0,.13,0,{c:0x33302c,seg:5});},1,.7,true,THREE.DoubleSide);
  part('crate',k=>{k.box('p',.52,.4,.44,0,0,0,{c:0xc9a56a}).box('p',.54,.06,.46,0,.17,0,{c:0x9a7440}).box('p',.54,.06,.46,0,-.17,0,{c:0x9a7440});});
  part('drum',k=>{k.cyl('p',.2,.2,.24,0,0,0,{rx:HP,c:0xa8281a,seg:18}).cyl('p',.205,.205,.03,0,0,.12,{rx:HP,c:0xf2e6cc,seg:18}).cyl('p',.205,.205,.03,0,0,-.12,{rx:HP,c:0xf2e6cc,seg:18});});
  part('gong',k=>{k.cyl('p',.22,.22,.03,0,0,0,{rx:HP,c:0xd8a53a,seg:22}).sph('p',.06,0,0,.02,{c:0xb9822a});},1,.35);
  part('ring',k=>{k.torus('p',.46,.03,0,0,0,{rx:HP,seg:32,c:0xffffff});},1,.5,false);
  parts.ring.m.material=new THREE.MeshBasicMaterial({color:0xffd35a});
  walkers();
}

/* ---------- 服裝 ---------- */
const SKIN=[0xe8b98f,0xdcaa7e,0xd19b6e,0xf0c6a0];
const HAIR=[0x1a1512,0x241b16,0x14110f];
export function styleFor(ei,r){
  const f=r()<.48,s={skin:pick(SKIN,r()*4|0),hair:f?(r()<.5?'bun':'bob'):'hair',hairC:pick(HAIR,r()*3|0),scale:(f?.94:1)*(.96+r()*.08)};
  const P=(...a)=>pick(a,r()*a.length|0);
  if(ei<=1){s.top=P(0x35507a,0x2f3f58,0x6b5a44,0xb9ab90,0x4a5d52,0x8a7a62);s.bottom=P(0x2c3440,0x3a3128,0x544838);if(f){s.hair='bun';s.skirt=r()<.4?'skirt':null;s.skirtC=s.bottom;}if(r()<(ei?.42:.6))s.hat='cone';if(!f&&r()<.22)s.bag='yoke';else if(!f&&ei&&r()<.22){s.hat='fedora';s.hatC=0x3a3128;}s.shoe=0x2a211a;}
  else if(ei===2){if(f){s.top=P(0x8a3b4f,0x3f6b78,0xd9c7a0,0x5a4a7a,0xb8553d);s.skirt=r()<.6?'robe':'skirt';s.skirtC=r()<.7?s.top:P(0x2f2a33,0x3a4a58);s.bottom=0xd8b090;}
    else{s.top=P(0xe9e1d0,0x2e3440,0x6b5a48,0xcfc6b2,0x4a5560);s.bottom=P(0x2a2d33,0x5a4e40,0xcfc6b2);if(r()<.5){s.hat='fedora';s.hatC=P(0xd9ccb0,0x3a3430,0x6b5a44);}else if(r()<.25){s.hat='cap';s.hatC=0x2a2d33;}if(r()<.3){s.skirt='robe';s.skirtC=s.top=P(0x35506b,0x4a4238);}}if(r()<.2)s.bag='tote';s.bagC=0x7a4a2c;}
  else if(ei===3){if(f){s.top=P(0xd8584a,0xf0c65a,0x6ba0b8,0xe9e1d0,0xc87a9a,0x7aa85a);s.skirt=r()<.8?'skirt':null;s.skirtC=P(0x3a5068,0xd8584a,0xe9e1d0,0x5a7a4a,0xf0c65a);s.bottom=s.skirt?0xdcaa7e:0x35404c;if(r()<.5)s.bag='tote';s.bagC=P(0xb8863b,0xd8433a,0x2f7f7a);}
    else{s.top=P(0xf0ece0,0xe0dccb,0x9ab0bc,0xc9b48a);s.bottom=P(0x3a4048,0x6b5c48,0x4a5548);if(r()<.18)s.hat='cone';else if(r()<.2){s.hat='cap';s.hatC=0x6b6b52;}}}
  else if(ei===4){s.top=P(0x6b7f8c,0xb8503f,0xd9d4c8,0x4a6b58,0xe0b04a,0x7a6a8a);s.bottom=P(0x3a4a66,0x2c3038,0x6b5c48);if(f&&r()<.4){s.skirt='skirt';s.skirtC=P(0x3a4a66,0x8a4a5a);}if(r()<.25)s.bag='tote';s.bagC=P(0x8a3b2a,0x2c4f7a);}
  else{s.top=P(0xe0665a,0x4a90a4,0xf2c14e,0x7ab648,0xf5f0e4,0x2f3238,0xe88ca0,0x5a6fa8);s.bottom=P(0x3f5878,0x24272c,0xc9b896,0x6b7076,0xe6e0d2);if(f&&r()<.35){s.skirt='skirt';s.skirtC=P(0x24272c,0xc8553d,0x4a6b58,0xe9d9b8);s.bottom=0xdcaa7e;}if(r()<.22){s.hat='cap';s.hatC=P(0x24272c,0xd8433a,0xf5f0e4,0x2f7f7a);}if(r()<.4){s.bag='pack';s.bagC=P(0x2f7f7a,0x24272c,0xe8873a,0x6b5c8a);}else if(r()<.35){s.bag='tote';s.bagC=0xefe6d2;}}
  s.brolly=r()<.75;s.brollyC=P(0xd8433a,0x2c4f7a,0xf2c14e,0x3f7a5c,0xe9e1d0,0x8a5a9a);
  s.topC=new THREE.Color(s.top);s.botC=new THREE.Color(s.bottom);s.skirtCol=new THREE.Color(s.skirtC||s.bottom);s.skinC=new THREE.Color(s.skin);s.hairCol=new THREE.Color(s.hairC);
  s.hatCol=new THREE.Color(s.hat==='cone'?0xd9bf83:(s.hatC||0x333333));s.bagCol=new THREE.Color(s.bagC||0x7a4a2c);s.brCol=new THREE.Color(s.brollyC);
  return s;
}
/** 指定造型（主要人物用） */
export function dress(base,o){
  const s={...base,...o};const c=(k,d)=>new THREE.Color(s[k]??d);
  s.topC=c('top',0x888888);s.botC=c('bottom',0x333333);s.skirtCol=c('skirtC',s.bottom);s.skinC=c('skin',SKIN[0]);s.hairCol=c('hairC',0x1a1512);s.hatCol=s.hat==='cone'?new THREE.Color(0xd9bf83):c('hatC',0x333333);s.bagCol=c('bagC',0x7a4a2c);s.brCol=c('brollyC',0xd8433a);
  return s;
}

/* ---------- 行人 ---------- */
const LANES=[ /* [軸, 固定座標, 起, 迄] */
  ['z',-2.9,-41,42],['z',2.9,-41,42],['z',-3.35,-41,42],['z',3.35,-41,42],['z',-5.3,-40,8],['z',5.3,-40,0],['z',-5.3,18,41],['z',5.3,18,41],
  ['x',10.6,-13,34],['x',16,-13,34],['z',-17,-40,42],['z',24.2,-40,42],['z',28.8,-40,42],['z',-31.2,-38,40]
];
const WEIGHT=[0,1,2,3,0,1,4,5,6,7,0,1,2,3,8,9,10,11,12,13,13];
export const WALKERS=IS_TOUCH?54:84;
function walkers(){
  const r=rng(4242);
  for(let i=0;i<WALKERS;i++){
    const L=LANES[WEIGHT[i%WEIGHT.length]],styles=ERAS.map((_,ei)=>styleFor(ei,r));
    const p=make({kind:'walk',axis:L[0],lane:L[1]+(r()-.5)*.5,a:L[2],b:L[3],s:L[2]+r()*(L[3]-L[2]),dir:r()<.5?1:-1,speed:.75+r()*.55,styles,order:i,wait:0});
    p.style=styles[5];
  }
}
export function make(o){
  const p={x:0,y:.07,z:0,ry:0,phase:people.length*1.7,v:0,pose:'idle',visible:true,talk:0,wave:0,turn:null,...o};
  people.push(p);return p;
}
const CROWD=[26,44,64,66,24,76];
/** 依年代更新行人數與服裝 */
export function setPeopleYear(y){
  const ei=eraOf(y),n=Math.round(CROWD[ei]*WALKERS/84);
  for(const p of people){
    if(p.kind==='walk'){p.want=p.order<n;p.style=p.styles[ei];}
    else if(p.inY!=null)p.want=y>=p.inY&&y<p.outY;
  }
}
export const groupVisible={parade:false,ny:false,porter:false};

/* ---------- 每幀更新 ---------- */
const B=new THREE.Matrix4(),T=new THREE.Matrix4(),R=new THREE.Matrix4(),A=new THREE.Matrix4(),X=new THREE.Matrix4(),W=new THREE.Color(1,1,1),_s=new THREE.Vector3();
function put(name,m,c){const p=parts[name];p.m.setMatrixAt(p.n,m);p.m.setColorAt(p.n,c||W);p.n++;}
const at=(out,base,x,y,z,rx=0,rz=0)=>{R.makeRotationX(rx);if(rz)R.premultiply(X.makeRotationZ(rz));R.setPosition(x,y,z);return out.multiplyMatrices(base,R);};
const L1=new THREE.Matrix4(),L2=new THREE.Matrix4(),L3=new THREE.Matrix4(),TT=new THREE.Matrix4();
function drawPerson(p,t){
  const s=p.style,calm=S.reduced,walk=clamp(p.v/.9,0,1),ph=t*(3.2+p.v*3.4)+p.phase,sw=calm?0:Math.sin(ph)*.52*walk,idle=calm?0:Math.sin(t*1.5+p.phase)*.02;
  const bob=calm?0:Math.abs(Math.cos(ph))*.028*walk,sit=p.pose==='sit';
  B.makeRotationY(p.ry);B.scale(_s.setScalar(s.scale||1));B.setPosition(p.x,p.y+(p.hop||0),p.z);
  const hip=(sit?.5:.88)+bob,lean=(p.pose==='yoke'?.06:0)+walk*.04+(p.lean||0);
  at(TT,B,0,hip,0,lean,p.sway||0);
  put('torso',TT,s.topC);
  if(s.skirt&&!sit)put(s.skirt,TT,s.skirtCol);
  /* 腿 */
  for(const q of [-1,1]){
    const a=sit?-1.45:-sw*q,kn=sit?1.5:Math.max(0,-Math.sin(ph*1+(q>0?0:Math.PI)-.9))*.75*walk*(calm?0:1);
    at(L1,TT,q*.078,-.01,0,a-lean);put('thigh',L1,s.botC);at(L2,L1,0,-.42,0,kn);put('shin',L2,s.botC);
  }
  /* 手臂姿勢 */
  const rain=S.atmo.weather==='rain'&&s.brolly&&!p.noBrolly&&(p.pose==='idle'||p.pose==='walk');
  for(const q of [-1,1]){
    let a=sw*q*.8+idle,e=-.22-walk*.22,out=q*.09;
    if(p.wave>0&&q>0){a=-2.7;e=-.35+Math.sin(t*9)*.4;out=.35;}
    else if(p.talk>0&&q<0){a=-.55+Math.sin(t*3.1)*.16;e=-1.05+Math.sin(t*2.3)*.2;}
    else if(rain&&q>0){a=-.75;e=-1.45;out=.02;}
    else switch(p.pose){
      case 'carry':a=-.95;e=-.75;out=q*.03;break;
      case 'yoke':if(q>0){a=-1.5;e=-1.5;}break;
      case 'drum':a=-.75+Math.sin(t*8.6+(q>0?0:Math.PI))*.32;e=-.95;break;
      case 'gong':a=q>0?-.9+Math.sin(t*4.3)*.4:-1.1;e=-.7;break;
      case 'flag':case 'bear':a=p.pose==='bear'?-2.5:-1.2;e=-.6;out=q*.05;break;
      case 'work':a=-.8+Math.sin(t*2.6+q+p.phase)*.2;e=-.8+Math.sin(t*3.3+q)*.2;break;
      case 'fold':a=-.55;e=-1.5;out=-q*.1;break;
      case 'pray':a=-.95;e=-1.25;out=-q*.2;break;
      case 'push':a=-1.15;e=-.35;break;
      case 'cheer':a=-2.6+Math.sin(t*6+p.phase)*.3;e=-.3;out=q*.3;break;
    }
    at(L1,TT,q*.2,.5,0,a-lean,out);put('arm',L1,s.topC);at(L2,L1,0,-.265,0,e);put('fore',L2,s.sleeve?s.skinC:s.topC);at(L3,L2,0,-.265,0);put('hand',L3,s.skinC);
    if(rain&&q>0){T.makeRotationY(p.ry);A.setPosition(0,0,0);const px=L3.elements[12],py=L3.elements[13],pz=L3.elements[14];T.setPosition(px,py+.16,pz);put('brolly',T,s.brCol);}
    if(s.bag==='tote'&&q<0&&p.pose!=='carry'){T.makeRotationY(p.ry);T.setPosition(L2.elements[12],L2.elements[13]-.02,L2.elements[14]);put('tote',T,s.bagCol);}
  }
  /* 頭 */
  at(A,TT,0,.75,.012,-lean*.5+(p.nod||0)+idle*1.4);
  put('head',A,s.skinC);if(s.hat!=='cone'||s.hair!=='hair')put(s.hair||'hair',A,s.hairCol);if(s.hat)put(s.hat,A,s.hatCol);
  if(s.bag==='pack'){at(L1,TT,0,.3,-.2);put('pack',L1,s.bagCol);}
  if(s.bag==='yoke'&&p.pose!=='carry'){at(L1,TT,.13,.6,0);put('yoke',L1);}
  if(p.pose==='carry'){at(L1,TT,0,.2,.38);put('crate',L1);}
  if(p.pose==='drum'){at(L1,TT,0,.06,.32);put('drum',L1);}
  if(p.pose==='gong'){at(L1,TT,-.2,.28,.48);put('gong',L1);}
  if(p===people.hover||p.talk>0){T.makeTranslation(p.x,p.y+.03,p.z);put('ring',T);}
}
export function animatePeople(dt,t){
  for(const k in parts)parts[k].n=0;
  shown=[];
  for(const p of people){
    const vis=p.group?groupVisible[p.group]&&(p.want!==false):(p.want!==false&&!(p.kind==='walk'&&p.axis==='z'&&Math.abs(p.lane)<4&&(groupVisible.parade||groupVisible.ny)));
    if(!vis){p.talk=0;continue;}
    if(p.talk>0)p.talk-=dt;if(p.wave>0)p.wave-=dt;
    if(p.kind==='walk')stroll(p,dt);
    else if(p.update)p.update(p,dt,t);
    else{const g=p.talk>0&&p.turn!=null?p.turn:p.home??p.ry;p.ry=turnTo(p.ry,g,dt*5);}
    if(shown.length<MAX){shown.push(p);drawPerson(p,t);}
  }
  for(const k in parts){const p=parts[k];p.m.count=p.n;if(p.n){p.m.instanceMatrix.needsUpdate=true;p.m.instanceColor.needsUpdate=true;}}
  S.peopleShown=shown.length;
}
export function turnTo(a,b,k){let d=((b-a+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;return a+d*Math.min(1,k);}
function stroll(p,dt){
  if(p.talk>0){p.v+=(0-p.v)*Math.min(1,dt*8);if(p.turn!=null)p.ry=turnTo(p.ry,p.turn,dt*6);return;}
  if(p.wait>0){p.wait-=dt;p.v+=(0-p.v)*Math.min(1,dt*6);p.ry=turnTo(p.ry,p.look,dt*3);place(p);return;}
  p.v+=(p.speed-p.v)*Math.min(1,dt*3);p.s+=p.dir*p.v*dt;
  if(p.s>p.b){p.s=p.b;p.dir=-1;}if(p.s<p.a){p.s=p.a;p.dir=1;}
  p.ry=turnTo(p.ry,p.axis==='z'?(p.dir>0?0:Math.PI):(p.dir>0?HP:-HP),dt*5);
  /* 偶爾停下來看店面 */
  if(Math.random()<dt*.028){p.wait=2+Math.random()*4;p.look=p.axis==='z'?(p.lane<0?-HP:HP)*(Math.abs(p.lane)<10?1:-1):(p.lane<13?Math.PI:0);}
  place(p);
}
function place(p){if(p.axis==='z'){p.x=p.lane;p.z=p.s;}else{p.x=p.s;p.z=p.lane;}p.y=.07;}

/* ---------- 點選 ---------- */
const ro=new THREE.Vector3(),c=new THREE.Vector3();
export function pickPerson(ray,maxDist=200){
  let best=null,bd=maxDist;
  for(const p of shown){
    const h=1.7*(p.style.scale||1);
    for(const y of [.35,.85,1.4]){c.set(p.x,p.y+y*h/1.7,p.z);const d=ray.ray.distanceToPoint(c);ro.subVectors(c,ray.ray.origin);const along=ro.dot(ray.ray.direction);
      const rad=.3+along*.0035;if(along>0&&d<rad&&along<bd){bd=along;best=p;}}
  }
  return best&&{p:best,d:bd};
}
export function faceCamera(p){p.turn=Math.atan2(camera.position.x-p.x,camera.position.z-p.z);}
