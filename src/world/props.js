/* 可搬動的物品：都是 Rapier 剛體，有重量、會碰撞、落水會浮起 */
import * as THREE from 'three';
import {scene} from '../core/engine.js';
import {Kit} from '../core/kit.js';
import {canvasTex,SANS} from '../core/textures.js';
import * as P from '../core/physics.js';
import {CRANE,setCrates} from './machines.js';
import {pick} from '../core/util.js';

const HP=Math.PI/2;
const proto=fn=>{const k=new Kit();fn(k);return k.build();};
function put(tpl,desc,kg,x,y,z,ry,o){
  const g=tpl.clone();g.position.set(x,y,z);g.rotation.set(o.rx||0,ry,o.rz||0);scene.add(g);
  const d=Array.isArray(desc)?desc:[desc];d.forEach(c=>c.setMass(kg/d.length));
  return P.addBody(g,d,{kg,...o});
}
export function buildProps(){
  const C=P.RAPIER.ColliderDesc,box=(a,b,c)=>C.cuboid(a/2,b/2,c/2);
  /* 茶箱 */
  const ft=canvasTex(256,256,(g,w)=>{g.fillStyle='#c9a56a';g.fillRect(0,0,w,w);g.globalAlpha=.25;for(let i=0;i<24;i++){g.fillStyle=i%2?'#7a5426':'#f2dcae';g.fillRect(0,i*11,w,2);}g.globalAlpha=1;g.strokeStyle='#7a5426';g.lineWidth=18;g.strokeRect(9,9,w-18,w-18);g.fillStyle='#3a2412';g.textAlign='center';g.font=`900 40px ${SANS}`;g.fillText('FORMOSA',w/2,104);g.font=`900 54px ${SANS}`;g.fillText('TEA',w/2,162);g.font=`700 24px ${SANS}`;g.fillText('大稻埕',w/2,204);});
  const cm=new THREE.MeshStandardMaterial({map:ft,roughness:.85}),crate=new THREE.Mesh(new THREE.BoxGeometry(.62,.62,.62),cm);crate.castShadow=crate.receiveShadow=true;
  const list=[];
  [-.22,.12,.46,.8].forEach((a,i)=>{for(const h of [0,1])list.push(put(crate,box(.62,.62,.62),30,CRANE.x+Math.cos(a)*CRANE.r,.375+h*.625,CRANE.z+Math.sin(a)*CRANE.r,-a+i*.04,{inY:1862,outY:1945,kind:'crate',name:'FORMOSA 茶箱',note:'可用吊桿裝船，也能直接拖上駁船'}));});
  [[-21.4,6.9],[-21.4,7.6],[-31.2,1.4],[-31.9,1.5]].forEach(([x,z],i)=>list.push(put(crate,box(.62,.62,.62),30,x,.38,z,i*.4,{inY:1866,outY:1945,kind:'crate',name:'FORMOSA 茶箱',note:'焙好的茶裝箱，準備上船'})));
  setCrates(list);
  P.staticBox(1.6,.42,3.8,CRANE.x-4.1,.02,CRANE.z);
  /* 木桶 */
  const barrel=proto(k=>{k.lathe('wood',[[0,-.42],[.26,-.42],[.33,-.15],[.34,0],[.33,.15],[.26,.42],[0,.42]],0,0,0,{c:0x8a5a34,seg:18});for(const y of [-.28,.28])k.torus('metal',.315,.018,0,y,0,{rx:HP,c:0x33302c,seg:20});});
  [[-32.6,4.4],[-33.3,4.9],[-32.4,5.4],[-30.9,-11]].forEach(([x,z],i)=>put(barrel,C.cylinder(.42,.32),38,x,.48,z,i,{inY:1800,outY:1946,name:'木桶',note:'推倒它，會一路滾下碼頭'}));
  /* 竹簍 */
  const basket=proto(k=>k.lathe('wood',[[0,-.2],[.22,-.2],[.32,.2],[.28,.2],[.2,-.14]],0,0,0,{c:0xc9a463,seg:16}).torus('wood',.31,.022,0,.2,0,{rx:HP,c:0x9a7440}).sph('plain',.26,0,.1,0,{c:0xdcbc66,s:[1,.45,1]}));
  [[5.7,9.2],[6.2,10],[5.6,-13.4],[6.2,-14],[-5.6,8.2]].forEach(([x,z],i)=>put(basket,C.cylinder(.2,.29),7,x,.28,z,i,{inY:1800,outY:1972,name:'竹簍',note:'裝穀子、裝南北貨都用得上'}));
  /* 麻袋 */
  const sack=proto(k=>k.sph('cloth',.4,0,0,0,{c:0xb59468,s:[1.1,.62,.82],seg:16,seg2:12}).cyl('cloth',.07,.13,.16,.43,.03,0,{rz:-1.3,c:0xa58456}).torus('wood',.08,.016,.4,.03,0,{ry:HP,c:0x6b4a2c}));
  [[-5.5,-.6],[-5.6,.2],[-5.55,-.2,.82],[-5.7,-3.2],[-4.9,-3.4],[5.6,27.4],[5.6,28.2],[5.6,27.8,.82]].forEach(([x,z,y],i)=>put(sack,box(.84,.46,.62),pick([18,24,30,21],i),x,y||.31,z,i*.5+HP,{inY:1880,outY:9999,sack:1,name:'南北貨麻袋',note:'放到旁邊的磅秤上秤秤看'}));
  /* 布捲 */
  const cols=[0xe0563f,0xf2c14e,0x3f86a8,0xe88ca0,0x6fa648,0x8a5fc0];
  cols.forEach((c,i)=>{const t=proto(k=>k.cyl('cloth',.15,.15,1.25,0,0,0,{rx:HP,c,seg:18}).cyl('wood',.045,.045,1.34,0,0,0,{rx:HP,c:0xc9a56a,seg:10}));
    put(t,C.cylinder(.625,.15).setRotation({x:Math.sin(HP/2),y:0,z:0,w:Math.cos(HP/2)}),12,8+(i%3)*.33+(i>2?.16:0),.22+(i>2?.27:0),-12.2,0,{inY:1946,outY:9999,name:'印花布捲',note:'永樂市場的主角，一捲可以做好幾件衣服'});});
  /* 塑膠椅、三角錐、紙箱、西瓜 */
  const stool=proto(k=>{k.box('plain',.34,.04,.34,0,.2,0,{c:0xd8332a});for(const x of [-.13,.13])for(const z of [-.13,.13])k.box('plain',.05,.42,.05,x*1.15,-.01,z*1.15,{c:0xc82a22});});
  [[5.8,10.4],[6.5,10.9],[-5.6,24.4],[-5.5,25.2]].forEach(([x,z],i)=>put(stool,box(.36,.44,.36),2,x,.3,z,i*.6,{inY:1972,outY:9999,name:'紅色塑膠椅',note:'廟口小吃攤的標準配備'}));
  const cone=proto(k=>k.box('plain',.4,.04,.4,0,-.33,0,{c:0x2a2a2a}).cyl('plain',.04,.17,.64,0,0,0,{c:0xf0641e,seg:16}).cyl('plain',.085,.115,.14,0,.06,0,{c:0xf7f2e6,seg:16}));
  [[-3.2,16.4],[-2.2,16.8],[3.2,9.6]].forEach(([x,z],i)=>put(cone,[box(.4,.06,.4).setTranslation(0,-.32,0),C.cone(.32,.16)],3,x,.42,z,i,{inY:1985,outY:9999,name:'三角錐',note:'封街辦活動的時候就會出現'}));
  const carton=proto(k=>k.box('plain',.56,.42,.46,0,0,0,{c:0xc79a62}).box('plain',.57,.02,.07,0,.21,0,{c:0xe9dcc0}).box('plain',.2,.12,.01,.1,.02,.232,{c:0xf7f2e6}));
  [[5.5,-18.6],[5.5,-18],[5.5,-18.3,.7],[-5.5,29.6],[-5.5,30.3]].forEach(([x,z,y],i)=>put(carton,box(.56,.42,.46),8,x,y||.29,z,HP+i*.15,{inY:1985,outY:9999,name:'紙箱',note:'批發店家整天都在收貨、出貨'}));
  const melon=proto(k=>{k.sph('plain',.19,0,0,0,{c:0x3f7a3a,seg:18,seg2:14});for(let i=0;i<6;i++)k.torus('plain',.188,.008,0,0,0,{ry:i*.52,c:0x1f4a26,seg:20,seg2:4});});
  [[5.4,11.2],[5.75,11.4],[5.5,11.65]].forEach(([x,z])=>put(melon,C.ball(.19),6,x,.27,z,0,{inY:1900,outY:9999,name:'西瓜',note:'圓的，推一下就滾走了',adamp:.3,bounce:.25}));
}
