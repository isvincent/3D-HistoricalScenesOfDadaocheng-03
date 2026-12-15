/* 可操作的機具：每一臺都有真實動作、儀表與控制項（見 ui/console.js） */
import * as THREE from 'three';
import gsap from 'gsap';
import {scene} from '../core/engine.js';
import {Kit,M} from '../core/kit.js';
import {S} from '../core/state.js';
import {clamp,lerp} from '../core/util.js';
import {canvasTex,SANS} from '../core/textures.js';
import {reg} from './city.js';
import {train} from './river.js';
import * as P from '../core/physics.js';
import {A,sfx,toggleMusic,songName,enableSound} from '../core/audio.js';

export const machines={};
const HP=Math.PI/2;
let say=()=>{};
export const setMachineToast=f=>{say=f;};
export function def(id,o){machines[id]={id,...o};if(o.obj)o.obj.userData.machine=id;return machines[id];}
const sub=(parent,x,y,z,fn)=>{const k=new Kit();fn(k);const g=k.build();g.position.set(x,y,z);parent.add(g);return g;};
/** 場景內的實體指針儀表，回傳設定指針的函式 */
function dial(parent,x,y,z,r,label,max,ry=0,zones=[]){
  const t=canvasTex(256,256,(g,w)=>{
    const c=w/2;g.fillStyle='#f7f2e4';g.beginPath();g.arc(c,c,c-4,0,7);g.fill();g.strokeStyle='#2a2d30';g.lineWidth=10;g.stroke();
    for(const [a,b,col] of zones){g.strokeStyle=col;g.lineWidth=14;g.beginPath();g.arc(c,c,c-34,(.75+1.5*a/max)*Math.PI,(.75+1.5*b/max)*Math.PI);g.stroke();}
    g.strokeStyle=g.fillStyle='#1d1f21';g.textAlign='center';g.textBaseline='middle';
    for(let i=0;i<=10;i++){const a=(.75+.15*i)*Math.PI,l=i%2?12:20;g.lineWidth=i%2?3:5;g.beginPath();g.moveTo(c+Math.cos(a)*(c-18),c+Math.sin(a)*(c-18));g.lineTo(c+Math.cos(a)*(c-18-l),c+Math.sin(a)*(c-18-l));g.stroke();if(i%2===0){g.font=`700 22px ${SANS}`;g.fillText(Math.round(max*i/10),c+Math.cos(a)*(c-58),c+Math.sin(a)*(c-58));}}
    g.font=`700 24px ${SANS}`;g.fillText(label,c,c+62);
  });
  const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;parent.add(g);
  g.add(new THREE.Mesh(new THREE.CircleGeometry(r,32),new THREE.MeshStandardMaterial({map:t,roughness:.35})));
  const b=new Kit();b.torus('gold',r,.1*r,0,0,0,{c:0xc99a3c,seg:30});g.add(b.build());
  const n=new THREE.Group(),nk=new Kit();nk.box('plain',.05*r,.74*r,.02,0,.3*r,.03,{c:0xb8281a}).cyl('metal',.09*r,.09*r,.05,0,0,.03,{rx:HP,c:0x222222});n.add(nk.build());g.add(n);
  return v=>{n.rotation.z=(.75-1.5*clamp(v/max,0,1.04))*Math.PI;};
}

/* ========== 1. 碼頭吊桿 ========== */
const CR={x:-34.6,z:-4,r:3.4,az:.25,hy:2.6,load:null,loaded:0,sent:0,busy:false,tl:null};
export const crates=[];
export function setCrates(list){crates.push(...list);}
let boom,rope,hook,barge;
const tip=(v=new THREE.Vector3())=>v.set(CR.x+Math.cos(CR.az)*CR.r,CR.hy,CR.z+Math.sin(CR.az)*CR.r);
function crane(){
  const g=new THREE.Group(),k=new Kit();
  k.box('stone',1.5,.4,1.5,0,.2,0,{c:0xb3a88f}).box('wood',.34,4.6,.34,0,2.6,0,{c:0x6b4a2c}).cyl('metal',.3,.3,.14,0,.5,0,{c:0x33302c,seg:16}).cyl('metal',.26,.26,.12,0,4.9,0,{c:0x33302c,seg:16});
  g.add(k.build());
  boom=new THREE.Group();g.add(boom);
  const b=new Kit();
  b.box('wood',4,.22,.22,1.6,4.5,0,{rz:.16,c:0x7a5634}).box('wood',3.1,.13,.13,1.5,3.6,0,{rz:.62,c:0x7a5634}).cyl('metal',.17,.17,.12,3.4,4.78,0,{rx:HP,c:0x33302c,seg:14});
  b.cyl('metal',.26,.26,.5,-.1,1.5,.5,{rx:HP,c:0x55595c,seg:16}).torus('metal',.34,.03,-.1,1.5,.82,{c:0x33302c}).box('metal',.05,.6,.05,-.1,1.5,.86,{c:0x33302c}).cyl('wood',.035,.035,.3,-.1,1.8,1,{rx:HP,c:0x8a6038,seg:8});
  boom.add(b.build());
  rope=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,1,6),new THREE.MeshStandardMaterial({color:0xb79a68,roughness:1}));boom.add(rope);
  hook=sub(boom,3.4,2.6,0,h=>{h.box('metal',.16,.26,.12,0,.12,0,{c:0x33302c}).torus('metal',.13,.035,0,-.12,0,{c:0x33302c,arc:4.4,rz:2.2});});
  g.position.set(CR.x,0,CR.z);reg(g,1862,1946);
  /* 駁船 */
  const bk=new Kit();bk.box('wood',3.2,.9,7.6,0,-.1,0,{c:0x6b4a2c}).box('wood',3.4,.14,7.8,0,.38,0,{c:0x8a6038});
  for(const s of [-1,1])bk.box('wood',.14,.34,7.8,s*1.63,.6,0,{c:0x7a5634}).box('wood',3.4,.34,.14,0,.6,s*3.83,{c:0x7a5634});
  for(const z of [-3.2,3.2])bk.cyl('metal',.09,.11,.4,1.3,.6,z,{c:0x33302c,seg:8});
  bk.geo('cloth',new THREE.CylinderGeometry(1.1,1.1,1.5,12,1,true,0,Math.PI),0,.5,2.9,{rx:HP,rz:HP,c:0xb08a52});
  barge=bk.build();barge.position.set(-38.7,0,CR.z);reg(barge,1862,1946);
  def('crane',{name:'碼頭吊桿',tag:'機具',obj:g,inY:1862,outY:1946,year:1880,cam:[[-28.6,6.2,3.4],[-34.6,2,-4.4]],
    desc:'把茶箱吊上駁船，再接駁到外海的大船。轉動吊臂、放下吊鉤，靠近茶箱時按「抓取」。（機構為示意）',
    gauges:[{label:'吊臂方位',unit:'°',min:0,max:200,get:()=>CR.az*180/Math.PI+20},{label:'吊重',unit:'kg',min:0,max:60,zones:[[45,60,'warn']],get:()=>CR.load?CR.load.opt.kg:0}],
    readouts:[['船上茶箱',()=>CR.loaded+' 箱'],['已送出',()=>CR.sent+' 箱']],
    controls:[{type:'range',label:'吊臂迴轉',min:-.35,max:3.2,step:.01,get:()=>CR.az,set:v=>{stopAuto();CR.az=v;}},{type:'range',label:'吊鉤高度',min:.6,max:4,step:.01,get:()=>CR.hy,set:v=>{stopAuto();CR.hy=v;}},
      {type:'button',label:()=>CR.load?'放下':'抓取',primary:true,run:grabToggle},{type:'button',label:()=>CR.busy?'停止自動':'自動裝一箱',run:()=>CR.busy?stopAuto():auto()},{type:'button',label:'開船送貨',run:sail}],
    update(dt){
      boom.rotation.y=-CR.az;hook.position.y=CR.hy;const top=4.72;rope.position.set(3.4,(top+CR.hy+.2)/2,0);rope.scale.y=top-CR.hy-.2;
      if(CR.load){const t=tip();const b=CR.load.body;b.setTranslation({x:t.x,y:t.y-.52,z:t.z},true);b.setRotation({x:0,y:Math.sin(-CR.az/2),z:0,w:Math.cos(-CR.az/2)},true);b.setLinvel({x:0,y:0,z:0},true);b.setAngvel({x:0,y:0,z:0},true);}
      let n=0;for(const c of crates){const p=c.mesh.position;if(c.on&&c!==CR.load&&p.x<-37&&p.y>.5)n++;}if(!CR.sailing)CR.loaded=n;
    }});
}
function near(){const t=tip();let best=null,bd=1.15;for(const c of crates){if(!c.on||c.mesh.position.x<-36.6)continue;const d=Math.hypot(c.mesh.position.x-t.x,c.mesh.position.z-t.z);if(d<bd){bd=d;best=c;}}return best;}
function grabToggle(){
  if(CR.load){const c=CR.load;CR.load=null;c.body.wakeUp();sfx('wood');return;}
  const c=near();if(!c){say('吊鉤底下沒有茶箱，把吊臂轉到茶箱堆上方再試一次。');sfx('bad');return;}
  if(CR.hy-c.mesh.position.y>1.5){say('吊鉤太高了，再往下放一點。');return;}
  CR.load=c;sfx('wood');
}
function stopAuto(){if(CR.tl){CR.tl.kill();CR.tl=null;}CR.busy=false;}
function auto(){
  stopAuto();
  if(!CR.load){
    const c=crates.filter(c=>c.on&&c.mesh.position.x>-36.4&&Math.abs(Math.hypot(c.mesh.position.x-CR.x,c.mesh.position.z-CR.z)-CR.r)<1).sort((a,b)=>b.mesh.position.y-a.mesh.position.y)[0];
    if(!c){say('吊臂範圍內沒有茶箱了。可以先「開船送貨」，碼頭會補貨。');return;}
    const p=c.mesh.position,az=Math.atan2(p.z-CR.z,p.x-CR.x);CR.busy=true;
    CR.tl=gsap.timeline({onComplete:()=>{CR.busy=false;CR.tl=null;sfx('thud',.8);}})
      .to(CR,{hy:3.6,duration:.6}).to(CR,{az,duration:1.1,ease:'power2.inOut'}).to(CR,{hy:p.y+.55,duration:1}).call(()=>{CR.load=c;sfx('wood');}).to(CR,{hy:3.8,duration:1.2});
    drop(CR.tl);
  }else{CR.busy=true;CR.tl=gsap.timeline({onComplete:()=>{CR.busy=false;CR.tl=null;}}).to(CR,{hy:3.8,duration:.8});drop(CR.tl);}
}
function drop(tl){const a=2.72+(CR.loaded%4)*.26;tl.to(CR,{az:a,duration:2.2,ease:'power2.inOut'}).to(CR,{hy:1.45+Math.floor(CR.loaded/4)*.62,duration:1}).call(()=>{const c=CR.load;CR.load=null;if(c)c.body.wakeUp();}).to(CR,{hy:3.4,duration:.8});}
function sail(){
  const on=crates.filter(c=>c.on&&c!==CR.load&&c.mesh.position.x<-37&&c.mesh.position.y>.5);
  if(CR.sailing)return;if(!on.length){say('船上還沒有茶箱，先裝一箱吧。');return;}
  stopAuto();CR.sailing=true;sfx('ship');
  for(const c of on){c.body.setEnabled(false);c.on=false;barge.attach(c.mesh);}
  gsap.timeline({onComplete(){for(const c of on){scene.attach(c.mesh);c.mesh.scale.setScalar(1);c.on=true;c.body.setEnabled(true);P.resetBody(c);}CR.sent+=on.length;CR.sailing=false;CR.loaded=0;say(`送出 ${on.length} 箱茶。碼頭已補上新的茶箱。`);P.setYear(S.year);}})
    .to(barge.position,{z:70,duration:9,ease:'power1.in'}).set(barge.position,{z:-80}).to(barge.position,{z:CR.z,duration:6,ease:'power2.out'});
}
export const CRANE=CR;

/* ========== 2. 焙茶揉捻機 ========== */
const RO={heat:.5,rpm:26,temp:32,cur:0,prog:0,done:0,on:true};
function roaster(){
  const g=new THREE.Group(),k=new Kit();
  k.box('brick',1.5,.9,2,0,.45,0,{c:0x9c4a36}).box('metal',.06,.4,.6,.77,.45,0,{c:0x2a2a2a}).box('glow',.04,.26,.46,.79,.43,0,{c:0xff6a20});
  for(const z of [-1.05,1.05])k.box('metal',.9,1.4,.1,0,1.5,z,{c:0x33403c}).cyl('gold',.14,.14,.16,0,1.65,z,{rx:HP,c:0xc99a3c,seg:14});
  k.cyl('metal',.08,.1,2,-.6,2,.8,{c:0x2a2a2a,seg:10}).box('wood',1,.06,1,0,.95,1.8,{c:0xb08a52}).sph('leaf',.4,0,1,1.8,{c:0x4a4a26,s:[1,.35,1]});
  g.add(k.build());
  const drum=sub(g,0,1.65,0,d=>{d.cyl('metal',.56,.56,1.9,0,0,0,{rx:HP,c:0xb0803c,seg:26});for(const z of [-.85,0,.85])d.torus('metal',.57,.035,0,0,z,{c:0x5a4020,seg:26});for(let i=0;i<8;i++)d.box('metal',.05,.07,1.8,Math.cos(i*.785)*.58,Math.sin(i*.785)*.58,0,{rz:i*.785,c:0x8a6230});});
  const fly=sub(g,0,1.65,-1.32,d=>{d.torus('metal',.6,.06,0,0,0,{c:0x2e3a36,seg:28});for(let i=0;i<3;i++)d.box('metal',1.16,.07,.06,0,0,0,{rz:i*1.047,c:0x2e3a36});});
  const d1=dial(g,.8,1.22,-.62,.17,'°C',160,HP,[[85,105,'#2d8a4e'],[125,160,'#c8321e']]),d2=dial(g,.8,1.22,.62,.17,'RPM',60,HP,[[20,40,'#2d8a4e']]);
  g.position.set(-20.1,0,8.2);reg(g,1868,1944);
  def('roaster',{name:'焙茶機',tag:'機具',obj:g,inY:1868,outY:1944,year:1880,cam:[[-15.6,3.2,10.6],[-20,1.4,8.2]],
    desc:'茶葉精製要靠火候與翻動。把溫度維持在 85–105 °C、轉速 20–40 RPM，就能焙好一箱茶。（數值為遊戲示意，不是史料）',
    gauges:[{label:'鍋溫',unit:'°C',min:0,max:160,zones:[[85,105,'good'],[125,160,'warn']],get:()=>RO.temp},{label:'轉速',unit:'RPM',min:0,max:60,zones:[[20,40,'good']],get:()=>RO.cur}],
    readouts:[['火候',()=>RO.temp>125?'太焦了':RO.temp<85?'火不夠':'剛剛好'],['完成進度',()=>Math.round(RO.prog)+'%'],['焙好',()=>RO.done+' 箱']],
    controls:[{type:'range',label:'爐火',min:0,max:1,step:.01,get:()=>RO.heat,set:v=>RO.heat=v},{type:'range',label:'轉速',min:0,max:60,step:1,get:()=>RO.rpm,set:v=>RO.rpm=v}],
    update(dt){
      RO.temp+=((25+RO.heat*140-RO.cur*.35)-RO.temp)*dt*.22;RO.cur+=(RO.rpm-RO.cur)*dt*1.2;
      const ok=RO.temp>85&&RO.temp<105&&RO.cur>19&&RO.cur<41;RO.prog=clamp(RO.prog+(ok?6:RO.temp>125?-4:0)*dt,0,100);
      if(RO.prog>=100){RO.prog=0;RO.done++;sfx('good');if(active==='roaster')say('焙好一箱茶，香氣飄出來了！');}
      drum.rotation.z-=RO.cur/60*6.28*dt;fly.rotation.z-=RO.cur/60*6.28*dt*1.6;d1(RO.temp);d2(RO.cur);
    }});
}
/* ========== 3. 淡水線火車 ========== */
export const follow={on:false};
function locomotive(){
  def('train',{name:'淡水線火車',tag:'交通',obj:train.g,inY:1901,outY:1988,year:1928,follow:true,
    desc:'1901 年通車的淡水線沿河行駛，1988 年停駛。推動油門、拉響汽笛，看連桿帶動車輪。（路線位置為示意）',
    gauges:[{label:'時速',unit:'km/h',min:0,max:60,zones:[[50,60,'warn']],get:()=>train.v*3.6},{label:'鍋爐壓力',unit:'bar',min:0,max:14,zones:[[8,11,'good'],[12.5,14,'warn']],get:()=>S.year>1966?0:train.pressure}],
    readouts:[['動力',()=>S.year>1966?'柴油客車':'蒸汽機關車'],['煞車',()=>train.brake?'煞住':'放開']],
    controls:[{type:'range',label:'油門',min:0,max:1,step:.01,get:()=>train.throttle,set:v=>{train.throttle=v;train.brake=false;}},{type:'button',label:'鳴汽笛',primary:true,run:()=>{sfx('whistle');train.puff=1.4;}},{type:'button',label:()=>train.brake?'放開煞車':'拉煞車',run:()=>{train.brake=!train.brake;sfx('steam');}},{type:'button',label:()=>follow.on?'離開隨車鏡頭':'隨車鏡頭',run:()=>{follow.on=!follow.on;}}]});
}
/* ========== 4. 留聲機、收音機、音響 ========== */
let spin,reels=[];
function music(){
  const g=new THREE.Group();g.position.set(-5,.1,18.75);g.rotation.y=HP;scene.add(g);
  const a=new THREE.Group(),k=new Kit();
  k.box('wood',.7,.72,.6,0,.42,0,{c:0x6b3f22}).box('wood',.62,.22,.52,0,.9,0,{c:0x8a5530}).box('gold',.66,.03,.56,0,1.01,0,{c:0xc99a3c}).cyl('metal',.02,.02,.2,.38,.9,0,{rz:HP,c:0x999999,seg:6}).cyl('gold',.03,.045,.5,-.22,1.25,-.16,{c:0xc99a3c,seg:8});
  k.lathe('gold',[[.035,0],[.06,.2],[.11,.36],[.22,.52],[.4,.62],[.46,.63]],-.2,1.42,-.1,{c:0xd8a53a,rx:1.02,seg:24}).cyl('metal',.015,.015,.36,-.08,1.1,.02,{rz:1.2,ry:.6,c:0xcccccc,seg:6});
  a.add(k.build());M.gold.side=THREE.DoubleSide;
  spin=sub(a,.06,1.04,.04,d=>{d.cyl('plain',.22,.22,.014,0,0,0,{c:0x141414,seg:30}).cyl('plain',.07,.07,.018,0,0,0,{c:0xa8281a,seg:18}).box('plain',.02,.02,.1,0,.005,.12,{c:0x444444});});
  g.add(a);
  const b=new THREE.Group(),kb=new Kit();kb.box('wood',.8,.8,.5,0,.4,0,{c:0x8a6038}).box('wood',.86,.5,.36,0,1.05,0,{c:0x7a4a2a}).box('cloth',.4,.34,.02,-.18,1.06,.19,{c:0xd8c9a0}).cyl('gold',.1,.1,.03,.24,1.12,.19,{rx:HP,c:0xd8a53a,seg:18});for(const x of [.15,.33])kb.cyl('plain',.03,.03,.05,x,.92,.2,{rx:HP,c:0xf2e6cc,seg:10});for(let i=0;i<7;i++)kb.box('wood',.4,.01,.02,-.18,.93+i*.045,.205,{c:0x6b4a2c});b.add(kb.build());g.add(b);
  const c=new THREE.Group(),kc=new Kit();kc.box('wood',1.1,.6,.45,0,.3,0,{c:0xb08a5c}).box('plain',.66,.12,.36,0,.68,0,{c:0x2a2d30}).box('neon',.2,.04,.01,.1,.68,.185,{c:0x5ad8c8});for(const s of [-1,1])kc.box('wood',.28,.5,.28,s*.42,.87,0,{c:0x6b4a2c});c.add(kc.build());
  for(const s of [-1,1]){const r=sub(c,s*.42,.82,.15,d=>{d.cyl('plain',.1,.1,.02,0,0,0,{rx:HP,c:0x202224,seg:20}).cyl('metal',.035,.035,.03,0,0,.005,{rx:HP,c:0xb9bec0,seg:14});});reels.push(r);}g.add(c);
  def('music',{name:()=>S.year<1945?'留聲機':S.year<1990?'真空管收音機':'老屋音響',tag:'聲音',obj:g,inY:1905,outY:9999,year:1928,cam:[[-.6,2.3,20.6],[-5,1.1,18.8]],
    desc:'不同年代放不同的音樂：留聲機、收音機、音響。樂句由 Tone.js 即時演奏，是本站自撰的示意旋律。',
    gauges:[{label:'音量表',unit:'dB',min:-60,max:0,zones:[[-12,-3,'good'],[-3,0,'warn']],get:()=>A.music&&A.on?A.level:-60},{label:'速度',unit:'%',min:50,max:150,zones:[[95,105,'good']],get:()=>A.rate*100}],
    readouts:[['曲目',()=>A.music?songName():'未播放']],
    controls:[{type:'button',label:()=>A.music?'停止':'播放',primary:true,run:()=>toggleMusic()},{type:'range',label:'轉速',min:.6,max:1.45,step:.01,get:()=>A.rate,set:v=>A.rate=v}],
    update(dt,t){g.visible=S.year>1905;a.visible=S.year<1945;b.visible=S.year>=1945&&S.year<1990;c.visible=S.year>=1990;
      if(A.music){spin.rotation.y-=dt*4.6*A.rate;const s=1+clamp((A.level+34)/34,0,1)*.28;for(const r of reels)r.scale.set(s,s,1);}}});
}
/* ========== 5. 縫紉機與布瀑 ========== */
const SW={rpm:0,want:0,st:0};let drapes=[];
function sewing(){
  const g=new THREE.Group(),k=new Kit();
  k.box('wood',1.3,.05,.6,0,.8,0,{c:0x8a5a34});for(const x of [-.5,.5]){k.box('metal',.06,.75,.06,x,.4,-.2,{c:0x1e2423}).box('metal',.06,.75,.06,x,.4,.2,{c:0x1e2423});}
  k.box('metal',.5,.06,.3,0,.16,0,{c:0x1e2423}).box('plain',.5,.09,.18,.05,.87,0,{c:0x14181a}).box('plain',.12,.3,.14,.26,1.05,0,{c:0x14181a}).box('plain',.52,.12,.12,.02,1.22,0,{c:0x14181a}).box('plain',.1,.2,.12,-.2,1.14,0,{c:0x14181a}).box('gold',.3,.03,.125,.04,1.22,0,{c:0xd8a53a}).cyl('plain',.025,.03,.09,.12,1.33,0,{c:0xd8433a,seg:8});
  k.box('wood',.36,.05,.36,0,.48,.75,{c:0x8a6038});for(const x of [-.14,.14])for(const z of [.6,.9])k.cyl('wood',.02,.02,.46,x,.23,z,{c:0x6b4a2c,seg:5});
  g.add(k.build());
  const hand=sub(g,.36,1.2,0,d=>{d.cyl('metal',.13,.13,.04,0,0,0,{rz:HP,c:0xb9bec0,seg:18}).box('plain',.05,.2,.02,0,0,0,{c:0x333333});}),big=sub(g,.56,.35,0,d=>{d.torus('metal',.26,.02,0,0,0,{ry:HP,c:0x1e2423,seg:24});for(let i=0;i<3;i++)d.box('metal',.02,.5,.02,0,0,0,{rx:i*1.047,c:0x1e2423});});
  const needle=sub(g,-.2,1,0,d=>{d.cyl('metal',.008,.004,.2,0,0,0,{c:0xdfe3e5,seg:6});});
  const ct=canvasTex(128,256,(c,w,h)=>{c.fillStyle='#e0563f';c.fillRect(0,0,w,h);for(let i=0;i<18;i++){const x=(i*47)%w,y=i*h/18;c.fillStyle=['#fff3da','#f2c14e','#2f7f7a'][i%3];for(let j=0;j<5;j++){c.beginPath();c.arc(x+Math.cos(j*1.256)*9,y+Math.sin(j*1.256)*9,6,0,7);c.fill();}}},{repeat:[1,1]});
  const cl=new THREE.Mesh(new THREE.PlaneGeometry(.4,1.1),new THREE.MeshStandardMaterial({map:ct,roughness:.95,side:THREE.DoubleSide}));cl.rotation.x=-HP;cl.position.set(-.2,.925,.05);g.add(cl);
  g.position.set(8.9,0,-6.9);g.rotation.y=-HP;reg(g,1946,2008);
  def('sewing',{name:'腳踏縫紉機',tag:'機具',obj:g,inY:1946,outY:2008,year:1960,cam:[[6.2,2,-9.4],[8.7,.8,-6.9]],
    desc:'永樂市場的布剪好，旁邊就能車縫。調整踩踏速度，看飛輪、針桿和布料一起動。',
    gauges:[{label:'轉速',unit:'RPM',min:0,max:600,zones:[[180,420,'good'],[520,600,'warn']],get:()=>SW.rpm}],readouts:[['已縫',()=>Math.floor(SW.st)+' 針'],['布長',()=>(SW.st*.0025).toFixed(2)+' m']],
    controls:[{type:'range',label:'踩踏',min:0,max:600,step:10,get:()=>SW.want,set:v=>SW.want=v},{type:'button',label:()=>SW.want?'停下':'開始車縫',primary:true,run:()=>{SW.want=SW.want?0:300;}}],
    update(dt){SW.rpm+=(SW.want-SW.rpm)*dt*2;const w=SW.rpm/60*6.28*dt,o=Math.floor(SW.st);SW.st+=SW.rpm/60*dt;hand.rotation.x+=w;big.rotation.x+=w*.4;needle.position.y=1.0+Math.abs(Math.sin(SW.st*Math.PI))*.07;ct.offset.y+=SW.rpm*dt*.00006;if(Math.floor(SW.st)!==o&&active==='sewing')sfx('stitch');}});
  /* 布瀑 */
  const f=new THREE.Group(),cols=[0xe0563f,0xf2c14e,0x3f86a8,0xe88ca0,0x6fa648,0x8a5fc0,0xf28c4a,0x3fb0a8,0xf3efe4];
  cols.forEach((c,i)=>{const t=canvasTex(128,512,(g2,w,h)=>{g2.fillStyle='#'+c.toString(16).padStart(6,'0');g2.fillRect(0,0,w,h);const m=i%3;g2.globalAlpha=.85;for(let j=0;j<40;j++){g2.fillStyle=j%2?'#fff6e2':'#2a3d4a';const x=(j*53)%w,y=j*13;if(m===0){for(let q=0;q<5;q++){g2.beginPath();g2.arc(x+Math.cos(q*1.256)*8,y+Math.sin(q*1.256)*8,5,0,7);g2.fill();}}else if(m===1)g2.fillRect(0,j*26,w,j%2?5:2);else{g2.beginPath();g2.arc(x,y,5,0,7);g2.fill();}}});
    const g3=new THREE.PlaneGeometry(1.15,4.6,5,16),m=new THREE.Mesh(g3,new THREE.MeshStandardMaterial({map:t,roughness:.95,side:THREE.DoubleSide}));m.rotation.y=-HP;m.position.set(10.9,5.2,-14.2+i*1.3);m.castShadow=true;f.add(m);drapes.push(m);});
  const pk=new Kit();pk.cyl('wood',.05,.05,12.6,10.9,7.5,-9,{rx:HP,c:0x6b4a2c,seg:8});f.add(pk.build());reg(f,1946,1998);
}
/* ========== 6. 街邊磅秤 ========== */
const SC={x:-4.75,z:-1.9,kg:0,show:0};
function scale(){
  const g=new THREE.Group(),k=new Kit();
  k.box('metal',1.1,.12,.9,0,.2,0,{c:0x3f6b57}).box('metal',1.2,.14,1,0,.07,0,{c:0x2a2d30}).box('metal',.16,1.5,.16,-.62,.85,0,{c:0x3f6b57}).cyl('metal',.36,.36,.14,-.62,1.75,0,{rz:HP,c:0x3f6b57,seg:26});
  g.add(k.build());const set=dial(g,-.54,1.75,0,.31,'kg',100,HP,[]);g.position.set(SC.x,.07,SC.z);reg(g,1880);
  P.staticBox(.55,.06,.45,SC.x,.27,SC.z);P.staticBox(.1,.9,.1,SC.x-.62,.9,SC.z);
  def('scale',{name:'街邊磅秤',tag:'儀表',obj:g,inY:1880,outY:9999,year:1960,cam:[[-.6,2.9,1.2],[-4.9,1,-1.9]],
    desc:'拖曳旁邊的麻袋、布捲或水果放到秤臺上，指針會依物理引擎算出的質量轉動。',
    gauges:[{label:'重量',unit:'kg',min:0,max:100,zones:[[85,100,'warn']],get:()=>SC.show}],readouts:[['換算',()=>(SC.show/.6).toFixed(1)+' 台斤']],
    controls:[{type:'button',label:'放上一袋',primary:true,run(){const b=P.bodies.find(b=>b.on&&b.opt.sack&&!onScale(b));if(!b){say('附近的麻袋都在秤上了。');return;}b.body.setTranslation({x:SC.x+(Math.random()-.5)*.3,y:1.5+SC.n*.35,z:SC.z+(Math.random()-.5)*.2},true);b.body.setLinvel({x:0,y:0,z:0},true);}},{type:'button',label:'清空',run(){for(const b of P.bodies)if(onScale(b))P.resetBody(b);}}],
    update(dt){let w=0,n=0;for(const b of P.bodies)if(b.on&&b!==P.hold.e&&onScale(b)){w+=b.opt.kg||0;n++;}SC.n=n;SC.kg=w;SC.show+=(w-SC.show)*Math.min(1,dt*4);set(SC.show+(Math.abs(w-SC.show)>.5?Math.sin(S.elapsed*16)*.8:0));}});
}
const onScale=b=>{const p=b.mesh.position;return Math.abs(p.x-SC.x)<.75&&Math.abs(p.z-SC.z)<.62&&p.y>.3&&p.y<2.4;};

/* ========== 7. 廟埕：香爐、廟鐘、擲筊 ========== */
const MB={b:[],wait:0,res:'尚未擲筊',n:[0,0,0]};let bell,incense=[];
function templeCourt(){
  const g=new THREE.Group(),k=new Kit();
  k.box('stone',1.1,.5,1.1,0,.25,0,{c:0xb9b3a6}).lathe('gold',[[0,0],[.3,0],[.5,.22],[.54,.5],[.46,.58],[.5,.66],[.42,.66],[.4,.5],[0,.46]],0,.62,0,{c:0xa8802c,seg:26});
  for(const a of [0,2.09,4.19])k.cyl('gold',.06,.08,.3,Math.cos(a)*.32,.6,Math.sin(a)*.32,{c:0xa8802c,seg:8});for(const s of [-1,1])k.torus('gold',.16,.035,0,1.28,s*.56,{ry:HP,c:0xc99a3c,seg:14});
  for(let i=0;i<14;i++){const a=i*2.4,r=.05+(i%5)*.06;k.cyl('wood',.008,.008,.5,Math.cos(a)*r,1.36,Math.sin(a)*r,{c:0xb0452e,seg:4,rx:(i%3-1)*.08}).sph('neon',.013,Math.cos(a)*r,1.61,Math.sin(a)*r+(i%3-1)*.02,{c:0xff5a1a,seg:5,seg2:4});}
  g.add(k.build());g.position.set(6.1,0,5.3);scene.add(g);g.userData.machine='bell';
  for(let i=0;i<9;i++){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:puffTex(),transparent:true,opacity:0,depthWrite:false,color:0xe8e4dc}));m.userData.t=i/9;scene.add(m);incense.push(m);}
  const r=new THREE.Group(),kr=new Kit();for(const s of [-1,1])kr.box('wood',.12,2.1,.12,0,1.05,s*.6,{c:0x8a2416});kr.box('wood',.16,.14,1.6,0,2.1,0,{c:0x8a2416}).box('wood',.12,.1,1.2,0,.3,0,{c:0x8a2416});r.add(kr.build());
  bell=new THREE.Group();bell.position.y=2.02;sub(bell,0,-.72,0,b=>{b.lathe('gold',[[.36,0],[.34,.1],[.28,.32],[.25,.5],[.16,.6],[0,.62]],0,0,0,{c:0x8a6a2c,seg:22}).torus('gold',.34,.025,0,.08,0,{rx:HP,c:0xc99a3c,seg:22}).torus('gold',.05,.015,0,.66,0,{c:0xc99a3c});});r.add(bell);
  r.position.set(7,0,8.6);scene.add(r);
  let sw=0;
  def('bell',{name:'廟鐘',tag:'廟埕',obj:r,inY:1853,outY:9999,year:1928,cam:[[2.2,3.1,10.8],[6.9,1.4,7.2]],desc:'霞海城隍廟前的鐘與香爐（陳設為示意）。點一下敲鐘，鐘擺會自己慢慢停下來。',readouts:[],gauges:[{label:'擺動',unit:'°',min:0,max:40,get:()=>Math.abs(sw)*40}],
    controls:[{type:'button',label:'敲鐘',primary:true,async run(){if(!A.on)await enableSound(true);sw=1;sfx('temple');}}],
    update(dt,t){sw*=Math.exp(-dt*.5);bell.rotation.x=Math.sin(t*3.4)*sw*.5;
      for(const m of incense){const u=(m.userData.t+=dt*.16)%1;m.position.set(6.1+Math.sin(u*6+t*.4)*.16*u,1.6+u*2.6,5.3+u*.7);m.scale.setScalar(.18+u*.9);m.material.opacity=Math.sin(u*Math.PI)*.2;}}});
  /* 擲筊 */
  const mat=new THREE.MeshStandardMaterial({color:0xb02818,roughness:.45});
  const sh=new THREE.Shape();sh.absarc(0,0,.2,0,Math.PI,false);sh.quadraticCurveTo(0,.14,.2,0);
  const geo=new THREE.ExtrudeGeometry(sh,{depth:.012,bevelEnabled:true,bevelThickness:.05,bevelSize:-.035,bevelOffset:0,bevelSegments:5,curveSegments:16});geo.translate(0,-.1,0);
  const pos=geo.attributes.position;for(let i=0;i<pos.count;i++)if(pos.getZ(i)<0)pos.setZ(i,0);geo.computeVertexNormals();
  const pts=new Float32Array(pos.array);
  for(const s of [-1,1]){const m=new THREE.Mesh(geo,mat);m.castShadow=true;m.position.set(5.1+s*.22,.1,2.75);m.rotation.set(-HP,0,s*.4);scene.add(m);m.userData.machine='moon';
    MB.b.push(P.addBody(m,P.RAPIER.ColliderDesc.convexHull(pts).setDensity(300),{manual:true,kind:'筊',bounce:.35,damp:.1,adamp:.25,ccd:true}));}
  const mt=new Kit();mt.box('cloth',1.7,.03,1.5,5.1,.085,2.75,{c:0x8a2416}).box('cloth',1.5,.034,1.3,5.1,.086,2.75,{c:0xc98a3c});scene.add(mt.build());
  const up=new THREE.Vector3();
  def('moon',{name:'擲筊',tag:'廟埕',obj:MB.b[0].mesh,inY:1853,outY:9999,year:2026,cam:[[2.7,2.9,4.4],[5.1,.2,2.75]],desc:'擲筊是向神明請示的方式。這裡用物理引擎讓兩片筊真的落地翻滾，再依正反判讀。只是文化體驗，實際參拜請到廟裡。',
    gauges:[],readouts:[['結果',()=>MB.res],['聖筊',()=>MB.n[0]+' 次'],['笑筊',()=>MB.n[1]+' 次'],['陰筊',()=>MB.n[2]+' 次']],
    controls:[{type:'button',label:'擲筊',primary:true,run(){MB.res='落地中…';MB.wait=.8;MB.b.forEach((e,i)=>{const R=()=>Math.random()-.5,q=new THREE.Quaternion().setFromEuler(new THREE.Euler(R()*6,R()*6,R()*6));e.body.setTranslation({x:4.9+i*.4,y:1.25,z:2.75},true);e.body.setRotation(q,true);e.body.setLinvel({x:R()*.7,y:1+Math.random(),z:R()*.7},true);e.body.setAngvel({x:R()*22,y:R()*10,z:R()*22},true);});sfx('wood');}}],
    update(dt){if(MB.wait<=0)return;MB.wait-=dt;if(MB.wait>0)return;
      const still=MB.b.every(e=>{const v=e.body.linvel(),w=e.body.angvel();return Math.hypot(v.x,v.y,v.z)<.06&&Math.hypot(w.x,w.y,w.z)<.2;});if(!still){MB.wait=.15;return;}
      const f=MB.b.map(e=>up.set(0,0,1).applyQuaternion(e.mesh.quaternion).y);/* 凸面法線朝 +Z */
      if(f.some(v=>Math.abs(v)<.5)){MB.res='筊立起來了，再擲一次';MB.wait=0;return;}
      const a=f[0]>0,b=f[1]>0,i=a!==b?0:(a?2:1);MB.n[i]++;MB.res=['聖筊（一正一反，表示同意）','笑筊（兩平面朝上，表示再想想）','陰筊（兩凸面朝上，表示不同意）'][i];sfx(i?'wood':'good');}});
}
/* ========== 8. 義式咖啡機 ========== */
const CF={bar:0,temp:93,ml:0,t:0,cups:0};
function coffee(){
  const g=new THREE.Group(),k=new Kit();
  k.box('wood',1.9,.95,.65,0,.48,0,{c:0x6b4a30}).box('stone',2,.06,.75,0,.98,0,{c:0xd9d4c8}).box('metal',.95,.42,.5,-.2,1.36,0,{c:0xb8482f}).box('metal',1,.05,.55,-.2,1.6,0,{c:0xd4d8da}).box('metal',.9,.05,.42,-.2,1.05,.04,{c:0x55595c});
  for(const x of [-.42,.02])k.cyl('metal',.065,.065,.08,x,1.24,.22,{c:0xd4d8da,seg:14}).cyl('wood',.02,.026,.22,x,1.2,.4,{rx:HP-.1,c:0x2a1a10,seg:8});
  for(let i=0;i<4;i++)k.cyl('plain',.045,.035,.07,-.5+i*.2,1.66,0,{c:0xfdfaf2,seg:12});k.cyl('metal',.1,.07,.3,.55,1.15,0,{c:0x2a2d30,seg:14}).cyl('glass',.11,.08,.22,.55,1.42,0,{c:0x5a3a22,seg:14}).cyl('plain',.05,.038,.08,.02,1.12,.22,{c:0xfdfaf2,seg:14});
  g.add(k.build());const set=dial(g,-.2,1.4,.256,.1,'bar',16,0,[[8,10,'#2d8a4e']]);
  const str=sub(g,.02,1.17,.22,s=>s.cyl('plain',.008,.008,.1,0,0,0,{c:0x3a1c0c,seg:6}));str.visible=false;
  g.position.set(-4.95,.07,-8.2);g.rotation.y=HP;reg(g,2010);
  def('coffee',{name:'義式咖啡機',tag:'機具',obj:g,inY:2010,outY:9999,year:2026,cam:[[-1.4,2.5,-6.6],[-5,1.2,-8.2]],desc:'老屋咖啡館的日常。按下萃取，壓力升到約 9 bar，咖啡就會流出來。',
    gauges:[{label:'壓力',unit:'bar',min:0,max:16,zones:[[8,10,'good'],[13,16,'warn']],get:()=>CF.bar},{label:'水溫',unit:'°C',min:60,max:110,zones:[[90,96,'good']],get:()=>CF.temp}],readouts:[['萃取量',()=>CF.ml.toFixed(0)+' ml'],['今日',()=>CF.cups+' 杯']],
    controls:[{type:'button',label:()=>CF.t>0?'萃取中…':'萃取一杯',primary:true,run(){if(CF.t<=0){CF.t=7;CF.ml=0;sfx('steam');}}}],
    update(dt,t){const on=CF.t>0;CF.bar+=((on?9.1+Math.sin(t*7)*.15:0)-CF.bar)*dt*2.4;CF.temp+=((on?91.5:93.5)-CF.temp)*dt*.5;str.visible=on&&CF.bar>5;if(on){CF.t-=dt;if(CF.bar>5)CF.ml+=dt*5.6;if(CF.t<=0){CF.cups++;sfx('good');if(active==='coffee')say('一杯濃縮咖啡完成。');}}set(CF.bar);}});
}
/* ========== 煙 ========== */
let _puff;
export function puffTex(){return _puff||(_puff=canvasTex(64,64,(g,w)=>{const r=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);r.addColorStop(0,'rgba(255,255,255,.9)');r.addColorStop(.5,'rgba(255,255,255,.35)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,w,w);}));}
const smokes=[];
function smoke(n,src,size,rate,color=0xd9d4cc){const l=[];for(let i=0;i<n;i++){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:puffTex(),transparent:true,opacity:0,depthWrite:false,color}));m.visible=false;scene.add(m);l.push({m,u:i/n,x:0,y:0,z:0});}smokes.push({l,src,size,rate});}
const tone=new THREE.Color();
function animSmoke(dt){
  for(const s of smokes){const p=s.src();for(const q of s.l){if(p)q.u+=dt*s.rate;if(q.u>=1&&p){q.u%=1;q.x=p[0];q.y=p[1];q.z=p[2];q.ok=1;}
    q.m.visible=!!p&&!!q.ok;if(!q.m.visible)continue;const u=q.u;q.m.position.set(q.x+u*2.6,q.y+u*5.2,q.z+u*1.4);q.m.scale.setScalar(s.size*(.5+u*2.6));q.m.material.opacity=.5*(1-u)*Math.min(1,u*8);q.m.material.color.setScalar(lerp(.86,.2,S.night*.9));}}
}
export let active=null;
export const setActive=id=>{active=id;};
export function buildMachines(){
  crane();roaster();locomotive();music();sewing();scale();templeCourt();coffee();
  smoke(16,()=>S.year>1868&&S.year<1940?[-25.8,14.2,.2]:null,1.5,.14);
  smoke(16,()=>train.g.visible&&S.year<=1966?[-29.3,3.9,train.z+2.9]:null,1,.42+0);
}
export function animateMachines(dt,t){
  for(const id in machines){const m=machines[id];if(m.update&&S.year>=m.inY-1&&S.year<=m.outY+1)m.update(dt,t);}
  animSmoke(dt);
  if(drapes[0].parent.visible&&!S.reduced)drapes.forEach((d,i)=>{const p=d.geometry.attributes.position;for(let v=0;v<p.count;v++){const y=p.getY(v),k=(2.3-y)/4.6;p.setZ(v,Math.sin(y*2+i+t*1.7)*.16*k+Math.sin(p.getX(v)*5+i)*.05);}p.needsUpdate=true;});
}
