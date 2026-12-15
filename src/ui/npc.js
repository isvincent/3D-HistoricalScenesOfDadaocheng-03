/* 人物對話：主要人物可發問，路人會停下來說一句 */
import * as THREE from 'three';
import {S,persist} from '../core/state.js';
import {camera} from '../core/engine.js';
import {people,faceCamera} from '../world/people.js';
import {NPCS,CHATTER} from '../data/npc.js';
import {eraOf} from '../data/eras.js';
import {sfx} from '../core/audio.js';
import {$,esc,openLearn} from './dom.js';
import {toast} from './base.js';
import {lookAtThing,tweenYear} from './camera.js';
import {exitCompare,clearModes} from './modes.js';
import {stopTour} from './tour.js';

let cur=null,bub=null,bubT=0;
const v=new THREE.Vector3();
export function openTalk({name,tag='',text,qa=[],person=null}){
  closeTalk();cur=person;
  $('talkName').textContent=name;$('talkTag').textContent=tag;$('talkText').textContent=text;
  $('talkQA').innerHTML=qa.map((q,i)=>`<button data-q="${i}">${esc(q[0])}</button>`).join('');
  $('talkQA').onclick=e=>{const b=e.target.closest('[data-q]');if(!b)return;$('talkText').textContent=qa[+b.dataset.q][1];b.classList.add('asked');sfx('talk');if(cur)cur.talk=1e4;};
  $('talk').hidden=false;
}
export function closeTalk(){$('talk').hidden=true;if(cur){cur.talk=0;cur=null;}}
$('talkClose').addEventListener('click',closeTalk);
export function talkTo(p){
  faceCamera(p);sfx('talk');
  if(p.npc){
    const n=p.npc,first=!S.met[n.id];openTalk({name:n.name,tag:'示意角色',text:n.hi,qa:n.qa,person:p});p.talk=1e4;p.wave=1.8;
    if(first){S.met[n.id]=1;persist();const c=NPCS.filter(x=>S.met[x.id]).length;toast(c>=NPCS.length?`你和 ${NPCS.length} 位街坊都聊過天了！`:`認識了新街坊（${c}／${NPCS.length}）`);}
    return;
  }
  p.talk=4.2;p.wave=1.4;
  const L=p.group==='parade'?['五月十三，人看人！','神將來了，快讓讓！','鑼鼓好響亮！','保佑闔家平安。']:p.group==='ny'?['瓜子、糖果都買齊了。','這個可以試吃嗎？','提醒我還要買香菇。','新年快樂！']:p.group==='porter'?['借過，茶箱很重！','再兩趟就裝滿了。']:CHATTER[eraOf(S.year)];
  bub=p;bubT=4.2;$('bubble').textContent=L[Math.random()*L.length|0];$('bubble').hidden=false;
}
export function openFolk(){
  const c=NPCS.filter(n=>S.met[n.id]).length;
  openLearn(`<div class="lk">街坊名冊</div><h2>和大稻埕的人聊聊</h2><p>點人物，場景會切到他所在的年代。街上的路人也都能點。</p><div class="lprog">認識 ${c}／${NPCS.length} 位</div>`+
   NPCS.map(n=>`<button class="lbtn" data-folk="${n.id}"><b>${n.name}</b>${S.met[n.id]?'（已認識）':''}<small>${n.inY<1850?1850:n.inY} 年${n.outY>3000?'到現在':'到 '+n.outY+' 年'}</small></button>`).join('')+
   '<p>人物都是依各年代史實設計的示意角色，不是真實歷史人物。</p>');
}
$('learnBody').addEventListener('click',e=>{const b=e.target.closest('[data-folk]');if(b)visit(b.dataset.folk);});
export function visit(id){
  const p=people.find(q=>q.npc&&q.npc.id===id),n=p.npc;
  stopTour();exitCompare();clearModes(false);$('learnClose').click();
  if(S.year<n.inY||S.year>=n.outY)tweenYear(n.outY>3000?2026:Math.round((Math.max(1850,n.inY)+n.outY)/2),1.8);
  const a=p.home+.32;lookAtThing([p.x+Math.sin(a)*4.6,2.1,p.z+Math.cos(a)*4.6],[p.x,1.25,p.z],1.2,.06);
  /* 等年代切換完、人物出現後再開口 */
  let n2=0;const go=()=>{if(p.want===false&&n2++<30)setTimeout(go,200);else talkTo(p);};setTimeout(go,S.reduced?100:1900);
}
export function updateTalk(dt){
  if(cur&&cur.want===false)closeTalk();
  if(!bub)return;bubT-=dt;const b=$('bubble');
  if(bubT<=0||bub.talk<=0){bub=null;b.hidden=true;return;}
  v.set(bub.x,bub.y+2.05,bub.z).project(camera);
  if(v.z>1){b.hidden=true;return;}b.hidden=false;
  b.style.transform=`translate(${Math.max(90,Math.min(innerWidth-90,(v.x*.5+.5)*innerWidth))}px,${Math.max(70,(-v.y*.5+.5)*innerHeight)}px) translate(-50%,-100%)`;
}
