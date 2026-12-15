/* 離線支援。VERSION 與 SHELL 由 npm run build 自動更新 */
const VERSION='436b168a0b';
const SHELL=["./","index.html","manifest.webmanifest","assets/style.css","assets/app.js","assets/vendor/maplibre-gl.js","assets/vendor/maplibre-gl.css","assets/icons/apple-touch-icon.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon.svg","assets/icons/maskable-512.png"];
const CACHE='ddc-'+VERSION,FONTS='ddc-fonts';
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('ddc-')&&k!==CACHE&&k!==FONTS)await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting();});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET')return;
  if(u.hostname.endsWith('fonts.googleapis.com')||u.hostname.endsWith('fonts.gstatic.com')){e.respondWith(font(r));return;}
  if(u.origin!==location.origin)return;/* 地圖圖磚等直接連線，不快取 */
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    const hit=r.mode==='navigate'&&(await c.match(u.pathname,{ignoreSearch:true})||await c.match('./'))||await c.match(r,{ignoreSearch:true});
    if(hit)return hit;
    try{return await fetch(r);}catch(err){return Response.error();}
  })());
});
/** 字型：先用快取，背景更新 */
async function font(r){
  const c=await caches.open(FONTS),hit=await c.match(r);
  const net=fetch(r).then(x=>{if(x.ok||x.type==='opaque')c.put(r,x.clone());return x;});
  if(hit){net.catch(()=>{});return hit;}
  return net.catch(()=>Response.error());
}
