/* 日夜、天氣、聲音設定面板 */
import {S} from '../core/state.js';
import {A,songName} from '../core/audio.js';
import {openLearn,segRow} from './dom.js';
export function openAtmo(){
  openLearn('<div class="lk">日夜與天氣</div><h2>換個時辰逛大稻埕</h2>'+
   '<p>預設是「年代預設」：每一幕有自己的光影。手動切換後會覆蓋，隨時可切回。</p>'+
   '<div class="v5label">時段</div>'+segRow('atmo-time',[['era','年代預設'],['dawn','清晨'],['noon','正午'],['dusk','黃昏'],['night','夜晚']],S.atmo.time)+
   '<div class="v5label">天氣</div>'+segRow('atmo-weather',[['sunny','晴'],['cloudy','陰'],['rain','雨']],S.atmo.weather)+
   '<p>夜晚會點亮街燈、招牌與窗戶；下雨時路面反光，行人會撐傘。</p>'+
   '<button class="lbtn" data-act="v5-menu">← 回走進大稻埕選單</button>');
}
export function openAmbient(){
  openLearn('<div class="lk">聲音</div><h2>聽見大稻埕</h2>'+
   '<p>環境音、音效和年代音樂都由 Tone.js 在瀏覽器裡即時演奏，不是歷史錄音。走近河邊，河水聲會變大；旁白播放時，背景會自動變小聲。</p>'+
   `<button class="lbtn primary" data-act="amb-toggle">${A.on?'關閉聲音':'開啟聲音'}</button>`+
   `<button class="lbtn" data-act="music-toggle"><b>${A.music?'停止年代音樂':'播放年代音樂'}</b><small>${songName()}</small></button>`+
   `<label class="v5label" for="ambVol">音量</label><input id="ambVol" type="range" min="0" max="100" value="${Math.round(A.volume*100)}">`+
   `<p class="ambNow">現在聽到：${A.on?(A.ambText||'準備中'):'聲音已關閉'}</p>`+
   '<button class="lbtn" data-act="v5-menu">← 回走進大稻埕選單</button>');
}
