/* 渲染核心：Three.js 場景、鏡頭、光影、天空、後製與品質調節 */
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {S,IS_TOUCH,isNarrow} from './state.js';
import {lerp,ss} from './util.js';

const host=document.getElementById('scene');
export let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}
catch(e){
  window.__bootError&&window.__bootError('這個裝置或瀏覽器不支援 WebGL，無法顯示 3D 場景。請更新瀏覽器，或在瀏覽器設定中開啟硬體加速。');
  throw e;
}
export const canvas=renderer.domElement;
canvas.setAttribute('tabindex','0');
canvas.setAttribute('aria-label','大稻埕 3D 場景。拖曳旋轉、滾輪或雙指縮放，可點選人物與機具。');
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate=false;
renderer.toneMapping=THREE.AgXToneMapping;
host.appendChild(canvas);

export const scene=new THREE.Scene();
scene.fog=new THREE.Fog(0xf2c48d,90,330);
export const camera=new THREE.PerspectiveCamera(46,1,.3,900);
camera.position.set(-19,31,57);
/* 在 OrbitControls 之前於外層攔截 pointerdown，讓拖曳物品時鏡頭不動 */
export const grabGate={fn:null};
host.addEventListener('pointerdown',e=>{if(grabGate.fn)grabGate.fn(e);},{capture:true});
export const controls=new OrbitControls(camera,canvas);
controls.target.set(2,2,-12);
Object.assign(controls,{enableDamping:true,dampingFactor:.07,maxPolarAngle:1.5,minDistance:5,maxDistance:135,zoomSpeed:.9,rotateSpeed:.75});
controls.touches={ONE:THREE.TOUCH.ROTATE,TWO:THREE.TOUCH.DOLLY_PAN};

/* ---------- 光源 ---------- */
export const hemi=new THREE.HemisphereLight(0xfff2dd,0x7a6446,1);scene.add(hemi);
export const sun=new THREE.DirectionalLight(0xffdfae,3);
sun.castShadow=true;sun.shadow.bias=-.0004;sun.shadow.normalBias=.06;
sun.shadow.camera.near=5;sun.shadow.camera.far=260;
scene.add(sun,sun.target);
export const lampMats=[];
export const nightLights=[];

/* ---------- 天空 ---------- */
const skyU={top:{value:new THREE.Color()},hor:{value:new THREE.Color()},sunDir:{value:new THREE.Vector3(0,1,0)},sunCol:{value:new THREE.Color()},
  night:{value:0},cloud:{value:.5},time:{value:0},flash:{value:0}};
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyU,
  vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:`varying vec3 vD;uniform vec3 top,hor,sunDir,sunCol;uniform float night,cloud,time,flash;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
  void main(){vec3 d=normalize(vD);float y=max(d.y,0.);
    vec3 c=mix(hor,top,pow(smoothstep(0.,.42,y),.55));
    float s=max(dot(d,sunDir),0.);
    c+=sunCol*(pow(s,9.)*.2+pow(s,90.)*.35)*(1.-night*.75);
    float disk=mix(smoothstep(.9993,.9997,s)*6.,smoothstep(.9990,.9993,s)*1.4,night);
    if(y>.012){vec2 q=d.xz/(y+.13)*1.15+time*.006;float k=fb(q)*.72+fb(q*2.7+4.)*.28;
      float cv=smoothstep(1.-cloud*.78-.08,1.-cloud*.78+.26,k)*smoothstep(.012,.2,y);
      vec3 cc=mix(vec3(1.),sunCol*.6+.5,.6)*mix(.95,.1,night)*mix(1.,.62,cloud*cloud);
      cc=mix(cc,cc*hor*1.25,.45);c=mix(c,cc,cv*.82);disk*=1.-cv;
      if(night>.3){vec2 g=floor(d.xz/(y+.25)*130.);float st=step(.9965,h(g))*h(g+3.);c+=st*night*(1.-cv)*smoothstep(.05,.3,y);}}
    c+=sunCol*disk;c+=flash*vec3(1.,.75,.6)*.25;
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`});
const skyGeo=new THREE.SphereGeometry(600,32,20);
export const sky=new THREE.Mesh(skyGeo,skyMat);sky.frustumCulled=false;sky.renderOrder=50;scene.add(sky);
export const skyFlash=skyU.flash;

/* 環境反射 */
const pmrem=new THREE.PMREMGenerator(renderer);
const envScene=new THREE.Scene();
const envSky=new THREE.Mesh(new THREE.SphereGeometry(50,24,16),skyMat);envSky.frustumCulled=false;envScene.add(envSky);
const envGround=new THREE.Mesh(new THREE.CircleGeometry(49,24),new THREE.MeshBasicMaterial({color:0x777266}));
envGround.rotation.x=-Math.PI/2;envGround.position.y=-1;envScene.add(envGround);
let envRT=null,envKey='',envAt=0;
function refreshEnv(key){
  if(key===envKey||performance.now()-envAt<280)return;
  envKey=key;envAt=performance.now();
  const d=skyU.sunDir.value.clone(),c=skyU.cloud.value;skyU.sunDir.value.set(0,-1,0);/* 太陽盤由平行光負責 */
  const rt=pmrem.fromScene(envScene,.02,.5,60);
  skyU.sunDir.value.copy(d);skyU.cloud.value=c;
  if(envRT)envRT.dispose();envRT=rt;scene.environment=rt.texture;
}

/* ---------- 年代光影與時段、天氣 ---------- */
const LIGHTS=[
 {y:1850,hor:0xdfe6cf,top:0x6fa3c4,sun:0xffe6bd,si:2.9,sx:-46,sy:30,hemi:.9,ground:0x93a35f,street:0xb08c62,lamp:0},
 {y:1875,hor:0xd3e7ee,top:0x3f86c2,sun:0xfff2d6,si:3.5,sx:-24,sy:56,hemi:1.0,ground:0x91a565,street:0xa68b68,lamp:0},
 {y:1928,hor:0xf6c48c,top:0x5f8fb8,sun:0xffc389,si:3.2,sx:-54,sy:25,hemi:.8,ground:0x8a9862,street:0x96897a,lamp:.7},
 {y:1960,hor:0xf0b48a,top:0x6b8cab,sun:0xffb877,si:2.9,sx:-54,sy:20,hemi:.75,ground:0x84915f,street:0x7b7972,lamp:.9},
 {y:1988,hor:0xc6cbcc,top:0x8799a6,sun:0xf2ead9,si:2.1,sx:-26,sy:44,hemi:1.0,ground:0x7c8a62,street:0x6b6b69,lamp:.2},
 {y:2026,hor:0xf8cd96,top:0x5d94c4,sun:0xffca92,si:3.3,sx:-56,sy:24,hemi:.82,ground:0x84995c,street:0x77736d,lamp:.75}
];
const TIMES={
 dawn:{hor:0xf6cda6,top:0x7fa6cf,sun:0xffd1a0,si:2.4,sx:50,sy:17,hemi:.75,lamp:.45},
 noon:{hor:0xcbe6f2,top:0x2f7fc9,sun:0xfff7e6,si:3.9,sx:-12,sy:68,hemi:1.1,lamp:0},
 dusk:{hor:0xf3935a,top:0x4c5f92,sun:0xff9d5c,si:2.5,sx:-58,sy:12,hemi:.6,lamp:.95},
 night:{hor:0x1d2a46,top:0x070d1f,sun:0x9db8f0,si:.55,sx:34,sy:50,hemi:.28,lamp:1.25}
};
const NIGHT={dawn:.3,noon:0,dusk:.72,night:1};
const cA=new THREE.Color(),cB=new THREE.Color();
const mixHex=(a,b,t)=>cA.setHex(a).lerp(cB.setHex(b),t).getHex();
export const surfaces={ground:null,street:null,water:null};
let nightHook=null,rainHook=null;
export const setAtmoHooks=(n,r)=>{nightHook=n;rainHook=r;};
const focus=new THREE.Vector3(-4,0,0);let shadowR=66;
export function applyLight(y){
  let a=LIGHTS[0],b=LIGHTS[LIGHTS.length-1];
  for(let i=0;i<LIGHTS.length-1;i++)if(y>=LIGHTS[i].y&&y<=LIGHTS[i+1].y){a=LIGHTS[i];b=LIGHTS[i+1];break;}
  const t=b.y===a.y?0:ss(y,a.y,b.y),p={};
  for(const k of ['si','sx','sy','hemi','lamp'])p[k]=lerp(a[k],b[k],t);
  for(const k of ['hor','top','sun','ground','street'])p[k]=mixHex(a[k],b[k],t);
  let night=p.lamp*.55;
  const A=S.atmo;
  if(A.time!=='era'){Object.assign(p,TIMES[A.time]);night=NIGHT[A.time];}
  let cloud=A.time==='night'?.35:.46,expo=1.12,near=95,far=360,env=.5-.3*night;
  if(A.weather!=='sunny'){
    const rain=A.weather==='rain',dark=1-night*.85;
    const grey=new THREE.Color(rain?0x8a979e:0xbac1c3).multiplyScalar(dark).getHex();
    p.hor=mixHex(p.hor,grey,rain?.85:.65);p.top=mixHex(p.top,grey,rain?.8:.6);
    p.si*=rain?.16:.4;p.hemi*=rain?1.05:1.2;cloud=rain?1.1:.95;near=rain?45:70;far=rain?210:280;
    night=Math.min(1,night+(rain?.3:.12));p.lamp+=rain?.5:.2;
  }
  S.night=night;
  skyU.top.value.setHex(p.top);skyU.hor.value.setHex(p.hor);skyU.sunCol.value.setHex(p.sun);
  skyU.night.value=A.time==='night'?1:0;skyU.cloud.value=cloud;
  skyU.sunDir.value.set(p.sx,p.sy,20).normalize();
  scene.fog.color.setHex(p.hor);scene.fog.near=near;scene.fog.far=far;
  sun.color.setHex(p.sun);sun.intensity=p.si;sunVec.set(p.sx,p.sy,20).normalize();placeSun();
  hemi.intensity=p.hemi;hemi.color.setHex(p.hor).lerp(cB.setHex(0xffffff),.35);
  scene.environmentIntensity=env;renderer.toneMappingExposure=expo;
  envGround.material.color.setHex(p.street).multiplyScalar(A.time==='night'?.15:.8);
  const wet=A.weather==='rain';
  if(surfaces.ground)surfaces.ground.color.setHex(p.ground);
  if(surfaces.street){surfaces.street.color.setHex(p.street).multiplyScalar(wet?.62:1);surfaces.street.roughness=wet?.16:.95;surfaces.street.envMapIntensity=wet?2:1;}
  if(surfaces.water)surfaces.water.color.setHex(A.time==='night'?0x0d1c2c:mixHex(0x3e6f78,p.top,.22));
  for(const m of lampMats)m.emissiveIntensity=p.lamp*2.6;
  for(const l of nightLights){l.visible=night>.5;l.intensity=(night-.2)*l.userData.base;}
  if(Q.level==='low')hemi.intensity=hemi.intensity*1.25+env*1.5;
  nightHook&&nightHook(night);rainHook&&rainHook(wet);
  if(!S.compare)refreshEnv([p.hor,p.top,cloud,p.street].join());
}
const sunVec=new THREE.Vector3(0,1,0);
function placeSun(){sun.target.position.copy(focus);sun.position.copy(focus).addScaledVector(sunVec,120);}
/** 漫步時把陰影範圍縮小並跟隨玩家，近景陰影更銳利 */
export function setShadowFocus(x,z,r){
  const step=2;focus.set(Math.round(x/step)*step,0,Math.round(z/step)*step);
  if(r!==shadowR||!setShadowFocus.init){setShadowFocus.init=1;shadowR=r;const c=sun.shadow.camera;c.left=-r;c.right=r;c.top=r;c.bottom=-r;c.updateProjectionMatrix();}
  placeSun();
}

/* ---------- 品質 ---------- */
const memory=navigator.deviceMemory||8,cores=navigator.hardwareConcurrency||4;
const gpu=(()=>{try{const g=renderer.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return String(g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER));}catch(e){return '';}})();
/* 內建顯示晶片與入門手機 GPU 直接從低畫質開始 */
const weak=/Intel|SwiftShader|llvmpipe|Basic Render|Mali-[GT]?[3-6]\d|Adreno \(TM\) [3-5]/i.test(gpu)&&!/Arc/i.test(gpu);
export const autoQuality=()=>weak?'low':IS_TOUCH||isNarrow()?(cores>=8&&memory>=6?'medium':'low'):(cores>=8?'high':'medium');
export const Q={level:'medium',ratio:1,shadowEvery:2};
let composer=null,gtao=null,bloom=null;
/* 低畫質改用計算量較小的 Lambert 材質；數值由原材質同步 */
const lites=new Map(),KEYS=['opacity','emissiveIntensity','map','emissiveMap','transparent','visible','depthWrite'];
function lite(m){
  let L=lites.get(m);if(L)return L.mat;
  const o={map:m.map,vertexColors:m.vertexColors,side:m.side,transparent:m.transparent,opacity:m.opacity,emissiveMap:m.emissiveMap,emissiveIntensity:m.emissiveIntensity,alphaTest:m.alphaTest,depthWrite:m.depthWrite,polygonOffset:m.polygonOffset,polygonOffsetFactor:m.polygonOffsetFactor,polygonOffsetUnits:m.polygonOffsetUnits,fog:m.fog};
  const mat=new THREE.MeshLambertMaterial(o);mat.color=m.color;mat.emissive=m.emissive;
  L={m,mat,last:KEYS.map(k=>m[k])};lites.set(m,L);return mat;
}
function syncLite(){for(const {m,mat,last} of lites.values())for(let i=0;i<KEYS.length;i++){const k=KEYS[i],v=m[k];if(v!==last[i]){if((k==='map'||k==='emissiveMap')&&!v!==!last[i]||k==='transparent')mat.needsUpdate=true;last[i]=v;mat[k]=v;}}}
/** 低畫質換上簡化材質，其餘等級換回 */
export function applyMaterials(){
  const low=Q.level==='low';
  scene.traverse(o=>{
    if(!o.isMesh)return;
    if(low){if(o.userData.std)return;const a=Array.isArray(o.material)?o.material:[o.material];if(!a.every(m=>m.isMeshStandardMaterial))return;o.userData.std=o.material;o.material=Array.isArray(o.material)?a.map(lite):lite(a[0]);}
    else if(o.userData.std){o.material=o.userData.std;delete o.userData.std;}
  });
}
export function applyQuality(){
  const lv=S.quality==='auto'?autoQuality():S.quality;Q.level=lv;
  Q.ratio=Math.min(window.devicePixelRatio||1,{low:1.25,medium:1.5,high:1.75}[lv]);
  Q.shadowEvery={low:4,medium:2,high:2}[lv];
  const size={low:1536,medium:2048,high:4096}[lv];
  if(sun.shadow.mapSize.x!==size){sun.shadow.mapSize.set(size,size);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}
  if(composer){composer.dispose();composer=null;gtao=bloom=null;}
  if(lv!=='low'){
    const rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4});
    composer=new EffectComposer(renderer,rt);
    composer.addPass(new RenderPass(scene,camera));
    if(lv==='high'){
      gtao=new GTAOPass(scene,camera,4,4);
      gtao.updateGtaoMaterial({radius:1.5,distanceExponent:1.4,thickness:1.2,scale:1.15,samples:12,screenSpaceRadius:false});
      gtao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:5,radiusExponent:1,rings:2,samples:12});
      gtao.blendIntensity=.9;
      /* 煙霧、雨絲、標籤等半透明物不參與環境遮蔽，避免出現黑塊 */
      gtao._overrideVisibility=function(){const c=this._visibilityCache;scene.traverse(o=>{if(o.visible&&(o.isSprite||o.isPoints||o.isLine||(o.isMesh&&!Array.isArray(o.material)&&(o.material.depthWrite===false||o.material.isShaderMaterial)))){o.visible=false;c.push(o);}});};
      composer.addPass(gtao);
    }
    bloom=new UnrealBloomPass(new THREE.Vector2(4,4),.2,.5,1.15);composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }
  applyMaterials();applyLight(S.year);
  resize();
}
export function resize(){
  const w=window.innerWidth,h=window.innerHeight;
  camera.aspect=w/h;camera.updateProjectionMatrix();
  renderer.setPixelRatio(Q.ratio);renderer.setSize(w,h);
  if(composer){composer.setPixelRatio(Q.ratio);composer.setSize(w,h);}
}
window.addEventListener('resize',resize);
window.addEventListener('orientationchange',()=>setTimeout(resize,250));

/* ---------- 主迴圈 ---------- */
const frameFns=[],afterFns=[];
export const onFrame=f=>frameFns.push(f);
export const afterRender=f=>afterFns.push(f);
export const perf={fps:60,calls:0,tris:0};
let compareRender=null;
export const setCompareRender=f=>{compareRender=f;};
export function renderNow(){
  if(composer&&!S.compare)composer.render();else renderer.render(scene,camera);
}
let frame=0,acc=0,cnt=0,slow=0;
renderer.info.autoReset=false;
export function tick(_,fix){
  const dt=fix||Math.min(clock.getDelta(),.1);
  S.elapsed+=dt;frame++;
  acc+=dt;cnt++;
  if(acc>.5){
    perf.fps=cnt/acc;acc=0;cnt=0;
    /* 自動品質：持續掉速時先降解析度，再降等級 */
    if(S.quality==='auto'&&S.elapsed>8&&document.visibilityState==='visible'){
      slow=perf.fps<28?slow+1:Math.max(0,slow-1);
      if(slow>=6){slow=0;if(Q.ratio>(Q.level==='low'?.75:1)){Q.ratio=Math.max(Q.level==='low'?.75:1,Q.ratio-.25);resize();}else if(Q.level!=='low'){S.quality=Q.level==='high'?'medium':'low';applyQuality();S.quality='auto';}}
    }
  }
  skyU.time.value=S.elapsed;sky.position.copy(camera.position);
  for(const f of frameFns)f(dt,S.elapsed);
  if(Q.level==='low')syncLite();
  renderer.info.reset();
  if(S.compare&&compareRender)compareRender();
  else{if(frame%Q.shadowEvery===0||frame<4)renderer.shadowMap.needsUpdate=true;renderNow();}
  perf.calls=renderer.info.render.calls;perf.tris=renderer.info.render.triangles;
  for(const f of afterFns)f();
}
const clock={t:0,getDelta(){const n=performance.now(),d=this.t?(n-this.t)/1000:.016;this.t=n;return d;}};
export function start(){setShadowFocus(-4,0,66);applyQuality();renderer.setAnimationLoop(t=>tick(t));}
export {THREE};
