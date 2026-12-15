/* 共用 DOM 小工具 */
export const $=id=>document.getElementById(id);
export const on=(id,ev,fn)=>$(id).addEventListener(ev,fn);
export const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/** 同一時間只開一個側邊面板，避免手機畫面互相遮擋 */
const panels=['learnPanel','consolePanel','menuPanel'];
export function showPanel(id){for(const p of panels)$(p).hidden=p!==id;document.body.classList.toggle('panel-open',!!id);if(id)$(id).scrollTop=0;window.dispatchEvent(new CustomEvent('panelchange',{detail:id}));}
export function hidePanel(id){$(id).hidden=true;document.body.classList.toggle('panel-open',panels.some(p=>!$(p).hidden));window.dispatchEvent(new CustomEvent('panelchange',{detail:null}));}
export function openLearn(html){$('learnBody').innerHTML=html;showPanel('learnPanel');}
export function learnScrollBottom(){const p=$('learnPanel');p.scrollTop=p.scrollHeight;}
export function segRow(act,opts,cur){return '<div class="segRow">'+opts.map(o=>`<button class="segBtn${o[0]===cur?' on':''}" data-act="${act}" data-v="${o[0]}" aria-pressed="${o[0]===cur}">${o[1]}</button>`).join('')+'</div>';}
