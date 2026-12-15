/* 學習挑戰、年代排序、主題路線、學習單 */
import {S} from '../core/state.js';
import {ERAS} from '../data/eras.js';
import {QUIZ,SORT_ITEMS,ROUTES} from '../data/learn.js';
import {$,openLearn,learnScrollBottom,hidePanel} from './dom.js';
import {toast,exploredCount,TOTAL_HOTSPOTS} from './base.js';
import {goView,flyTo,tweenYear} from './camera.js';
import {stopTour} from './tour.js';
import {exitCompare,clearModes,enableFestival,enableAtlas,selectStyle} from './modes.js';
import {sfx} from '../core/audio.js';

export let quiz={idx:0,score:0,answered:false,done:false,lastScore:null,lastTitle:""};
export function quizTitle(score){
  if(score>=9)return "大稻埕通";
  if(score>=7)return "老街達人";
  if(score>=5)return "街區探索家";
  return "曬穀場新手";
}
export function closeLearn(){
  if(route.key)endRoute(true);
  hidePanel("learnPanel");
}
$("learnClose").addEventListener("click",closeLearn);
export function openQuizIntro(){
  stopTour();exitCompare();clearModes(false);
  openLearn('<div class="lk">學習挑戰</div><h2>大稻埕知識大挑戰</h2>'+
   '<p>共 10 題，題目都取自這個場景的史實。答題時場景會自動切到相關年代與機位，可以邊看邊想；每題即時回饋對錯與一句解說。</p>'+
   '<p>結尾依分數頒發稱號——9 分以上就是「大稻埕通」！</p>'+
   '<button class="lbtn primary" data-act="quiz-start">開始挑戰</button>'+
   '<button class="lbtn" data-act="sort-open">先玩年代排序<small>把六個關鍵事件排回正確順序</small></button>');
}
export function quizGo(i){
  quiz.idx=i;quiz.answered=false;
  var item=QUIZ[i];
  tweenYear(item.year,2);goView(item.view);
  var dots=QUIZ.map(function(_,k){return '<i class="'+(k<=i?"on":"")+'"></i>';}).join("");
  openLearn('<div class="lk">學習挑戰</div><h2>第 '+(i+1)+' 題</h2>'+
   '<div class="ldots">'+dots+'</div>'+
   '<div class="lprog">目前得分 '+quiz.score+'／'+QUIZ.length+'・場景已切到相關年代</div>'+
   '<p><b>'+item.q+'</b></p>'+
   item.opts.map(function(o,k){return '<button class="lbtn" data-act="quiz-opt" data-i="'+k+'">'+String.fromCharCode(65+k)+'. '+o+'</button>';}).join("")+
   '<div id="quizFeed"></div>');
}
export function quizAnswer(k){
  if(quiz.answered)return;
  quiz.answered=true;
  var item=QUIZ[quiz.idx],ok=k===item.a;
  if(ok)quiz.score++;sfx(ok?'good':'bad');
  Array.prototype.forEach.call($("learnBody").querySelectorAll("[data-act='quiz-opt']"),function(btn,i){
    btn.disabled=true;
    if(i===item.a)btn.classList.add("correct");
    else if(i===k)btn.classList.add("wrong");
  });
  var last=quiz.idx>=QUIZ.length-1;
  $("quizFeed").innerHTML='<div class="lfeed '+(ok?"ok":"no")+'"><b>'+(ok?"答對了！":"答錯了，正確答案是 "+String.fromCharCode(65+item.a)+"。")+'</b>'+item.why+'</div>'+
   '<button class="lbtn primary" data-act="quiz-next">'+(last?"看結果":"下一題 →")+'</button>';
  learnScrollBottom();
}
export function quizResult(){
  quiz.done=true;quiz.lastScore=quiz.score;quiz.lastTitle=quizTitle(quiz.score);
  tweenYear(2026,2);goView("street");
  openLearn('<div class="lk">學習挑戰・結果</div><h2>挑戰完成</h2>'+
   '<div class="bigScore">'+quiz.score+'／'+QUIZ.length+'</div>'+
   '<div class="scoreTitle">稱號：'+quiz.lastTitle+'</div>'+
   '<p>'+(quiz.score>=9?"太厲害了，這條街的 170 年你都記住了！":quiz.score>=7?"很接近了，再逛一次熱點就能滿分。":quiz.score>=5?"不錯的開始，拖時間軸再走一遍六幕吧。":"沒關係，先看自動導覽，再回來挑戰一次！")+'</p>'+
   '<button class="lbtn primary" data-act="quiz-start">再玩一次</button>'+
   '<div class="lrow"><button class="lbtn" data-act="sort-open">年代排序</button>'+
   '<button class="lbtn" data-act="ws-open">開啟學習單</button></div>');
}
$("quizBtn").addEventListener("click",openQuizIntro);

export let sortState={order:[],sel:-1,checked:false,done:false,resultText:""};
export function sortShuffle(){
  var arr=SORT_ITEMS.map(function(_,i){return i;});
  do{
    for(var i=arr.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var tmp=arr[i];arr[i]=arr[j];arr[j]=tmp;}
  }while(arr.every(function(v,i){return v===i;}));
  sortState.order=arr;sortState.sel=-1;sortState.checked=false;
}
export function openSort(){
  stopTour();
  if(!sortState.order.length)sortShuffle();
  renderSort("");
}
export function renderSort(msg){
  var rows=sortState.order.map(function(id,pos){
    var cls="sortRow"+(sortState.sel===pos?" sel":"")+(sortState.checked?(id===pos?" ok":" no"):"");
    var yr=sortState.checked?' <small>（'+SORT_ITEMS[id].y+'）</small>':"";
    return '<div class="'+cls+'" data-act="sort-row" data-pos="'+pos+'" role="button" tabindex="0" aria-label="排序第 '+(pos+1)+' 項：'+SORT_ITEMS[id].t+'">'+
     '<span class="num">'+(pos+1)+'</span><span class="txt">'+SORT_ITEMS[id].t+yr+'</span>'+
     '<span class="mv"><button data-act="sort-up" data-pos="'+pos+'" aria-label="上移">▲</button>'+
     '<button data-act="sort-down" data-pos="'+pos+'" aria-label="下移">▼</button></span></div>';
  }).join("");
  openLearn('<div class="lk">年代排序</div><h2>把事件排回時間裡</h2>'+
   '<p>點選兩張卡交換位置，或用右側上下鍵移動；排好後按「檢查順序」。</p>'+
   rows+(msg?'<div class="lfeed '+(sortState.done?"ok":"no")+'">'+msg+'</div>':"")+
   '<button class="lbtn primary stickyBtn" data-act="sort-check">檢查順序</button>'+
   '<div class="lrow"><button class="lbtn" data-act="sort-restart">重新打亂</button>'+
   '<button class="lbtn" data-act="quiz-open">學習挑戰</button></div>');
}
export function sortMove(pos,dir){
  var to=pos+dir;
  if(to<0||to>=sortState.order.length)return;
  var tmp=sortState.order[pos];sortState.order[pos]=sortState.order[to];sortState.order[to]=tmp;
  sortState.sel=-1;sortState.checked=false;sortState.done=false;
  renderSort("");
}
export function sortCheck(){
  sortState.checked=true;sortState.sel=-1;
  var n=sortState.order.filter(function(id,pos){return id===pos;}).length;
  sortState.done=n===SORT_ITEMS.length;
  sortState.resultText=n+"／"+SORT_ITEMS.length+" 個位置正確"+(sortState.done?"（全對）":"");
  renderSort(sortState.done?"全部排對了！從曬穀場到文創小店，170 年的順序你掌握了。":
    "有 "+n+"／"+SORT_ITEMS.length+" 個位置正確。綠色是對的、紅色再想想——可以拖時間軸回顧六幕再排一次。");
  learnScrollBottom();
}
$("sortBtn").addEventListener("click",openSort);

export let route={key:null,step:0};
export function openRoutes(){
  stopTour();
  openLearn('<div class="lk">主題路線</div><h2>選一條路線逛大稻埕</h2>'+
   '<p>點選路線後，鏡頭會依序飛到相關機位並顯示說明；隨時可以上一步、下一步，或中途結束路線。</p>'+
   Object.keys(ROUTES).map(function(k){
     return '<button class="lbtn" data-act="route-start" data-route="'+k+'"><b>'+ROUTES[k].name+'</b><small>'+ROUTES[k].sub+'</small></button>';
   }).join(""));
}
export function routeGo(step){
  var r=ROUTES[route.key];
  route.step=Math.max(0,Math.min(r.steps.length-1,step));
  var s=r.steps[route.step];
  if(s.parade){
    if(S.festival!=="parade")enableFestival("parade");
  }else if(s.atlas!=null){
    if(!S.atlas)enableAtlas();
    selectStyle(s.atlas);
  }else{
    if(S.festival||S.atlas)clearModes(false);
    if(s.year)tweenYear(s.year,2.2);
    if(s.view)goView(s.view);
    if(s.fly)flyTo(s.fly[0],s.fly[1]);
  }
  var dots=r.steps.map(function(_,k){return '<i class="'+(k<=route.step?"on":"")+'"></i>';}).join("");
  var last=route.step>=r.steps.length-1;
  openLearn('<div class="lk">'+r.name+'</div><h2>'+s.title+'</h2>'+
   '<div class="ldots">'+dots+'</div>'+
   '<div class="lprog">第 '+(route.step+1)+'／'+r.steps.length+' 站</div>'+
   '<p>'+s.text+'</p>'+
   '<div class="lrow"><button class="lbtn" data-act="route-prev"'+(route.step===0?" disabled":"")+'>← 上一站</button>'+
   (last?'<button class="lbtn gold" data-act="route-end">完成路線</button>'
        :'<button class="lbtn gold" data-act="route-next">下一站 →</button>')+'</div>'+
   '<button class="lbtn" data-act="route-end">結束路線</button>');
}
export function endRoute(silent){
  if(S.festival||S.atlas)clearModes(false);
  route.key=null;route.step=0;
  if(!silent){hidePanel("learnPanel");toast("路線結束，回到自由探索。");}
}
$("routeBtn").addEventListener("click",openRoutes);

/* ============ v4：學習單（列印版） ============ */
export function buildWorksheet(){
  var eraRows=ERAS.map(function(e){
    return "<tr><td><b>"+e.kicker+"</b><br>"+e.years+"</td><td><b>"+e.title+"</b><br>"+e.chips.join("・")+"</td><td>我觀察到：<div class='writeLine'></div></td></tr>";
  }).join("");
  var scoreLine=quiz.lastScore!=null
    ? "學習挑戰成績：<b>"+quiz.lastScore+"／"+QUIZ.length+"</b>　稱號：<b>"+quiz.lastTitle+"</b>"
    : "學習挑戰成績：<span class='blank'></span>／"+QUIZ.length+"　稱號：<span class='blank'></span>";
  var sortLine=sortState.resultText
    ? "年代排序結果：<b>"+sortState.resultText+"</b>"
    : "年代排序結果：<span class='blank'></span>";
  $("wsSheet").innerHTML=
   "<h1>大稻埕・一條街的 170 年</h1>"+
   "<div class='wsSub'>互動 3D 場景學習單（1850 → 2026）</div>"+
   "<div class='wsMeta'><span>班級：<span class='blank'></span></span><span>姓名：<span class='blank'></span></span><span>日期：<span class='blank'></span></span></div>"+
   "<h2>一、六幕重點</h2>"+
   "<table><tr><th style='width:18%'>幕次・年代</th><th style='width:47%'>重點</th><th>我的觀察</th></tr>"+eraRows+"</table>"+
   "<h2>二、觀察任務（在場景中完成後打勾）</h2><ul>"+
   "<li><span class='box'></span>拖動時間軸，找出帆船消失、火車出現的大約年代，寫在下方。</li>"+
   "<li><span class='box'></span>用「立面圖鑑」找出四種立面各一棟，寫下每種的一個特徵。</li>"+
   "<li><span class='box'></span>收集熱點（目前進度 "+exploredCount()+"／"+TOTAL_HOTSPOTS+"），寫下印象最深的一個熱點與原因。</li>"+
   "<li><span class='box'></span>開啟「今昔對照」，寫下 1925 與 2026 的三個不同、一個相同。</li>"+
   "<li><span class='box'></span>選一條主題路線（茶香／信仰／建築）走完，寫下最想實地去看的一站。</li></ul>"+
   "<div class='writeLine'></div><div class='writeLine'></div><div class='writeLine'></div>"+
   "<h2>三、討論題</h2>"+
   "<p>1. 為什麼茶行多在貴德街，不在迪化街？</p><div class='writeLine'></div><div class='writeLine'></div>"+
   "<p>2. 如果 20 公尺拓寬成功，今天會少了什麼？</p><div class='writeLine'></div><div class='writeLine'></div>"+
   "<p>3. 為什麼市集總是圍著廟宇長出來？</p><div class='writeLine'></div><div class='writeLine'></div>"+
   "<h2>四、學習成果</h2>"+
   "<p>"+scoreLine+"</p><p>"+sortLine+"</p>"+
   "<p>熱點收集進度：<b>"+exploredCount()+"／"+TOTAL_HOTSPOTS+"</b>"+(exploredCount()>=TOTAL_HOTSPOTS?"　徽章：大稻埕探索家":"")+"</p>"+
   "<div class='wsFoot'>史實提示：大稻埕是區域名、迪化街是核心街道；「我愛迪化街」保存運動以「1980 年代末」呈現。本場景為示意重建，建築與招牌經簡化。</div>";
}
export function openWorksheet(){
  buildWorksheet();
  $("worksheet").hidden=false;document.body.classList.add("ws-open");
  $("worksheet").scrollTop=0;
}
$("wsBtn").addEventListener("click",openWorksheet);
$("wsClose").addEventListener("click",function(){$("worksheet").hidden=true;document.body.classList.remove("ws-open");});

/* 學習面板事件委派 */
$("learnBody").addEventListener("click",function(e){
  var el=e.target.closest("[data-act]");
  if(!el||el.disabled)return;
  var act=el.getAttribute("data-act");
  if(act==="quiz-start"){quiz.score=0;quiz.done=false;quizGo(0);}
  else if(act==="quiz-opt")quizAnswer(+el.getAttribute("data-i"));
  else if(act==="quiz-next"){if(quiz.idx>=QUIZ.length-1)quizResult();else quizGo(quiz.idx+1);}
  else if(act==="quiz-open")openQuizIntro();
  else if(act==="sort-open")openSort();
  else if(act==="sort-up")sortMove(+el.getAttribute("data-pos"),-1);
  else if(act==="sort-down")sortMove(+el.getAttribute("data-pos"),1);
  else if(act==="sort-row"){
    var pos=+el.getAttribute("data-pos");
    if(sortState.sel<0){sortState.sel=pos;renderSort("");}
    else if(sortState.sel===pos){sortState.sel=-1;renderSort("");}
    else{
      var tmp=sortState.order[sortState.sel];
      sortState.order[sortState.sel]=sortState.order[pos];
      sortState.order[pos]=tmp;
      sortState.sel=-1;sortState.checked=false;sortState.done=false;
      renderSort("");
    }
  }
  else if(act==="sort-check")sortCheck();
  else if(act==="sort-restart"){sortShuffle();sortState.done=false;renderSort("");}
  else if(act==="route-start"){
    stopTour();exitCompare();clearModes(false);
    route.key=el.getAttribute("data-route");routeGo(0);
  }
  else if(act==="route-next")routeGo(route.step+1);
  else if(act==="route-prev")routeGo(route.step-1);
  else if(act==="route-end")endRoute(false);
  else if(act==="ws-open")openWorksheet();
});
$("learnBody").addEventListener("keydown",function(e){
  if(e.key!=="Enter"&&e.key!==" ")return;
  var el=e.target.closest("[data-act='sort-row']");
  if(el){e.preventDefault();el.click();}
});

