/* PWA：安裝、離線、版本更新 */
import {$} from './dom.js';
import {toast} from './base.js';
let deferred=null;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone;
export function initPWA(){
  const b=$('installBtn');
  if(standalone())b.hidden=true;
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;b.hidden=false;});
  window.addEventListener('appinstalled',()=>{deferred=null;b.hidden=true;toast('已安裝到這台裝置，之後沒有網路也能開啟。');});
  b.addEventListener('click',async()=>{
    if(deferred){deferred.prompt();await deferred.userChoice;deferred=null;return;}
    toast(location.protocol==='file:'?'直接開啟檔案時不能安裝。放上 GitHub Pages 後，就能安裝到桌面。':/iphone|ipad|ipod/i.test(navigator.userAgent)?'在 Safari 點「分享」，再選「加入主畫面」。':'在瀏覽器選單選「安裝應用程式」或「加到主畫面」。');
  });
  const net=()=>{document.body.classList.toggle('offline',!navigator.onLine);};
  window.addEventListener('online',()=>{net();toast('網路已恢復。');});window.addEventListener('offline',()=>{net();toast('目前離線。3D 場景可以繼續使用，古今地圖需要網路。');});net();
  if(!('serviceWorker' in navigator)||!/^https?:$/.test(location.protocol))return;
  navigator.serviceWorker.register('sw.js').then(r=>{
    const ask=w=>{if(!navigator.serviceWorker.controller)return;$('updateBar').hidden=false;$('updateYes').onclick=()=>w.postMessage('skip');$('updateNo').onclick=()=>{$('updateBar').hidden=true;};};
    if(r.waiting)ask(r.waiting);
    r.addEventListener('updatefound',()=>{const w=r.installing;w&&w.addEventListener('statechange',()=>{if(w.state==='installed')ask(w);});});
  }).catch(()=>{/* 不支援或被封鎖時，網頁仍可正常使用 */});
  let had=!!navigator.serviceWorker.controller,done=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!done){done=true;location.reload();}had=true;});
}
