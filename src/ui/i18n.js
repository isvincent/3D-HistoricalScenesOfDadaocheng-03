/* 中英介面切換 */
import {S,persist,IS_TOUCH} from '../core/state.js';
import {ERAS} from '../data/eras.js';
import {ERA_EN,UI_EN} from '../data/i18n.js';
import {$} from './dom.js';
import {toast,updateCollect,updatePanel} from './base.js';
import {goView,tweenYear} from './camera.js';
import {stopTour,refreshTourLabel,voiceLabel} from './tour.js';
import {exitCompare,clearModes} from './modes.js';
import {walk} from './walk.js';
import {rec} from './classroom.js';
import {sfx} from '../core/audio.js';

export function eraText(ei){return S.lang==="en"?ERA_EN[ei]:ERAS[ei];}
export function buildEraTabs(){
  $("eraTabs").innerHTML=ERAS.map(function(e,i){
    var t=eraText(i);
    var short=S.lang==="en"?t.title.split(":")[0].split(",")[0]:t.title.split("，")[0];
    return '<button class="echip" data-era="'+i+'">'+short+"<small>"+t.years+"</small></button>";
  }).join("");
  Array.prototype.forEach.call(document.querySelectorAll(".echip"),function(el){
    el.addEventListener("click",function(){
      sfx('click');stopTour();exitCompare();clearModes(false);
      var i=+el.getAttribute("data-era");
      tweenYear(ERAS[i].center,2.2);
      if(!(walk.on))goView(ERAS[i].view);
    });
    el.classList.toggle("on",+el.getAttribute("data-era")===S.shownEra);
  });
}
export function applyLang(){
  var en=S.lang==="en",idx=en?1:0;
  document.documentElement.lang=en?"en":"zh-Hant";
  document.title=en?"Dadaocheng · 170 Years of One Street (3D)":"大稻埕歷史變遷3D場景";
  var h1=document.querySelector("#brand h1");if(h1)h1.textContent=UI_EN.brandTitle[idx];
  var bp=document.querySelector("#brand p");
  if(bp)bp.innerHTML=UI_EN.brandSub[idx]+'<span class="yr">1850 → 2026</span>'+UI_EN.brandVer[idx];
  Object.keys(UI_EN).forEach(function(id){
    if(id.indexOf("brand")===0)return;
    var el=$(id);if(el&&!(id==="recBtn"&&rec.on))el.textContent=UI_EN[id][idx];
  });
  var views={street:["街口機位","Street Corner"],river:["河岸全景","River Panorama"],temple:["廟埕機位","Temple Court"]};
  Array.prototype.forEach.call(document.querySelectorAll(".viewBtn"),function(el){
    el.textContent=views[el.getAttribute("data-view")][idx];
  });
  Array.prototype.forEach.call(document.querySelectorAll(".replayEraBtn"),function(el){
    el.textContent=el.id==="replayBtn2"?(en?"▶ Replay this act":"▶ 重播本幕介紹"):(en?"Replay Act":"重播本幕");
  });
  $("hint").textContent=en?(IS_TOUCH?"One finger to orbit · Two fingers to zoom":"Drag to orbit · Scroll to zoom · Right-drag to pan"):(IS_TOUCH?"單指旋轉・雙指縮放或平移":"拖曳旋轉・滾輪縮放・右鍵平移");
  $("tlHint").textContent=en?"Drag the timeline — buildings, signs, traffic and light morph with the year. Tap a node to jump.":"拖動時間軸，建築、招牌、交通與光影會跟著年代變形；點年份節點可跳到關鍵時刻。";
  document.querySelector("#subtitle .who").textContent=en?"Narration (Chinese)":"旁白字幕";
  document.querySelector("#minimapBox .mmTitle").textContent=en?"Mini Map":"小地圖";
  $("cmpLeft").textContent=en?"1925 Modern Dadaocheng":"1925 摩登大稻埕";
  $("cmpRight").textContent=en?"2026 Old & New":"2026 新舊共生";
  if($("cmpBar").firstChild)$("cmpBar").firstChild.nodeValue=en?"Then & Now slider: same corner, 1925 left, 2026 right ":"今昔對照拉桿：同一個街口，左 1925、右 2026 ";
  var wb=document.querySelector("#walkBar span");
  if(wb)wb.textContent=en?(IS_TOUCH?"Walking: joystick to move · Drag to look":"Walking: WASD / arrows to move · Drag to look · Drag timeline to change era"):(IS_TOUCH?"漫步中：搖桿移動・拖曳畫面轉向":"漫步中：WASD／方向鍵移動・拖曳畫面轉向・可拖時間軸換年代");
  $("joyLabel").textContent=en?"Joystick":"搖桿移動";
  $("srcNote").textContent=en?
    "Based on Taipei City historical materials on Dadaocheng; this is a simplified reconstruction. The 'I Love Dihua Street' movement is shown as 'late 1980s'. Narration remains in Chinese.":
    "史實主要依據臺北市政府大稻埕歷史資料；本原型為示意重建，建築與招牌經簡化。「我愛迪化街」保存運動此處以「1980 年代末」呈現。";
  $("collectBadge").textContent=en?"Badge · Dadaocheng Explorer":"徽章・大稻埕探索家";
  $("langBtn").textContent=en?"中文":"English";
  $("langBtn").classList.toggle("on",en);
  buildEraTabs();
  refreshTourLabel();voiceLabel();
  if(!walk.on)$("walkBtn").textContent=en?"Street Walk":"街道漫步";
  else $("walkBtn").textContent=en?"Exit Walk":"退出漫步";
  updateCollect();
  document.querySelectorAll("[data-en]").forEach(function(el){if(!el.dataset.zh)el.dataset.zh=el.textContent;el.textContent=en?el.dataset.en:el.dataset.zh;});
  $("panelToggle").textContent=$("eraPanel").classList.contains("collapsed")?(en?"Show":"展開"):(en?"Hide":"收合");window.dispatchEvent(new Event("soundchange"));
  if(!S.festival&&!S.atlas&&S.shownEra>=0)updatePanel(S.shownEra);
}
$("langBtn").addEventListener("click",function(){
  S.lang=S.lang==="en"?"zh":"en";
  applyLang();persist();
  toast(S.lang==="en"?"English interface on. Narration and subtitles remain in Chinese; your year and mode are unchanged.":
    "已切回中文介面，目前年代與模式狀態保留。");
});
