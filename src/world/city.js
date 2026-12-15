/* 城市配置：地形、街道、街屋地段，依年代登錄進出場 */
import * as THREE from 'three';
import {scene,surfaces,lampMats,nightLights} from '../core/engine.js';
import {Kit,M,MS,Batcher,initMaterials,setNight,setStreetOpacity} from '../core/kit.js';
import {presence,ss,rng,pick} from '../core/util.js';
import {signTex,plaqueTex,canvasTex,SANS,SERIF} from '../core/textures.js';
import {ERAS,eraOf} from '../data/eras.js';
import * as B from './buildings.js';

export const registry=[];          /* 動態群組：{obj,inY,outY} */
export function reg(obj,inY,outY=9999){registry.push({obj,inY,outY});scene.add(obj);return obj;}
export let city,street;            /* 兩個批次：一般建築、迪化街兩側 */
const signSlots=[];let signMaps=[];
export const buildingMeta=[];      /* 儀表板統計用：{style,h,inY,outY} */
let widen;

const GOODS=[[0xb8863b,0x7a3b2e,0xd8c9a0,0x4b5f52],[0xe0665a,0xf2c14e,0x4a90a4,0xe88ca0,0x7ab648,0xf3efe4],[0x8a5a30,0xc9a86a,0x6b3d22,0xb0452e]];

export function buildCity(){
  const T=initMaterials();
  city=new Batcher(scene,M);street=new Batcher(scene,MS);
  ground(T);lots();guide();yanping();landmarks();furniture();greenery();skyline();widening();
  city.finalize();street.finalize();
}

/* ---------- 地面 ---------- */
function ground(T){
  const tex=(s,w,d)=>{const m=s.map.clone(),n=s.normalMap.clone();m.repeat.set(w*s.map.repeat.x,d*s.map.repeat.y);n.repeat.copy(m.repeat);return {map:m,normalMap:n};};
  const plane=(w,d,x,z,mat,y)=>{const p=new THREE.Mesh(new THREE.PlaneGeometry(w,d),mat);p.rotation.x=-Math.PI/2;p.position.set(x,y,z);p.receiveShadow=true;scene.add(p);return p;};
  surfaces.ground=new THREE.MeshStandardMaterial({...tex(T.grass,420,420),color:0x93a35f,roughness:1});
  plane(420,420,174,0,surfaces.ground,0);
  surfaces.street=new THREE.MeshStandardMaterial({...tex(T.road,9.4,86),color:0x9a8a74,roughness:.95,normalScale:new THREE.Vector2(.7,.7)});
  const st=surfaces.street,mk=(w,d)=>{const m=st.clone();Object.assign(m,tex(T.road,w,d));clones.push(m);return m;};
  const clones=[];surfaces.streetClones=clones;
  plane(7.8,88,0,0,st,.05);                 /* 迪化街，路幅 7.8 公尺 */
  plane(82,7.6,21,13.2,mk(82,7.6),.045);    /* 民生西路 */
  plane(4.4,88,-18.3,0,mk(4.4,88),.04);     /* 貴德街 */
  plane(6.4,88,26.5,0,mk(6.4,88),.04);      /* 延平北路 */
  const west=plane(16,7.6,-28,13.2,mk(16,7.6),.042);reg(west,1945);
  /* 騎樓鋪面 */
  const pave=new THREE.MeshStandardMaterial({...tex(T.stone,2.9,88),color:0xd2c6b0,roughness:.9});
  for(const s of [-1,1])for(const [z0,z1] of [[-44,9.3],[17.1,44]]){const p=plane(2.9,z1-z0,s*5.3,(z0+z1)/2,pave.clone(),.07);p.material.map=p.material.map.clone();p.material.normalMap=p.material.normalMap.clone();for(const q of ['map','normalMap'])p.material[q].repeat.y*=(z1-z0)/88;}
  /* 市街地坪：隨時代由田野變成鋪面 */
  const urban=new THREE.MeshStandardMaterial({...tex(T.road,64,88),color:0xa39a8a,roughness:1,transparent:true,opacity:0});
  surfaces.urban=urban;plane(64,88,4,0,urban,.02);
  const quay=new THREE.MeshStandardMaterial({...tex(T.stone,8,180),color:0xc9bda2,roughness:.95});
  plane(8,180,-32,0,quay,.06);
  const k=new Kit();k.box('stone',.9,2.2,180,-36.2,-.98,0,{c:0xb3a88f});for(let z=-60;z<62;z+=8){k.cyl('metal',.16,.22,.55,-35.5,.35,z,{c:0x3a3f42,seg:10}).cyl('metal',.26,.2,.14,-35.5,.65,z,{c:0x3a3f42,seg:10});}
  for(let i=0;i<9;i++)k.box('stone',1.6,.22,5,-36.6-i*.28,-.05-i*.2,24,{c:0xbfb397});
  const q=k.build();scene.add(q);
  /* 標線（現代） */
  const lk=new Kit();for(let z=-40;z<42;z+=4)if(z<8||z>19)lk.box('plain',.14,.02,2,0,.065,z,{c:0xf1ead8});
  for(const z of [8.6,17.8])for(let x=-3.2;x<=3.2;x+=.8)lk.box('plain',.42,.02,1.5,x,.065,z,{c:0xf4f1e6});
  for(let x=-14;x<60;x+=4)if(Math.abs(x)>6)lk.box('plain',2,.02,.14,x,.06,13.2,{c:0xe9c34a});
  reg(lk.build(),1962);
}

/* ---------- 迪化街兩側 ---------- */
const lotZ=[-37,-30,-23,-16,-9,-2,5,21,28,35];
function lots(){
  lotZ.forEach((z,zi)=>{
    for(const side of [-1,1]){
      if(side>0&&(z===5||z===-9))continue;         /* 城隍廟、永樂市場 */
      const x=side*7.6,ry=side<0?Math.PI/2:-Math.PI/2,seed=zi*3+(side>0?1:0);
      const rearLen=side<0?4.4:(z===-16||z===-2)?0:5;
      const theater=side<0&&z===21,xinfang=side>0&&z===35,tenRow=side>0&&z===-37;
      const keep=(z===-23&&side<0)||(z===28&&side>0),westernLot=z===-16||z===-2,modernLot=(z===-9&&side>0)||(z===5&&side<0)||(z===28&&side>0)||(z===-30&&side>0)||(z===35&&side<0);
      const add=(fn,h,inY,outY,style,sd=seed,o={})=>{const k=new Kit();fn(k,7,h,7,sd,{rear:rearLen,goods:pick(GOODS,sd),...o});street.add(k,x,0,z,ry,inY,outY);buildingMeta.push({style,h:h+2,inY,outY});};
      const start=z===-37||z===35?1858+zi:(Math.abs(z)<=23?1846:1851+zi*.6);
      if(keep){add(B.minnan,5.4+(zi%3)*.4,start,9999,'minnan');}
      else{
        const out=westernLot?1872:theater?1914:tenRow?1917:1914+zi*2;
        add(B.minnan,5+(zi%3)*.5,start,out,'minnan');
        if(westernLot)add(B.western,7.6,1868+zi,1928,'western',seed);
        if(theater)add(B.baroque,10.4,1962,9999,'baroque',seed+1);
        else if(xinfang)add(B.modern,10.2,1934,9999,'modern',6);
        else if(!tenRow)add(modernLot?B.modern:B.baroque,modernLot?9.4:(zi%2?11.2:9.8),westernLot?1923:1912+zi*2.2,9999,modernLot?'modern':'baroque',seed+1);
      }
      if(tenRow){const k=new Kit();B.brickRow(k,4,3.4,8.2,7);street.add(k,x,0,-40,ry,1915,9999);buildingMeta.push({style:'baroque',h:9,inY:1915,outY:9999});}
      /* 直式招牌 */
      const sm=new THREE.MeshStandardMaterial({roughness:.6,emissive:0xffffff,emissiveIntensity:0});
      const g=new THREE.Group(),sign=new THREE.Mesh(new THREE.BoxGeometry(1.05,3.3,.14),[MS.wood,MS.wood,MS.wood,MS.wood,sm,sm]);
      sign.castShadow=true;g.add(sign);
      const bk=new Kit();for(const y of [-1.3,1.3])bk.box('metal',1.5,.05,.05,side*.2,y,0,{c:0x33302c});g.add(bk.build(MS));
      g.position.set(side*3.35,5.6,z+2.9);reg(g,1857);
      signSlots.push({mat:sm,idx:signSlots.length});
    }
  });
  const styles=[['#4a2c18','#f0cf86',0],['#1d3b4f','#f5e3b4',0],['#173a5e','#ffffff',1],['#a33220','#fff3da',1],['#5f5a50','#f2ead8',0],['#234a45','#ffe9c4',0]];
  const alt=[['#6b2a1c','#f0cf86',0],['#5a2f1a','#f5e3b4',0],['#7a1f2c','#ffe9b8',1],['#1f5f58','#ffffff',1],['#3c5568','#f2ead8',0],['#b5472f','#fff6e6',0]];
  signMaps=ERAS.map((e,ei)=>e.signs.map((t,i)=>{const s=(i%2?alt:styles)[ei];return signTex(t,s[0],s[1],{enamel:!!s[2]});}));
}
let lastSign=-1;
function applySigns(ei){
  if(ei===lastSign)return;lastSign=ei;
  for(const s of signSlots){const t=signMaps[ei][s.idx%signMaps[ei].length];if(!s.mat.map)s.mat.needsUpdate=true;s.mat.map=t;s.mat.emissiveMap=t;}
}

/* ---------- 貴德街 ---------- */
export function hangSign(text,bg,fg,x,y,z,ry,inY,outY,{h=3.2,enamel=true}={}){
  const t=signTex(text,bg,fg,{enamel}),m=new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:0,roughness:.55});
  glowSigns.push(m);
  const s=new THREE.Mesh(new THREE.BoxGeometry(h*.32,h,.13),[M.wood,M.wood,M.wood,M.wood,m,m]);s.castShadow=true;
  s.position.set(x,y,z);s.rotation.y=ry;return reg(s,inY,outY);
}
const glowSigns=[];
function guide(){
  const names=['茶行','洋行','茶廠','匯兌','茶行','洋行'];
  [-38,-30,-22,-12,-4,22,30].forEach((z,i)=>{
    const keep=z===-12,k=new Kit();B.western(k,7.4,9.6,6.6,i+2,{n:3,floors:1,goods:GOODS[2]});
    city.add(k,-23.9,0,z,Math.PI/2,1868+i*2,keep?9999:1966+i*1.5);buildingMeta.push({style:'western',h:11,inY:1868+i*2,outY:keep?9999:1966+i*1.5});
    hangSign(names[i%6],i%2?'#5a2f1a':'#1d3b4f','#f5e3b4',-19.9,5.4,z+3,0,1870+i*2,keep?9999:1966+i*1.5);
    if(!keep){const a=new Kit();B.apartment(a,7.6,[13.1,10,16.2][i%3],6.6,i);city.add(a,-23.9,0,z,Math.PI/2,1968+i*2,9999);buildingMeta.push({style:'other',h:13,inY:1968+i*2,outY:9999});}
  });
  const f=new Kit();B.factory(f);city.add(f,-24.2,0,5.8,0,1868,1944);buildingMeta.push({style:'other',h:6,inY:1868,outY:1944});
}

/* ---------- 延平北路 ---------- */
function yanping(){
  const row=[['劇場',-34,0],['咖啡廳',-26,1],['酒家',-18,0],['書局',-10,1],['寫真館',-2,0],['西藥房',6,1],['劇場',22,0],['洋服店',30,1],['喫茶店',38,0]];
  row.forEach(([t,z,m],i)=>{
    const k=new Kit();(m?B.modern:B.baroque)(k,7.6,m?9.2:10.8,7,i+4,{});city.add(k,33.2,0,z,-Math.PI/2,1912+i*1.5,i%4===2?9999:1974+i*2);
    buildingMeta.push({style:m?'modern':'baroque',h:11,inY:1912+i*1.5,outY:i%4===2?9999:1974+i*2});
    hangSign(t,i%2?'#173a5e':'#7a1f2c','#ffe9b8',29.1,5.6,z+3,0,1914+i*1.5,i%4===2?2030:1974+i*2);
    if(i%4!==2){const a=new Kit();B.apartment(a,7.8,[13.1,16.2,19.3][i%3],7,i+3);city.add(a,33.2,0,z,-Math.PI/2,1976+i*2,9999);buildingMeta.push({style:'other',h:16,inY:1976+i*2,outY:9999});}
  });
  /* 街廓內側（面延平北路西側） */
  [[-36,0],[-28,1],[-21,0],[21,0],[28,1],[36,0]].forEach(([z,m],i)=>{
    const k=new Kit();B.minnan(k,7,5,6.5,i+1,{});city.add(k,19.8,0,z,Math.PI/2,1890+i*2,1936+i*3);
    const k2=new Kit();(m?B.modern:B.baroque)(k2,7,m?9.2:9.8,6.5,i+6,{});city.add(k2,19.8,0,z,Math.PI/2,1938+i*3,9999);
    buildingMeta.push({style:'minnan',h:7,inY:1890+i*2,outY:1936+i*3},{style:m?'modern':'baroque',h:11,inY:1938+i*3,outY:9999});
  });
}

/* ---------- 地標 ---------- */
function landmarks(){
  let k=new Kit();B.temple(k);city.add(k,11.6,0,5.3,-Math.PI/2,1845,9999);
  k=new Kit();B.market(k);city.add(k,17.3,0,-9,-Math.PI/2,1908,9999);buildingMeta.push({style:'western',h:10,inY:1908,outY:9999});
  const plaque=(text,bg,fg,w,h,x,y,z,ry,inY,outY)=>{const t=plaqueTex(text,bg,fg),m=new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:0,roughness:.6});glowSigns.push(m);
    const s=new THREE.Mesh(new THREE.BoxGeometry(w,h,.16),[M.wood,M.wood,M.wood,M.wood,m,M.wood]);s.position.set(x,y,z);s.rotation.y=ry;s.castShadow=true;return reg(s,inY,outY);};
  plaque('霞海城隍廟','#2a1a10','#f2c766',3.3,.74,5.98,4.12,5.3,-Math.PI/2,1845);
  plaque('永樂市場','#f1e8d6','#8a2b1c',5.4,1.05,11.02,10.15,-9,-Math.PI/2,1908);
  plaque('新芳春茶行','#1f4a3c','#f3dfa6',4.6,.85,3.78,4.1,35,-Math.PI/2,1934);
  /* 劇場 */
  k=new Kit();B.baroque(k,7,11.8,7.4,6,{rear:4.4});street.add(k,-7.4,0,21,Math.PI/2,1914,1962);buildingMeta.push({style:'baroque',h:13,inY:1914,outY:1962});
  k=new Kit();k.box('plain',6,.35,1.8,0,0,.9,{c:0x7a1f2c}).box('gold',6.1,.1,1.9,0,-.2,.9,{c:0xd8a53a});
  for(let i=0;i<22;i++)k.sph('neon',.085,-2.9+i*.276,-.08,1.86,{c:i%2?0xffd27a:0xffa23a,seg:6,seg2:5});
  for(const s of [-1,1])for(let i=0;i<6;i++)k.sph('neon',.085,s*3.06,-.08,.2+i*.3,{c:0xffd27a,seg:6,seg2:5});
  const mq=k.build();mq.position.set(-3.7,3.75,21);mq.rotation.y=Math.PI/2;reg(mq,1915,1962);
  plaque('永樂座','#7a1f2c','#ffe0a0',4.4,1.1,-3.3,4.75,21,Math.PI/2,1915,1962);
}

/* ---------- 街道家具 ---------- */
export const lampBulbs=[];
function furniture(){
  /* 瓦斯燈／電燈 */
  const k=new Kit(),bulb=new THREE.MeshStandardMaterial({color:0xfff0cf,emissive:0xffb65a,emissiveIntensity:1,roughness:.4});lampMats.push(bulb);
  const bg=[];
  const spots=[[-3.75,-27],[3.75,-19.6],[-3.75,-12.5],[3.75,1.2],[-3.75,9],[3.75,17.6],[-3.75,24.6],[3.75,31.6],[-3.75,38.5],[-20.4,-26],[-20.4,-8],[-20.4,26],[23.4,-30],[23.4,0],[23.4,32],[29.6,-14],[29.6,18]];
  for(const [x,z] of spots){
    const s=x>0?-1:1;
    k.cyl('metal',.16,.2,.5,x,.25,z,{c:0x26352f,seg:10}).cyl('metal',.055,.08,4.4,x,2.6,z,{c:0x26352f,seg:8}).torus('metal',.3,.03,x+s*.3,4.75,z,{c:0x26352f,arc:Math.PI}).geo('metal',new THREE.ConeGeometry(.3,.2,10,1,true),x+s*.6,4.72,z,{c:0x26352f});
    bg.push([x+s*.6,4.56,z]);
  }
  const L=k.build();const im=new THREE.InstancedMesh(new THREE.SphereGeometry(.15,10,8),bulb,bg.length),m4=new THREE.Matrix4();
  bg.forEach((p,i)=>im.setMatrixAt(i,m4.makeTranslation(...p)));L.add(im);reg(L,1905);
  for(const [x,y,z,b] of [[0,4.6,-16,60],[0,4.6,6,70],[0,4.6,28,60],[6,5,-9,46],[-18,5,-10,42],[26.5,5,0,60]]){const l=new THREE.PointLight(0xffa850,0,26,1.7);l.position.set(x,y,z);l.userData.base=b;scene.add(l);nightLights.push(l);}
  /* 電線桿與電線 */
  const e=new Kit(),ez=[-40,-26,-12,2,18.4,32];
  for(const z of ez)for(const s of [-1]){e.cyl('wood',.11,.15,8.6,s*3.6,4.3,z-1.4,{c:0x5b4634,seg:8});for(const y of [7.6,8.1])e.box('wood',1.7,.1,.1,s*3.6,y,z-1.4,{c:0x5b4634});for(const dx of [-.7,0,.7])e.cyl('plain',.05,.06,.16,s*3.6+dx,8.24,z-1.4,{c:0xf1efe6,seg:6});}
  e.cyl('metal',.32,.32,.8,-3.2,6.7,0.6,{c:0x8a9296,seg:14});
  const poles=e.build();const pts=[];
  for(let i=0;i<ez.length-1;i++)for(const dx of [-.7,0,.7])for(let j=0;j<10;j++)for(const q of [j,j+1]){const t=q/10;pts.push(-3.6+dx,8.3-Math.sin(t*Math.PI)*.65,ez[i]-1.4+(ez[i+1]-ez[i])*t);}
  const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));poles.add(new THREE.LineSegments(wg,new THREE.LineBasicMaterial({color:0x1e1c1a})));
  reg(poles,1912,2006);
  /* 紅燈籠（現代常設） */
  reg(lanternStrings([-26,-18,-10,-2,22,30],7.2),2011);
  /* 咖啡座 */
  const c=new Kit();
  [[-5.3,-11],[5.3,23],[-5.3,27]].forEach(([x,z],i)=>{
    for(const dz of [-.9,.9]){c.cyl('metal',.3,.3,.04,x,.82,z+dz,{c:0xd9d4c8,seg:18}).cyl('metal',.03,.03,.72,x,.45,z+dz,{c:0x3a3a3a,seg:6}).cyl('metal',.2,.22,.04,x,.1,z+dz,{c:0x3a3a3a,seg:12}).cyl('plain',.05,.04,.08,x+.1,.88,z+dz,{c:0xfdfaf2,seg:10});
      for(const s of [-1,1]){c.box('wood',.36,.05,.36,x,.5,z+dz+s*.55,{c:0x8a5a34}).box('wood',.36,.42,.04,x,.76,z+dz+s*.74,{c:0x8a5a34});for(const a of [-.15,.15])for(const b of [-.15,.15])c.cyl('metal',.015,.015,.42,x+a,.28,z+dz+s*.55+b,{c:0x333333,seg:4});}}
    c.lathe('plain',[[0,0],[.22,0],[.3,.5],[.26,.5]],x+.2,.07,z+2.2,{c:0xb8674a}).sph('leaf',.42,x+.2,.95,z+2.2,{c:0x4f7a3f,seg:9});
const q=Math.sign(x),ac=[0xe8a33d,0x2f7f7a,0xc8553d][i];
    for(let j=0;j<6;j++){c.box('cloth',1.5,.04,.58,q*3.6,3.15,z-1.45+j*.58,{c:j%2?0xf7f0e0:ac,rz:q*.34});c.box('cloth',.03,.22,.58,q*2.89,2.8,z-1.45+j*.58,{c:j%2?0xf7f0e0:ac});}
  });
  reg(c.build(),2012);
  /* 盆栽（歷代） */
  const p=new Kit(),r=rng(5);
  for(const z of [-33.4,-26.5,-19.5,-5.6,24.4,31.5,38.4])for(const s of [-1,1]){const x=s*4.5;p.lathe('plain',[[0,0],[.16,0],[.24,.34],[.2,.34]],x,.07,z,{c:pick([0x9c5a3c,0x3f6b78,0x7a4a34],Math.floor(r()*9))});for(let i=0;i<4;i++)p.sph('leaf',.14+r()*.1,x+(r()-.5)*.24,.52+r()*.3,z+(r()-.5)*.24,{c:pick([0x55803f,0x6b9448,0x3f6b36],i),seg:7,seg2:5});}
  reg(p.build(),1875);
}
export function lanternStrings(zs,y){
  const g=new THREE.Group(),n=7,im=new THREE.InstancedMesh(lanternGeo(),M.glow,zs.length*n),m=new THREE.Matrix4(),pts=[];let i=0;
  for(const z of zs)for(let j=0;j<n;j++){const x=-3.6+7.2*j/(n-1),yy=y-Math.cos((x/3.6)*Math.PI/2)*.7;im.setMatrixAt(i++,m.makeTranslation(x,yy-.35,z));if(j)pts.push(-3.6+7.2*(j-1)/(n-1),y-Math.cos(((-3.6+7.2*(j-1)/(n-1))/3.6)*Math.PI/2)*.7,z,x,yy,z);}
  const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
  im.frustumCulled=false;g.add(im,new THREE.LineSegments(wg,new THREE.LineBasicMaterial({color:0x2a1c12})));return g;
}
export function lanternGeo(){
  const k=new Kit();k.lathe('glow',[[0,-.24],[.12,-.24],[.25,-.12],[.28,0],[.25,.12],[.12,.24],[0,.24]],0,0,0,{c:0xd5321e,seg:12});k.cyl('glow',.12,.12,.06,0,.26,0,{c:0xe0b04a,seg:10}).cyl('glow',.12,.12,.06,0,-.26,0,{c:0xe0b04a,seg:10}).cyl('glow',.035,.02,.24,0,-.4,0,{c:0xe0b04a,seg:6});
  return k.merge().glow;
}

/* ---------- 綠地、樹、稻埕 ---------- */
function tree(k,x,z,s,seed){const r=rng(seed+40);k.cyl('wood',.11*s,.2*s,2.2*s,x,1.1*s,z,{c:0x6b5138,seg:8});for(let i=0;i<9;i++)k.geo('leaf',new THREE.IcosahedronGeometry((.75+r()*.5)*s,1),x+(r()-.5)*2.2*s,(2.6+r()*1.7)*s,z+(r()-.5)*2.2*s,{c:pick([0x4f7a3a,0x5f8a44,0x416b33,0x6f9650],i),ry:r()*3,s:[1,.8,1]});}
function greenery(){
  let k=new Kit();for(let i=0,z=-40;z<44;z+=7.5,i++)if(Math.abs(z-13)>4)tree(k,-32.6,z,1.15,i);reg(k.build(),1978);
  k=new Kit();[[-13,-39],[14,-30],[20,-24],[24,-38],[40,-20],[46,-30],[44,10],[50,24],[42,36],[22,40],[-13,38],[60,-8],[58,40],[70,-34],[76,12]].forEach(([x,z],i)=>tree(k,x,z,1.2+(i%3)*.3,i+20));reg(k.build(),1800,1900);
  k=new Kit();[[46,-40],[52,-12],[44,16],[56,30],[70,-26],[78,20],[90,-5],[66,44]].forEach(([x,z],i)=>tree(k,x,z,1.5+(i%3)*.3,i+60));scene.add(k.build());
  /* 曬穀埕 */
  const d=new Kit(),r=rng(8);
  [[-13.6,20],[-13.8,27],[-14,33.5],[14,22],[16,29],[21,21.5],[15,36]].forEach(([x,z],i)=>{
    d.box('plain',4.2,.06,5.4,x,.07,z,{c:0xb89a62}).box('plain',3.7,.05,4.9,x,.12,z,{c:0xe6bf5f});
    for(let j=0;j<7;j++)d.geo('plain',new THREE.CylinderGeometry(.16,.16,4.7,5,1,false,-Math.PI/2,Math.PI),x-1.55+j*.52,.1,z,{rx:Math.PI/2,c:0xdcb04e,s:[1,1,.5]});
    d.lathe('wood',[[0,0],[.5,0],[.7,.22],[.66,.22],[.46,.05]],x+2.7,.06,z-1,{c:0xc9a463}).sph('plain',.5,x+2.7,.16,z-1,{c:0xe6bf5f,s:[1,.35,1]});
    d.cyl('wood',.025,.025,1.8,x+2.6,.55,z+1.4,{c:0x8a6a3e,rz:.9,seg:5}).box('wood',.06,.1,.8,x+3.3,.1,z+1.4,{c:0x8a6a3e});
  });
  for(let x=-16;x<-10.4;x+=.28)d.cyl('wood',.03,.035,1.1+r()*.2,x,.58,17.2,{c:0xa99a5c,seg:5,rz:(r()-.5)*.1});for(const y of [.4,.85])d.box('wood',5.8,.05,.05,-13.2,y,17.2,{c:0x9a8a50});
  [[13,19],[19,34]].forEach(([x,z])=>d.lathe('cloth',[[0,0],[1,0],[1.15,1.1],[.9,1.9],[.1,2.7],[0,2.8]],x,.05,z,{c:0xd9b763,seg:12}));
  reg(d.build(),1800,1893);
  /* 水田 */
  const f=new Kit();for(const [x,z,w,h] of [[44,-28,18,16],[44,4,18,18],[46,28,20,16],[66,-12,18,22],[68,18,20,22],[68,-40,20,20]]){f.box('plain',w,.1,h,x,.02,z,{c:0x7d8f4a});for(let i=0;i<h/1.2;i++)f.box('leaf',w-1,.34,.3,x,.2,z-h/2+.7+i*1.2,{c:i%3?0x9dbb55:0x8aad4b});}
  reg(f.build(),1800,1938);
}
function skyline(){
  const r=rng(77);
  for(let i=0;i<26;i++){const k=new Kit(),h=12+r()*26;B.tower(k,8+r()*4,h,8+r()*4,i);city.add(k,50+(i%5)*14+r()*4,0,-78+Math.floor(i/5)*30+r()*8,0,1974+i*1.2,9999);}
  for(let i=0;i<10;i++){const k=new Kit(),h=12+r()*16;B.tower(k,9,h,9,i+40);city.add(k,-6+(i%5)*11,0,(i<5?-62:62)+r()*8,0,1980+i*2,9999);}
}

/* ---------- 拓寬紅線（第五幕） ---------- */
function widening(){
  const box=new THREE.BoxGeometry(20,.06,82);
  const mat=new THREE.MeshBasicMaterial({color:0xe02a1a,transparent:true,opacity:0,depthWrite:false});
  const floor=new THREE.Mesh(box,mat);floor.position.set(0,.16,0);floor.renderOrder=5;
  const wallMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{o:{value:0},t:{value:0}},
    vertexShader:'varying vec2 u;varying vec3 w;void main(){u=uv;w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 u;uniform float o,t;void main(){float s=step(.5,fract(u.x*41.+u.y*3.-t*.35));float a=mix(.62,.05,u.y)*(.55+.45*s);gl_FragColor=vec4(1.,.16,.08,a*o);}'});
  const g=new THREE.Group();g.add(floor);
  for(const s of [-1,1]){const w=new THREE.Mesh(new THREE.PlaneGeometry(82,9),wallMat);w.rotation.y=Math.PI/2;w.position.set(s*10,4.5,0);w.renderOrder=6;g.add(w);}
  const lt=canvasTex(1024,180,(c,w,h)=>{c.fillStyle='#b3261a';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.font=`900 92px ${SANS}`;c.textAlign='center';c.textBaseline='middle';c.fillText('拓寬計畫 7.8 m → 20 m',w/2,h/2+4);});
  const lm=new THREE.SpriteMaterial({map:lt,transparent:true,opacity:0,depthWrite:false});const label=new THREE.Sprite(lm);label.scale.set(15,2.64,1);label.position.set(0,17,-6);label.renderOrder=7;g.add(label);
  scene.add(g);widen={g,mat,wallMat,lm};
  /* 保存標語 */
  const bt=canvasTex(1024,220,(c,w,h)=>{c.fillStyle='#f7efdf';c.fillRect(0,0,w,h);c.fillStyle='#b8281a';c.font=`900 138px ${SERIF}`;c.textAlign='center';c.textBaseline='middle';c.fillText('我愛迪化街',w/2,h/2+8);});
  const geo=new THREE.PlaneGeometry(7.4,1.6,24,1);
  const b=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:bt,side:THREE.DoubleSide,roughness:.9}));b.position.set(0,7.2,10);banner=b;b.castShadow=true;reg(b,1984,2004);
}
let banner;

/* ---------- 年代套用 ---------- */
export function applyCity(y){
  for(const r of registry){const p=presence(y,r.inY,r.outY);r.obj.visible=p>.015;if(r.obj.visible){const s=.94+.06*p;r.obj.scale.set(s,Math.max(p,.02),s);}}
  for(const b of [city,street])for(const it of b.items)b.setPresence(it,presence(y,it.inY,it.outY));
  const w=ss(y,1976,1986)*(1-ss(y,1993,2001));
  widen.g.visible=w>.01;widen.mat.opacity=.3*w;widen.wallMat.uniforms.o.value=w;widen.lm.opacity=w;
  setStreetOpacity(1-.42*w);
  surfaces.urban.opacity=ss(y,1880,1935)*.95;surfaces.urban.visible=surfaces.urban.opacity>.01;
  applySigns(eraOf(y));
}
export function applyNight(n){
  setNight(n);
  for(const s of signSlots)s.mat.emissiveIntensity=n*.75;
  for(const m of glowSigns)m.emissiveIntensity=n*.85;
  for(const c of surfaces.streetClones){c.color.copy(surfaces.street.color);c.roughness=surfaces.street.roughness;c.envMapIntensity=surfaces.street.envMapIntensity;}
}
export function animateCity(dt,t,reduced){
  widen.wallMat.uniforms.t.value=reduced?0:t;
  if(banner.visible&&!reduced){const p=banner.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*1.3+t*2.4)*.14);p.needsUpdate=true;}
}
/** 儀表板：目前年代的立面風格數量與平均樓高 */
export function cityStats(y){
  const n={minnan:0,western:0,baroque:0,modern:0,other:0};let h=0,c=0;
  for(const b of buildingMeta)if(presence(y,b.inY,b.outY)>.5){n[b.style]++;h+=b.h;c++;}
  return {styles:n,count:c,avgH:c?h/c:0};
}
