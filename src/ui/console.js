/* 機具控制臺：指針儀表、讀數、拉桿與按鈕 */
import {S} from '../core/state.js';
import {machines,setActive,setMachineToast,follow} from '../world/machines.js';
import {enableSound,A,sfx} from '../core/audio.js';
import {$,showPanel,hidePanel} from './dom.js';
import {toast} from './base.js';
import {lookAtThing,moveCam,tweenYear} from './camera.js';
import {train} from '../world/river.js';
import {stopTour} from './tour.js';
import {exitCompare,clearModes} from './modes.js';
import {walk,exitWalk} from './walk.js';
import * as THREE from 'three';

setMachineToast(m=>toast(m));
let cur=null,live=[];
const nm=m=>typeof m.name==='function'?m.name():m.name;
const lb=c=>typeof c.label==='function'?c.label():c.label;
const ORDER=['機具','交通','聲音','儀表','顯示器','廟埕'];

export function openMachineList(){
  cur=null;live=[];setActive(null);
  $('consoleTitle').textContent='機具與顯示器';$('consoleTag').textContent=`共 ${Object.keys(machines).length} 項，點選後鏡頭會飛過去`;
  $('consoleBody').innerHTML=ORDER.map(tag=>`<h3>${tag}</h3><div class="mList">`+Object.values(machines).filter(m=>m.tag===tag).map(m=>{
    const on=S.year>=m.inY&&S.year<=m.outY;
    return `<button class="mItem${on?'':' off'}" data-machine="${m.id}"><b>${nm(m)}</b><small>${m.inY<=1853?'1850 年起':m.inY+' 年起'}${m.outY<3000?'，到 '+m.outY+' 年':''}${on?'':'・會切到 '+m.year+' 年'}</small></button>`;}).join('')+'</div>').join('');
  showPanel('consolePanel');
}
/** fly：由清單開啟時飛過去；在場景中直接點選則保持原鏡頭 */
export function openConsole(id,{fly=true}={}){
  const m=machines[id];if(!m)return;
  stopTour();if(S.compare)exitCompare();
  if(S.year<m.inY||S.year>m.outY){if(S.festival||S.atlas)clearModes(false);tweenYear(m.year,1.8);toast(`已切到 ${m.year} 年，讓「${nm(m)}」出現在場景中。`);}
  cur=m;live=[];setActive(id);
  $('consoleTitle').textContent=nm(m);$('consoleTag').textContent=m.tag;
  const B=$('consoleBody');B.innerHTML=`<p>${m.desc}</p>`;
  if(m.gauges&&m.gauges.length){const row=document.createElement('div');row.className='gRow';
    for(const g of m.gauges){const c=document.createElement('canvas');c.width=300;c.height=250;c.setAttribute('role','img');row.append(c);live.push({k:'g',c,x:c.getContext('2d'),g,v:g.get()});}B.append(row);}
  if(m.readouts.length){const dl=document.createElement('dl');dl.className='reads';for(const [l,f] of m.readouts){const d=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=l;dd.textContent=f();d.append(dt,dd);dl.append(d);live.push({k:'r',dd,f});}B.append(dl);}
  const box=document.createElement('div');box.className='ctrls';
  for(const c of m.controls){
    if(c.type==='range'){const l=document.createElement('label'),i=document.createElement('input');l.className='lever';l.append(lb(c));Object.assign(i,{type:'range',min:c.min,max:c.max,step:c.step});i.value=c.get();i.addEventListener('input',()=>c.set(+i.value));l.append(i);box.append(l);live.push({k:'i',i,c});}
    else{const b=document.createElement('button');b.className='cBtn'+(c.primary?' primary':'');b.textContent=lb(c);b.addEventListener('click',()=>{if(!A.on&&!A.asked){A.asked=1;enableSound(true).then(()=>c.run());}else c.run();refresh(true);});box.append(b);live.push({k:'b',b,c});}
  }
  B.append(box);
  const back=document.createElement('button');back.className='lbtn';back.textContent='← 看全部機具與顯示器';back.addEventListener('click',openMachineList);B.append(back);
  showPanel('consolePanel');refresh(true);sfx('click');
  if(!fly)return;
  if(m.cam)lookAtThing(...m.cam);
  else{if(walk.on)exitWalk();const z=Math.max(-20,Math.min(34,train.z));moveCam(new THREE.Vector3(-43,7,z+17),new THREE.Vector3(-29.3,2,z),1.6,()=>{if(cur===m)follow.on=true;});}
}
export function closeConsole(){if($('consolePanel').hidden)return;hidePanel('consolePanel');setActive(null);follow.on=false;cur=null;live=[];}
$('consoleClose').addEventListener('click',closeConsole);
$('consoleBody').addEventListener('click',e=>{const b=e.target.closest('[data-machine]');if(b)openConsole(b.dataset.machine);});
$('consoleBtn').addEventListener('click',()=>{if(!$('consolePanel').hidden)closeConsole();else openMachineList();});
window.addEventListener('panelchange',e=>{if(e.detail&&e.detail!=='consolePanel'){setActive(null);cur=null;live=[];}});

/* 指針儀表 */
export function drawGauge(x,w,h,g,v){
  const cx=w/2,cy=h*.56,r=h*.46,f=q=>(.8+1.4*Math.max(0,Math.min(1,(q-g.min)/(g.max-g.min))))*Math.PI;
  x.clearRect(0,0,w,h);
  x.fillStyle='#f7f1e1';x.beginPath();x.arc(cx,cy,r,0,7);x.fill();x.lineWidth=7;x.strokeStyle='#c9a24d';x.stroke();
  x.lineWidth=11;x.strokeStyle='#d8d0ba';x.beginPath();x.arc(cx,cy,r-20,f(g.min),f(g.max));x.stroke();
  for(const [a,b,s] of g.zones||[]){x.strokeStyle=s==='good'?'#2d8a4e':'#c8321e';x.beginPath();x.arc(cx,cy,r-20,f(a),f(b));x.stroke();}
  x.strokeStyle=x.fillStyle='#10303c';x.textAlign='center';x.textBaseline='middle';x.font='600 15px "Noto Sans TC",sans-serif';
  for(let i=0;i<=10;i++){const a=f(g.min+(g.max-g.min)*i/10),l=i%5?8:14;x.lineWidth=i%5?1.5:3;x.beginPath();x.moveTo(cx+Math.cos(a)*(r-27),cy+Math.sin(a)*(r-27));x.lineTo(cx+Math.cos(a)*(r-27-l),cy+Math.sin(a)*(r-27-l));x.stroke();if(i%5===0)x.fillText(Math.round(g.min+(g.max-g.min)*i/10),cx+Math.cos(a)*(r-54),cy+Math.sin(a)*(r-54));}
  const a=f(v);x.strokeStyle='#d8432f';x.lineWidth=5;x.lineCap='round';x.beginPath();x.moveTo(cx-Math.cos(a)*14,cy-Math.sin(a)*14);x.lineTo(cx+Math.cos(a)*(r-34),cy+Math.sin(a)*(r-34));x.stroke();x.lineCap='butt';
  x.fillStyle='#10303c';x.beginPath();x.arc(cx,cy,9,0,7);x.fill();
  x.font='700 27px "Noto Sans TC",sans-serif';x.fillText((Math.abs(v)<10&&v%1?v.toFixed(1):Math.round(v))+'',cx,cy+r*.5);
  x.font='600 15px "Noto Sans TC",sans-serif';x.fillText(`${g.label} ${g.unit}`,cx,cy+r*.5+23);
}
let slow=0;
function refresh(force){
  for(const l of live){
    if(l.k==='g'){const t=l.g.get();l.v+=(t-l.v)*.25;if(force||Math.abs(l.d-l.v)>.02||l.d==null){drawGauge(l.x,300,250,l.g,l.v);l.d=l.v;}}
    else if(force||slow===0){
      if(l.k==='r'){const s=l.f();if(l.dd.textContent!==s)l.dd.textContent=s;}
      else if(l.k==='b'){const s=lb(l.c);if(l.b.textContent!==s)l.b.textContent=s;}
      else if(l.k==='i'&&document.activeElement!==l.i)l.i.value=l.c.get();
      else if(l.k==='i'&&Math.abs(l.i.value-l.c.get())>l.c.step*3)l.i.value=l.c.get();
    }
  }
}
export function updateConsole(){if(!live.length)return;slow=(slow+1)%10;refresh(false);}
