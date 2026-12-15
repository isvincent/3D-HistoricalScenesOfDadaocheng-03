/* 場景儀表板：全部由 3D 場景即時計算 */
import {S} from '../core/state.js';
import {camera,controls,perf,Q} from '../core/engine.js';
import {cityStats} from '../world/city.js';
import {vehicles} from '../world/vehicles.js';
import {A} from '../core/audio.js';
import {$} from './dom.js';
import {walk} from './walk.js';

/* 配色通過色盲辨識檢查（底色 #10303c） */
const STY=[['minnan','閩南紅瓦','#e76624'],['western','洋樓拱窗','#338ced'],['baroque','巴洛克山牆','#d28e05'],['modern','現代面磚','#00a888'],['other','公寓與其他','#8fa9ae']];
const curve=[];
let cx,vx,acc=1,path;
export function buildDashboard(){
  for(let y=1850;y<=2026;y+=4)curve.push([y,cityStats(y).avgH]);
  $('dFac').innerHTML=STY.map(([k,n,c])=>`<div class="bar"><span>${n}</span><i><b id="f_${k}" style="background:${c}"></b></i><em id="n_${k}">0</em></div>`).join('');
  const max=Math.ceil(Math.max(...curve.map(c=>c[1]))/5)*5,X=y=>26+(y-1850)/176*246,Yv=h=>74-h/max*62;
  path={X,Yv,max};
  $('dCurve').innerHTML=`<g class="grid">${[0,max/2,max].map(h=>`<line x1="26" x2="272" y1="${Yv(h)}" y2="${Yv(h)}"/><text x="20" y="${Yv(h)+3}" text-anchor="end">${h}</text>`).join('')}${[1850,1900,1950,2000].map(y=>`<text x="${X(y)}" y="90" text-anchor="middle">${y}</text>`).join('')}</g><path class="ln" d="M${curve.map(c=>X(c[0]).toFixed(1)+','+Yv(c[1]).toFixed(1)).join('L')}"/><line id="cvX" class="cur" y1="8" y2="74"/><circle id="cvD" r="4.5"/><text id="cvT" y="10"></text>`;
  const svg=$('dCurve');svg.addEventListener('pointermove',e=>{const r=svg.getBoundingClientRect(),y=Math.max(1850,Math.min(2026,1850+((e.clientX-r.left)/r.width*280-26)/246*176));mark(y);svg.hov=1;});svg.addEventListener('pointerleave',()=>{svg.hov=0;mark(S.year);});
  cx=$('dCompass').getContext('2d');vx=$('dVU').getContext('2d');
  $('dashBtn').addEventListener('click',()=>toggleDash());$('dashClose').addEventListener('click',()=>toggleDash(false));
  if(innerWidth>=1180&&innerHeight>=720)toggleDash(true);
}
export function toggleDash(v){const d=$('dash');d.hidden=v==null?!d.hidden:!v;$('dashBtn').setAttribute('aria-pressed',!d.hidden);document.body.classList.toggle('dash-on',!d.hidden);acc=1;}
function mark(y){const h=cityStats(y).avgH,x=path.X(y),t=$('cvT');$('cvX').setAttribute('x1',x);$('cvX').setAttribute('x2',x);$('cvD').setAttribute('cx',x);$('cvD').setAttribute('cy',path.Yv(h));t.textContent=`${Math.round(y)} 年 ${h.toFixed(1)} m`;t.setAttribute('x',x>190?x-6:x+6);t.setAttribute('text-anchor',x>190?'end':'start');}
let needle=-60;
export function updateDashboard(dt){
  if($('dash').hidden)return;
  /* 指北針：場景北方為 -Z */
  const dx=walk.on?-Math.sin(walk.yaw):controls.target.x-camera.position.x,dz=walk.on?-Math.cos(walk.yaw):controls.target.z-camera.position.z,a=Math.atan2(dx,-dz);
  const g=cx;g.clearRect(0,0,200,200);g.fillStyle='#f7f1e1';g.beginPath();g.arc(100,100,92,0,7);g.fill();g.lineWidth=6;g.strokeStyle='#c9a24d';g.stroke();
  g.save();g.translate(100,100);g.rotate(-a);g.fillStyle='#d8432f';g.beginPath();g.moveTo(0,-62);g.lineTo(13,0);g.lineTo(-13,0);g.fill();g.fillStyle='#10303c';g.beginPath();g.moveTo(0,62);g.lineTo(13,0);g.lineTo(-13,0);g.fill();
  g.font='700 21px "Noto Sans TC",sans-serif';g.textAlign='center';g.textBaseline='middle';['北','東','南','西'].forEach((t,i)=>{g.save();g.rotate(i*Math.PI/2);g.translate(0,-75);g.fillStyle=i?'#10303c':'#b3261a';g.fillText(t,0,0);g.restore();});g.restore();
  /* VU 表 */
  needle+=((A.on?A.level:-60)-needle)*Math.min(1,dt*9);const f=q=>(1.22+.56*Math.max(0,Math.min(1,(q+42)/45)))*Math.PI,x=vx;
  x.clearRect(0,0,300,200);x.fillStyle='#f7f1e1';x.fillRect(6,6,288,188);x.lineWidth=6;x.strokeStyle='#c9a24d';x.strokeRect(6,6,288,188);
  x.lineWidth=9;x.strokeStyle='#10303c';x.beginPath();x.arc(150,205,150,f(-42),f(-9));x.stroke();x.strokeStyle='#c8321e';x.beginPath();x.arc(150,205,150,f(-9),f(3));x.stroke();
  x.fillStyle='#10303c';x.font='600 17px "Noto Sans TC",sans-serif';x.textAlign='center';for(const d of [-40,-20,-10,0]){const q=f(d);x.fillText(d,150+Math.cos(q)*124,210+Math.sin(q)*124);}
  x.font='700 22px "Noto Sans TC",sans-serif';x.fillText(A.on?'VU 音量':'聲音關閉',150,150);const q=f(needle);x.strokeStyle='#d8432f';x.lineWidth=4;x.beginPath();x.moveTo(150+Math.cos(q)*60,205+Math.sin(q)*60);x.lineTo(150+Math.cos(q)*150,205+Math.sin(q)*150);x.stroke();
  acc+=dt;if(acc<.5)return;acc=0;
  const s=cityStats(S.year);$('dPeople').textContent=S.peopleShown;$('dCars').textContent=S.vehiclesShown;$('dH').textContent=s.avgH.toFixed(1);$('dYear').textContent=Math.round(S.year);
  const mx=Math.max(1,...Object.values(s.styles));for(const [k] of STY){$('f_'+k).style.width=s.styles[k]/mx*100+'%';$('n_'+k).textContent=s.styles[k];}
  const c={};for(const v of vehicles)if(v.g.visible&&v.inner.visible)c[v.info[0]]=(c[v.info[0]]||0)+1;
  const e=Object.entries(c).sort((a,b)=>b[1]-a[1]);$('dVeh').textContent=e.length?e.map(([k,n])=>`${k} ${n}`).join('　'):'目前街上沒有車輛';
  if(!$('dCurve').hov)mark(S.year);
  $('dPerf').textContent=`${Math.round(perf.fps)} FPS・繪製 ${perf.calls} 次・${(perf.tris/1e6).toFixed(2)} 百萬三角形・畫質 ${({low:'低',medium:'中',high:'高'})[Q.level]}`;
}
