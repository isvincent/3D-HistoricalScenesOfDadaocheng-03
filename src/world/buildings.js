/* 街屋建築：閩南、洋樓、巴洛克、現代主義、十連棟、公寓、城隍廟、永樂市場…
   尺度約 1 單位 = 1 公尺；建築正面朝 +Z，放置時再旋轉面向街道 */
import * as THREE from 'three';
import {Kit,rectHole,archHole,rectShape,archRing,archShape,tileRoof,gable} from '../core/kit.js';
import {rng,pick} from '../core/util.js';

const C={cream:[0xefe2c6,0xe6d3b0,0xf0e7d6,0xe3cfae,0xd9c9ae],brick:[0xa8503a,0x9c4632,0xb05c44],wash:[0xd8d3c6,0xcac6ba,0xc4c8c0],
  wood:0x7a4e2e,dark:0x4a2f1c,white:0xf6f0e2,green:0x3f6b57,teal:0x44706e,roof:0xc4714f,glass:0x34464e,
  mtile:[0x9aa88c,0xb79a78,0xa8b4b0,0xc9b48e]};
const GH=3.5,ARC=2.4; /* 騎樓淨高、騎樓進深 */

/* ---------- 構件 ---------- */
function windowUnit(k,x,y,w,h,type,o={}){
  const z=o.z||0,frame=o.frame??C.white,lit=o.lit;
  if(type==='arch'){
    k.geo(lit?'glassLit':'glass',new THREE.ShapeGeometry(archShape(0,0,w,h)),x,y,z-.2,{c:C.glass});
    k.ext('plaster',archRing(w,h,.14),.14,x,y,z,{c:o.trim??C.white});
    k.box('wood',.06,h-.1,.07,x,y+h/2,z-.14,{c:frame}).box('wood',w,.06,.07,x,y+h*.36,z-.14,{c:frame}).box('wood',w,.06,.07,x,y+h-w/2,z-.14,{c:frame});
    k.box('plaster',w+.46,.12,.26,x,y-.06,z+.08,{c:o.trim??C.white});
    k.box('plaster',.2,.32,.2,x,y+h+.12,z+.08,{c:o.trim??C.white});
  }else if(type==='lattice'){
    k.box('glassLit',w,h,.04,x,y+h/2,z-.18,{c:0x3a2a18});
    for(let i=0;i<=6;i++)k.box('wood',.055,h,.07,x-w/2+w*i/6,y+h/2,z-.1,{c:C.dark});
    k.box('wood',w+.16,.11,.16,x,y,z,{c:C.wood}).box('wood',w+.16,.11,.16,x,y+h,z,{c:C.wood});
    k.box('wood',.1,h,.16,x-w/2,y+h/2,z,{c:C.wood}).box('wood',.1,h,.16,x+w/2,y+h/2,z,{c:C.wood});
  }else{
    k.box(lit?'glassLit':'glass',w,h,.04,x,y+h/2,z-.2,{c:C.glass});
    const n=o.div||2;for(let i=0;i<=n;i++)k.box('wood',.07,h,.09,x-w/2+w*i/n,y+h/2,z-.13,{c:frame});
    k.box('wood',w,.07,.09,x,y+.03,z-.13,{c:frame}).box('wood',w,.07,.09,x,y+h-.03,z-.13,{c:frame}).box('wood',w,.05,.08,x,y+h*.66,z-.13,{c:frame});
    k.box('plaster',w+.3,.11,.24,x,y-.05,z+.07,{c:o.trim??C.white});
    if(o.hood)k.box('plaster',w+.4,.12,.5,x,y+h+.12,z+.18,{c:o.trim??C.white});
  }
}
/** 騎樓店面：內縮店牆、木門板、半開的店內與陳列 */
function shopFront(k,w,d,seed,o={}){
  const z=d/2-ARC,r=rng(seed+3),wall=o.wall??C.cream[0];
  k.box('stone',w,.12,ARC,0,.06,d/2-ARC/2,{c:0xc9bda6});
  k.box('wood',w-.4,.42,.14,0,GH-.35,z+.06,{c:C.dark});
  const open=seed%3;
  for(let i=0;i<3;i++){
    const x=(i-1)*(w-.8)/3,ww=(w-.8)/3-.12;
    if(i===open||(seed%2&&i===(open+1)%3)){
      k.box('glassLit',ww,GH-.75,.05,x,.12+(GH-.75)/2,z-.06,{c:0x6b4a26});
      for(let s=0;s<4;s++){ /* 陳列架與貨品 */
        const y=.45+s*.62;k.box('wood',ww,.05,.34,x,y,z+.12,{c:C.wood});
        for(let j=0;j<7;j++){const bh=.2+r()*.24,c=pick(o.goods||[0xb8863b,0x7a3b2e,0xd8c9a0,0x4b5f52],Math.floor(r()*8));
          if(r()<.5)k.cyl('plain',.075,.085,bh,x-ww/2+.16+j*(ww-.3)/6,y+.03+bh/2,z+.13,{c,seg:8});else k.box('plain',.17,bh,.18,x-ww/2+.16+j*(ww-.3)/6,y+.03+bh/2,z+.13,{c});}
      }
    }else{
      for(let j=0;j<4;j++)k.box('wood',ww/4-.02,GH-.75,.08,x-ww/2+ww*(j+.5)/4,.12+(GH-.75)/2,z+.02,{c:o.door??C.wood});
      k.box('glassLit',ww*.8,.5,.03,x,GH-1.0,z+.07,{c:0x5a4020});
    }
    k.box('wood',.12,GH-.4,.16,x-ww/2-.06,GH/2-.1,z+.05,{c:C.dark});
  }
  k.box('plaster',.34,GH,.3,-w/2+.17,GH/2,z,{c:wall}).box('plaster',.34,GH,.3,w/2-.17,GH/2,z,{c:wall});
  /* 騎樓吊燈 */
  k.cyl('metal',.015,.015,.5,0,GH-.45,d/2-1.1,{c:0x333333,seg:4}).sph('glassLit',.15,0,GH-.78,d/2-1.1,{c:0xfff0cc,seg:10});
}
/** 街屋後進：狹長的多進式平面與天井斜屋頂 */
function rear(k,w,d,len,seed){
  const h=4+(seed%3)*.5;
  k.box('brick',w,h,len,0,h/2,-d/2-len/2,{c:pick(C.brick,seed)});
  k.geo('roof',tileRoof(w+.2,len/2+.25,1.2),0,h,-d/2-len/2,{c:C.roof});
  for(const s of [-1,1])k.geo('brick',gable(len,1.15,.1),s*(w/2-.05)-.05,h,-d/2-len/2,{ry:Math.PI/2,c:pick(C.brick,seed)});
}
const body=(k,key,w,h,d,c)=>{ /* 騎樓上方挑出的樓層量體 */
  k.box(key,w,GH,d-ARC-.1,0,GH/2,-(ARC+.1)/2,{c});
  k.box(key,w,h-GH,d-.35,0,GH+(h-GH)/2,-.175,{c});
};
function facade(k,key,w,y0,h,d,holes,c,depth=.35){
  const s=rectShape(w,h);holes.forEach(p=>s.holes.push(p));
  k.ext(key,s,depth,0,y0,d/2-depth,{c});
}
function baluster(k,w,x,y,z,c){
  const n=Math.max(3,Math.round(w/.26));
  for(let i=0;i<n;i++)k.lathe('plaster',[[.05,0],[.085,.16],[.045,.34],[.06,.5]],x-w/2+w*(i+.5)/n,y,z,{c,seg:6});
  k.box('plaster',w+.1,.12,.24,x,y+.56,z,{c}).box('plaster',w+.1,.08,.24,x,y-.02,z,{c});
}

/* ---------- 四種立面 ---------- */
export function minnan(k,w,h,d,seed,o={}){
  const bc=pick([0xb98a63,0xa8503a,0xc29c70,0xb06a4a],seed),eave=h;
  body(k,seed%2?'brick':'plaster',w,eave,d,bc);
  const bays=3,holes=[];
  for(let i=0;i<bays;i++)holes.push(rectHole((i-1)*w/3.2,.35,1.15,Math.max(.9,eave-GH-.75)));
  facade(k,seed%2?'brick':'plaster',w,GH,eave-GH,d,holes,bc,.3);
  for(let i=0;i<bays;i++)windowUnit(k,(i-1)*w/3.2,GH+.35,1.15,Math.max(.9,eave-GH-.75),'lattice',{z:d/2});
  shopFront(k,w,d,seed,{wall:bc,goods:o.goods});
  for(const x of [-w/2+.28,w/2-.28]){k.box('stone',.42,.5,.42,x,.25,d/2-.28,{c:0xbdb3a2}).box('wood',.28,GH-.5,.28,x,.5+(GH-.5)/2,d/2-.28,{c:C.wood});}
  k.box('wood',w,.34,.3,0,GH-.1,d/2-.22,{c:C.dark});
  /* 雙坡紅瓦屋頂、瓦當、燕尾脊 */
  const run=d/2+.75,rise=1.75;
  k.geo('roof',tileRoof(w+.3,run,rise),0,eave,0,{c:pick([0xc4714f,0xb5623f,0xcd7d58],seed)});
  for(const s of [-1,1]){
    const g=gable(d,rise*.93,.18);
    k.geo('brick',g,s*(w/2-.09)-.09,eave-.02,0,{ry:Math.PI/2,c:bc});
    k.box('plaster',.2,.16,d+1,s*(w/2+.02),eave+.02,0,{c:bc,rz:0});
  }
  for(let x=-w/2;x<=w/2;x+=.3)k.cyl('plain',.075,.075,.06,x,eave+.03,run,{c:0x8a3a28,rx:Math.PI/2,seg:8});
  k.box('plaster',w+.2,.24,.3,0,eave+rise+.1,0,{c:0xd9c9ae}).box('plain',w-1.2,.1,.2,0,eave+rise+.27,0,{c:0x9c3c2c});
  for(const s of [-1,1])k.box('plaster',1.1,.14,.22,s*(w/2+.1),eave+rise+.32,0,{c:0xd9c9ae,rz:s*.34});
  if(o.rear)rear(k,w,d,o.rear,seed);
}
export function western(k,w,h,d,seed,o={}){
  const bc=pick(C.brick,seed),n=o.n||3,fh=(h-GH)/(o.floors||1),trim=C.white;
  body(k,'brick',w,h,d-1.8,bc); /* 迴廊內牆退縮 */
  const aw=(w-.5)/n-.42;
  /* 一樓拱廊 */
  const s=rectShape(w,GH);for(let i=0;i<n;i++)s.holes.push(archHole(-w/2+.25+(w-.5)*(i+.5)/n,0.001,aw,GH-.35));
  k.ext('brick',s,.42,0,0,d/2-.42,{c:bc});
  for(let i=0;i<n;i++)k.ext('plaster',archRing(aw,GH-.35,.13),.1,-w/2+.25+(w-.5)*(i+.5)/n,0,d/2-.02,{c:trim});
  shopFrontFlat(k,w,d,seed,o);
  for(let f=0;f<(o.floors||1);f++){
    const y=GH+f*fh,hh=fh-.3;
    k.box('plaster',w+.24,.26,1.7,0,y,d/2-.75,{c:trim});
    const s2=rectShape(w,fh-.12);for(let i=0;i<n;i++)s2.holes.push(archHole(-w/2+.25+(w-.5)*(i+.5)/n,0.001,aw,hh-.35));
    k.ext('brick',s2,.36,0,y+.12,d/2-.38,{c:bc});
    for(let i=0;i<n;i++){
      const x=-w/2+.25+(w-.5)*(i+.5)/n;
      k.ext('plaster',archRing(aw,hh-.35,.12),.1,x,y+.12,d/2-.04,{c:trim});
      baluster(k,aw,x,y+.2,d/2-.2,trim);
      windowUnit(k,x,y+.3,aw*.62,hh-1,'arch',{z:d/2-1,lit:(seed+i+f)%3===0,frame:C.green});
    }
    for(let i=0;i<=n;i++)k.box('plaster',.2,fh-.2,.12,-w/2+.25+(w-.5)*i/n,y+fh/2,d/2+.02,{c:trim});
  }
  k.box('plaster',w+.5,.3,d+.5,0,h+.1,-.05,{c:trim}).box('plaster',w+.3,.16,d+.25,0,h-.12,-.05,{c:trim});
  /* 女兒牆欄杆 */
  for(let i=0;i<n;i++)baluster(k,(w-.8)/n-.3,-w/2+.4+(w-.8)*(i+.5)/n,h+.3,d/2-.1,trim);
  for(let i=0;i<=n;i++){const x=-w/2+.3+(w-.6)*i/n;k.box('plaster',.34,.86,.34,x,h+.66,d/2-.1,{c:trim});k.sph('plaster',.17,x,h+1.22,d/2-.1,{c:trim});}
  k.geo('roof',tileRoof(w-.2,d/2-.5,1.5),0,h+.2,-.6,{c:0xb56446});
  for(const s of [-1,1])k.geo('brick',gable(d-1,1.4,.14),s*(w/2-.17)-.07,h+.2,-.6,{ry:Math.PI/2,c:bc});
  if(o.rear)rear(k,w,d,o.rear,seed);
}
function shopFrontFlat(k,w,d,seed,o){k.push(0,0,-.0);shopFront(k,w-.1,d-.3,seed,{...o,wall:pick(C.brick,seed),door:C.green});k.pop();}

export function baroque(k,w,h,d,seed,o={}){
  const c=pick(C.cream,seed),trim=seed%4===2?0xfaf4e6:0xfbf6ea,red=seed%3===1,wallKey=red?'brick':'plaster',wc=red?pick(C.brick,seed):c;
  const floors=h>10.5?2:1+(h>8?1:0),fh=(h-GH)/floors;
  body(k,wallKey,w,h,d,wc);
  /* 騎樓柱與拱 */
  const arch=seed%2===0,s=rectShape(w,GH);
  s.holes.push(arch?archHole(0,.001,w-1.2,GH-.25):rectHole(0,.001,w-1.1,GH-.55));
  if(arch){s.holes.length=0;s.holes.push(ellHole(0,w-1.2,2.1,GH-.3));}
  k.ext('plaster',s,.5,0,0,d/2-.5,{c:wc===c?c:trim});
  for(const x of [-w/2+.3,w/2-.3]){k.box('stone',.68,.6,.62,x,.3,d/2-.22,{c:0xb9b2a4}).box('plaster',.66,.16,.64,x,GH-.9,d/2-.22,{c:trim});}
  shopFront(k,w,d,seed,{wall:c,goods:o.goods,door:pick([C.wood,C.green,C.teal],seed)});
  const n=3,ww=1.15;
  for(let f=0;f<floors;f++){
    const y=GH+f*fh,wh=fh-1.45,type=(f===floors-1)===(seed%2===0)?'arch':'rect',holes=[];
    for(let i=0;i<n;i++)holes.push(type==='arch'?archHole((i-1)*w/3.25,.85,ww,wh):rectHole((i-1)*w/3.25,.85,ww,wh));
    facade(k,wallKey,w,y,fh,d,holes,wc);
    for(let i=0;i<n;i++)windowUnit(k,(i-1)*w/3.25,y+.85,ww,wh,type,{z:d/2,lit:(seed*3+i+f*2)%4===0,trim,hood:type==='rect',frame:pick([C.green,0x6b4a35,C.white],seed)});
    k.box('plaster',w+.3,.22,.5,0,y+.04,d/2-.02,{c:trim}).box('plaster',w+.16,.12,.36,0,y-.14,d/2-.02,{c:trim});
    if(f===0&&seed%3===0){k.box('plaster',w*.62,.16,.95,0,y+.4,d/2+.42,{c:trim});baluster(k,w*.6,0,y+.5,d/2+.78,trim);for(const sx of [-1,1])k.box('plaster',.2,.5,.7,sx*w*.26,y+.12,d/2+.28,{c:trim,rx:.3});}
    else for(let i=0;i<n;i++){k.box('plaster',ww+.1,.34,.08,(i-1)*w/3.25,y+.44,d/2+.03,{c:trim});k.sph('plaster',.12,(i-1)*w/3.25,y+.44,d/2+.07,{c:c,s:[1.8,1,.5]});}
    /* 壁柱 */
    for(const x of [-w/2+.28,-w/6.4,w/6.4,w/2-.28]){
      k.box('plaster',.36,fh-.2,.16,x,y+fh/2,d/2+.06,{c:trim});
      k.box('plaster',.5,.14,.26,x,y+fh-.24,d/2+.08,{c:trim}).box('plaster',.46,.2,.22,x,y+.24,d/2+.08,{c:trim});
      for(const g of [-.08,.08])k.box('plaster',.035,fh-1.1,.04,x+g,y+fh/2,d/2+.15,{c});
    }
  }
  /* 簷口齒飾 */
  k.box('plaster',w+.5,.26,.8,0,h+.06,d/2-.12,{c:trim}).box('plaster',w+.3,.16,.6,0,h-.14,d/2-.08,{c:trim});
  for(let x=-w/2+.16;x<w/2;x+=.34)k.box('plaster',.14,.15,.18,x,h-.27,d/2+.2,{c:trim});
  k.box('plain',w-.2,.1,d-.7,0,h+.05,-.3,{c:0x9b9284});
  parapet(k,w,h+.2,d,seed,c,trim);
  for(const s2 of [-1,1])k.box('plaster',.2,.8,d-.6,s2*(w/2-.1),h+.4,-.3,{c});
  if(seed%2)k.cyl('metal',.7,.7,1.3,w*.2,h+.9,-d*.22,{c:0xa9b0b2,seg:16}).cyl('metal',.05,.05,.5,w*.2-.5,h+.25,-d*.22,{c:0x777777,seg:5});
  if(o.rear)rear(k,w,d,o.rear,seed);
}
function ellHole(x,w,ys,top){const p=new THREE.Path(),r=w/2;p.moveTo(x-r,0.001);p.lineTo(x+r,.001);p.lineTo(x+r,ys);p.absellipse(x,ys,r,top-ys,0,Math.PI,false);p.lineTo(x-r,.001);return p;}
/** 巴洛克山牆：曲線輪廓、勳章、瓶飾 */
function parapet(k,w,y,d,seed,c,trim){
  const s=new THREE.Shape(),a=w/2,v=seed%3,H=[2.3,1.9,2.6][v];
  s.moveTo(-a,0);s.lineTo(a,0);s.lineTo(a,.75);
  if(v===0){s.lineTo(a*.58,.75);s.bezierCurveTo(a*.5,.8,a*.52,1.5,a*.34,1.6);s.bezierCurveTo(a*.26,H+.3,-a*.26,H+.3,-a*.34,1.6);s.bezierCurveTo(-a*.52,1.5,-a*.5,.8,-a*.58,.75);}
  else if(v===1){s.lineTo(a*.5,.75);s.lineTo(a*.5,1.15);s.lineTo(0,H+.25);s.lineTo(-a*.5,1.15);s.lineTo(-a*.5,.75);}
  else{s.lineTo(a*.66,.75);s.bezierCurveTo(a*.6,1.3,a*.42,1.1,a*.36,1.5);s.lineTo(a*.36,1.8);s.absellipse(0,1.8,a*.36,H-1.8,0,Math.PI,false);s.lineTo(-a*.36,1.5);s.bezierCurveTo(-a*.42,1.1,-a*.6,1.3,-a*.66,.75);}
  s.lineTo(-a,.75);s.closePath();
  k.ext('plaster',s,.34,0,y,d/2-.36,{c,bevel:.05,curve:14});
  k.box('plaster',w+.15,.13,.5,0,y+.78,d/2-.2,{c:trim});
  k.cyl('plaster',.46,.46,.16,0,y+1.35,d/2+.06,{c:trim,rx:Math.PI/2,seg:22}).cyl('plain',.34,.34,.2,0,y+1.35,d/2+.07,{c:pick([0x9c3c2c,0x35586c,0x3f6b57],seed),rx:Math.PI/2,seg:22});
  k.torus('plaster',.46,.06,0,y+1.35,d/2+.14,{c:trim,seg:22});
  for(const sx of [-1,1]){ /* 花草浮雕與瓶飾 */
    for(let i=0;i<4;i++)k.sph('plaster',.13-.018*i,sx*(.62+i*.22),y+1.28-i*.1,d/2+.03,{c:trim,s:[1.3,.8,.5],seg:8,seg2:6});
    for(const x of [a-.24,a*.55])k.lathe('plaster',[[0,0],[.15,0],[.1,.12],[.2,.3],[.16,.46],[.06,.52],[.09,.6],[0,.72]],sx*x,y+(x<a*.6?.8:.84),d/2-.2,{c:trim,seg:10});
  }
  k.lathe('plaster',[[0,0],[.2,0],[.12,.14],[.25,.36],[.18,.56],[.06,.62],[0,.85]],0,y+H+(v===1?.18:0),d/2-.2,{c:trim,seg:12});
}
export function modern(k,w,h,d,seed,o={}){
  const c=pick(C.mtile,seed),trim=0xe9e6dc,floors=h>9?2:1,fh=(h-GH)/floors;
  body(k,'tile',w,h,d,c);
  k.box('tile',w,.6,.45,0,GH-.3,d/2-.22,{c});
  for(const x of [-w/2+.32,w/2-.32])k.cyl('tile',.3,.3,GH-.6,x,(GH-.6)/2,d/2-.34,{c:trim,seg:18});
  shopFront(k,w,d,seed,{wall:trim,goods:o.goods,door:C.teal});
  for(let f=0;f<floors;f++){
    const y=GH+f*fh,wh=fh-1.6,ww=w-1.5;
    facade(k,'tile',w,y,fh,d,[rectHole(0,.95,ww,wh)],c);
    windowUnit(k,0,y+.95,ww,wh,'rect',{z:d/2,div:7,frame:0x51636a,trim,lit:(seed+f)%2===0});
    k.box('plaster',w+.1,.14,.75,0,y+.95+wh+.14,d/2+.22,{c:trim});
    for(let i=0;i<3;i++)k.box('plaster',w,.06,.08,0,y+.28+i*.2,d/2+.03,{c:trim});
  }
  k.box('tile',w,1.1,.34,0,h+.55,d/2-.17,{c}).box('plaster',w+.2,.14,.5,0,h+1.12,d/2-.17,{c:trim});
  k.box('tile',1.1,h-GH+2.2,.5,w*.28,GH+(h-GH+2.2)/2,d/2+.06,{c:trim});
  for(let i=0;i<3;i++)k.box('plain',.07,h-GH+1.6,.06,w*.28-.28+i*.28,GH+(h-GH+1.6)/2+.2,d/2+.34,{c:0x8fa39c});
  k.cyl('metal',.035,.05,3,w*.28,h+3.4,d/2,{c:0x999999,seg:6});
  k.box('plain',w-.2,.1,d-.5,0,h+.05,-.2,{c:0x97948c});
  for(const s of [-1,1])k.box('tile',.18,1,d-.4,s*(w/2-.09),h+.5,-.2,{c});
  if(o.rear)rear(k,w,d,o.rear,seed);
}
/** 紅磚拱圈連棟（十連棟） */
export function brickRow(k,units,uw,h,d){
  const bc=0xa54b36,trim=0xeadfca;
  for(let u=0;u<units;u++){
    k.push((u-(units-1)/2)*uw,0,0);
    k.box('brick',uw,GH,d-ARC,0,GH/2,-ARC/2,{c:bc}).box('brick',uw,h-GH,d-.35,0,GH+(h-GH)/2,-.17,{c:bc});
    const s=rectShape(uw,GH);s.holes.push(archHole(0,.001,uw-1.1,GH-.3));k.ext('brick',s,.45,0,0,d/2-.45,{c:bc});
    k.ext('brick',archRing(uw-1.1,GH-.3,.22),.1,0,0,d/2-.02,{c:0xb9614a});
    shopFront(k,uw,d,u+2,{wall:bc,door:C.wood});
    const fh=h-GH,ww=.82;
    facade(k,'brick',uw,GH,fh,d,[-1,0,1].map(i=>archHole(i*uw*.28,.9,ww,fh-1.7)),bc);
    for(const i of [-1,0,1])windowUnit(k,i*uw*.28,GH+.9,ww,fh-1.7,'arch',{z:d/2,trim,lit:(u+i)%3===0,frame:C.green});
    k.box('plaster',uw,.16,.16,0,GH+.5,d/2+.04,{c:trim}).box('plaster',uw,.12,.12,0,h-.5,d/2+.04,{c:trim});
    for(const x of [-uw/2+.16])k.box('brick',.36,h+1,.2,x,(h+1)/2,d/2+.06,{c:0x93402d});
    const p=new THREE.Shape();p.moveTo(-uw/2,0);p.lineTo(uw/2,0);p.lineTo(uw/2,.7);p.lineTo(uw*.2,.7);p.absarc(0,.7,uw*.2,0,Math.PI,false);p.lineTo(-uw/2,.7);p.closePath();
    k.ext('brick',p,.3,0,h,d/2-.32,{c:bc});k.box('plaster',uw+.04,.12,.42,0,h+.72,d/2-.17,{c:trim});k.torus('plaster',.3,.07,0,h+.9,d/2+.02,{c:trim});
    k.pop();
  }
  k.geo('roof',tileRoof(units*uw+.2,d/2+.1,1.3),0,h,-.2,{c:C.roof});
  for(const s of [-1,1])k.geo('brick',gable(d-.3,1.2,.14),s*(units*uw/2-.07)-.07,h,-.2,{ry:Math.PI/2,c:bc});
  k.box('brick',.36,h+1,.2,units*uw/2-.16,(h+1)/2,d/2+.06,{c:0x93402d});
}
/** 1970 年代後的公寓：陽台、鐵窗、冷氣、水塔 */
export function apartment(k,w,h,d,seed){
  const c=pick([0xd9d4c6,0xc9c3b4,0xd3c2a8,0xb9c0bd],seed),n=Math.round((h-GH)/3.1),fh=(h-GH)/n,r=rng(seed+9);
  body(k,seed%2?'tile':'plaster',w,h,d,c);
  k.box('plaster',w,.5,.5,0,GH-.25,d/2-.25,{c});for(const x of [-w/2+.3,w/2-.3])k.box('tile',.5,GH,.5,x,GH/2,d/2-.28,{c});
  shopFront(k,w,d,seed,{wall:c,door:0x9aa4a8});
  for(let f=0;f<n;f++){
    const y=GH+f*fh;
    facade(k,seed%2?'tile':'plaster',w,y,fh,d,[rectHole(-w*.24,.9,w*.36,fh-1.35),rectHole(w*.24,.9,w*.36,fh-1.35)],c);
    for(const s of [-1,1]){
      windowUnit(k,s*w*.24,y+.9,w*.36,fh-1.35,'rect',{z:d/2,div:3,frame:0xb9c2c6,trim:0xe2ded2,lit:r()<.4});
      if(r()<.55){ /* 鐵窗 */
        const gw=w*.4,gh=fh-1.1,x=s*w*.24,cc=pick([0xe8e8e2,0x7e9aa0,0x8a8f92],f+seed);
        for(let i=0;i<=8;i++)k.box('metal',.035,gh,.035,x-gw/2+gw*i/8,y+.75+gh/2,d/2+.5,{c:cc});
        for(const yy of [0,.5,1])k.box('metal',gw,.04,.04,x,y+.75+gh*yy,d/2+.5,{c:cc});
        k.box('metal',gw,.03,.55,x,y+.76,d/2+.26,{c:cc}).box('metal',gw+.1,.04,.7,x,y+.78+gh,d/2+.3,{c:cc});
        if(r()<.6)for(let i=0;i<3;i++)k.sph('leaf',.16,x-gw/3+i*gw/3,y+.95,d/2+.32,{c:0x5b8246,seg:7,seg2:5});
      }else{k.box('plain',.85,.6,.5,s*w*.1,y+.5,d/2+.22,{c:0xe4e4de});k.cyl('plain',.2,.2,.02,s*w*.1-.12,y+.5,d/2+.48,{c:0x55595c,rx:Math.PI/2,seg:14});}
    }
    k.box('plaster',w+.06,.14,.12,0,y+.02,d/2+.03,{c:0xeae5d8});
  }
  k.box('plain',w-.1,.1,d-.4,0,h+.05,-.2,{c:0x8e8b84});for(const s of [-1,1])k.box('plaster',.16,1,d-.3,s*(w/2-.08),h+.5,-.15,{c});k.box('plaster',w,1,.18,0,h+.5,d/2-.1,{c});
  k.cyl('metal',.75,.75,1.7,-w*.2,h+1.7,-d*.2,{c:0xc3cacc,seg:18}).sph('metal',.75,-w*.2,h+2.55,-d*.2,{c:0xc3cacc,s:[1,.3,1],seg:16});
  for(const a of [0,1,2,3])k.box('metal',.07,.9,.07,-w*.2+(a%2?.5:-.5),h+.5,-d*.2+(a>1?.5:-.5),{c:0x777777});
  k.box('plain',w*.45,2.1,d*.4,w*.2,h+1.05,-d*.2,{c:0xb9c9c2}).box('metal',w*.5,.07,d*.48,w*.2,h+2.2,-d*.2,{c:0x7c9a8c});
}

/* ---------- 地標 ---------- */
/** 霞海城隍廟：單開間街屋尺度、剪黏屋脊、龍柱與燈籠 */
export function temple(k){
  const w=7.2,d=9.4,red=0xb23a26,roofC=0xb4552f;
  k.box('stone',w+.4,.36,d+1.6,0,.18,.4,{c:0xcfc6b4}).box('stone',3,.18,.6,0,.09,d/2+1.4,{c:0xcfc6b4});
  k.box('brick',w,4.6,d-3,0,2.6,-1.5,{c:0xa5452f});
  for(const s of [-1,1])k.box('brick',.45,4.4,3,s*(w/2-.22),2.5,d/2-1.5,{c:0xa5452f});
  /* 三門與門神 */
  const z=d/2-2.9;
  k.box('wood',w-.9,4.3,.16,0,2.5,z,{c:0x7a1f14}).box('glassLit',1.5,2.7,.1,0,1.75,z+.1,{c:0x9c5a20});
  for(const x of [-2.25,2.25]){k.box('plain',1.45,2.8,.1,x,1.8,z+.12,{c:0x9c2416});k.box('gold',.06,2.6,.06,x,1.8,z+.18,{c:0xd8a53a});for(const y of [1,1.7,2.4])for(const dx of [-.4,.4])k.sph('gold',.06,x+dx,y,z+.18,{c:0xe0b04a,seg:8,seg2:6});}
  for(const x of [-1,1]){k.box('plain',.5,2.7,.08,x*.98,1.75,z+.16,{c:x<0?0x2c5a6b:0x3f6b3c});k.sph('plain',.17,x*.98,2.55,z+.2,{c:0xe6bb90,s:[1,1.2,.6]});k.box('gold',.4,.5,.06,x*.98,1.75,z+.21,{c:0xd8a53a});}
  k.box('gold',w-1,.5,.14,0,3.75,z+.14,{c:0xc08a2c});for(let x=-2.7;x<=2.7;x+=.45)k.box('plain',.3,.32,.06,x,3.75,z+.22,{c:pick([0x2f6f62,0x9c2416,0x2c4f7a],Math.round(x*3+20))});
  /* 蟠龍石柱 */
  for(const x of [-1.7,1.7]){
    k.cyl('stone',.2,.22,3.5,x,2.1,d/2+.2,{c:0xb9b3a6,seg:14}).cyl('stone',.34,.4,.4,x,.5,d/2+.2,{c:0xc9c3b6,seg:8});
    for(let i=0;i<34;i++){const a=i*.5;k.sph('stone',.1-.0012*i,x+Math.cos(a)*.25,.75+i*.085,d/2+.2+Math.sin(a)*.25,{c:0xd4cdbd,seg:6,seg2:5});}
    k.sph('stone',.17,x+.1,3.6,d/2+.5,{c:0xd9d2c2,s:[1,1,1.5]});
  }
  for(const x of [-3.1,3.1])k.box('stone',.4,3.6,.4,x,2.1,d/2+.2,{c:0xb9b3a6});
  k.box('wood',w,.34,.3,0,4,d/2+.2,{c:0x2c5a6b}).box('gold',w-.4,.1,.34,0,4,d/2+.22,{c:0xc99a3c});
  for(let x=-2.8;x<=2.8;x+=.7){k.box('wood',.14,.3,1.1,x,4.35,d/2-.1,{c:0x9c2416}).box('gold',.2,.16,.2,x,4.28,d/2+.48,{c:0xd8a53a});}
  /* 前殿、正殿屋頂 */
  const roof=(y,zz,run,rise,rw)=>{
    k.geo('roof',tileRoof(rw,run,rise,{curve:.5}),0,y,zz,{c:roofC});
    for(let x=-rw/2+.1;x<rw/2;x+=.3){const l=.5*Math.pow(Math.abs(x)/(rw/2),3)*.7;k.cyl('plain',.08,.08,.07,x,y+l+.02,zz+run+.01,{c:0x3f7a5c,rx:Math.PI/2,seg:8});}
    for(const s of [-1,1]){k.geo('brick',gable(run*2-.6,rise*.9,.2),s*(w/2-.1)-.1,y-.05,zz,{ry:Math.PI/2,c:0xa5452f});}
    /* 燕尾脊與剪黏 */
    const n=26;for(let i=0;i<=n;i++){const x=-rw/2+rw*i/n,u=Math.abs(x)/(rw/2),yy=y+rise+.16+Math.pow(u,3.4)*1.05;
      k.box('plaster',rw/n+.06,.34,.26,x,yy,zz,{c:0xe6dcc6,rz:Math.sign(x)*Math.pow(u,2.4)*.62});
      k.sph('plain',.12,x,yy+.22,zz,{c:pick([0xd8433a,0x2f8a6a,0xe0b33c,0x2c6ea8,0xe88ca0],i),s:[1,1.3,.8],seg:7,seg2:5});}
    for(const s of [-1,1])for(let i=0;i<9;i++){const a=i/8,x=s*(.75+a*1.7);k.sph('plain',.17-.011*i,x,y+rise+.72+Math.sin(a*6)*.16+(i<1?.15:0),zz,{c:i%2?0x2f8a6a:0xd9a23a,seg:7,seg2:5});}
    k.sph('glow',.2,0,y+rise+.95,zz,{c:0xff7a3a});for(let i=0;i<6;i++)k.geo('plain',new THREE.ConeGeometry(.06,.36,5),Math.cos(i*1.047)*.26,y+rise+.95+Math.sin(i*1.047)*.26,zz,{rz:i*1.047-Math.PI/2,c:0xd8433a});
  };
  roof(4.5,d/2-1.3,2.1,1.35,w+.8);roof(4.95,-1.9,3.2,2,w+.7);
  /* 對聯 */
  for(const x of [-1,1])k.box('gold',.3,2.6,.05,x*3.1,2.4,d/2+.43,{c:0xb98a2c});
}
/** 永樂市場（1908 建築為意象重建） */
export function market(k){
  const w=15,h=8.6,d=12,bc=0xa8553f,trim=0xf1e8d6,n=5;
  k.box('brick',w,h,d-2.2,0,h/2,-1.1,{c:bc});
  const bw=w/n;
  for(let f=0;f<2;f++){
    const y=f*4.2,fh=4.2,s=rectShape(w,fh);for(let i=0;i<n;i++)s.holes.push(archHole(-w/2+bw*(i+.5),f?.9:.001,bw-.9,f?fh-1.4:fh-.5));
    k.ext('brick',s,.5,0,y,d/2-.5,{c:bc});
    for(let i=0;i<n;i++){const x=-w/2+bw*(i+.5);
      k.ext('plaster',archRing(bw-.9,f?fh-1.4:fh-.5,.16),.12,x,y+(f?.9:0),d/2-.02,{c:trim});
      if(f)windowUnit(k,x,y+.9,bw-.9,fh-1.4,'arch',{z:d/2-.05,trim,lit:i%2===0,frame:C.green});
      else{k.box('glassLit',bw-.6,3.4,.06,x,1.7,d/2-2.1,{c:0x6a4824});
        for(let s2=0;s2<3;s2++){k.box('wood',bw-.8,.06,.5,x,.8+s2*.8,d/2-1.85,{c:C.wood});for(let j=0;j<8;j++)k.cyl('cloth',.11,.11,.62,x-bw/2+.6+j*.23,1+s2*.8,d/2-1.8,{c:pick([0xe0665a,0xf2c14e,0x4a90a4,0xe88ca0,0x7ab648,0x9b6bc9,0xf28c4a,0xf3efe4],j+s2*3+i),seg:8});}}
    }
    k.box('plaster',w+.3,.3,.7,0,y+fh,d/2-.2,{c:trim});
    for(let i=0;i<=n;i++)k.box('plaster',.42,fh-.2,.18,-w/2+.2+(w-.4)*i/n,y+fh/2,d/2+.06,{c:trim});
  }
  k.box('plaster',w+.5,.3,d+.2,0,h+.1,0,{c:trim});
  const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,.8);s.lineTo(3.2,.8);s.lineTo(3.2,1.5);s.absellipse(0,1.5,3.2,1.6,0,Math.PI,false);s.lineTo(-3.2,.8);s.lineTo(-w/2,.8);s.closePath();
  k.ext('plaster',s,.4,0,h+.2,d/2-.45,{c:trim,curve:18});
  k.geo('roof',tileRoof(w-.4,d/2-.8,2.1),0,h+.2,-.8,{c:0xb46547});for(const q of [-1,1])k.geo('brick',gable(d-1.8,2,.2),q*(w/2-.3)-.1,h+.2,-.8,{ry:Math.PI/2,c:bc});
  for(const x of [-w/2+.4,-3.4,3.4,w/2-.4])k.lathe('plaster',[[0,0],[.24,0],[.14,.18],[.3,.42],[.2,.66],[.07,.74],[0,1]],x,h+1,d/2-.25,{c:trim});
}
/** 茶廠（含煙囪、天窗屋頂） */
export function factory(k){
  const bc=0xa65a42;
  k.box('brick',7,5.2,9.6,0,2.6,0,{c:bc});
  for(let i=-1;i<=1;i++){k.geo('roof',tileRoof(7.4,1.75,1.1),0,5.2,i*3.2,{c:0xb46547});k.box('glassLit',5.4,.5,.1,0,5.75,i*3.2+.85,{c:0x77614a,rx:-.55});for(const s of [-1,1])k.geo('brick',gable(3.2,1,.14),s*3.43-.07,5.2,i*3.2,{ry:Math.PI/2,c:bc});}
  for(const z of [-3,0,3])for(const s of [-1,1]){k.box('glassLit',.08,1.6,1.6,s*3.52,2.9,z,{c:0x4c4436});for(const dz of [-.8,0,.8])k.box('wood',.14,1.7,.09,s*3.54,2.9,z+dz,{c:C.white});k.box('plaster',.2,.14,1.9,s*3.56,2,z,{c:C.white});}
  /* 煙囪 */
  k.box('brick',2,2,2,-1.6,1,-5.6,{c:bc});const cy=12;
  k.cyl('brick',.55,.92,cy,-1.6,2+cy/2,-5.6,{c:0x9c4a36,seg:16});for(const y of [4,8,13.6])k.cyl('brick',.72-(y*.012),.74-(y*.012),.3,-1.6,y,-5.6,{c:0x7e3626,seg:16});
}
/** 對比用：現代高樓天際線單棟 */
export function tower(k,w,h,d,seed){
  const c=pick([0xb9c2c8,0xc9c2b4,0xa4b0b8,0xd0c8ba],seed);k.box('plaster',w,h,d,0,h/2,0,{c});
  const n=Math.floor(h/3.2);
  for(let f=1;f<n;f++)for(const [x,z,ry] of [[0,d/2+.02,0],[-w/2-.02,0,Math.PI/2]])k.box((f*7+seed)%3?'glass':'glassLit',(ry?d:w)-.8,1.5,.06,x,f*3.2+.6,z,{ry,c:0x5c7480});
  k.box('plain',w*.4,2.4,d*.4,0,h+1.2,0,{c:0x8c8c88});
}
export {Kit,windowUnit,baluster};
