/* 明信片、無障礙、走進大稻埕選單與快捷鍵 */
import {S,persist,resetProgress} from '../core/state.js';
import {canvas,renderNow,applyLight} from '../core/engine.js';
import {ERAS,eraOf} from '../data/eras.js';
import {WALK_STOPS} from '../data/places.js';
import {$,openLearn,segRow,hidePanel} from './dom.js';
import {toast,closeModal,updateCollect,updatePanel} from './base.js';
import {goView,tweenYear} from './camera.js';
import {startTour,stopTour,tour} from './tour.js';
import {exitCompare,clearModes} from './modes.js';
import {route,endRoute,closeLearn} from './learn.js';
import {openSearch,renderSearchList,flyLandmark,openChecklist,walkCheckCount} from './places.js';
import {walk,enterWalk,exitWalk} from './walk.js';
import {openAtmo,openAmbient} from './atmosphere.js';
import {A,enableSound,setVolume,toggleMusic} from '../core/audio.js';
import {closeConsole} from './console.js';

export let lastPostcard="";
export function makePostcard(){
  var lineEl=$("pcLine");
  var line=(lineEl?lineEl.value.trim():"")||"下次走進迪化街，抬頭看看立面。";
  renderNow(); /* 確保擷取最新一幀 */
  var src=canvas;
  var cv=document.createElement("canvas");cv.width=1200;cv.height=800;
  var g=cv.getContext("2d");
  g.fillStyle="#f7ecd2";g.fillRect(0,0,1200,800);
  g.strokeStyle="#c9a24d";g.lineWidth=4;g.strokeRect(18,18,1164,764);
  /* 場景圖（cover 裁切） */
  var dx=48,dy=48,dw=1104,dh=512,dAsp=dw/dh,sAsp=src.width/src.height;
  var sw,sh,sx,sy;
  if(sAsp>dAsp){sh=src.height;sw=sh*dAsp;sx=(src.width-sw)/2;sy=0;}
  else{sw=src.width;sh=sw/dAsp;sx=0;sy=(src.height-sh)/2;}
  g.drawImage(src,sx,sy,sw,sh,dx,dy,dw,dh);
  g.strokeStyle="rgba(90,60,30,.55)";g.lineWidth=2;g.strokeRect(dx,dy,dw,dh);
  var era=ERAS[eraOf(S.year)],yr=Math.round(S.year);
  g.fillStyle="#3a2415";g.textAlign="left";
  g.font="900 52px 'Noto Serif TC',serif";
  g.fillText("大稻埕・一條街的 170 年",48,640);
  g.font="700 30px 'Noto Sans TC',sans-serif";g.fillStyle="#8a3b2a";
  g.fillText(era.kicker+"・"+era.title+"（"+era.years+"）",48,688);
  g.font="400 29px 'Noto Serif TC',serif";g.fillStyle="#4a3b2a";
  g.fillText("「"+line+"」",48,736);
  /* 郵票 */
  g.fillStyle="#fffdf6";g.fillRect(1012,592,140,168);
  g.strokeStyle="#c0392b";g.lineWidth=3;g.setLineDash([7,6]);
  g.strokeRect(1020,600,124,152);g.setLineDash([]);
  g.fillStyle="#c0392b";g.textAlign="center";
  g.font="900 40px 'Noto Serif TC',serif";g.fillText("迪化街",1082,668);
  g.font="700 30px Georgia,serif";g.fillText(String(yr),1082,716);
  /* 年代郵戳 */
  g.save();g.translate(972,648);g.rotate(-0.22);
  g.strokeStyle="rgba(160,40,30,.8)";g.lineWidth=4;
  g.beginPath();g.arc(0,0,64,0,7);g.stroke();
  g.beginPath();g.arc(0,0,52,0,7);g.stroke();
  g.fillStyle="rgba(160,40,30,.9)";
  g.font="900 30px 'Noto Serif TC',serif";g.fillText("大稻埕",0,-4);
  g.font="700 24px Georgia,serif";g.fillText(String(yr),0,30);
  g.restore();
  lastPostcard=cv.toDataURL("image/png");
  var img=$("postcardPreview");
  if(img){img.src=lastPostcard;img.style.display="block";}
  var a=document.createElement("a");
  a.href=lastPostcard;a.download="dadaocheng-postcard-"+yr+".png";
  document.body.appendChild(a);a.click();a.remove();
  toast("明信片已產生並下載（"+yr+" 年・"+era.title+"）。預覽也在面板裡，可長按另存。");
  return lastPostcard;
}
export function openPostcard(){
  openLearn('<div class="lk">明信片截圖</div><h2>寄一張大稻埕明信片</h2>'+
   '<p>擷取目前的 3D 畫面（先調整年代、漫步位置、日夜天氣或節慶模式），合成年代郵戳與標題，下載 PNG。</p>'+
   '<input class="v5input" id="pcLine" type="text" maxlength="30" placeholder="寫一句話（留空用預設句）" aria-label="明信片的一句話">'+
   '<button class="lbtn primary" data-act="pc-make">產生明信片並下載 PNG</button>'+
   '<img id="postcardPreview" alt="明信片預覽"'+(lastPostcard?' src="'+lastPostcard+'" style="display:block"':"")+'>'+
   '<button class="lbtn" data-act="v5-menu">← 回走進大稻埕選單</button>');
}

/* ---- 無障礙與快捷鍵 ---- */
export function applyA11y(){
  document.body.classList.toggle("font-large",S.fontLarge);
  document.body.classList.toggle("reduced-motion",S.reduced);persist();
}
export function openA11y(){
  openLearn('<div class="lk">無障礙與操作</div><h2>讓每個人都逛得舒服</h2>'+
   '<div class="v5label">字體大小</div>'+
   segRow("a11y-font",[["normal","一般"],["large","放大"]],S.fontLarge?"large":"normal")+
   '<div class="v5label">動態效果</div>'+
   segRow("a11y-motion",[["full","完整動態"],["reduced","減少動態"]],S.reduced?"reduced":"full")+
   '<p>減少動態會停用熱點脈動、神將搖晃、布瀑飄動與漫步頭部起伏等非必要動畫，鏡頭切換也改為直接跳轉。</p>'+
   '<div class="v5label">學習進度</div>'+
   '<p>熱點、任務徽章與走讀打卡會保存在這台裝置的瀏覽器裡，不會上傳。</p>'+
   '<button class="lbtn" data-act="progress-reset">清除這台裝置的進度</button>'+
   '<div class="v5label">鍵盤快捷鍵</div>'+
   '<table class="kbdTable">'+
   "<tr><td>空白鍵</td><td>開始／暫停／繼續自動導覽</td></tr>"+
   "<tr><td>← →</td><td>切換上一個／下一個時代（漫步中改為左右移動）</td></tr>"+
   "<tr><td>W A S D</td><td>漫步模式移動（Shift 加速）</td></tr>"+
   "<tr><td>H</td><td>回到全景</td></tr>"+
   "<tr><td>M</td><td>開啟選單</td></tr>"+
   "<tr><td>Esc</td><td>關閉說明卡／面板，或退出漫步</td></tr></table>"+
   '<button class="lbtn" data-act="v5-menu">← 回走進大稻埕選單</button>');
}

/* ---- 走進大稻埕選單與事件委派 ---- */
export function openV5Menu(){
  if(route.key)endRoute(true);
  openLearn('<div class="lk">走進大稻埕</div><h2>沉浸與實地串連</h2>'+
   '<button class="lbtn" data-act="v5-walk"><b>街道漫步</b><small>第一人稱沿迪化街行走，漫步中切換年代</small></button>'+
   '<button class="lbtn" data-act="v5-search"><b>地標搜尋</b><small>霞海城隍廟、永樂市場、貴德街、新芳春行、十連棟、碼頭、臺北橋…</small></button>'+
   '<button class="lbtn" data-act="v5-atmo"><b>日夜與天氣</b><small>清晨／正午／黃昏／夜晚 × 晴／陰／雨</small></button>'+
   '<button class="lbtn" data-act="v5-ambient"><b>環境音</b><small>河水、市集低語、迎城隍鑼鼓（即時合成）</small></button>'+
   '<button class="lbtn" data-act="v5-postcard"><b>明信片截圖</b><small>目前畫面＋年代郵戳，下載 PNG</small></button>'+
   '<button class="lbtn" data-act="v5-checklist"><b>實地走讀清單</b><small>2 小時六站路線，觀察任務與打卡</small></button>'+
   '<button class="lbtn" data-act="v5-a11y"><b>無障礙與快捷鍵</b><small>字體放大、減少動態、鍵盤操作</small></button>');
}
$("v5MenuBtn").addEventListener("click",openV5Menu);
$("learnBody").addEventListener("click",function(e){
  var el=e.target.closest("[data-act]");
  if(!el||el.disabled)return;
  var act=el.getAttribute("data-act"),v=el.getAttribute("data-v");
  if(act==="v5-menu")openV5Menu();
  else if(act==="v5-walk")enterWalk();
  else if(act==="v5-search")openSearch();
  else if(act==="v5-atmo")openAtmo();
  else if(act==="v5-ambient")openAmbient();
  else if(act==="v5-postcard")openPostcard();
  else if(act==="v5-checklist")openChecklist();
  else if(act==="v5-a11y")openA11y();
  else if(act==="lm-fly")flyLandmark(+el.getAttribute("data-i"));
  else if(act==="atmo-time"){S.atmo.time=v;applyLight(S.year);openAtmo();}
  else if(act==="atmo-weather"){S.atmo.weather=v;applyLight(S.year);openAtmo();}
  else if(act==="amb-toggle")enableSound(!A.on).then(openAmbient);
  else if(act==="music-toggle")toggleMusic().then(openAmbient);
  else if(act==="progress-reset"){resetProgress();updateCollect();S.shownEra=-1;updatePanel(eraOf(S.year));toast("已清除這台裝置的學習進度。");}
  else if(act==="pc-make")makePostcard();
  else if(act==="a11y-font"){S.fontLarge=v==="large";applyA11y();openA11y();}
  else if(act==="a11y-motion"){S.reduced=v==="reduced";applyA11y();openA11y();}
});
$("learnBody").addEventListener("input",function(e){
  if(e.target.id==="lmSearch")renderSearchList(e.target.value);
  else if(e.target.id==="ambVol")setVolume(+e.target.value/100);
});
$("learnBody").addEventListener("change",function(e){
  var stop=e.target.getAttribute&&e.target.getAttribute("data-stop");
  if(stop==null)return;
  var i=+stop;
  S.checks[i]=e.target.checked;persist();
  var box=$("walkStop"+i);
  if(box)box.classList.toggle("done",e.target.checked);
  var n=walkCheckCount(),prog=$("walkProg");
  if(prog)prog.textContent="打卡進度 "+n+"／"+WALK_STOPS.length;
  if(n>=WALK_STOPS.length)toast("六站全打卡！你完成了一趟大稻埕走讀——下次走進迪化街，抬頭看看立面。");
});
/* 鍵盤快捷鍵 */
export function stepEra(dir){
  var ei=Math.max(0,Math.min(5,eraOf(S.year)+dir));
  stopTour();exitCompare();clearModes(false);
  tweenYear(ERAS[ei].center,2.2);goView(ERAS[ei].view);
}
document.addEventListener("keydown",function(e){
  var tag=(e.target&&e.target.tagName)||"";
  var typing=tag==="INPUT"||tag==="TEXTAREA"||tag==="SELECT";
  if(e.key==="Escape"){
    if($("bigQ").style.display==="flex"){$("bigQ").style.display="none";return;}
    if($("modalWrap").style.display==="flex"){closeModal();return;}
    if(!$("worksheet").hidden){$("worksheet").hidden=true;document.body.classList.remove("ws-open");return;}
    if(!$("menuPanel").hidden){hidePanel("menuPanel");return;}
    if(!$("talk").hidden){$("talkClose").click();return;}
    if(!$("consolePanel").hidden){closeConsole();return;}
    if(!$("learnPanel").hidden){closeLearn();return;}
    if(walk.on){exitWalk();return;}
    if(S.compare){exitCompare();return;}
    if(S.festival||S.atlas){clearModes(true);return;}
    return;
  }
  if(typing||e.metaKey||e.ctrlKey||e.altKey)return;
  var key=e.key.toLowerCase();
  if(walk.on&&["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright","shift"].indexOf(key)>=0){
    walk.keys[key]=true;e.preventDefault();return;
  }
  if(tag==="BUTTON"||tag==="A")return; /* 按鈕聚焦時空白鍵交給按鈕本身 */
  if(key==="h"){goHome();return;}
  if(key==="m"){$("menuBtn").click();return;}
  if(e.key===" "){
    e.preventDefault();
    if(tour.on)$("tourBtn").click();else startTour();
  }else if(e.key==="ArrowLeft"&&!walk.on){e.preventDefault();stepEra(-1);}
  else if(e.key==="ArrowRight"&&!walk.on){e.preventDefault();stepEra(1);}
});
document.addEventListener("keyup",function(e){
  walk.keys[e.key.toLowerCase()]=false;
});

/** 回到全景：收起面板、結束模式、鏡頭回到街口俯瞰 */
export function goHome(){
  stopTour();exitCompare();closeModal();
  if(S.festival||S.atlas)clearModes(false);
  for(const p of ["learnPanel","menuPanel"])if(!$(p).hidden)hidePanel(p);
  closeConsole();$("talk").hidden=true;
  goView("street");
}
$("homeBtn").addEventListener("click",goHome);
