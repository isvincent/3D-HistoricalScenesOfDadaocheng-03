/* 鏡頭與年代補間（GSAP） */
import gsap from 'gsap';
import * as THREE from 'three';
import {camera,controls} from '../core/engine.js';
import {S} from '../core/state.js';
import {$} from './dom.js';
import {walk,exitWalk} from './walk.js';
import {applyYear} from './year.js';
import {follow} from '../world/machines.js';

export const VIEWS={street:{pos:[-19,31,57],tgt:[2,2,-12]},river:{pos:[-64,40,46],tgt:[0,2,-8]},temple:{pos:[-2.6,8.2,24],tgt:[10,3.6,3]}};
/** 直式螢幕把鏡頭拉遠，讓同樣的範圍能入鏡 */
export function viewPos(v){
  const a=window.innerWidth/window.innerHeight,f=a<.75?1.5:a<1.15?1.3:1,t=new THREE.Vector3(...v.tgt);
  return new THREE.Vector3(...v.pos).sub(t).multiplyScalar(f).add(t);
}
export const anim={cam:null,year:null};
export function stopCam(){if(anim.cam){anim.cam.kill();anim.cam=null;}}
export function moveCam(p1,t1,dur=2.2,done){
  stopCam();follow.on=false;
  const p0=camera.position.clone(),t0=controls.target.clone(),k={v:0};
  const a=p0.clone().sub(t0),b=p1.clone().sub(t1),la=a.length(),lb=b.length(),v=new THREE.Vector3();
  anim.cam=gsap.to(k,{v:1,duration:S.reduced?.01:dur,ease:'power2.inOut',onUpdate(){
    /* 沿弧線移動，避免穿過建築 */
    controls.target.lerpVectors(t0,t1,k.v);v.lerpVectors(a,b,k.v);
    const l=THREE.MathUtils.lerp(la,lb,k.v);if(v.lengthSq()>1e-4)v.setLength(l);
    camera.position.copy(controls.target).add(v);if(camera.position.y<1.2)camera.position.y=1.2;
  },onComplete(){anim.cam=null;done&&done();}});
}
export function goView(name){
  const v=VIEWS[name];if(!v)return;
  if(walk.on)exitWalk();
  moveCam(viewPos(v),new THREE.Vector3(...v.tgt));
  document.querySelectorAll('.viewBtn').forEach(e=>e.classList.toggle('on',e.dataset.view===name));
}
export function flyTo(cam,tgt,dur=2){
  if(walk.on)exitWalk();
  moveCam(viewPos({pos:cam,tgt}),new THREE.Vector3(...tgt),dur);
  document.querySelectorAll('.viewBtn').forEach(e=>e.classList.remove('on'));
}
/** 近距離看機具：直式螢幕只略退，並把目標往下移，避開下方面板 */
export function lookAtThing(cam,tgt,far=1.45,drop=.17){
  if(walk.on)exitWalk();
  const t=new THREE.Vector3(...tgt),p=new THREE.Vector3(...cam),tall=window.innerWidth/window.innerHeight<.9;
  if(tall){if(window.innerWidth>=820)drop=-.1;p.sub(t).multiplyScalar(far).add(t);if(far>1.3)p.y+=p.distanceTo(t)*.22;const d=p.distanceTo(t)*drop;t.y-=d;p.y=Math.max(.6,p.y-d*.35);}
  else if($('eraPanel').classList.contains('collapsed')){const r=new THREE.Vector3().subVectors(t,p).cross(new THREE.Vector3(0,1,0)).setLength(p.distanceTo(t)*.16);t.add(r);p.add(r);}
  else p.sub(t).multiplyScalar(1.12).add(t);/* 左右都有面板時，主體留在正中 */
  moveCam(p,t,1.8);
}
export function tweenYear(to,dur=2){
  stopYear();const k={y:S.year};
  if(Math.abs(k.y-to)<.01){applyYear(to);return;}
  anim.year=gsap.to(k,{y:to,duration:S.reduced?.01:dur,ease:'power2.inOut',onUpdate(){S.year=k.y;applyYear(k.y);},onComplete(){anim.year=null;S.year=to;applyYear(to);}});
}
export function stopYear(){if(anim.year){anim.year.kill();anim.year=null;}}
document.querySelectorAll('.viewBtn').forEach(e=>e.addEventListener('click',()=>goView(e.dataset.view)));
controls.addEventListener('start',()=>{stopCam();document.querySelectorAll('.viewBtn').forEach(e=>e.classList.remove('on'));$('hint').classList.add('gone');});
