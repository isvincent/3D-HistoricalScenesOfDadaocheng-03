/* 選單抽屜、右側快捷列、說明與畫質 */
import {S,persist,IS_TOUCH} from '../core/state.js';
import {applyQuality} from '../core/engine.js';
import {A,enableSound} from '../core/audio.js';
import {$,showPanel,hidePanel} from './dom.js';
import {openModal,toast} from './base.js';
import {openFolk} from './npc.js';
import {openAtmo} from './atmosphere.js';
import {resetProps} from './pick.js';
import {openMachineList} from './console.js';

export function initMenu(){
  $('menuBtn').addEventListener('click',()=>{$('menuPanel').hidden?showPanel('menuPanel'):hidePanel('menuPanel');});
  $('menuClose').addEventListener('click',()=>hidePanel('menuPanel'));
  $('menuPanel').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.hasAttribute('data-keep')&&b.id!=='menuClose'&&!$('menuPanel').hidden)hidePanel('menuPanel');});
  $('railWalk').addEventListener('click',()=>$('walkBtn').click());
  $('folkBtn').addEventListener('click',openFolk);$('atmoBtn').addEventListener('click',openAtmo);$('resetPropsBtn').addEventListener('click',resetProps);$('machBtn').addEventListener('click',openMachineList);
  const snd=()=>{const b=$('soundBtn');b.setAttribute('aria-pressed',A.on);b.classList.toggle('on',A.on);b.querySelector('span').textContent=A.on?(S.lang==='en'?'Sound on':'聲音開'):(S.lang==='en'?'Sound off':'聲音關');};
  $('soundBtn').addEventListener('click',()=>{A.asked=1;enableSound(!A.on).then(ok=>{if(!ok)toast('這個瀏覽器無法啟動聲音。');});});window.addEventListener('soundchange',snd);snd();
  const fs=$('fsBtn');if(!document.documentElement.requestFullscreen)fs.hidden=true;else fs.addEventListener('click',()=>{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{});});
  const q=$('qualitySel');q.value=S.quality;q.addEventListener('change',()=>{S.quality=q.value;persist();applyQuality();});
  $('v6Btn').addEventListener('click',help);
  document.body.classList.toggle('touch',IS_TOUCH);
}
export function help(){
  openModal('使用說明','大稻埕・一條街的 170 年',
   '<p><b>看場景</b>：電腦用滑鼠拖曳旋轉、滾輪縮放、右鍵平移；手機用單指旋轉、雙指縮放。迷路了就按「全景」。</p>'+
   '<p><b>看年代</b>：拖動下方時間軸，建築、招牌、車輛、服裝與光影會跟著改變。</p>'+
   '<p><b>和人說話</b>：點街上任何一個人。腳下亮圈的人物會停下來；十五位主要街坊可以發問。</p>'+
   '<p><b>搬東西</b>：按住茶箱、麻袋、布捲、西瓜等物品拖曳。它們有重量，會碰撞，掉進河裡會浮起來。</p>'+
   '<p><b>操作機具</b>：碼頭吊桿、焙茶機、火車、縫紉機、留聲機、咖啡機都能開動，開啟「機具」可看全部。</p>'+
   '<p><b>看數據</b>：「儀表板」顯示場景裡的人數、車種、立面風格和平均樓高，都是由這個示意模型即時計算，不是史料統計。</p>'+
   '<div class="fact">本場景為示意重建：大稻埕是區域名、迪化街是核心街道；「我愛迪化街」保存運動以「1980 年代末」呈現。</div>');
}
