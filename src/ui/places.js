/* 地標搜尋、小地圖、實地走讀清單 */
import * as THREE from 'three';
import {S} from '../core/state.js';
import {camera} from '../core/engine.js';
import {LANDMARKS,WALK_STOPS} from '../data/places.js';
import {$,openLearn} from './dom.js';
import {toast,openModal} from './base.js';
import {flyTo,tweenYear} from './camera.js';
import {stopTour} from './tour.js';
import {exitCompare,clearModes} from './modes.js';
import {walk} from './walk.js';

export function openLandmarkCard(i){
  var L=LANDMARKS[i];
  openModal(L.name,"地標・大稻埕","<p>"+L.desc+'</p><div class="fact">'+L.fact+"</div>");
}
export function flyLandmark(i){
  var L=LANDMARKS[i];
  stopTour();exitCompare();clearModes(false);
  if((L.minYear!=null&&S.year<L.minYear)||(L.maxYear!=null&&S.year>L.maxYear)){
    tweenYear(L.suggest||2026,2.2);
    toast("已切到 "+(L.suggest||2026)+" 年，讓「"+L.name+"」出現在場景中。");
  }
  flyTo(L.cam,L.tgt);
  openLandmarkCard(i);
}
export function openSearch(){
  openLearn('<div class="lk">地標搜尋</div><h2>想去大稻埕哪裡？</h2>'+
   '<p>輸入地標名稱或關鍵字（例如：廟、茶行、碼頭），點選後鏡頭飛過去並開啟說明卡。</p>'+
   '<input class="v5input" id="lmSearch" type="search" placeholder="搜尋地標…" aria-label="搜尋地標">'+
   '<div id="lmList"></div>');
  renderSearchList("");
}
export function renderSearchList(q){
  var box=$("lmList");if(!box)return;
  q=(q||"").trim();
  var hits=LANDMARKS.map(function(L,i){return {L:L,i:i};}).filter(function(h){
    return !q||h.L.name.indexOf(q)>=0||h.L.keys.indexOf(q)>=0;
  });
  box.innerHTML=hits.length?hits.map(function(h){
    return '<button class="lbtn" data-act="lm-fly" data-i="'+h.i+'"><b>'+h.L.name+'</b><small>'+h.L.desc.slice(0,34)+'…</small></button>';
  }).join(""):'<p>找不到符合的地標，換個關鍵字試試（廟、市場、茶行、碼頭、橋）。</p>';
}

/* ---- 小地圖 ---- */
const mmCtx=$("minimap").getContext("2d");
export function mmX(x){return (x+72)/114*280;}
export function mmY(z){return (z+50)/100*248;}
export function drawMinimap(){
  var g=mmCtx;
  g.fillStyle="#17404d";g.fillRect(0,0,280,248);
  g.fillStyle="#4f93a3";g.fillRect(0,0,mmX(-36),248); /* 淡水河 */
  g.fillStyle="#0b2730";g.font="700 17px 'Noto Sans TC',sans-serif";
  g.save();g.translate(20,150);g.rotate(-Math.PI/2);g.textAlign="center";g.fillText("淡水河",0,0);g.restore();
  function street(x,z1,z2,w,color){
    g.strokeStyle=color;g.lineWidth=w;g.beginPath();
    g.moveTo(mmX(x),mmY(z1));g.lineTo(mmX(x),mmY(z2));g.stroke();
  }
  street(-19,-42,42,5,"#8fa9ae");            /* 貴德街 */
  street(0,-42,42,9,"#f3ead6");              /* 迪化街 */
  street(26.5,-42,42,5,"#8fa9ae");           /* 延平北路 */
  g.strokeStyle="#8fa9ae";g.lineWidth=7;g.beginPath();
  g.moveTo(mmX(-34),mmY(14));g.lineTo(mmX(38),mmY(14));g.stroke(); /* 民生西路 */
  g.strokeStyle="#7a9bb0";g.lineWidth=5;g.beginPath();
  g.moveTo(0,mmY(-46));g.lineTo(mmX(-13),mmY(-46));g.stroke();    /* 臺北橋 */
  g.fillStyle="#ffffff";g.font="700 16px 'Noto Sans TC',sans-serif";g.textAlign="left";
  g.fillText("迪化街",mmX(1.5),mmY(-30));
  g.fillText("民生西路",mmX(-16),mmY(11));
  /* 地標點 */
  function dot(x,z,color,label){
    g.fillStyle=color;g.beginPath();g.arc(mmX(x),mmY(z),7,0,7);g.fill();
    g.strokeStyle="#fff3da";g.lineWidth=2;g.stroke();
    if(label){g.fillStyle="#fff3da";g.font="700 16px 'Noto Sans TC',sans-serif";g.fillText(label,mmX(x)+10,mmY(z)+5);}
  }
  dot(-32,-4,"#7fc4d4","碼頭");
  dot(10.5,5,"#e0392b","廟");
  dot(17.5,-9,"#f2c14e","市場");
  dot(7.6,35,"#e88ca0","");
  dot(7.6,-36,"#c96a4a","");
  /* 目前位置與方向 */
  var px=walk.on?walk.pos.x:camera.position.x,pz=walk.on?walk.pos.z:camera.position.z;
  px=Math.max(-70,Math.min(40,px));pz=Math.max(-48,Math.min(48,pz));
  var dir;
  if(walk.on)dir={x:-Math.sin(walk.yaw),z:-Math.cos(walk.yaw)};
  else{var v=new THREE.Vector3();camera.getWorldDirection(v);dir={x:v.x,z:v.z};}
  var dl=Math.hypot(dir.x,dir.z)||1;
  g.strokeStyle="#ffffff";g.lineWidth=4;g.beginPath();
  g.moveTo(mmX(px),mmY(pz));
  g.lineTo(mmX(px)+dir.x/dl*26,mmY(pz)+dir.z/dl*26);g.stroke();
  g.fillStyle="#ffffff";g.beginPath();g.arc(mmX(px),mmY(pz),8,0,7);g.fill();
  g.strokeStyle="#c0392b";g.lineWidth=3;g.stroke();
}
$("minimap").addEventListener("click",function(e){
  var rect=this.getBoundingClientRect();
  var wx=(e.clientX-rect.left)/rect.width*114-72;
  var wz=(e.clientY-rect.top)/rect.height*100-50;
  var best=-1,bestD=15;
  LANDMARKS.forEach(function(L,i){
    var d=Math.hypot(wx-L.pos[0],wz-L.pos[1]);
    if(d<bestD){bestD=d;best=i;}
  });
  if(best>=0)flyLandmark(best);else openSearch();
});
$("mmSearchBtn").addEventListener("click",openSearch);

export function walkCheckCount(){
  return WALK_STOPS.filter(function(_,i){return S.checks[i];}).length;
}
export function openChecklist(){
  var n=walkCheckCount();
  openLearn('<div class="lk">實地走讀清單</div><h2>2 小時走讀大稻埕</h2>'+
   '<p>建議路線：大稻埕碼頭 → 迪化街 → 霞海城隍廟 → 永樂市場 → 新芳春行 → 十連棟。每站完成觀察任務後打卡勾選（進度保存在這台裝置）。</p>'+
   '<div class="lprog" id="walkProg">打卡進度 '+n+"／"+WALK_STOPS.length+"</div>"+
   WALK_STOPS.map(function(s,i){
     return '<div class="walkStop'+(S.checks[i]?" done":"")+'" id="walkStop'+i+'">'+
      '<input type="checkbox" data-stop="'+i+'"'+(S.checks[i]?" checked":"")+' aria-label="打卡：'+s.name+'">'+
      '<div class="wsTxt"><b>'+(i+1)+". "+s.name+"</b><br>"+s.task+"<br>"+
      '<a href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(s.q)+
      '" target="_blank" rel="noopener">在地圖搜尋「'+s.name+'」↗</a></div></div>';
   }).join("")+
   '<p>提醒：出發前請先查各景點的開放時間與休館日；路線順序可依當天狀況調整，廟宇與市場請尊重在地生活與儀式。</p>'+
   '<button class="lbtn" data-act="v5-menu">← 回走進大稻埕選單</button>');
}

