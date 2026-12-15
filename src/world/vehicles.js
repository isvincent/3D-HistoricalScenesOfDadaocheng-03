/* 各年代交通工具：輪子依車速轉動，可點選鳴號 */
import * as THREE from 'three';
import {Kit} from '../core/kit.js';
import {reg} from './city.js';
import {S} from '../core/state.js';

export const vehicles=[];
const INFO={
  ox:['牛車','以牛拉動的板車，載運稻穀與貨物。','moo'],
  rickshaw:['人力車','日治時期常見的代步工具，由車伕拉行。','bell'],
  car:['黑頭車','1920 年代起，街上開始出現汽車。','horn'],
  tricycle:['三輪車','戰後常見的載客工具，1960 年代後期逐步淘汰。','bell'],
  truck:['貨車','布匹、南北貨與藥材靠貨車進出迪化街。','horn2'],
  bus:['公車','圓頭公車是 1960 年代前後的街頭風景（示意）。','horn2'],
  scooter:['機車','機車是今天迪化街最靈活的送貨工具。','beep'],
  taxi:['計程車','黃色計程車是 1990 年代以後的街景。','horn'],
  van:['小貨車','新舊共生的街道，仍然每天都在進貨。','beep'],
  bike:['自行車','河濱自行車道讓人重新親近淡水河。','bell'],
  cart:['手推車','板車載著麻袋與茶箱，穿梭在碼頭與街屋之間。','bell']
};
const HP=Math.PI/2;
function wheelKit(r,w,style){
  const k=new Kit();
  if(style==='spoke'){
    k.torus('wood',r,.045,0,0,0,{ry:HP,c:0x2a211a,seg:24}).cyl('metal',.07,.07,.16,0,0,0,{rz:HP,c:0x444444});
    for(let i=0;i<6;i++)k.box('wood',.03,r*1.95,.035,0,0,0,{rx:i*Math.PI/6,c:0x8a6038});
  }else if(style==='wire'){
    k.torus('plain',r,.035,0,0,0,{ry:HP,c:0x1f1f1f,seg:24}).cyl('metal',.04,.04,.12,0,0,0,{rz:HP,c:0x999999});
    for(let i=0;i<8;i++)k.box('metal',.012,r*1.95,.012,0,0,0,{rx:i*Math.PI/8,c:0xc9cdd0});
  }else{
    k.cyl('plain',r,r,w,0,0,0,{rz:HP,c:0x1d1d1d,seg:20}).cyl('metal',r*.58,r*.58,w+.02,0,0,0,{rz:HP,c:style==='old'?0xd8c9a0:0xb8bec2,seg:14});
    for(let i=0;i<5;i++)k.box('plain',w+.03,r*.9,.05,0,0,0,{rx:i*Math.PI/5,c:0x55595c});
  }
  return k.build();
}
/** 騎乘或坐姿人物 */
function rider(k,x,y,z,shirt,o={}){
  const skin=0xdca97c,pants=o.pants||0x2d3440;
  k.lathe('cloth',[[0,0],[.17,0],[.2,.3],[.17,.5],[.06,.56],[0,.57]],x,y,z,{c:shirt,rx:o.lean??.1});
  k.sph('plain',.115,x,y+.72,z+.06,{c:skin,s:[1,1.15,1]});
  if(o.helmet)k.sph('plain',.15,x,y+.76,z+.04,{c:o.helmet,s:[1,.95,1.1]});
  else if(o.hat)k.geo('cloth',new THREE.ConeGeometry(.28,.17,14),x,y+.86,z+.06,{c:0xd8bd80});
  else k.sph('plain',.122,x,y+.76,z+.03,{c:0x1f1a17,s:[1,.9,1]});
  for(const s of [-1,1]){
    k.cyl('cloth',.055,.05,.55,x+s*.2,y+.28,z+.26,{rx:1.15,c:shirt,seg:7}).sph('plain',.05,x+s*.2,y+.18,z+.52,{c:skin,seg:6});
    k.cyl('cloth',.075,.065,.48,x+s*.1,y+.02,z+.24,{rx:1.45,c:pants,seg:7}).cyl('cloth',.06,.05,.5,x+s*.1,y-.22,z+.44,{rx:-.15,c:pants,seg:7}).box('plain',.09,.07,.22,x+s*.1,y-.48,z+.5,{c:0x241d18});
  }
}
const BUILD={
  ox(k,w){
    k.box('wood',1.5,.12,2.6,0,.95,-1.3,{c:0x8a6038});
    for(const s of [-1,1])k.box('wood',.07,.4,2.6,s*.72,1.2,-1.3,{c:0x7a5430}).box('wood',.08,.08,3.6,s*.5,.9,.9,{c:0x6b4a2c});
    for(let i=0;i<4;i++)k.sph('cloth',.38,(i%2-.5)*.7,1.28,-2+Math.floor(i/2)*.8,{c:0xcbb183,s:[1,.7,1.1]});
    k.sph('plain',.55,0,1.15,1.7,{c:0x5c5048,s:[.8,.85,1.55]}).sph('plain',.3,0,1.35,2.75,{c:0x5c5048,s:[.8,.9,1.2]}).sph('plain',.18,0,1.22,3.08,{c:0x7a6c60});
    for(const s of [-1,1]){k.cyl('plain',.02,.05,.5,s*.36,1.62,2.65,{rz:-s*1,c:0x2a2522,seg:6});for(const z of [1.15,2.25])k.cyl('plain',.1,.07,.75,s*.25,.38,z,{c:0x4c423b,seg:8});}
    rider(k,0,1.25,-.1,0x4a5d7e,{hat:1});w.push([-.85,.62,-1.4,.62,'spoke'],[.85,.62,-1.4,.62,'spoke']);
  },
  rickshaw(k,w){
    k.box('plain',.95,.5,.75,0,.95,-.35,{c:0x7a1f2c}).box('plain',.95,.6,.14,0,1.35,-.75,{c:0x7a1f2c,rx:-.2}).geo('cloth',new THREE.SphereGeometry(.72,14,8,0,Math.PI*2,0,Math.PI*.42),0,1.35,-.5,{c:0x23262c,s:[.85,1,.9]});
    for(const s of [-1,1])k.cyl('wood',.03,.03,2.2,s*.42,.85,.9,{rx:HP+.06,c:0x2c1f16,seg:6}).cyl('gold',.03,.03,.5,s*.5,1.2,-.1,{c:0xc99a3c,seg:6});
    k.cyl('wood',.025,.025,.86,0,.9,1.95,{rz:HP,c:0x2c1f16,seg:6});rider(k,0,1.2,-.5,0xd8cfc0,{lean:-.12});w.push([-.62,.55,-.35,.55,'wire'],[.62,.55,-.35,.55,'wire']);
  },
  car(k,w){
    const c=0x1c2420;
    k.box('plain',1.45,.5,3.4,0,.82,0,{c}).box('plain',1.05,.5,1.2,0,1.05,1.15,{c}).box('plain',1.4,.8,1.8,0,1.42,-.55,{c}).box('glass',1.44,.46,1.6,0,1.48,-.55,{c:0x44545a}).box('plain',1.5,.1,1.95,0,1.86,-.55,{c:0x14181a}).box('gold',.8,.55,.06,0,.98,1.78,{c:0xb9bec0});
    for(const s of [-1,1]){
      k.sph('glassLit',.15,s*.48,1.02,1.8,{c:0xfff0c8}).torus('plain',.46,.09,s*.72,.5,1.15,{ry:HP,arc:Math.PI,c}).torus('plain',.46,.09,s*.72,.5,-1.15,{ry:HP,arc:Math.PI,c}).box('plain',.22,.07,1.5,s*.78,.5,0,{c:0x2c2c2c});
      w.push([s*.7,.4,1.15,.4,'old'],[s*.7,.4,-1.15,.4,'old']);
    }
    k.cyl('plain',.36,.36,.16,0,.95,-1.85,{rx:HP,c:0x1d1d1d,seg:18});
  },
  tricycle(k,w){
    k.box('plain',1.05,.5,.75,0,.82,-.7,{c:0x2f6b4a}).box('plain',1.05,.55,.12,0,1.2,-1.06,{c:0x2f6b4a,rx:-.15}).box('plain',.9,.12,.55,0,1.1,-.66,{c:0x8a2f24}).geo('cloth',new THREE.SphereGeometry(.8,14,8,0,Math.PI*2,0,Math.PI*.42),0,1.4,-.75,{c:0x3a4a56,s:[.85,.95,.9]});
    k.cyl('metal',.03,.03,1.5,0,.72,.35,{rx:1.35,c:0x222222,seg:6}).cyl('metal',.025,.025,.7,0,.85,1,{rx:-.3,c:0x222222,seg:6}).cyl('metal',.02,.02,.6,0,1.18,.9,{rz:HP,c:0xb0b5b8,seg:6}).box('plain',.2,.08,.28,0,1,.3,{c:0x3a2a1e});
    rider(k,0,1.05,.28,0xd9d2c0,{hat:1});rider(k,0,1.15,-.75,0xa85c7a);w.push([-.6,.4,-.7,.4,'wire'],[.6,.4,-.7,.4,'wire'],[0,.4,1.1,.4,'wire']);
  },
  truck(k,w){
    const c=0x4a6b4e;
    k.box('plain',1.8,1,1.3,0,1.3,1.9,{c}).box('plain',1.7,.8,1.1,0,2.05,1.6,{c}).box('glass',1.6,.5,1.14,0,2.1,1.62,{c:0x44545a}).box('plain',1.1,.75,.8,0,1.15,2.8,{c}).box('metal',.9,.5,.06,0,1.15,3.23,{c:0xb0b5b8}).box('wood',2,.14,4,0,1,-1,{c:0x8a6038});
    for(const s of [-1,1]){k.sph('glassLit',.15,s*.68,1.15,3.05,{c:0xfff0c8});for(let i=0;i<3;i++)k.box('wood',.06,.18,4,s,1.2+i*.26,-1,{c:0x9a6b3c});w.push([s*.82,.46,2.3,.46,'old'],[s*.82,.46,-1.9,.46,'old']);}
    for(let i=0;i<14;i++)k.cyl('cloth',.17,.17,1.8,(i%5-2)*.36,1.28+Math.floor(i/5)*.32,-1.2+(i%2)*.2,{rx:HP,c:[0xe0665a,0xf2c14e,0x4a90a4,0xe88ca0,0x7ab648][i%5]});
  },
  bus(k,w){
    k.box('plain',2.1,1.05,6.6,0,1.15,0,{c:0x2c5f8a}).box('plain',2.1,1.1,6.6,0,2.1,0,{c:0xf0e6cc}).box('glass',2.14,.65,5.9,0,2.1,.1,{c:0x44545a}).box('plain',2,.2,6.4,0,2.72,0,{c:0xf0e6cc}).box('glass',1.8,.7,.1,0,2.1,3.3,{c:0x44545a}).box('metal',1.5,.4,.08,0,1,3.34,{c:0xc3c8ca});
    for(const s of [-1,1]){k.sph('glassLit',.15,s*.8,1.15,3.32,{c:0xfff0c8});for(let i=0;i<7;i++)k.box('plain',.06,.7,.1,s*1.07,2.1,-2.6+i*.85,{c:0xf0e6cc});w.push([s*.95,.48,2.1,.48],[s*.95,.48,-2,.48]);}
  },
  scooter(k,w,c=0xc8402e){
    k.box('plain',.32,.3,.95,0,.62,-.3,{c}).sph('plain',.24,0,.66,-.6,{c,s:[.8,.9,1.5]}).box('plain',.34,.08,.6,0,.36,.18,{c:0x2c2c2c}).box('plain',.38,.6,.1,0,.68,.55,{c,rx:-.25}).box('plain',.3,.1,.7,0,.82,-.4,{c:0x1c1c1c}).cyl('metal',.02,.02,.62,0,1.08,.46,{rz:HP,c:0x222222,seg:6}).sph('glassLit',.09,0,1,.6,{c:0xfff6dc}).box('glow',.16,.07,.04,0,.75,-1,{c:0xd8261a});
    rider(k,0,.9,-.3,0x35586c,{helmet:0xf2f2ee});k.box('plain',.4,.36,.36,0,1.02,-.9,{c:0x3a6b57});w.push([0,.26,.75,.26],[0,.26,-.72,.26]);
  },
  taxi(k,w){
    const c=0xf0b41e;
    k.box('plain',1.72,.55,4.1,0,.66,0,{c}).box('plain',1.6,.5,2.1,0,1.15,-.2,{c}).box('glass',1.64,.42,1.9,0,1.16,-.2,{c:0x2c3a42}).box('glass',1.45,.42,2.16,0,1.16,-.2,{c:0x2c3a42}).box('plain',1.5,.06,1.8,0,1.43,-.2,{c}).box('neon',.5,.16,.2,0,1.54,-.1,{c:0xfff3c0}).box('metal',1.1,.18,.05,0,.62,2.06,{c:0x2a2a2a});
    for(const s of [-1,1]){k.box('glassLit',.36,.14,.06,s*.64,.76,2.05,{c:0xffffff}).box('glow',.34,.14,.05,s*.64,.78,-2.06,{c:0xd8261a});w.push([s*.78,.33,1.3,.33],[s*.78,.33,-1.3,.33]);}
  },
  van(k,w){
    const c=0xf3f4f0;
    k.box('plain',1.7,1.35,2.9,0,1.15,-.7,{c}).box('plain',1.66,.75,1.3,0,.85,1.3,{c}).box('glass',1.6,.65,.9,0,1.5,1,{c:0x2c3a42,rx:-.12}).box('plain',1.72,.2,4,0,.62,0,{c:0x2f7f7a});
    for(const s of [-1,1]){k.box('plain',.02,.6,1.4,s*.87,1.3,-.8,{c:0xd8553d}).box('glassLit',.3,.12,.06,s*.6,.9,1.96,{c:0xffffff});w.push([s*.76,.33,1.2,.33],[s*.76,.33,-1.4,.33]);}
  },
  bike(k,w,c=0xe8873a){
    for(const [l,y,z,rx] of [[.75,.62,.16,1.15],[.6,.6,-.2,-.35],[.62,.88,.05,1.57],[.55,.42,-.28,1.57],[.6,.62,.45,-.3]])k.cyl('metal',.02,.02,l,0,y,z,{rx,c,seg:6});
    k.cyl('metal',.015,.015,.5,0,1.02,.42,{rz:HP,c:0x222222,seg:6}).box('plain',.14,.06,.24,0,.95,-.32,{c:0x1c1c1c}).box('metal',.3,.22,.24,0,.92,.68,{c:0x8a9296});
    rider(k,0,1,-.3,0x2f7f7a,{helmet:c,lean:.35});w.push([0,.34,.58,.34,'wire'],[0,.34,-.55,.34,'wire']);
  },
  cart(k,w){
    k.box('wood',1.1,.1,1.9,0,.72,0,{c:0x8a6038});
    for(const s of [-1,1]){k.cyl('wood',.035,.035,1.5,s*.45,.78,-1.5,{rx:HP-.1,c:0x6b4a2c,seg:6});w.push([s*.6,.45,0,.45,'spoke']);}
    for(let i=0;i<5;i++)k.sph('cloth',.33,(i%2-.5)*.5,.98+(i>3?.38:0),-.6+(i%4)*.4,{c:0xcbb183,s:[1,.65,1.1]});
  }
};
/** axis 'z' 沿迪化街方向、'x' 沿民生西路 */
function add(kind,inY,outY,lane,speed,s0,o={}){
  const k=new Kit(),w=[];BUILD[kind](k,w,o.c);const g=k.build();
  const wheels=w.map(([x,y,z,r,st])=>{const m=wheelKit(r,.18,st);m.position.set(x,y,z);g.add(m);return {m,r};});
  const root=new THREE.Group();root.add(g);reg(root,inY,outY);
  const v={g:root,inner:g,kind,lane,base:speed,v:speed,s:s0,axis:o.axis||'z',min:o.min??-46,max:o.max??46,wheels,info:INFO[kind],stop:0};
  root.userData.vehicle=v;vehicles.push(v);return v;
}
export function buildVehicles(){
  add('ox',1800,1912,-1.2,.9,-20);add('ox',1800,1900,-18.2,-.85,10);add('cart',1860,1968,-18.8,1.1,-30);
  add('rickshaw',1896,1946,-1.1,1.9,-18);add('rickshaw',1902,1946,1.2,-1.7,14);add('rickshaw',1905,1944,12,1.8,-5,{axis:'x',min:-12,max:60});
  add('car',1922,1952,1.3,-3,28);add('car',1926,1950,27.4,-3.6,-8);
  add('tricycle',1946,1970,-1.2,2.1,-8);add('tricycle',1948,1970,1.2,-1.9,20);
  add('truck',1950,2004,-1.2,2.8,32);add('bus',1955,1992,27.6,-4.4,20);add('bus',1958,1990,25.3,4.2,-30);
  add('scooter',1968,9999,1.25,-5.2,6,{c:0x3f6b8a});add('scooter',1982,9999,-1.2,5.4,-28);add('scooter',1990,9999,14.6,-6.4,30,{axis:'x',min:-34,max:60,c:0xe0a63a});
  add('taxi',1990,9999,27.6,-5.2,10);add('taxi',1991,9999,11.8,5.4,-6,{axis:'x',min:-34,max:60});add('van',2008,9999,1.3,-2.2,34);
  add('bike',1998,9999,-29.7,3.4,-24);add('bike',2002,9999,-28.9,-3,18,{c:0x2f7f7a});add('bike',2010,9999,-29.7,3.9,4,{c:0xe0c25a});
}
/** blocked：節慶封街時迪化街上的車輛暫時退場 */
export function animateVehicles(dt,blocked,isHeld){
  let n=0;
  for(const v of vehicles){
    const off=blocked&&v.axis==='z'&&Math.abs(v.lane)<2;v.inner.visible=!off;
    if(!v.g.visible||off)continue;n++;
    let goal=v.base;
    if(v.stop>0){v.stop-=dt;goal=0;}
    for(const u of vehicles)if(u!==v&&u.g.visible&&u.axis===v.axis&&Math.abs(u.lane-v.lane)<.9){
      const d=(u.s-v.s)*Math.sign(v.base);
      if(d>0&&d<6.5)goal=Math.min(Math.abs(goal),Math.max(0,Math.abs(u.v)*(d-4.2)/2.3))*Math.sign(v.base);
    }
    v.v+=(goal-v.v)*Math.min(1,dt*2.2);v.s+=v.v*dt;
    if(v.s>v.max)v.s=v.min;else if(v.s<v.min)v.s=v.max;
    if(v.axis==='z'){v.g.position.set(v.lane,.05,v.s);v.g.rotation.y=v.base>0?0:Math.PI;}
    else{v.g.position.set(v.s,.05,v.lane);v.g.rotation.y=v.base>0?HP:-HP;}
    const a=Math.abs(v.v)*dt;for(const w of v.wheels)w.m.rotation.x+=a/w.r;
    if(!S.reduced)v.inner.position.y=Math.abs(v.v)>.3?Math.sin(S.elapsed*17+v.s)*.008:0;
  }
  S.vehiclesShown=n;
}
