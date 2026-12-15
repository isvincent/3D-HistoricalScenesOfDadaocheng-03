/* 年代套用：建築、光影、人物、物品、介面同步 */
import {S} from '../core/state.js';
import {renderer,scene,camera,applyLight,setAtmoHooks,setCompareRender} from '../core/engine.js';
import {applyCity,applyNight} from '../world/city.js';
import {setPeopleYear,animatePeople} from '../world/people.js';
import {yearFolk,setRain} from '../world/festival.js';
import * as P from '../core/physics.js';
import {ERAS,eraOf} from '../data/eras.js';
import {$} from './dom.js';
import {updatePanel,markEra} from './base.js';

setAtmoHooks(applyNight,setRain);
export function applyYear(y,quiet){
  const ei=eraOf(y);
  applyCity(y);setPeopleYear(y);yearFolk(y);applyLight(y);
  if(quiet){P.showYear(y);return;}
  P.setYear(y);
  $('yearNum').textContent=Math.round(y);
  const s=$('yearSlider');if(document.activeElement!==s||Math.abs(s.value-y)>.2)s.value=y;
  s.style.setProperty('--p',((y-1850)/176*100)+'%');s.setAttribute('aria-valuetext',Math.round(y)+' 年，'+ERAS[ei].title);
  markEra(ei);
  if(ei!==S.shownEra&&!S.festival&&!S.atlas)updatePanel(ei);
}
/* 今昔對照：同一鏡頭、兩個年代各畫半個畫面 */
setCompareRender(()=>{
  const w=window.innerWidth,h=window.innerHeight,sp=Math.round(w*S.comparePct/100);
  renderer.setScissorTest(true);
  for(const [y,x,ww] of [[1925,0,sp],[2026,sp,w-sp]]){
    applyYear(y,true);animatePeople(0,S.elapsed);
    renderer.shadowMap.needsUpdate=true;renderer.setScissor(x,0,ww,h);renderer.render(scene,camera);
  }
  renderer.setScissorTest(false);
});
