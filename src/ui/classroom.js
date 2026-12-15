/* 課堂投影：計時、抽問、投票、導覽錄影 */
import {S} from '../core/state.js';
import {canvas} from '../core/engine.js';
import {ERAS,eraOf} from '../data/eras.js';
import {QUIZ,TEACH_Q} from '../data/learn.js';
import {$,showPanel} from './dom.js';
import {toast,openModal} from './base.js';
import {startTour,tour} from './tour.js';
import {afterRender} from '../core/engine.js';

/* ---- 課堂投影模式：計時／抽問／投票 ---- */
export let projOn=false;
export let timer={total:180,left:180,on:false,int:null};
export let votes=[0,0,0,0];
export function fmtTime(s){s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+":"+(s%60<10?"0":"")+(s%60);}
export function renderTimer(){
  var el=$("timerNum");el.textContent=fmtTime(timer.left);
  el.classList.toggle("done",timer.left<=0);
  $("timerToggle").textContent=timer.on?"⏸ 暫停計時":"▶ 開始計時";
}
export function timerBeep(){
  try{
    var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    var ctx=new AC(),o=ctx.createOscillator(),g=ctx.createGain();
    o.frequency.value=880;o.type="sine";g.gain.value=0.18;
    o.connect(g);g.connect(ctx.destination);o.start();
    setTimeout(function(){o.stop();ctx.close();},650);
  }catch(e){}
}
export function timerTick(){
  timer.left-=1;
  if(timer.left<=0){timer.left=0;timer.on=false;clearInterval(timer.int);timerBeep();toast("討論時間到！請各組準備分享。");}
  renderTimer();
}
export function setTimer(sec){
  timer.total=sec;timer.left=sec;timer.on=false;clearInterval(timer.int);
  Array.prototype.forEach.call(document.querySelectorAll("[data-timer]"),function(b){
    b.classList.toggle("on",+b.getAttribute("data-timer")===sec);
  });
  renderTimer();
}
Array.prototype.forEach.call(document.querySelectorAll("[data-timer]"),function(b){
  b.addEventListener("click",function(){setTimer(+b.getAttribute("data-timer"));});
});
$("timerToggle").addEventListener("click",function(){
  if(timer.left<=0)timer.left=timer.total;
  timer.on=!timer.on;
  clearInterval(timer.int);
  if(timer.on)timer.int=setInterval(timerTick,1000);
  renderTimer();
});
$("timerReset").addEventListener("click",function(){setTimer(timer.total);});
export function renderVotes(){
  var max=Math.max.apply(null,votes.concat([1]));
  var labels=["A","B","C","D"];
  $("voteBox").innerHTML='<div class="pbTitle" style="margin-bottom:8px">舉手投票（教師手動計票）</div>'+
   votes.map(function(n,i){
     return '<div class="voteRow"><span class="vlab">'+labels[i]+'</span>'+
      '<button data-vote="-1" data-i="'+i+'" aria-label="'+labels[i]+' 減一票">−</button>'+
      '<span class="vcount">'+n+'</span>'+
      '<button data-vote="1" data-i="'+i+'" aria-label="'+labels[i]+' 加一票">＋</button>'+
      '<div class="voteTrack"><div class="voteFill" style="width:'+(n/max*100)+'%"></div></div></div>';
   }).join("")+
   '<div class="pbRow"><button id="voteClear">清除票數</button></div>';
  var c=$("voteClear");
  if(c)c.addEventListener("click",function(){votes=[0,0,0,0];renderVotes();});
}
$("voteBox").addEventListener("click",function(e){
  var b=e.target.closest("[data-vote]");if(!b)return;
  var i=+b.getAttribute("data-i");
  votes[i]=Math.max(0,votes[i]+(+b.getAttribute("data-vote")));
  renderVotes();
});
$("voteToggle").addEventListener("click",function(){
  var box=$("voteBox");
  var show=box.style.display!=="block";
  box.style.display=show?"block":"none";
  this.classList.toggle("on",show);
  if(show)renderVotes();
});
export let bigQPool=null,bigQIdx=-1;
export function randomQuestion(){
  if(!bigQPool){
    bigQPool=TEACH_Q.map(function(t){return {q:t.q,a:t.a,src:"教學提問"};})
      .concat(QUIZ.map(function(x){return {q:x.q,a:"答案："+x.opts[x.a]+"。"+x.why,src:"學習挑戰"};}));
  }
  var i;
  do{i=Math.floor(Math.random()*bigQPool.length);}while(bigQPool.length>1&&i===bigQIdx);
  bigQIdx=i;var item=bigQPool[i];
  $("bigQKicker").textContent="隨機抽問・"+item.src;
  $("bigQText").textContent=item.q;
  $("bigQAns").textContent=item.a;
  $("bigQAns").style.display="none";
  $("bigQShow").style.display="";
  $("bigQ").style.display="flex";
}
$("randomQBtn").addEventListener("click",randomQuestion);
$("bigQShow").addEventListener("click",function(){
  $("bigQAns").style.display="block";this.style.display="none";
});
$("bigQNext").addEventListener("click",randomQuestion);
$("bigQClose").addEventListener("click",function(){$("bigQ").style.display="none";});
export function toggleProjection(force){
  projOn=force!=null?force:!projOn;
  document.body.classList.toggle("projection",projOn);
  $("projBtn").classList.toggle("on",projOn);
  if(projOn){
    renderTimer();
    toast("課堂投影模式：大字高對比、精簡控制列。右側有討論計時、隨機抽問與舉手投票。");
  }else toast("已退出投影模式，回到一般版面。");
}
$("projBtn").addEventListener("click",function(){toggleProjection();});
$("projExit").addEventListener("click",function(){toggleProjection(false);});
renderTimer();

/* ---- 導覽錄影下載（canvas 合成字幕條 + MediaRecorder） ---- */
export let rec={on:false,mr:null,chunks:[],cv:null,ctx:null,raf:0,startAt:0,int:null,endTimer:null,tourSeen:false};
export function recSupported(){
  return !!(window.MediaRecorder&&document.createElement("canvas").captureStream);
}
export function recMime(){
  var cands=["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm",""];
  for(var i=0;i<cands.length;i++){
    if(!cands[i]||(window.MediaRecorder&&MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(cands[i])))return cands[i];
  }
  return "";
}
export function wrapText(g,text,x,y,maxW,lh,maxLines){
  var lines=[],line="";
  for(var i=0;i<text.length;i++){
    var test=line+text[i];
    if(g.measureText(test).width>maxW&&line){lines.push(line);line=text[i];}
    else line=test;
  }
  if(line)lines.push(line);
  lines=lines.slice(0,maxLines);
  lines.forEach(function(l,k){g.fillText(l,x,y+k*lh);});
  return lines.length;
}
export function drawRecFrame(){
  if(!rec.on)return;
  var g=rec.ctx,W=rec.cv.width,H=rec.cv.height,src=canvas;
  var sAsp=src.width/src.height,dAsp=W/H,sw,sh,sx,sy;
  if(sAsp>dAsp){sh=src.height;sw=sh*dAsp;sx=(src.width-sw)/2;sy=0;}
  else{sw=src.width;sh=sw/dAsp;sx=0;sy=(src.height-sh)/2;}
  g.drawImage(src,sx,sy,sw,sh,0,0,W,H);
  /* 上方年代標籤 */
  var era=ERAS[eraOf(S.year)],yr=Math.round(S.year);
  g.fillStyle="rgba(16,48,60,.86)";g.fillRect(28,24,560,64);
  g.fillStyle="#ffffff";g.textAlign="left";
  g.font="900 34px 'Noto Serif TC',serif";
  g.fillText(yr+"・"+era.title,48,68);
  /* 下方字幕條（燒錄進影片） */
  var sub=$("subtitleText").textContent||"";
  if($("subtitle").style.display!=="block")sub=era.narration;
  g.fillStyle="rgba(12,36,46,.88)";g.fillRect(0,H-150,W,150);
  g.fillStyle="#f0c766";g.font="700 22px 'Noto Sans TC',sans-serif";
  g.fillText("旁白字幕",48,H-112);
  g.fillStyle="#ffffff";g.font="500 30px 'Noto Sans TC',sans-serif";
  wrapText(g,sub,48,H-68,W-96,40,2);
}
afterRender(drawRecFrame); /* 主迴圈畫完同一幀就擷取，不需保留繪圖緩衝 */
export function startRecording(){
  if(rec.on){stopRecording();return;}
  if(!recSupported()){
    openModal("導覽錄影下載","此瀏覽器不支援錄影",
     "<p>這個瀏覽器不支援 canvas 錄影（MediaRecorder / captureStream），無法直接錄下導覽畫面。</p>"+
     "<p>建議改用桌面版 Chrome 或 Edge 開啟本頁再錄影；或先用「明信片截圖」保存單張畫面。字幕仍會在頁面上同步顯示。</p>");
    return;
  }
  rec.cv=document.createElement("canvas");rec.cv.width=1280;rec.cv.height=720;
  rec.ctx=rec.cv.getContext("2d");
  var stream;
  try{stream=rec.cv.captureStream(30);}catch(e){stream=null;}
  if(!stream){toast("此瀏覽器無法擷取畫面串流，錄影未啟動。");return;}
  rec.chunks=[];
  var mime=recMime();
  try{rec.mr=new MediaRecorder(stream,mime?{mimeType:mime,videoBitsPerSecond:6000000}:{videoBitsPerSecond:6000000});}
  catch(e){toast("錄影啟動失敗："+e.message);return;}
  rec.mr.ondataavailable=function(e){if(e.data&&e.data.size)rec.chunks.push(e.data);};
  rec.mr.onstop=function(){
    var blob=new Blob(rec.chunks,{type:"video/webm"});
    var url=URL.createObjectURL(blob);
    var a=document.createElement("a");
    a.href=url;a.download="dadaocheng-tour-"+Math.round(S.year)+".webm";
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(function(){URL.revokeObjectURL(url);},4000);
    toast("導覽影片已下載（WebM，含燒錄字幕條，約 "+Math.max(1,Math.round(blob.size/1024))+" KB）。");
  };
  rec.on=true;rec.tourSeen=false;rec.startAt=Date.now();
  $("recBar").style.display="flex";
  $("recBtn").classList.add("on");$("recBtn").textContent=S.lang==="en"?"■ Stop & download":"■ 停止錄影";
  showPanel(null);
  drawRecFrame();
  rec.mr.start(500);
  startTour();
  rec.int=setInterval(function(){
    var sec=Math.floor((Date.now()-rec.startAt)/1000);
    $("recText").textContent=(S.lang==="en"?"Recording ":"錄影中 ")+fmtTime(sec)+(tour.on?"・自動導覽播放中":"");
    if(tour.on)rec.tourSeen=true;
    if(rec.tourSeen&&!tour.on&&!rec.endTimer){
      rec.endTimer=setTimeout(function(){if(rec.on)stopRecording();},4200);
    }
  },500);
  toast("錄影開始：自動導覽從第一幕播放，字幕條會燒錄進影片。可隨時按「停止並下載」。");
}
export function stopRecording(){
  if(!rec.on)return;
  rec.on=false;
  clearInterval(rec.int);clearTimeout(rec.endTimer);rec.endTimer=null;
  $("recBar").style.display="none";
  $("recBtn").classList.remove("on");$("recBtn").textContent=S.lang==="en"?"Record tour":"錄影導覽";
  if(rec.mr&&rec.mr.state!=="inactive")rec.mr.stop();
}
$("recBtn").addEventListener("click",startRecording);
$("recStopBtn").addEventListener("click",stopRecording);

