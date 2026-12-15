/* Rapier 剛體物理：可拖曳物品、擲筊、磅秤 */
import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
export let world=null;
export const bodies=[]; /* {body,mesh,spawn,inY,outY,kind,mass} */
let ready=false,acc=0;
const STEP=1/60;
export async function initPhysics(){
  await RAPIER.init();
  world=new RAPIER.World({x:0,y:-9.81,z:0});world.timestep=STEP;
  const fixed=(hx,hy,hz,x,y,z,ry=0)=>{
    const d=RAPIER.ColliderDesc.cuboid(hx,hy,hz).setTranslation(x,y,z).setFriction(.8);
    if(ry)d.setRotation({x:0,y:Math.sin(ry/2),z:0,w:Math.cos(ry/2)});
    return world.createCollider(d);
  };
  fixed(58,.5,80,22,-.44,0);               /* 陸地（到碼頭邊緣 x=-36） */
  const block=(x0,x1,z0,z1)=>fixed((x1-x0)/2,15,(z1-z0)/2,(x0+x1)/2,15,(z0+z1)/2);
  block(-15,-6.5,-42,9.2);block(-15,-6.5,17.4,39);      /* 迪化街西側街屋 */
  block(6.5,15,-42,-12.5);block(6.5,11,-5.5,1.4);block(6.5,15,17.4,39); /* 東側街屋 */
  block(11.2,23,-16.5,-1.5);block(8.6,18,1.4,9.1);      /* 永樂市場、城隍廟 */
  block(-27.6,-20.4,-42,5);                              /* 貴德街洋樓 */
  ready=true;
}
export {RAPIER};
export const physicsReady=()=>ready;
export function staticBox(hx,hy,hz,x,y,z){return world.createCollider(RAPIER.ColliderDesc.cuboid(hx,hy,hz).setTranslation(x,y,z).setFriction(.9));}
export function addBody(mesh,desc,opt={}){
  const p=mesh.position,q=mesh.quaternion;
  const body=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z).setRotation({x:q.x,y:q.y,z:q.z,w:q.w})
    .setLinearDamping(opt.damp||.25).setAngularDamping(opt.adamp||.6).setCanSleep(true).setCcdEnabled(!!opt.ccd));
  for(const d of Array.isArray(desc)?desc:[desc])world.createCollider(d.setFriction(opt.friction||.75).setRestitution(opt.bounce||.12),body);
  const e={body,mesh,spawn:{p:p.clone(),q:q.clone()},inY:opt.inY||0,outY:opt.outY||9999,kind:opt.kind||'物品',name:opt.name,note:opt.note,mass:body.mass(),opt,on:true,home:opt.home};
  mesh.userData.prop=e;bodies.push(e);body.sleep();return e;
}
export function resetBody(e){
  e.body.setTranslation(e.spawn.p,true);e.body.setRotation(e.spawn.q,true);
  e.body.setLinvel({x:0,y:0,z:0},true);e.body.setAngvel({x:0,y:0,z:0},true);
  e.mesh.position.copy(e.spawn.p);e.mesh.quaternion.copy(e.spawn.q);e.body.sleep();
}
export const resetAll=()=>bodies.forEach(e=>{if(!e.opt.manual)resetBody(e);});
export function setYear(y){
  for(const e of bodies){
    if(e.opt.manual)continue;
    const on=y>=e.inY&&y<=e.outY;
    e.mesh.visible=on;
    if(on===e.on)continue;
    e.on=on;e.body.setEnabled(on);
    if(on)resetBody(e);
  }
}
/** 只切換顯示，不動剛體（今昔對照逐格使用） */
export function showYear(y){for(const e of bodies)if(!e.opt.manual)e.mesh.visible=y>=e.inY&&y<=e.outY;}
const _p=new THREE.Vector3();
/** 被抓住的物品：以速度追隨目標點，仍會與其他物品碰撞 */
export const hold={e:null,target:new THREE.Vector3()};
export function step(dt,onHit){
  if(!ready)return;
  acc=Math.min(acc+dt,.1);
  while(acc>=STEP){
    if(hold.e){
      const b=hold.e.body,t=b.translation();b.wakeUp();
      _p.set(hold.target.x-t.x,hold.target.y-t.y,hold.target.z-t.z).multiplyScalar(11);
      if(_p.length()>26)_p.setLength(26);
      b.setLinvel(_p,true);const w=b.angvel();b.setAngvel({x:w.x*.85,y:w.y*.85,z:w.z*.85},true);
    }
    for(const e of bodies)e.v0=e.body.isSleeping()?0:e.body.linvel().y;
    world.step();acc-=STEP;
    if(onHit)for(const e of bodies){if(e.v0<-2.2&&e.on){const v=e.body.linvel().y;if(v-e.v0>2)onHit(e,Math.min(1,(v-e.v0)/9));}}
  }
  for(const e of bodies){
    if(!e.on||e.body.isSleeping())continue;
    const t=e.body.translation(),r=e.body.rotation();
    /* 落水：浮起、隨波，久了回到原位 */
    if(t.x<-36.2&&t.y<.1&&!e.opt.manual){
      const depth=Math.min(1,(.1-t.y)/.6);e.body.applyImpulse({x:0,y:e.mass*9.81*STEP*(1.25*depth)*1.6,z:e.mass*.01},true);
      const v=e.body.linvel();e.body.setLinvel({x:v.x*.96,y:v.y*.9,z:v.z*.97},true);
      e.wet=(e.wet||0)+dt;if(e.wet>14){e.wet=0;resetBody(e);continue;}
    }else e.wet=0;
    if(t.y<-6){resetBody(e);continue;}
    e.mesh.position.set(t.x,t.y,t.z);e.mesh.quaternion.set(r.x,r.y,r.z,r.w);
  }
}
