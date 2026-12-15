/* 古今地圖：MapLibre GL JS，需要時才載入 */
import {$} from './dom.js';
import {flyLandmark} from './places.js';
import {stopTour} from './tour.js';
import {hooks} from '../world/displays.js';

const SITES=[ /* [名稱, 緯度, 經度, 地標索引, 約略位置] */
  ['霞海城隍廟',25.05563,121.51021,0],['永樂市場',25.05454,121.51052,1],['大稻埕碼頭',25.05662,121.50783,5],
  ['陳天來故居（貴德街）',25.05602,121.50848,2],['新芳春行',25.0567,121.512,3,1],['迪化街十連棟',25.0623,121.5095,4,1],['臺北橋',25.0632,121.5095,6,1]
];
const sinica=y=>`https://gis.sinica.edu.tw/tileserver/file-exists.php?img=JM20K_${y}-jpg-{z}-{x}-{y}`;
let map=null,loading=null,hist='1904',op=.75;
const load=()=>loading||(loading=new Promise((ok,no)=>{
  const c=document.createElement('link');c.rel='stylesheet';c.href='assets/vendor/maplibre-gl.css';document.head.append(c);
  const s=document.createElement('script');s.src='assets/vendor/maplibre-gl.js';s.onload=ok;s.onerror=()=>{loading=null;no();};document.head.append(s);}));
export async function openMap(){
  stopTour();$('mapPanel').hidden=false;$('mapClose').focus({preventScroll:true});
  $('mapMsg').hidden=navigator.onLine;$('mapMsg').textContent='目前離線，地圖圖磚要連上網路才會出現。3D 場景不受影響。';
  try{await load();}catch(e){$('mapMsg').hidden=false;$('mapMsg').textContent='地圖元件載入失敗，請檢查網路後再開一次。';return;}
  if(map){map.resize();return;}
  const ml=window.maplibregl,r=(tiles,attribution,maxzoom)=>({type:'raster',tiles:[tiles],tileSize:256,attribution,maxzoom});
  const credit='歷史地圖：<a href="https://gissrv4.sinica.edu.tw/gis/taipei.aspx" target="_blank" rel="noopener">中央研究院 臺北市百年歷史地圖</a>';
  map=new ml.Map({container:'map',center:[121.5097,25.0567],zoom:15.6,minZoom:12,maxZoom:18.5,maxPitch:70,cooperativeGestures:false,
    style:{version:8,sources:{now:r('https://wmts.nlsc.gov.tw/wmts/EMAP/default/GoogleMapsCompatible/{z}/{y}/{x}','現代地圖：<a href="https://maps.nlsc.gov.tw/" target="_blank" rel="noopener">內政部國土測繪中心</a>',19),h1904:r(sinica(1904),credit,17),h1921:r(sinica(1921),credit,17)},
      layers:[{id:'now',type:'raster',source:'now'},{id:'h1904',type:'raster',source:'h1904',paint:{'raster-opacity':op}},{id:'h1921',type:'raster',source:'h1921',layout:{visibility:'none'},paint:{'raster-opacity':op}}]}});
  let got=false;
  map.on('data',e=>{if(e.tile&&!got){got=true;$('mapMsg').hidden=true;}});
  map.on('error',()=>{if(!got){$('mapMsg').textContent='讀不到地圖圖磚。請確認網路連線，或稍後再開一次。3D 場景不受影響。';$('mapMsg').hidden=false;}});
  map.addControl(new ml.NavigationControl({visualizePitch:true}),'top-right');map.addControl(new ml.ScaleControl({unit:'metric'}));
  for(const [n,la,lo,i,ap] of SITES){
    const el=document.createElement('button');el.className='mpin';el.textContent=n;el.setAttribute('aria-label',n);
    const box=document.createElement('div');box.className='mpop';const b=document.createElement('b');b.textContent=n+(ap?'（約略位置）':'');const go=document.createElement('button');go.textContent='在 3D 場景看';go.addEventListener('click',()=>{closeMap();flyLandmark(i);});box.append(b,go);
    new ml.Marker({element:el,anchor:'bottom'}).setLngLat([lo,la]).setPopup(new ml.Popup({offset:30,closeButton:false}).setDOMContent(box)).addTo(map);
  }
}
export function closeMap(){$('mapPanel').hidden=true;}
function apply(){if(!map)return;if(!map.getLayer('h1921')){map.once('load',apply);return;}for(const y of ['1904','1921']){map.setLayoutProperty('h'+y,'visibility',y===hist?'visible':'none');map.setPaintProperty('h'+y,'raster-opacity',op);}}
$('mapClose').addEventListener('click',closeMap);
$('mapOp').addEventListener('input',e=>{op=e.target.value/100;apply();});
document.querySelectorAll('[data-hist]').forEach(b=>b.addEventListener('click',()=>{hist=b.dataset.hist;document.querySelectorAll('[data-hist]').forEach(x=>x.classList.toggle('on',x===b));apply();}));
$('mapTilt').addEventListener('click',()=>map&&map.easeTo({pitch:map.getPitch()>20?0:58,bearing:map.getPitch()>20?0:-28,duration:900}));
$('mapBtn').addEventListener('click',openMap);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('mapPanel').hidden){e.stopImmediatePropagation();closeMap();}},{capture:true});
hooks.openMap=openMap;
window.addEventListener('online',()=>{$('mapMsg').hidden=true;});
