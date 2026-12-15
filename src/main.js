/* 入口：依序建立場景、物理、介面，再開始繪製 */
import {S} from './core/state.js';
import {THREE,tick,scene,camera,renderer,perf,Q,sun,controls,onFrame,start,applyLight,setShadowFocus} from './core/engine.js';
import * as P from './core/physics.js';
import {buildCity,animateCity} from './world/city.js';
import {buildRiver,animateRiver,train} from './world/river.js';
import {buildVehicles,animateVehicles} from './world/vehicles.js';
import {buildPeople,animatePeople,people} from './world/people.js';
import {buildFestival,animateFestival} from './world/festival.js';
import {buildMachines,animateMachines,follow,machines} from './world/machines.js';
import {buildProps} from './world/props.js';
import {buildDisplays,animateDisplays,renderTV} from './world/displays.js';
import {updateAudio,sfx} from './core/audio.js';
import {ERAS} from './data/eras.js';
import {$} from './ui/dom.js';
import {applyYear} from './ui/year.js';
import {VIEWS,viewPos,tweenYear,flyTo,goView,moveCam} from './ui/camera.js';
import {updateMarkers} from './ui/base.js';
import {tour,tourTick,voiceLabel} from './ui/tour.js';
import './ui/modes.js';import './ui/learn.js';import './ui/story.js';import './ui/map.js';
import {drawMinimap} from './ui/places.js';
import {walk,updateWalk} from './ui/walk.js';
import {renderTimer} from './ui/classroom.js';
import {applyA11y} from './ui/immersive.js';
import {applyLang} from './ui/i18n.js';
import {collect} from './ui/pick.js';
import {updateConsole,openConsole} from './ui/console.js';
import {updateTalk,visit} from './ui/npc.js';
import {buildDashboard,updateDashboard} from './ui/dashboard.js';
import {initMenu} from './ui/menu.js';
import {initPWA} from './ui/pwa.js';

const bar=$('loadBar'),txt=$('loadText');
const stage=(p,t)=>{bar.style.transform=`scaleX(${p})`;txt.textContent=t;return new Promise(r=>setTimeout(r,30));};
async function fonts(){
  /* 招牌與匾額畫在貼圖上，先等字型；逾時就用系統字型 */
  if(!document.fonts||!document.fonts.load)return;
  const t=[...new Set(ERAS.flatMap(e=>e.signs).join('')+'霞海城隍廟永樂市場新芳春茶行座茶行洋行茶廠匯兌劇場咖啡廳酒家書局寫真館西藥房洋服店喫茶店合境平安本日上演歌仔戲我愛迪化街閩南紅瓦洋樓拱窗巴洛克山牆現代主義磁磚大稻埕導覽站')].join('');
  await Promise.race([Promise.all([document.fonts.load('900 40px "Noto Serif TC"',t),document.fonts.load('700 40px "Noto Sans TC"',t)]).catch(()=>{}),new Promise(r=>setTimeout(r,2600))]);
}
async function boot(){
  await stage(.08,'載入字型…');await fonts();
  await stage(.2,'啟動物理引擎…');await P.initPhysics();
  await stage(.32,'蓋起街屋…');buildCity();
  await stage(.58,'引來淡水河…');buildRiver();buildVehicles();
  await stage(.68,'街坊陸續出門…');buildPeople();buildFestival();
  await stage(.8,'擺好機具與貨物…');buildMachines();buildDisplays();buildProps();
  await stage(.9,'點亮招牌…');
  initMenu();applyA11y();renderTimer();voiceLabel();applyLang();buildDashboard();collect();
  S.year=2026;applyYear(2026);
  camera.position.copy(viewPos(VIEWS.street));controls.target.set(...VIEWS.street.tgt);
  if(innerWidth<820||innerHeight<560){$('eraPanel').classList.add('collapsed');$('panelToggle').textContent=S.lang==='en'?'Show':'展開';}
  let mm=0,fz=null;
  onFrame((dt,t)=>{
    tourTick(dt);
    animateCity(dt,t,S.reduced);animateRiver(dt,t,S.reduced);animateVehicles(dt,S.festival==='parade'||S.festival==='ny');
    P.step(dt,(e,v)=>sfx('thud',v));
    animateMachines(dt,t);animateDisplays(dt,t);animateFestival(dt,t);animatePeople(dt,t);
    if(walk.on)updateWalk(dt);
    else{
      if(follow.on){if(fz==null){controls.target.set(-29.3,2,train.z);camera.position.set(-43,7,train.z+17);}else{const d=train.z-fz;controls.target.z+=d;camera.position.z+=d;}fz=train.z;}else fz=null;
      controls.update();
    }
    updateMarkers();updateTalk(dt);updateConsole();updateDashboard(dt);updateAudio(dt,walk.on?walk.pos.x:camera.position.x);renderTV(dt);
    mm+=dt;if(mm>.15){mm=0;drawMinimap();}
  });
  await stage(1,'準備完成');
  start();document.body.classList.add('ready');initPWA();
  setTimeout(()=>{$('loader').remove();},900);
  /* 由 PWA 捷徑或分享連結直接開啟指定內容 */
  const q=new URLSearchParams(location.search);
  if(+q.get('year')>=1850&&+q.get('year')<=2026)tweenYear(+q.get('year'),1.2);
  if(machines[q.get('machine')])openConsole(q.get('machine'));
  if(q.get('mode')==='walk')$('walkBtn').click();
  if(q.get('mode')==='tour')$('tourBtn').click();
  if(q.has('debug')){const sh=(y,c,t)=>{document.body.classList.add('noui');tweenYear(y,.01);camera.position.set(...c);controls.target.set(...t);controls.update();applyYear(S.year=y);for(let i=0;i<8;i++)tick(0,.05);return y;};const css=document.createElement('style');css.textContent='body.noui>*:not(#scene){visibility:hidden!important}';document.head.append(css);
    window.__dev={Ray:THREE.Raycaster,Box3:THREE.Box3,sh,S,step(n=30,dt=1/30){for(let i=0;i<n;i++)tick(0,dt);},tick,renderer,perf,Q,sun,scene,camera,controls,P,people,machines,applyYear,tweenYear,flyTo,goView,moveCam,openConsole,visit,walk,applyLight,setShadowFocus,tour};}
}
boot().catch(e=>{console.error(e);window.__bootError&&window.__bootError('場景建立失敗：'+(e.message||e)+'。請重新整理，或改用最新版 Chrome、Edge、Safari。');});
