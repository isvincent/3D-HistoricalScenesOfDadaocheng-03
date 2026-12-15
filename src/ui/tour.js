/* 自動導覽、字幕與語音旁白 */
import {S} from '../core/state.js';
import {ERAS,eraOf} from '../data/eras.js';
import {$} from './dom.js';
import {toast,updatePanel} from './base.js';
import {goView,tweenYear} from './camera.js';
import {exitCompare,clearModes} from './modes.js';

export let tour={on:false,paused:false,step:0,timer:0};
export let tourNav=document.createElement("div");
tourNav.id="tourNav";
tourNav.innerHTML='<button class="cbtn" id="tourPrev">← 上一幕</button>'+
  '<button class="cbtn" id="tourNext">下一幕 →</button>'+
  '<button class="cbtn" id="tourExit">結束導覽</button>';
$("subtitle").appendChild(tourNav);
export function showSubtitle(text){
  $("subtitleText").textContent=text;
  $("subtitle").style.display="block";
  tourNav.style.display=tour.on?"flex":"none";
  document.body.classList.add("subtitle-on");
}
export function hideSubtitle(){
  $("subtitle").style.display="none";
  document.body.classList.remove("subtitle-on");
}
export function tourGo(step){
  S.replaying=false;clearTimeout(replayHideTimer);
  tour.step=Math.max(0,Math.min(5,step));tour.timer=0;
  var era=ERAS[tour.step];
  tweenYear(era.center,2.8);
  goView(era.view);
  showSubtitle(era.narration);
  speakNarration(era.narration);
}
export function startTour(){
  exitCompare();clearModes(false);
  if(window.innerWidth<820){
    $("eraPanel").classList.add("collapsed");
    $("panelToggle").textContent=S.lang==="en"?"Show":"展開";
  }
  tour.on=true;tour.paused=false;
  refreshTourLabel();
  $("tourBtn").classList.add("playing");
  tourGo(0);
}
export function stopTour(){
  S.replaying=false;clearTimeout(replayHideTimer);
  stopSpeech();
  if(!tour.on)return;
  tour.on=false;tour.paused=false;
  refreshTourLabel();
  $("tourBtn").classList.remove("playing");
  hideSubtitle();
  }
$("tourBtn").addEventListener("click",function(){
  if(!tour.on){startTour();return;}
  tour.paused=!tour.paused;
  refreshTourLabel();
  if(window.speechSynthesis&&(S.voice||S.speech)){
    if(tour.paused){speechSynthesis.pause();S.speechPaused=true;}
    else{speechSynthesis.resume();S.speechPaused=false;}
  }
});
tourNav.addEventListener("click",function(e){
  if(e.target.id==="tourNext"){
    if(tour.step>=5)finishTour();else tourGo(tour.step+1);
  }else if(e.target.id==="tourPrev"){tourGo(tour.step-1);}
  else if(e.target.id==="tourExit"){stopTour();}
});
export function finishTour(){
  stopTour();
  showSubtitle("換你拖動時間軸——站在同一個街口，親手走一次這 170 年。");
  speakNarration("換你拖動時間軸，站在同一個街口，親手走一次這 170 年。");
  setTimeout(hideSubtitle,5200);
}


let speechId=0,replayHideTimer=null;
/* 男聲旁白（瀏覽器語音合成，非真人錄音） */
let voiceMale=false,chosenVoice=null;
export function pickVoice(){
  if(!window.speechSynthesis)return null;
  var vs=speechSynthesis.getVoices()||[];
  var zh=vs.filter(function(v){return /^zh/i.test(v.lang||"");});
  if(!zh.length)return null;
  var maleRe=/yun\s?jhe|yunxi|yunjian|kangkang|danny|\bmale\b|男/i;
  var tw=zh.filter(function(v){return /zh[-_]tw/i.test(v.lang);});
  var pool=tw.length?tw:zh;
  var male=pool.filter(function(v){return maleRe.test(v.name);});
  if(!male.length&&tw.length)male=zh.filter(function(v){return maleRe.test(v.name);});
  chosenVoice=male.length?male[0]:pool[0];
  voiceMale=male.length>0;
  return chosenVoice;
}
export function voiceLabel(){
  $("voiceBtn").textContent=(S.lang==="en")?(!S.voice?"Narration: Off":(voiceMale?"Narration: Male voice":"Narration: Chinese voice")):(!S.voice?"旁白：關":(voiceMale?"旁白：男聲":"旁白：中文語音"));
  $("voiceBtn").classList.toggle("on",S.voice);
}
export function speakNarration(text,opts){
  opts=opts||{};
  if((!S.voice&&!opts.force)||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return false;
  speechSynthesis.cancel();
  var myId=++speechId;
  S.speech=false;S.speechPaused=false;
  var u=new SpeechSynthesisUtterance(text);
  u.lang="zh-TW";u.rate=0.95;u.pitch=0.9;
  var v=pickVoice();if(v)u.voice=v;
  u.onstart=function(){
    if(myId!==speechId)return;
    S.speech=true;S.speechPaused=false;
  };
  u.onboundary=function(){
    if(myId!==speechId)return;
    S.speech=true;
  };
  u.onend=u.onerror=function(){
    if(myId!==speechId)return;
    S.speech=false;S.speechPaused=false;
    if(opts.onDone)opts.onDone();
    if(tour.on&&!tour.paused&&S.voice&&opts.advance!==false){
      if(tour.step>=5)finishTour();else tourGo(tour.step+1);
    }
  };
  speechSynthesis.speak(u);
  return true;
}
export function stopSpeech(){
  speechId++;S.speech=false;S.speechPaused=false;
  if(S.replaying){
    S.replaying=false;if(tour.on)tour.timer=0;
    if(!tour.on){clearTimeout(replayHideTimer);replayHideTimer=setTimeout(hideSubtitle,600);}
  }
  if(window.speechSynthesis)speechSynthesis.cancel();
}
if(window.speechSynthesis&&speechSynthesis.addEventListener){
  speechSynthesis.addEventListener("voiceschanged",function(){
    if(S.voice){pickVoice();voiceLabel();}
  });
}
$("voiceBtn").addEventListener("click",function(){
  if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){
    toast("這個瀏覽器不支援語音合成，旁白將以字幕呈現；換 Chrome／Edge／Safari 可開啟語音旁白。");
    return;
  }
  S.voice=!S.voice;
  if(S.voice){
    var v=pickVoice();voiceLabel();
    if(!v)toast("旁白已開啟，但此裝置尚未提供中文語音，將嘗試以預設語音朗讀；字幕會同步顯示。");
    else if(voiceMale)toast("男聲旁白已開啟（瀏覽器語音合成，非真人錄音）。按「自動導覽」開始逐幕朗讀。");
    else toast("旁白已開啟：此裝置沒有中文男聲，改用預設中文語音（瀏覽器語音合成，非真人錄音）。按「自動導覽」開始。");
    if(tour.on&&!tour.paused)speakNarration(ERAS[tour.step].narration);
    }else{
    stopSpeech();voiceLabel();
    toast("旁白已關閉，導覽字幕保留。");
  }
});
/* ============ v4：重播本幕介紹（原點導覽員重播，改為按鈕） ============ */
export function replayEra(){
  var ei=tour.on?tour.step:(S.shownEra>=0?S.shownEra:eraOf(S.year));
  var era=ERAS[ei];
  clearTimeout(replayHideTimer);
  if(S.compare)exitCompare();
  if(!S.festival&&!S.atlas)updatePanel(ei);
  showSubtitle(era.narration);
  S.replaying=true;
  if(tour.on)tour.timer=0;
  var estMs=Math.min(30000,Math.max(6000,era.narration.length*230));
  var replayStart=Date.now();
  var done=function(){
    S.replaying=false;
    if(tour.on)tour.timer=0;
    if(!tour.on){
      /* 語音若瞬間結束（無中文語音等），字幕仍保留足夠閱讀時間 */
      var remain=Math.max(1400,Math.min(estMs,14000)-(Date.now()-replayStart));
      clearTimeout(replayHideTimer);
      replayHideTimer=setTimeout(hideSubtitle,remain);
    }
  };
  var spoke=speakNarration(era.narration,{force:true,advance:S.voice,onDone:done});
  if(!spoke){
    toast("這個瀏覽器不支援語音合成，先以字幕重播這一幕。");
    clearTimeout(replayHideTimer);
    replayHideTimer=setTimeout(function(){done();},estMs);
  }else{
    var insure=function(){
      if(!S.replaying)return;
      if(S.speech){replayHideTimer=setTimeout(insure,10000);return;}
      done();
    };
    clearTimeout(replayHideTimer);
    replayHideTimer=setTimeout(insure,estMs+8000);
  }
}
Array.prototype.forEach.call(document.querySelectorAll(".replayEraBtn"),function(el){
  el.addEventListener("click",replayEra);
});

export function refreshTourLabel(){
  var en=(S.lang==="en");
  $("tourBtn").textContent=!tour.on?(en?"▶ Guided Tour":"▶ 自動導覽"):
    (tour.paused?(en?"▶ Resume Tour":"▶ 繼續導覽"):(en?"⏸ Pause Tour":"⏸ 暫停導覽"));
}


/** 沒開語音時，依字數推進到下一幕 */
export function tourTick(dt){
  if(!tour.on||tour.paused||S.replaying)return;
  tour.timer+=dt;const n=ERAS[tour.step].narration.length;
  if(S.voice&&S.speech)return;
  if(tour.timer>(S.voice?n*.23+12:Math.max(11,n*.17))){if(tour.step>=5)finishTour();else tourGo(tour.step+1);}
}
