/* 今昔對照、節慶模式、立面圖鑑 */
import {S} from '../core/state.js';
import {camera,controls} from '../core/engine.js';
import {ATLAS} from '../data/places.js';
import {setFestivalVisible,atlasRings} from '../world/festival.js';
import {$} from './dom.js';
import {toast,setPanelCustom} from './base.js';
import {applyYear} from './year.js';
import {goView,flyTo,tweenYear,moveCam} from './camera.js';
import {stopTour} from './tour.js';

export function exitCompare(){
  if(!S.compare)return;
  S.compare=false;document.body.classList.remove('comparing');
  $("compareUI").style.display="none";
  $("compareBtn").classList.remove("on");
  $("eraPanel").style.display="";
  applyYear(S.year);
}
$("compareBtn").addEventListener("click",function(){
  if(S.compare){exitCompare();return;}
  stopTour();clearModes(false);S.compare=true;document.body.classList.add('comparing');
  $("compareUI").style.display="block";
  this.classList.add("on");
  $("eraPanel").style.display="none";
  goView("street");
  updateCompareDivider();
});
export function updateCompareDivider(){
  $("cmpDivider").style.left=S.comparePct+"%";
}
$("cmpSlider").addEventListener("input",function(){
  S.comparePct=parseFloat(this.value);updateCompareDivider();
});

export function saveStateIfNeeded(){
  if(!S.saved)S.saved={year:S.year,
    pos:camera.position.clone(),tgt:controls.target.clone()};
}
let atmoBefore=null;
export function clearModes(restore,keepSaved){
  if(!S.festival&&!S.atlas){if(!keepSaved)S.saved=null;return;}
  S.festival=null;S.atlas=false;
  if(atmoBefore){S.atmo.time=atmoBefore;atmoBefore=null;}
  setFestivalVisible();
  $("fireBtn").classList.remove("on");
  $("paradeBtn").classList.remove("on");
  $("nyBtn").classList.remove("on");
  $("atlasBtn").classList.remove("on");
  S.shownEra=-1;
  if(restore&&S.saved){
    tweenYear(S.saved.year,1.8);
    moveCam(S.saved.pos.clone(),S.saved.tgt.clone(),1.8);
  }else{
    applyYear(S.year);
  }
  if(!keepSaved)S.saved=null;
}
export function enableFestival(kind){
  if(S.festival===kind){clearModes(true);toast("已關閉節慶模式，回到原本的年代與機位。");return;}
  clearModes(false,true);
  stopTour();exitCompare();
  saveStateIfNeeded();
  S.festival=kind;setFestivalVisible();
  if(kind==="parade"){
    $("paradeBtn").classList.add("on");
    tweenYear(1928,2.4);goView("temple");
    setPanelCustom("節慶模式","五月十三迎城隍","農曆五月十三・日治摩登年代氛圍",
      "霞海城隍遶境是臺北三大廟會之一：神將搖晃開道、鑼鼓旗隊隨行、神轎壓陣，圍觀人潮塞滿迪化街，廟埕前最熱鬧。當年人潮多到淡水線火車要加開班次——「五月十三人看人」，說的就是這條街。（示意重建）",
      ["神將開道","鑼鼓旗隊","五月十三人看人"],
      '<button class="hsbtn" data-fly="temple"><b>1</b>廟埕機位</button>'+
      '<button class="hsbtn" data-fly="street"><b>2</b>街口看隊伍</button>');
    toast("迎城隍遶境開始：隊伍沿迪化街移動，廟埕前最熱鬧。再按一次按鈕可關閉並回到原本狀態。");
  }else if(kind==="fire"){
    $("fireBtn").classList.add("on");
    atmoBefore=S.atmo.time;S.atmo.time="night";
    tweenYear(2026,2);flyTo([-31,14,33],[-58,17,-8]);
    setPanelCustom("節慶模式","河岸煙火","夏日夜晚・大稻埕碼頭",
      "近年夏天，大稻埕碼頭會在淡水河邊施放煙火，河岸擠滿看煙火的人。場景自動切到夜晚，關閉後會回到原本的時段。（煙火樣式為示意）",
      ["淡水河夜色","碼頭","夏日活動"],
      '<button class="hsbtn" data-fly="river"><b>1</b>河岸全景</button>'+
      '<button class="hsbtn" data-fly="street"><b>2</b>從街口看</button>');
    toast("煙火開始。再按一次按鈕可關閉，回到原本的時段與機位。");
  }else{
    $("nyBtn").classList.add("on");
    tweenYear(2026,2.4);goView("street");
    setPanelCustom("節慶模式","年貨大街","農曆年前・現代迪化街",
      "農曆年前，迪化街化身年貨大街：兩側攤位堆滿南北貨、乾貨與糖果，紅燈籠串下提袋人潮採買年節所需。從茶金、布市到今天，採買一直是這條街的節慶儀式。（示意重建）",
      ["南北貨攤位","紅燈籠串","提袋採買人潮"],
      '<button class="hsbtn" data-fly="street"><b>1</b>街口機位</button>'+
      '<button class="hsbtn" data-fly="temple"><b>2</b>廟埕機位</button>');
    toast("年貨大街開市：攤位、燈籠與提袋人潮進駐。再按一次按鈕可關閉並回到原本狀態。");
  }
}
$("paradeBtn").addEventListener("click",function(){enableFestival("parade");});
$("nyBtn").addEventListener("click",function(){enableFestival("ny");});
$("fireBtn").addEventListener("click",function(){enableFestival("fire");});

export function atlasButtons(sel){
  return ATLAS.map(function(a,i){
    return '<button class="hsbtn" data-style="'+i+'"'+(i===sel?' aria-current="true"':"")+'><b>'+(i+1)+"</b>"+a.name+"</button>";
  }).join("");
}
export function selectStyle(i){
  var a=ATLAS[i];
  flyTo(a.cam,a.tgt);
  atlasRings.forEach(function(r,k){
    r.material.color.setHex(k===i?0xe0392b:0xffd98a);
  });
  setPanelCustom("建築立面圖鑑",a.name,a.years,a.desc,[a.example],atlasButtons(i),"選擇立面風格（鏡頭飛到範例建築）");
}
export function enableAtlas(){
  if(S.atlas){clearModes(true);toast("已關閉立面圖鑑，回到自由探索。");return;}
  clearModes(false,true);
  stopTour();exitCompare();
  saveStateIfNeeded();
  S.atlas=true;setFestivalVisible();
  $("atlasBtn").classList.add("on");
  tweenYear(1932,2.4);
  flyTo([-34,34,44],[0,3,-8]);
  setPanelCustom("建築立面圖鑑","四種立面，一條街","切到 1932 年：四種風格同時並排",
    "場景中四道光圈標出範例建築：閩南紅瓦、洋樓拱窗、巴洛克山牆、現代主義磁磚。點下方任一風格，鏡頭會飛到範例建築前。再按一次「立面圖鑑」關閉，回到原本年代與機位。（示意重建）",
    ["閩南紅瓦","洋樓拱窗","巴洛克山牆","現代主義磁磚"],atlasButtons(-1),"選擇立面風格（鏡頭飛到範例建築）");
  toast("立面圖鑑開啟：點選風格，鏡頭飛到範例建築。");
}
$("atlasBtn").addEventListener("click",enableAtlas);

