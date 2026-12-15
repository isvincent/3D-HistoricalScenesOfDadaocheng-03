/* 場景中的顯示器：每個年代各有一種，內容取自場景即時狀態 */
import * as THREE from 'three';
import {scene,camera,renderer,Q} from '../core/engine.js';
import {Kit} from '../core/kit.js';
import {S} from '../core/state.js';
import {canvasTex,SANS,SERIF} from '../core/textures.js';
import {reg} from './city.js';
import {train} from './river.js';
import {def} from './machines.js';
import {ERAS,eraOf} from '../data/eras.js';

const HP=Math.PI/2,pad=n=>String(n).padStart(2,'0');
const ctx=t=>t.image.getContext('2d');
const updates=[];
/* 臺北時間 */
const tf=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Taipei',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
export const taipei=()=>tf.format(new Date()).split(':').map(Number);

/* ---------- 街鐘 ---------- */
function clock(){
  const g=new THREE.Group(),k=new Kit();
  k.box('stone',.8,.35,.8,0,.17,0,{c:0xb9b3a6}).cyl('metal',.1,.16,3.3,0,2,0,{c:0x1d3b34,seg:14}).sph('metal',.17,0,.5,0,{c:0x1d3b34}).cyl('metal',.5,.5,.36,0,4.1,0,{rx:HP,c:0x1d3b34,seg:30}).geo('metal',new THREE.ConeGeometry(.22,.35,12),0,4.75,0,{c:0xc99a3c}).torus('gold',.5,.04,0,4.1,.18,{c:0xc99a3c,seg:30}).torus('gold',.5,.04,0,4.1,-.18,{c:0xc99a3c,seg:30});
  g.add(k.build());
  const ft=canvasTex(256,256,(c,w)=>{const m=w/2;c.fillStyle='#f8f1dc';c.beginPath();c.arc(m,m,m,0,7);c.fill();c.fillStyle='#1d1f21';c.textAlign='center';c.textBaseline='middle';c.font=`700 30px ${SERIF}`;for(let i=1;i<=12;i++){const a=i/6*Math.PI-HP;c.fillText(i,m+Math.cos(a)*92,m+Math.sin(a)*92);}for(let i=0;i<60;i++){const a=i/30*Math.PI;c.fillRect(m+Math.cos(a)*117-1.5,m+Math.sin(a)*117-1.5,i%5?3:6,i%5?3:6);}c.font=`700 17px ${SERIF}`;c.fillText('大稻埕',m,m+42);});
  const hands=[];
  for(const s of [0,1]){const f=new THREE.Group();f.rotation.y=s*Math.PI;g.add(f);f.add(Object.assign(new THREE.Mesh(new THREE.CircleGeometry(.46,36),new THREE.MeshStandardMaterial({map:ft,emissiveMap:ft,emissive:0xffffff,emissiveIntensity:.12}))));f.children[0].position.set(0,4.1,.185);
    const h=[[.05,.24,0x1d1f21],[.035,.36,0x1d1f21],[.012,.38,0xc8281a]].map(([w,l,c],i)=>{const p=new THREE.Group();p.position.set(0,4.1,.2+i*.008);p.add(new THREE.Mesh(new THREE.PlaneGeometry(w,l).translate(0,l*.42,0),new THREE.MeshBasicMaterial({color:c})));f.add(p);return p;});hands.push(h);}
  g.position.set(5.2,0,16.7);reg(g,1908);
  updates.push(()=>{const [h,m,s]=taipei();for(const q of hands){q[0].rotation.z=-((h%12)+m/60)/6*Math.PI;q[1].rotation.z=-(m+s/60)/30*Math.PI;q[2].rotation.z=-s/30*Math.PI;}});
  def('clock',{name:'路口街鐘',tag:'顯示器',obj:g,inY:1908,outY:9999,year:1928,cam:[[3.2,3.7,11.4],[5.2,3.3,16.7]],desc:'指針顯示臺北的實際時間。街鐘是摩登年代街景的想像，位置為示意。',readouts:[['臺北時間',()=>taipei().map(pad).join(':')]],gauges:[],controls:[]});
}
/* ---------- 永樂座跑馬燈泡 ---------- */
function marquee(){
  const pts=[];for(let i=0;i<24;i++)pts.push([-3+i*.261,.42,1.9]);for(let i=0;i<24;i++)pts.push([-3+i*.261,-.3,1.95]);
  const im=new THREE.InstancedMesh(new THREE.SphereGeometry(.075,8,6),new THREE.MeshBasicMaterial({color:0xffffff}),pts.length),m=new THREE.Matrix4(),c=new THREE.Color();
  pts.forEach((p,i)=>{im.setMatrixAt(i,m.makeTranslation(...p));im.setColorAt(i,c.set(0xffc46a));});
  const g=new THREE.Group();g.add(im);
  const pt=canvasTex(512,128,(x,w,h)=>{x.fillStyle='#fff3da';x.fillRect(0,0,w,h);x.fillStyle='#8a1c12';x.font=`900 62px ${SERIF}`;x.textAlign='center';x.textBaseline='middle';x.fillText('本日上演　歌仔戲',w/2,h/2+3);});
  const bd=new THREE.Mesh(new THREE.PlaneGeometry(5.6,.52),new THREE.MeshStandardMaterial({map:pt,emissiveMap:pt,emissive:0xffffff,emissiveIntensity:.5}));bd.position.set(0,.06,1.93);g.add(bd);
  g.position.set(-3.7,3.75,21);g.rotation.y=HP;reg(g,1915,1962);
  const st={on:true,sp:8};
  updates.push((dt,t)=>{if(!g.visible)return;for(let i=0;i<pts.length;i++){const a=st.on?((i+Math.floor(S.reduced?0:t*st.sp))%4===0?2.4:.55):.12;im.setColorAt(i,c.setRGB(a,a*.72,a*.34));}im.instanceColor.needsUpdate=true;bd.material.emissiveIntensity=st.on?.45+S.night*.5:.02;});
  def('marquee',{name:'永樂座燈牌',tag:'顯示器',obj:g,inY:1915,outY:1962,year:1928,cam:[[2.5,2.9,24.4],[-2.6,3.7,21]],desc:'戲院門口的燈泡追逐燈。調整速度，看整排燈泡跑起來。（戲碼為示意）',gauges:[{label:'跑燈速度',unit:'步/秒',min:0,max:20,get:()=>st.on?st.sp:0}],readouts:[['電燈',()=>st.on?'亮':'滅']],controls:[{type:'range',label:'速度',min:1,max:20,step:1,get:()=>st.sp,set:v=>st.sp=v},{type:'button',label:()=>st.on?'關燈':'開燈',primary:true,run:()=>{st.on=!st.on;}}]});
}
/* ---------- 車站翻牌看板 ---------- */
function flipboard(){
  const t=canvasTex(768,384,()=>{}),g=new THREE.Group(),k=new Kit();
  k.box('wood',3.4,1.9,.18,0,2.7,0,{c:0x2a2018}).box('wood',3.7,.14,.5,0,3.75,.05,{c:0x5a3a22});for(const x of [-1.5,1.5])k.box('wood',.14,3.7,.14,x,1.85,-.12,{c:0x5a3a22});g.add(k.build());
  const m=new THREE.Mesh(new THREE.PlaneGeometry(3.2,1.6),new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.4,roughness:.5}));m.position.set(0,2.7,.1);g.add(m);
  g.position.set(-26.3,.06,18.6);g.rotation.y=HP*.62;reg(g,1901,1988);
  const eta=()=>{const d=(8-train.z+218)%218;return train.v<.3?null:Math.round(d/Math.max(train.v,.5));};
  const row=()=>{const e=eta();return [['淡水線','大稻埕'],['開往','淡　水'],['狀態',e==null?'停　車':Math.abs(train.z-8)<9?'進站中':`約${String(e).padStart(3,'　')}秒`],['時速',String(Math.round(train.v*3.6)).padStart(2,'0')+' KM']];};
  let cur=Array(4).fill('　　　　　　'),acc=0;const CH='大稻埕淡水茶布河站橋0123456789';
  updates.push(dt=>{if(!g.visible)return;acc+=dt;if(acc<.09)return;acc=0;
    const R=row(),x=ctx(t);let ch=false;const next=R.map((r,i)=>[...r[1].padEnd(6,'　')].map((c,j)=>{const o=[...cur[i]][j];if(o===c)return c;ch=true;return Math.random()<.3?c:CH[Math.random()*CH.length|0];}).join(''));
    if(!ch&&!flipboard.first)return;flipboard.first=0;cur=next;
    x.fillStyle='#15130f';x.fillRect(0,0,768,384);x.textBaseline='middle';
    R.forEach((r,i)=>{const y=14+i*91;x.fillStyle='#d8a53a';x.font=`700 40px ${SANS}`;x.textAlign='left';x.fillText(r[0],22,y+42);[...cur[i]].slice(0,6).forEach((c,j)=>{const X=196+j*92;x.fillStyle='#26231d';x.fillRect(X,y,84,78);x.fillStyle='#f7f1e0';x.textAlign='center';x.font=`700 54px ${SANS}`;x.fillText(c,X+42,y+42);x.fillStyle='#0c0b09';x.fillRect(X,y+38,84,3);});});
    t.needsUpdate=true;});
  flipboard.first=1;
  def('flip',{name:'淡水線翻牌看板',tag:'顯示器',obj:g,inY:1901,outY:1988,year:1960,cam:[[-24.5,3,24],[-26.3,2.2,18.6]],desc:'看板和軌道上的火車連動：你在火車控制臺加速，這裡的到站秒數就會跟著變。（班次為場景示意）',readouts:[['距離進站',()=>{const e=eta();return e==null?'停車中':e+' 秒';}],['火車時速',()=>(train.v*3.6).toFixed(0)+' km/h']],gauges:[],controls:[]});
}
/* ---------- 電視牆：播放廟埕即時畫面 ---------- */
let rt,cam2,tvs=[],tvMat;const TV={ch:0,acc:0};
const SHOTS=[['廟埕',[-3,4.2,13.5],[9,3.2,4]],['永樂市場',[1.5,4,-1],[13,4,-10]],['淡水河',[-27,5,14],[-44,2,-8]]];
function tv(){
  rt=new THREE.WebGLRenderTarget(256,192);cam2=new THREE.PerspectiveCamera(50,4/3,.5,240);
  tvMat=new THREE.ShaderMaterial({uniforms:{m:{value:rt.texture},t:{value:0},on:{value:1},bw:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D m;uniform float t,on,bw;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
    void main(){vec2 p=u*2.-1.;vec2 q=u+p*dot(p,p)*.035;vec3 c=texture2D(m,clamp(q,0.,1.)).rgb;c=pow(max(c,0.),vec3(.45));float l=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(l*.92,l,l*1.06),bw);
    c*=.82+.18*sin(u.y*420.);c+=(h(u*300.+t)-.5)*.09;c+=.06*smoothstep(.06,0.,abs(fract(u.y-t*.23)-.5));float v=1.-dot(p,p)*.28;gl_FragColor=vec4(c*v*on*1.15,1.);}`});
  const g=new THREE.Group(),k=new Kit();k.box('wood',2.9,.7,.7,0,.35,0,{c:0x6b4a30});
  [[-.82,1.12,.95],[.5,1.12,1.15],[-.2,1.9,.85]].forEach(([x,y,s])=>{k.box('wood',1.02*s,.8*s,.62*s,x,y,0,{c:0x7a4a2a}).box('plain',.74*s,.6*s,.04,x-.1*s,y,.31*s,{c:0x14181a}).cyl('metal',.05*s,.05*s,.04,x+.39*s,y+.2*s,.32*s,{rx:HP,c:0xd4d8da}).cyl('metal',.05*s,.05*s,.04,x+.39*s,y+.04*s,.32*s,{rx:HP,c:0xd4d8da});
    const p=new THREE.Mesh(new THREE.PlaneGeometry(.66*s,.5*s),tvMat);p.position.set(x-.1*s,y,.31*s+.025);g.add(p);});
  for(const q of [-.5,.5])k.cyl('metal',.008,.008,.7,-.2+q*.3,2.55,0,{rz:-q*.9,c:0xcfd3d5,seg:5});
  g.add(k.build());g.position.set(5.75,.07,30.6);g.rotation.y=-HP;reg(g,1962,1998);tvs.push(g);
  def('tv',{name:'電器行電視牆',tag:'顯示器',obj:g,inY:1962,outY:1998,year:1970,cam:[[2.4,2.5,29.6],[5.8,1.4,30.6]],desc:'電視裡播的是這個場景的另一個即時鏡頭，畫面會跟著你調整的年代與天氣一起改變。1980 年以後變成彩色。',readouts:[['頻道',()=>SHOTS[TV.ch][0]],['畫面',()=>S.year<1980?'黑白':'彩色']],gauges:[],controls:[{type:'button',label:'轉臺',primary:true,run:()=>{TV.ch=(TV.ch+1)%3;TV.acc=9;}}]});
}
/** 電視畫面：靠近時才更新，避免浪費效能 */
export function renderTV(dt){
  if(!tvs[0].visible||S.compare)return;
  TV.acc+=dt;tvMat.uniforms.t.value=S.elapsed%10;tvMat.uniforms.bw.value=S.year<1980?1:0;
  const d=camera.position.distanceTo(tvs[0].position);if(d>34||TV.acc<(Q.level==='low'?1.2:.2))return;TV.acc=0;
  const s=SHOTS[TV.ch];cam2.position.set(...s[1]);cam2.lookAt(...s[2]);tvs[0].visible=false;
  const tm=renderer.toneMapping;renderer.toneMapping=THREE.NoToneMapping;
  renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,cam2);renderer.setRenderTarget(null);renderer.toneMapping=tm;tvs[0].visible=true;
}
/* ---------- 市場 LED 跑馬燈 ---------- */
function led(){
  const W=2048,H=64,t=canvasTex(W,H,()=>{},{repeat:[.32,1]});let key='';
  t.magFilter=THREE.NearestFilter;
  const m=new THREE.MeshBasicMaterial({map:t});const g=new THREE.Group(),k=new Kit();k.box('metal',7.6,.86,.2,0,0,0,{c:0x15181a});g.add(k.build());
  const p=new THREE.Mesh(new THREE.PlaneGeometry(7.36,.66),m);p.position.z=.11;g.add(p);g.position.set(10.6,5.15,-9);g.rotation.y=-HP;reg(g,1995);
  const msg=()=>{const [h,mi]=taipei();return `永樂市場　歡迎光臨　　臺北時間 ${pad(h)}:${pad(mi)}　　場景年份 ${Math.round(S.year)}　　街上 ${S.peopleShown} 人　${S.vehiclesShown} 輛車　　一樓市場・二樓布市・三樓裁縫　　`;};
  let acc=9;updates.push((dt)=>{if(!g.visible)return;acc+=dt;if(acc>2){acc=0;const s=msg();if(s!==key){key=s;const x=ctx(t);x.fillStyle='#120604';x.fillRect(0,0,W,H);x.font=`700 46px ${SANS}`;x.textBaseline='middle';x.fillStyle='#ff6a2a';x.save();const w=x.measureText(s).width;x.scale(W/w,1);x.fillText(s,0,H/2+2);x.restore();x.fillStyle='rgba(0,0,0,.5)';for(let i=0;i<W;i+=4)x.fillRect(i,0,1,H);for(let j=0;j<H;j+=4)x.fillRect(0,j,W,1);t.needsUpdate=true;}}
    if(!S.reduced)t.offset.x=(t.offset.x+dt*.045)%1;m.color.setScalar(1.1+S.night*.8);});
  def('led',{name:'市場 LED 跑馬燈',tag:'顯示器',obj:g,inY:1995,outY:9999,year:2026,cam:[[-1.4,6,-9],[10.6,5.1,-9]],desc:'字幕即時讀取場景資料：臺北時間、年份、街上的人數和車輛數。（樓層說明為簡化示意）',readouts:[['行人',()=>S.peopleShown+' 人'],['車輛',()=>S.vehiclesShown+' 輛']],gauges:[],controls:[]});
}
/* ---------- 導覽資訊站 ---------- */
export const hooks={openMap:()=>{}};
function kiosk(){
  const t=canvasTex(384,640,()=>{}),g=new THREE.Group(),k=new Kit();
  k.box('metal',1.05,2.2,.18,0,1.15,0,{c:0x10303c}).box('metal',1.2,.12,.5,0,.06,0,{c:0x2a2d30}).box('plain',1.07,.1,.2,0,2.22,0,{c:0xd8432f});g.add(k.build());
  const p=new THREE.Mesh(new THREE.PlaneGeometry(.9,1.5),new THREE.MeshBasicMaterial({map:t}));p.position.set(0,1.3,.095);g.add(p);g.position.set(-4.95,.06,9.25);g.rotation.y=HP*.72;reg(g,2012);
  let acc=9;updates.push(dt=>{if(!g.visible)return;acc+=dt;if(acc<1)return;acc=0;const x=ctx(t),[h,m,s]=taipei(),e=ERAS[eraOf(S.year)];
    x.fillStyle='#f5efe0';x.fillRect(0,0,384,640);x.fillStyle='#10303c';x.fillRect(0,0,384,96);x.fillStyle='#fff';x.font=`900 38px ${SERIF}`;x.textAlign='left';x.textBaseline='middle';x.fillText('大稻埕導覽站',22,50);
    x.fillStyle='#6fa3b0';x.fillRect(22,118,60,270);x.fillStyle='#e6dcc4';x.fillRect(82,118,280,270);x.strokeStyle='#d8432f';x.lineWidth=9;x.beginPath();x.moveTo(214,118);x.lineTo(214,388);x.stroke();x.strokeStyle='#b8ab8c';x.lineWidth=7;for(const X of [142,306]){x.beginPath();x.moveTo(X,118);x.lineTo(X,388);x.stroke();}x.beginPath();x.moveTo(82,296);x.lineTo(362,296);x.stroke();
    x.fillStyle='#10303c';x.font=`700 20px ${SANS}`;x.fillText('迪化街',224,150);x.fillText('城隍廟',250,264);x.fillText('永樂市場',250,216);x.fillText('碼頭',90,232);x.fillStyle='#d8432f';x.beginPath();x.arc(204,284,9+(s%2)*3,0,7);x.fill();
    x.fillStyle='#10303c';x.font=`900 66px ${SANS}`;x.fillText(`${pad(h)}:${pad(m)}`,22,448);x.font=`700 25px ${SANS}`;x.fillText(`${Math.round(S.year)} 年・${e.kicker}`,22,508);x.fillText(`行人 ${S.peopleShown}　車輛 ${S.vehiclesShown}`,22,546);x.fillStyle='#d8432f';x.fillRect(22,574,340,48);x.fillStyle='#fff';x.textAlign='center';x.fillText('點我開啟真實地圖',192,599);t.needsUpdate=true;});
  def('kiosk',{name:'導覽資訊站',tag:'顯示器',obj:g,inY:2012,outY:9999,year:2026,cam:[[-.9,2.2,12.2],[-4.95,1.3,9.25]],desc:'觸控導覽站，可開啟真實街道地圖，並疊上 1904 與 1921 年的歷史地圖對照。',readouts:[],gauges:[],controls:[{type:'button',label:'開啟古今地圖',primary:true,run:()=>hooks.openMap()}]});
}
export function buildDisplays(){clock();marquee();flipboard();tv();led();kiosk();}
export function animateDisplays(dt,t){for(const f of updates)f(dt,t);}
