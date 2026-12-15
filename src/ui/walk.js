/* 街道漫步（第一人稱） */
import * as THREE from 'three';
import {S} from '../core/state.js';
import {canvas,camera,controls,setShadowFocus} from '../core/engine.js';
import {ERAS,eraOf} from '../data/eras.js';
import {LANDMARKS} from '../data/places.js';
import {hold} from '../core/physics.js';
import {$,showPanel} from './dom.js';
import {toast,closeModal,openHotspot} from './base.js';
import {stopCam} from './camera.js';
import {stopTour} from './tour.js';
import {exitCompare} from './modes.js';
import {route,endRoute} from './learn.js';
import {openLandmarkCard} from './places.js';

export let walk={on:false,pos:new THREE.Vector3(0,1.7,32),yaw:0,pitch:-0.03,keys:{},joy:{x:0,y:0},saved:null,promptKey:"",promptAct:null,bobT:0};
const WALK_ZONES=[ /* 可走範圍（x1,x2,z1,z2）：街道、騎樓與廟埕，建築不在範圍內 */
  [-3.9,3.9,-41,42],        /* 迪化街 */
  [-6,-3.9,-41,9.4],[-6,-3.9,17,42],[3.9,6,-41,1.6],[3.9,6,17,42], /* 騎樓 */
  [-34.8,40,9.6,16.8],      /* 民生西路 */
  [3.9,6.4,1.6,9.6],        /* 廟埕 */
  [3.9,10.3,-13,-5],        /* 永樂市場前 */
  [-20.2,-16.2,-41,42],     /* 貴德街 */
  [-35.2,-28,-41,42],       /* 河岸碼頭 */
  [23.4,29.6,-41,42]        /* 延平北路 */
];
export function walkable(x,z){
  for(var i=0;i<WALK_ZONES.length;i++){
    var r=WALK_ZONES[i];
    if(x>=r[0]&&x<=r[1]&&z>=r[2]&&z<=r[3])return true;
  }
  return false;
}
export function enterWalk(){
  if(walk.on){exitWalk();return;}
  stopTour();exitCompare();closeModal();
  if(route.key)endRoute(true);
  showPanel(null);
  walk.saved={pos:camera.position.clone(),tgt:controls.target.clone(),fov:camera.fov};
  walk.on=true;walk.pos.set(0,1.65,32);walk.yaw=0;walk.pitch=-0.03;walk.keys={};walk.joy={x:0,y:0};
  stopCam();controls.enabled=false;
  camera.fov=62;camera.updateProjectionMatrix();
  document.body.classList.add("walking");
  $("walkBtn").classList.add("on");$("walkBtn").textContent=(S.lang==="en")?"Exit Walk":"退出漫步";
  if(window.innerWidth<820){$("eraPanel").classList.add("collapsed");$("panelToggle").textContent=S.lang==="en"?"Show":"展開";}
  toast("漫步開始：沿迪化街往北走。拖時間軸換年代、走近地標看提示，按「退出漫步」回俯瞰。");
}
export function exitWalk(){
  if(!walk.on)return;
  walk.on=false;walk.keys={};walk.joy={x:0,y:0};
  document.body.classList.remove("walking");
  $("walkBtn").classList.remove("on");$("walkBtn").textContent=(S.lang==="en")?"Street Walk":"街道漫步";
  $("walkPrompt").style.display="none";walk.promptKey="";walk.promptAct=null;
  var knob=$("joyKnob");if(knob)knob.style.transform="";
  controls.enabled=true;setShadowFocus(-4,0,66);
  if(walk.saved){
    camera.position.copy(walk.saved.pos);
    controls.target.copy(walk.saved.tgt);
    camera.fov=walk.saved.fov;camera.updateProjectionMatrix();
  }
}
export function updateWalk(dt){
  var f=0,r=0,k=walk.keys;
  if(k.w||k.arrowup)f+=1;
  if(k.s||k.arrowdown)f-=1;
  if(k.d||k.arrowright)r+=1;
  if(k.a||k.arrowleft)r-=1;
  f+=-walk.joy.y;r+=walk.joy.x;
  var len=Math.hypot(f,r);
  if(len>1){f/=len;r/=len;len=1;}
  if(len>0.01){
    var speed=(k.shift?9:4.2)*len;
    var fx=-Math.sin(walk.yaw),fz=-Math.cos(walk.yaw);
    var rx=Math.cos(walk.yaw),rz=-Math.sin(walk.yaw);
    var mx=(fx*f+rx*r)*speed*dt,mz=(fz*f+rz*r)*speed*dt;
    if(walkable(walk.pos.x+mx,walk.pos.z))walk.pos.x+=mx;
    if(walkable(walk.pos.x,walk.pos.z+mz))walk.pos.z+=mz;
    walk.bobT+=dt*speed*1.35;
  }
  var bob=S.reduced?0:Math.sin(walk.bobT)*0.045*(len>0.01?1:0);
  setShadowFocus(walk.pos.x,walk.pos.z,30);
  camera.position.set(walk.pos.x,1.7+bob,walk.pos.z);
  var cp=Math.cos(walk.pitch);
  camera.lookAt(walk.pos.x-Math.sin(walk.yaw)*cp*10,
    1.7+bob+Math.sin(walk.pitch)*10,
    walk.pos.z-Math.cos(walk.yaw)*cp*10);
  updateWalkPrompt();
}
export function updateWalkPrompt(){
  var best=null,bestD=9.5,ei=eraOf(S.year);
  LANDMARKS.forEach(function(L,i){
    if(L.name==="迪化街")return;
    var d=Math.hypot(walk.pos.x-L.pos[0],walk.pos.z-L.pos[1]);
    if(d<bestD){bestD=d;best={key:"lm"+i,name:L.name,act:{type:"lm",i:i}};}
  });
  ERAS[ei].hotspots.forEach(function(h,i){
    var d=Math.hypot(walk.pos.x-h.pos[0],walk.pos.z-h.pos[2]);
    if(d<bestD){bestD=d;best={key:"hs"+ei+"-"+i,name:h.name,act:{type:"hs",ei:ei,i:i}};}
  });
  var btn=$("walkPrompt");
  if(!best){
    if(walk.promptKey){btn.style.display="none";walk.promptKey="";walk.promptAct=null;}
    return;
  }
  if(best.key!==walk.promptKey){
    walk.promptKey=best.key;walk.promptAct=best.act;
    btn.textContent="附近："+best.name+" — 點看說明";
  }
  btn.style.display=$("modalWrap").style.display==="flex"?"none":"block";
}
$("walkBtn").addEventListener("click",enterWalk);
$("walkExitBtn").addEventListener("click",exitWalk);
$("walkPrompt").addEventListener("click",function(){
  var a=walk.promptAct;if(!a)return;
  if(a.type==="lm")openLandmarkCard(a.i);else openHotspot(a.ei,a.i);
});
/* 漫步拖曳轉向（畫布上） */
export let dragLook=null;
canvas.addEventListener("pointerdown",function(e){
  if(!walk.on||hold.e)return;
  dragLook={id:e.pointerId,x:e.clientX,y:e.clientY};
});
canvas.addEventListener("pointermove",function(e){
  if(!walk.on||!dragLook||e.pointerId!==dragLook.id)return;
  walk.yaw-=(e.clientX-dragLook.x)*0.0052;
  walk.pitch-=(e.clientY-dragLook.y)*0.0042;
  walk.pitch=Math.max(-0.85,Math.min(0.85,walk.pitch));
  dragLook.x=e.clientX;dragLook.y=e.clientY;
});
["pointerup","pointercancel"].forEach(function(ev){
  canvas.addEventListener(ev,function(){dragLook=null;});
});
/* 虛擬搖桿 */
(function(){
  var joy=$("joystick"),knob=$("joyKnob"),active=null;
  function setKnob(dx,dy){knob.style.transform="translate("+dx+"px,"+dy+"px)";}
  function handle(e){
    var rect=joy.getBoundingClientRect();
    var dx=e.clientX-(rect.left+rect.width/2),dy=e.clientY-(rect.top+rect.height/2);
    var max=rect.width/2-14,d=Math.hypot(dx,dy);
    if(d>max){dx*=max/d;dy*=max/d;}
    setKnob(dx,dy);
    walk.joy.x=dx/max;walk.joy.y=dy/max;
  }
  joy.addEventListener("pointerdown",function(e){
    active=e.pointerId;joy.setPointerCapture(e.pointerId);handle(e);e.preventDefault();
  });
  joy.addEventListener("pointermove",function(e){
    if(active===e.pointerId)handle(e);
  });
  ["pointerup","pointercancel"].forEach(function(ev){
    joy.addEventListener(ev,function(){
      active=null;walk.joy.x=0;walk.joy.y=0;setKnob(0,0);
    });
  });
})();

