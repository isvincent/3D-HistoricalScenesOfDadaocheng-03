/* 點選與拖曳：人物、機具、車船、可搬動物品 */
import * as THREE from 'three';
import {canvas,camera,controls,grabGate} from '../core/engine.js';
import {S,IS_TOUCH} from '../core/state.js';
import * as P from '../core/physics.js';
import {people,pickPerson} from '../world/people.js';
import {machines} from '../world/machines.js';
import {vehicles} from '../world/vehicles.js';
import {boats} from '../world/river.js';
import {enableSound,A,sfx} from '../core/audio.js';
import {$} from './dom.js';
import {toast} from './base.js';
import {stopCam} from './camera.js';
import {walk} from './walk.js';
import {talkTo,openTalk} from './npc.js';
import {openConsole} from './console.js';

const ray=new THREE.Raycaster(),m=new THREE.Vector2(),plane=new THREE.Plane(new THREE.Vector3(0,1,0)),hit=new THREE.Vector3();
let objs=null;
export function collect(){objs=[...new Set([...Object.values(machines).map(x=>x.obj),...P.bodies.filter(b=>b.opt.manual).map(b=>b.mesh),...vehicles.map(v=>v.g),...boats.map(b=>b.g)])];}
function aim(e){m.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(m,camera);}
const seen=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true;};
function tagged(o){for(;o;o=o.parent){const u=o.userData;if(u.prop&&!u.prop.opt.manual)return{k:'prop',v:u.prop};if(u.machine)return{k:'machine',v:u.machine};if(u.vehicle)return{k:'vehicle',v:u.vehicle};if(u.boat)return{k:'boat',v:u.boat};}return null;}
/** 在街上時用物理世界的建築外框擋住視線，避免點到牆後的東西 */
function wall(){if(camera.position.y>9)return 1e9;const o=ray.ray.origin,d=ray.ray.direction,h=P.world.castRay(new P.RAPIER.Ray(o,d),200,true,P.RAPIER.QueryFilterFlags.ONLY_FIXED);return h?(h.timeOfImpact??h.toi)+.9:1e9;}
function propAt(){const l=P.bodies.filter(b=>b.on&&!b.opt.manual&&b.mesh.visible).map(b=>b.mesh),h=ray.intersectObjects(l,true)[0];return h&&{e:tagged(h.object).v,d:h.distance,p:h.point};}
function find(){
  const w=wall(),c=[];
  const p=pickPerson(ray);if(p)c.push({k:'person',v:p.p,d:p.d-.25});
  const q=propAt();if(q)c.push({k:'prop',v:q.e,d:q.d});
  const h=ray.intersectObjects(objs.filter(seen),true)[0];if(h){const t=tagged(h.object);if(t)c.push({...t,d:h.distance});}
  return c.filter(x=>x.d<w).sort((a,b)=>a.d-b.d)[0]||null;
}
const label=h=>h.k==='person'?(h.v.npc?h.v.npc.name+'・聊聊':'打聲招呼'):h.k==='prop'?h.v.name+'・拖曳搬動':h.k==='machine'?(typeof machines[h.v].name==='function'?machines[h.v].name():machines[h.v].name)+'・操作':h.k==='vehicle'?h.v.info[0]:h.v.title;

let down=null,drag=null;
grabGate.fn=e=>{
  if(e.target!==canvas||e.button>0)return;
  if(down){down=null;endDrag();return;}                 /* 第二指落下：交給縮放 */
  aim(e);down={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now()};
  if(S.compare)return;
  const q=propAt(),lim=walk.on?9:60;if(!q||q.d>lim||q.d>wall())return;
  const pp=pickPerson(ray);if(pp&&pp.d<q.d)return;
  stopCam();drag={e:q.e,d:Math.min(q.d,5),off:q.e.mesh.position.clone().sub(q.p)};controls.enabled=false;
  P.hold.e=q.e;P.hold.target.copy(q.e.mesh.position);canvas.style.cursor='grabbing';
};
function endDrag(){if(!drag)return;const b=drag.e.body,v=b.linvel(),s=Math.hypot(v.x,v.y,v.z);if(s>9)b.setLinvel({x:v.x*9/s,y:v.y*9/s,z:v.z*9/s},true);P.hold.e=null;drag=null;controls.enabled=!walk.on;canvas.style.cursor='';}
let lastHover=0;
window.addEventListener('pointermove',e=>{
  if(drag&&down&&e.pointerId===down.id){
    if(!down.moved&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<5)return;down.moved=1;aim(e);
    if(walk.on){P.hold.target.copy(ray.ray.origin).addScaledVector(ray.ray.direction,Math.max(1.8,drag.d));P.hold.target.y=Math.max(.35,P.hold.target.y);}
    else{plane.constant=-1.35;if(ray.ray.intersectPlane(plane,hit)){P.hold.target.copy(hit);P.hold.target.x=THREE.MathUtils.clamp(hit.x,-52,40);P.hold.target.z=THREE.MathUtils.clamp(hit.z,-44,44);}}
    return;
  }
  if(IS_TOUCH||e.pointerType==='touch'||e.buttons||e.target!==canvas||S.compare||!objs){tip(null);return;}
  const n=performance.now();if(n-lastHover<90)return;lastHover=n;aim(e);const h=find();people.hover=h&&h.k==='person'?h.v:null;
  canvas.style.cursor=h?(h.k==='prop'?'grab':'pointer'):'';tip(h&&label(h),e);
});
function tip(t,e){const b=$('tip');if(!t){b.hidden=true;return;}b.hidden=false;b.textContent=t;b.style.transform=`translate(${Math.min(innerWidth-170,e.clientX+14)}px,${e.clientY+16}px)`;}
function up(e){
  const d=down;if(!d||e.pointerId!==d.id)return;down=null;const held=drag;endDrag();
  if(e.type==='pointercancel'||Math.hypot(e.clientX-d.x,e.clientY-d.y)>8||performance.now()-d.t>450||S.compare)return;
  aim(e);const h=find();if(!h)return;act(h,held);
}
window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
function act(h){
  if(h.k==='person')talkTo(h.v);
  else if(h.k==='machine')openConsole(h.v,{fly:!walk.on&&camera.position.distanceTo(machines[h.v].obj.position)>16});
  else if(h.k==='prop'){const e=h.v;toast(`${e.name}（${e.opt.kg} 公斤）：${e.note}。按住拖曳可以搬動。`);e.body.wakeUp();e.body.applyImpulse({x:0,y:e.mass*2.2,z:0},true);}
  else if(h.k==='vehicle'){h.v.stop=3;const snd=()=>sfx(h.v.info[2]);A.on?snd():(!A.asked&&(A.asked=1,enableSound(true).then(snd)));openTalk({name:h.v.info[0],tag:'街上的車',text:h.v.info[1]});}
  else openTalk({name:h.v.title,tag:'河上的船',text:h.v.text});
}
export function resetProps(){P.resetAll();toast('所有物品都回到原位了。');}
