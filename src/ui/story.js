/* 故事館：人物故事卡、事件時間牆、劇情任務 */
import {S,persist} from '../core/state.js';
import {ERAS,eraOf} from '../data/eras.js';
import {PEOPLE,WALL,QUESTS} from '../data/story.js';
import {LANDMARKS} from '../data/places.js';
import {$,openLearn} from './dom.js';
import {toast,openHotspot,closeModal} from './base.js';
import {goView,flyTo,tweenYear} from './camera.js';
import {stopTour} from './tour.js';
import {exitCompare,clearModes,enableFestival} from './modes.js';
import {toggleProjection,startRecording} from './classroom.js';
import {sfx} from '../core/audio.js';

export function openPeople(){
  openLearn('<div class="lk">人物故事卡</div><h2>六位大稻埕人物</h2>'+
   '<p>點選人物，場景會切到他活躍的年代與地點，並開啟故事卡。卡片標題是編輯標題，不是本人語錄。</p>'+
   PEOPLE.map(function(p,i){
     return '<button class="lbtn" data-act="v6-person" data-i="'+i+'"><b>'+p.name+'</b>・'+p.role+'<small>'+p.head+'（'+p.eraLabel+'）</small></button>';
   }).join("")+
   '<button class="lbtn" data-act="v6-menu">← 回故事館選單</button>');
}
export function openPerson(i){
  var p=PEOPLE[i];
  stopTour();exitCompare();clearModes(false);
  tweenYear(p.year,2.2);goView(p.view);
  openLearn('<div class="lk">人物故事卡・'+p.eraLabel+'</div><h2>'+p.name+'</h2>'+
   '<p class="personHead">「'+p.head+'」</p>'+
   '<div class="personMeta">'+p.role+'<br>場景已切到 '+p.year+' 年・'+p.eraLabel+'</div>'+
   '<p>'+p.bio+'</p>'+
   '<div class="vsCard"><b>'+p.rel+'</b></div>'+
   '<button class="lbtn gold" data-act="v6-person-hs" data-i="'+i+'">看相關熱點：'+p.hsName+'</button>'+
   '<button class="lbtn" data-act="v6-people">← 回人物列表</button>');
}
export let wallSel=-1;
export function openWall(){
  openLearn('<div class="lk">事件時間牆</div><h2>1851 → 2026 大事記</h2>'+
   '<p class="wallHint">左右滑動時間牆，點任一節點，場景就跳到那個年份。年份不確定者以年代呈現。</p>'+
   '<div class="wallRow" id="wallRow">'+
   WALL.map(function(w,i){
     return '<button class="wallNode'+(i===wallSel?" on":"")+'" data-act="v6-wall" data-i="'+i+'"><span class="wy">'+w.y+'</span><span class="wt">'+w.t+'</span><span class="wd">'+w.d+'</span></button>';
   }).join("")+'</div>'+
   '<div id="wallDetail">'+(wallSel>=0?wallDetailHtml(wallSel):'<p>尚未選擇節點——從 1851 年的林益順開始，或直接跳到你最好奇的一年。</p>')+'</div>'+
   '<button class="lbtn" data-act="v6-menu">← 回故事館選單</button>');
  var row=$("wallRow");
  if(row&&wallSel>2)row.scrollLeft=(wallSel-1)*158;
}
export function wallDetailHtml(i){
  var w=WALL[i];
  return '<div class="vsCard"><b>'+w.y+'・'+w.t+'</b><br>'+w.d+'<br>場景年份：'+w.year+' 年（時間軸已同步，可拖動前後對照）。</div>';
}
export function wallGo(i){
  wallSel=i;var w=WALL[i];
  stopTour();exitCompare();clearModes(false);
  tweenYear(w.year,2.0);
  var ei=eraOf(w.year);goView(ERAS[ei].view);
  openWall();
  toast(w.y+"・"+w.t+"：場景已跳到 "+w.year+" 年。");
}
export let quest={key:null,step:0,badges:S.badges,choice:""};
export function questBadgesHtml(){
  return Object.keys(QUESTS).map(function(k){
    var q=QUESTS[k],got=quest.badges[k];
    return '<span class="questBadge'+(got?"":" locked")+'">'+(got?"★ ":"☆ ")+q.badge+'</span>';
  }).join("");
}
export function openQuests(){
  openLearn('<div class="lk">劇情任務</div><h2>三條任務線</h2>'+
   '<p>依序在場景中觀察、點擊、切換年代，完成一條任務線獲得徽章。</p>'+
   '<div>'+questBadgesHtml()+'</div>'+
   Object.keys(QUESTS).map(function(k){
     var q=QUESTS[k];
     return '<button class="lbtn" data-act="v6-quest-start" data-k="'+k+'"><b>'+q.name+'</b>'+(quest.badges[k]?"（已完成 ★）":"")+'<small>'+q.sub+'・共 '+q.steps.length+' 步</small></button>';
   }).join("")+
   '<button class="lbtn" data-act="v6-menu">← 回故事館選單</button>');
}
export function questGo(step){
  var q=QUESTS[quest.key];if(!q)return;
  quest.step=Math.max(0,Math.min(q.steps.length-1,step));
  var s=q.steps[quest.step];
  stopTour();exitCompare();
  if(s.festival){
    if(S.festival!==s.festival)enableFestival(s.festival);
    if(s.view)goView(s.view);
  }else{
    if(S.festival||S.atlas)clearModes(false);
    if(s.year)tweenYear(s.year,2.2);
    if(s.fly==="guide")flyTo(LANDMARKS[2].cam,LANDMARKS[2].tgt);
    else if(s.view)goView(s.view);
  }
  var dots=q.steps.map(function(_,k){return '<i class="'+(k<=quest.step?"on":"")+'"></i>';}).join("");
  var body='<div class="lk">'+q.name+'</div><h2>'+s.title+'</h2>'+
   '<div class="ldots">'+dots+'</div>'+
   '<div class="lprog">第 '+(quest.step+1)+'／'+q.steps.length+' 步</div>'+
   '<p>'+s.text+'</p>';
  if(s.vs)body+=s.vs.map(function(v){return '<div class="vsCard"><b>'+v[0]+'</b><br>'+v[1]+'</div>';}).join("");
  if(s.choice){
    body+='<button class="lbtn" data-act="v6-quest-choice" data-v="拓寬"><b>選擇拓寬</b><small>改善交通、更新商圈</small></button>'+
          '<button class="lbtn" data-act="v6-quest-choice" data-v="保存"><b>選擇保存</b><small>留住百年街屋與市集生活</small></button>';
  }else if(s.hs){
    body+='<button class="lbtn gold" data-act="v6-quest-hs">'+s.act+'</button>'+
          '<p class="wallHint">也可以直接點場景中的紅點熱點，或資訊卡裡的熱點按鈕。</p>';
  }else{
    body+='<button class="lbtn gold" data-act="v6-quest-next">'+s.act+'</button>';
  }
  body+='<button class="lbtn" data-act="v6-quests">離開任務</button>';
  openLearn(body);
}
export function questAdvance(){
  var q=QUESTS[quest.key];if(!q)return;
  if(quest.step>=q.steps.length-1){
    quest.badges[quest.key]=true;persist();sfx('good');
    var name=q.name,badge=q.badge;quest.key=null;
    openLearn('<div class="lk">任務完成</div><h2>★ '+badge+'</h2>'+
     '<p>你完成了「'+name+'」。'+(quest.choice?'你在抉擇中選擇了「'+quest.choice+'」——歷史最後選擇了保存，並讓老屋繼續被使用。':'')+'</p>'+
     '<div>'+questBadgesHtml()+'</div>'+
     '<button class="lbtn gold" data-act="v6-quests">再選一條任務線</button>'+
     '<button class="lbtn" data-act="v6-menu">回故事館選單</button>');
    toast("任務完成：獲得「"+badge+"」。");
  }else questGo(quest.step+1);
}
export function questCheckHotspot(ei,i){
  if(!quest.key)return;
  var s=QUESTS[quest.key].steps[quest.step];
  if(s&&s.hs&&s.hs.era===ei&&s.hs.idx===i){
    setTimeout(function(){closeModal();questAdvance();},900);
  }
}
/* ---- 故事館選單 ---- */
export function openStoryMenu(){
  openLearn('<div class="lk">大稻埕故事館</div><h2>從看街景，到聽故事</h2>'+
   '<button class="lbtn" data-act="v6-people"><b>人物故事卡</b><small>林藍田、林佑藻、杜德、李春生、陳天來、蔣渭水</small></button>'+
   '<button class="lbtn" data-act="v6-wall-open"><b>事件時間牆</b><small>1851–2026 大事記，點節點跳年份</small></button>'+
   '<button class="lbtn" data-act="v6-quests"><b>劇情任務</b><small>茶商的一天・迎城隍任務・保存老街抉擇</small></button>'+
   '<button class="lbtn" data-act="v6-proj"><b>課堂投影模式</b><small>大字高對比、討論計時、隨機抽問、舉手投票</small></button>'+
   '<button class="lbtn" data-act="v6-rec"><b>導覽錄影下載</b><small>錄下自動導覽（含字幕條）下載 WebM</small></button>');
}
$("storyBtn").addEventListener("click",openStoryMenu);
$("learnBody").addEventListener("click",function(e){
  var el=e.target.closest("[data-act]");
  if(!el||el.disabled)return;
  var act=el.getAttribute("data-act");
  if(act==="v6-menu")openStoryMenu();
  else if(act==="v6-people")openPeople();
  else if(act==="v6-person")openPerson(+el.getAttribute("data-i"));
  else if(act==="v6-person-hs"){var p=PEOPLE[+el.getAttribute("data-i")];openHotspot(p.hs.era,p.hs.idx);}
  else if(act==="v6-wall-open")openWall();
  else if(act==="v6-wall")wallGo(+el.getAttribute("data-i"));
  else if(act==="v6-quests"){quest.key=null;openQuests();}
  else if(act==="v6-quest-start"){quest.key=el.getAttribute("data-k");quest.choice="";questGo(0);}
  else if(act==="v6-quest-next")questAdvance();
  else if(act==="v6-quest-hs"){var s=QUESTS[quest.key].steps[quest.step];if(s.hs)openHotspot(s.hs.era,s.hs.idx);}
  else if(act==="v6-quest-choice"){quest.choice=el.getAttribute("data-v");questAdvance();}
  else if(act==="v6-proj")toggleProjection(true);
  else if(act==="v6-rec")startRecording();
});
