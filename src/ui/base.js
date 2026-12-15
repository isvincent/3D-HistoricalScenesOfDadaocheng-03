/* 資訊卡、時代鈕、年代節點、熱點與對話框 */
import * as THREE from 'three';
import gsap from 'gsap';
import {S,persist} from '../core/state.js';
import {ERAS} from '../data/eras.js';
import {ERA_EN,HS_EN} from '../data/i18n.js';
import {$} from './dom.js';
import {applyYear} from './year.js';
import {camera} from '../core/engine.js';
import {goView,tweenYear,stopYear} from './camera.js';
import {stopTour} from './tour.js';
import {exitCompare,clearModes,selectStyle} from './modes.js';
import {questCheckHotspot} from './story.js';
import {sfx} from '../core/audio.js';

export let TOTAL_HOTSPOTS=ERAS.reduce(function(n,e){return n+e.hotspots.length;},0);
export function exploredCount(){return Object.keys(S.explored).length;}
export function updateCollect(){
  var n=exploredCount();
  var t=$("collectText");if(!t)return;
  t.textContent=(S.lang==="en")?("Hotspots "+n+"/"+TOTAL_HOTSPOTS+(n>=TOTAL_HOTSPOTS?" · Complete!":"")):("熱點收集 "+n+"/"+TOTAL_HOTSPOTS+(n>=TOTAL_HOTSPOTS?"・全收集！":""));
  $("collectFill").style.width=(TOTAL_HOTSPOTS?n/TOTAL_HOTSPOTS*100:0)+"%";
  $("collectBadge").style.display=n>=TOTAL_HOTSPOTS?"inline-block":"none";
}
export function updatePanel(ei){
  S.shownEra=ei;var era=ERAS[ei];
  var en=(S.lang==="en");
  var et=en?ERA_EN[ei]:era;
  $("eraKicker").textContent=et.kicker+(en?" / 6 acts":"／共六幕");
  $("eraTitle").textContent=et.title;
  $("eraYears").textContent=et.years;
  $("eraDesc").textContent=et.desc;
  $("eraChips").innerHTML=et.chips.map(function(c){return '<span class="chip">'+c+"</span>";}).join("");
  $("hsLabel").textContent=en?"Hotspots (or tap the red dots in the scene)":"熱點探索（點場景中的紅點也可以）";
  $("hotspotList").innerHTML=era.hotspots.map(function(h,i){
    var done=S.explored[ei+"-"+i];
    var hname=(S.lang==="en"&&HS_EN[ei]&&HS_EN[ei][i])?HS_EN[ei][i]:h.name;
    return '<button class="hsbtn'+(done?" done":"")+'" data-hs="'+i+'"><b>'+(i+1)+"</b>"+hname+(done?" ✓":"")+"</button>";
  }).join("");
  markEra(ei);
  buildMarkers(ei);
  updateCollect();
}
export function markEra(ei){
  document.querySelectorAll('.echip').forEach((el,i)=>{const on=i===ei;if(on&&!el.classList.contains('on')){const b=el.parentNode;b.scrollTo({left:el.offsetLeft-b.offsetLeft-(b.clientWidth-el.offsetWidth)/2,behavior:'smooth'});}el.classList.toggle('on',on);});
}
export let NODES=[1853,1869,1925,1945,2000,2026];
NODES.forEach(function(ny){
  var pct=(ny-1850)/(2026-1850)*100;
  var btn=document.createElement("button");
  btn.className="node";btn.style.left=pct+"%";
  if(ny===2026)btn.style.transform="translateX(-90%)";
  if(ny===1853)btn.style.transform="translateX(-12%)";
  btn.innerHTML="<i></i><span>"+ny+"</span>";
  btn.title="跳到 "+ny+" 年";
  btn.addEventListener("click",function(){stopTour();exitCompare();clearModes(false);tweenYear(ny,1.6);sfx("click");});
  $("sliderWrap").appendChild(btn);
});
$("yearSlider").addEventListener("input",function(){
  stopTour();exitCompare();clearModes(false);stopYear();
  S.year=parseFloat(this.value);applyYear(S.year);
});
$("panelToggle").addEventListener("click",function(){
  var p=$("eraPanel");p.classList.toggle("collapsed");
  this.textContent=p.classList.contains("collapsed")?(S.lang==="en"?"Show":"展開"):(S.lang==="en"?"Hide":"收合");
});

/* ============ 熱點標記與小卡 ============ */
export let markers=[];
export function buildMarkers(ei){
  var wrap=$("markers");wrap.innerHTML="";markers=[];
  ERAS[ei].hotspots.forEach(function(h,i){
    var el=document.createElement("button");
    el.className="marker"+(S.explored[ei+"-"+i]?" done":"");el.textContent=S.explored[ei+"-"+i]?"✓":i+1;
    el.setAttribute("aria-label","熱點："+h.name);
    el.addEventListener("click",function(){openHotspot(ei,i);});
    wrap.appendChild(el);
    markers.push({el:el,pos:new THREE.Vector3(h.pos[0],h.pos[1],h.pos[2])});
  });
}
$("hotspotList").addEventListener("click",function(e){
  var sb=e.target.closest("[data-style]");
  if(sb){selectStyle(+sb.getAttribute("data-style"));return;}
  var fb=e.target.closest("[data-fly]");
  if(fb){goView(fb.getAttribute("data-fly"));return;}
  var btn=e.target.closest("[data-hs]");
  if(btn)openHotspot(S.shownEra,+btn.getAttribute("data-hs"));
});
export function openModal(title,sub,html){
  $("modalTitle").textContent=title;
  $("modalSub").textContent=sub;
  $("modalBody").innerHTML=html;
  lastFocus=document.activeElement;
  $("modalWrap").style.display="flex";$("modalClose").focus({preventScroll:true});
  if(!S.reduced)gsap.fromTo("#modal",{y:26,opacity:0},{y:0,opacity:1,duration:.32,ease:"power2.out"});
}
let lastFocus=null;
export function closeModal(){if($("modalWrap").style.display!=="flex")return;$("modalWrap").style.display="none";if(lastFocus&&lastFocus.isConnected)lastFocus.focus({preventScroll:true});}
$("modalClose").addEventListener("click",closeModal);
$("modalWrap").addEventListener("click",function(e){if(e.target===this)closeModal();});
export function openHotspot(ei,i){
  var h=ERAS[ei].hotspots[i];
  var key=ei+"-"+i;
  if(!S.explored[key]){
    S.explored[key]=true;persist();
    if(exploredCount()>=TOTAL_HOTSPOTS&&!S.badgeShown){
      S.badgeShown=true;
      setTimeout(function(){toast("熱點全收集！你獲得徽章「大稻埕探索家」——六幕熱點全部探索完畢。");},350);
    }
  }
  updateCollect();
  if(S.shownEra===ei&&!S.festival&&!S.atlas)updatePanel(ei);
  questCheckHotspot(ei,i);sfx("talk");
  openModal(h.name,ERAS[ei].kicker+"・"+ERAS[ei].years+"｜熱點探索",
    "<p>"+h.desc+'</p><div class="fact">'+h.fact+"</div>");
}
$("teachBtn").addEventListener("click",function(){
  openModal("教學提問","暫停想一想・教師研習／課堂討論",
   "<details open><summary>一、為什麼茶行多在貴德街，不在迪化街？</summary>"+
   "<p>討論引導：從地圖位置想——貴德街西側緊鄰淡水河碼頭，茶葉精製後要裝船外銷，靠近碼頭能省下搬運成本；迪化街則逐漸成為南北貨與市集零售的核心。先拖時間軸到 1880 年，再切「河岸全景」觀察街道與河的距離。</p></details>"+
   "<details><summary>二、如果 20 公尺拓寬成功，今天會少了什麼？</summary>"+
   "<p>討論引導：拓寬後消失的不只是建築，還有騎樓下的市集生活、廟埕與街屋構成的尺度、以及「年貨大街」這類節慶的場地。拖到 1988 年看紅線壓過街道，再拖回 2026 年對照。</p></details>"+
   "<details><summary>三、為什麼市集總是圍著廟宇長出來？</summary>"+
   "<p>討論引導：1853 年同安人帶著霞海城隍爺落腳，廟宇提供信仰中心與人潮，攤商自然聚集。信仰、節慶與買賣在傳統街區是同一套生活系統——五月十三迎城隍就是最好的例子。</p></details>");
});

export let toastTimer=null;
export function toast(msg){
  var t=$("toast");t.textContent=msg;t.style.display="block";
  clearTimeout(toastTimer);
  toastTimer=setTimeout(function(){t.style.display="none";},4600);
}
export function setPanelCustom(kicker,title,years,desc,chips,btnsHtml,label){
  $("eraKicker").textContent=kicker;
  $("eraTitle").textContent=title;
  $("eraYears").textContent=years;
  $("eraDesc").textContent=desc;
  $("eraChips").innerHTML=chips.map(function(c){return '<span class="chip">'+c+"</span>";}).join("");
  $("hsLabel").textContent=label||"模式操作";
  $("hotspotList").innerHTML=btnsHtml;
  $("eraPanel").classList.remove("collapsed");
  $("panelToggle").textContent=S.lang==="en"?"Hide":"收合";
}
/* 熱點標記投影到螢幕 */
const projV=new THREE.Vector3();
let uiRects=[],uiAt=0;
export function updateMarkers(){
  const show=!S.compare&&!S.festival&&!S.atlas&&!document.body.classList.contains("panel-open")&&$("modalWrap").style.display!=="flex"&&$("talk").hidden&&$("worksheet").hidden;
  $("markers").hidden=!show;if(!show)return;
  if(performance.now()-uiAt>300){uiAt=performance.now();uiRects=["eraPanel","timeline","brand","rail","dash","minimapBox"].map(id=>$(id).getBoundingClientRect()).filter(r=>r.width);}
  for(const m of markers){
    projV.copy(m.pos).project(camera);
    const x=(projV.x*.5+.5)*innerWidth,y=(-projV.y*.5+.5)*innerHeight;
    const off=projV.z>1||x<12||y<12||x>innerWidth-12||y>innerHeight-12||uiRects.some(r=>x>r.left-20&&x<r.right+20&&y>r.top-20&&y<r.bottom+20);
    m.el.hidden=off;if(!off)m.el.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%)`;
  }
}
