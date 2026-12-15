/* 節慶與活動：迎城隍遶境、年貨大街、河岸煙火、碼頭挑夫、可對話人物、雨、立面光圈 */
import * as THREE from 'three';
import {scene,camera,skyFlash} from '../core/engine.js';
import {Kit} from '../core/kit.js';
import {S} from '../core/state.js';
import {rng,pick} from '../core/util.js';
import {canvasTex,SERIF} from '../core/textures.js';
import {make,dress,styleFor,groupVisible,turnTo} from './people.js';
import {lanternStrings} from './city.js';
import {NPCS} from '../data/npc.js';
import {ATLAS} from '../data/places.js';
import {sfx} from '../core/audio.js';

const HP=Math.PI/2;
export const parade=new THREE.Group(),ny=new THREE.Group(),atlas=new THREE.Group();
export const atlasRings=[];
const sway=[];let head=-30;
const red=0xb8281a,gold=0xd8a53a;

/* ---------- 迎城隍 ---------- */
function god(o){
  const g=new THREE.Group(),k=new Kit(),h=o.tall?3.5:2.6;
  k.lathe('cloth',[[.1,0],[.62,0],[.56,h*.35],[.5,h*.6],[.56,h*.68],[.3,h*.74],[.12,h*.76]],0,.12,0,{c:o.robe,seg:22,s:[1.15,1,.8]});
  k.torus('gold',.54,.05,0,h*.44,0,{rx:HP,c:gold,s:[1.15,.8,1]}).box('cloth',.5,h*.36,.03,0,h*.25,.47,{c:o.apron,rx:-.06}).box('gold',.34,.34,.03,0,h*.56,.44,{c:gold});
  for(const s of [-1,1]){k.cyl('cloth',.13,.2,h*.42,s*.72,h*.5,.05,{c:o.robe,rz:s*.22,seg:12}).sph('plain',.12,s*.8,h*.27,.06,{c:o.skin});k.lathe('gold',[[0,0],[.26,0],[.2,.14],[0,.18]],s*.56,h*.66,0,{c:gold,seg:12});}
  k.sph('plain',.3,0,h*.86,0,{c:o.skin,s:[.95,1.2,1],seg:18,seg2:14});
  for(const s of [-1,1])k.sph('plain',.055,s*.11,h*.89,.26,{c:0xffffff,seg:10}).sph('plain',.028,s*.11,h*.89,.31,{c:0x111111,seg:8}).box('plain',.15,.03,.04,s*.12,h*.925,.28,{c:0x1a1512,rz:s*.28});
  k.box('plain',.15,.035,.04,0,h*.8,.3,{c:0xb02818});
  if(o.tall){k.box('plain',.1,.42,.025,0,h*.75,.33,{c:0xd8281a}).cyl('plain',.2,.3,.8,0,h*.99+.22,0,{c:0xf3efe4,seg:18}).box('gold',.2,.5,.02,0,h*.99+.22,.27,{c:gold});}
  else{k.cyl('plain',.32,.34,.34,0,h*.99+.05,0,{c:0x16120f,seg:18}).sph('gold',.1,0,h*.99+.1,.32,{c:gold});for(let i=0;i<9;i++)k.cyl('plain',.016,.005,.5,-.2+i*.05,h*.73,.28,{c:0x16120f,seg:4});}
  for(const s of [-1,1])k.box('plain',.2,.14,.36,s*.2,.07,.06,{c:0x1a1512});
  g.add(k.build());return g;
}
function palanquin(){
  const g=new THREE.Group(),k=new Kit();
  k.box('wood',1.2,.12,1.5,0,1,0,{c:red}).box('gold',1.26,.06,1.56,0,1.07,0,{c:gold}).box('wood',1.1,1,1.36,0,1.6,0,{c:0x8a1c12}).box('gold',.7,.7,.05,0,1.6,.7,{c:gold}).box('plain',.5,.52,.06,0,1.58,.71,{c:0x1c0f0a}).sph('gold',.17,0,1.62,.75,{c:gold}).sph('plain',.1,0,1.82,.78,{c:0x2a1208});
  for(const x of [-.5,.5])for(const z of [-.64,.64])k.cyl('gold',.05,.05,1.1,x,1.6,z,{c:gold,seg:10});
  k.lathe('gold',[[0,.8],[.1,.6],[.18,.36],[.5,.2],[1.02,0],[0,0]],0,2.12,0,{c:gold,seg:4,ry:Math.PI/4,s:[.9,1,1.05]}).sph('gold',.1,0,2.95,0,{c:gold});
  for(const a of [0,1,2,3])k.sph('glow',.09,Math.cos(a*HP+.785)*.95,2.06,Math.sin(a*HP+.785)*1.05,{c:0xff5a2a});
  for(const x of [-.72,.72])k.cyl('wood',.05,.05,4,x,1.02,0,{rx:HP,c:0x6b2a12,seg:8});
  g.add(k.build());return g;
}
function flagOn(p,text,c){
  const t=canvasTex(128,256,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);g.strokeStyle='#f2c766';g.lineWidth=8;g.strokeRect(6,6,w-12,h-12);g.fillStyle='#f8e2a2';g.font=`900 74px ${SERIF}`;g.textAlign='center';g.textBaseline='middle';[...text].forEach((ch,i)=>g.fillText(ch,w/2,h/2+(i-(text.length-1)/2)*82));});
  const g=new THREE.Group(),k=new Kit();k.cyl('wood',.025,.025,3.2,0,1.6,0,{c:0x6b2a12,seg:6}).sph('gold',.06,0,3.2,0,{c:gold});g.add(k.build());
  const m=new THREE.Mesh(new THREE.PlaneGeometry(.85,1.6,6,1),new THREE.MeshStandardMaterial({map:t,side:THREE.DoubleSide,roughness:.9}));m.position.set(.45,2.3,0);m.castShadow=true;g.add(m);parade.add(g);
  p.flag=g;p.cloth=m;
}
const R=rng(97);
function marcher(dz,x,pose,look,extra={}){
  const p=make({group:'parade',pose,noBrolly:true,style:dress({hair:'hair',bottom:0x2a2d33},look),update(q,dt,t){
    let z=head+dz;while(z>43)z-=88;while(z<-45)z+=88;
    q.x=x;q.z=z;q.y=.07;
    if(q.talk>0&&q.turn!=null)q.ry=turnTo(q.ry,q.turn,dt*6);else q.ry=turnTo(q.ry,0,dt*5);
    q.v=q.talk>0?0:.95;if(q.flag){q.flag.position.set(x+.22,.75,z+.28);if(!S.reduced)q.cloth.rotation.y=Math.sin(t*2.6+dz)*.35;}
  },...extra});return p;
}
function buildParade(){
  for(let i=0;i<8;i++){const p=marcher(11-Math.floor(i/2)*1.5,i%2?1.3:-1.3,'flag',{top:pick([0xc0392b,0xe0a63a],i>>1),hat:'cone'});flagOn(p,pick(['合境','平安','霞海','城隍'],i>>1),pick(['#a8281a','#1f5f58','#8a5a12','#2c3f6b'],i>>1));}
  for(let i=0;i<4;i++)marcher(4-Math.floor(i/2)*1.4,i%2?.9:-.9,'drum',{top:0xc0392b,sleeve:1});
  for(let i=0;i<4;i++)marcher(1-Math.floor(i/2)*1.3,i%2?1.2:-1.2,'gong',{top:0xe0a63a});
  [[{tall:1,robe:0xf3efe4,apron:0xd8e0e4,skin:0xf1dccb},-3.4,-1.1],[{robe:0x1c1f2a,apron:0x8a1c12,skin:0x3a2a24},-3.4,1.1],[{robe:0x1f5f58,apron:0xd8a53a,skin:0xc8553d},-7,-1.1],[{robe:0x8a1c5a,apron:0xd8a53a,skin:0xe0b08a},-7,1.1]].forEach(([o,dz,x],i)=>{const g=god(o);parade.add(g);sway.push({g,dz,x,i,god:1});});
  const P=palanquin();parade.add(P);sway.push({g:P,dz:-12,x:0,i:9});
  for(let i=0;i<8;i++)marcher(-12+[1.7,1.15,-1.15,-1.7][i>>1],i%2?.72:-.72,'bear',{top:0xe0a63a,sleeve:1,hat:i%3?null:'cone'},{});
  for(let i=0;i<5;i++)marcher(-15-i*.9,(i%2?.8:-.8),'pray',styleFor(2,R));
  /* 圍觀人潮：隊伍靠近時歡呼 */
  for(let i=0;i<60;i++){
    const s=i%2?1:-1,z=-36+i*1.2+R()*.6;if(z>9.2&&z<17)continue;
    make({group:'parade',pose:'idle',style:styleFor(2,R),x:s*(3.05+R()*.75),z,ry:-s*HP,home:-s*HP,y:.07,update(q,dt){
      const d=Math.abs(head-4-q.z);q.pose=d<9?'cheer':'idle';q.ry=turnTo(q.ry,q.talk>0&&q.turn!=null?q.turn:q.home,dt*5);
    }});
  }
  parade.visible=false;scene.add(parade);
}
/* ---------- 年貨大街 ---------- */
function buildNY(){
  const r=rng(61),k=new Kit(),C=[0xd8433a,0x2f7f7a,0xe8a33d,0xc0392b];
  const items=[[0xb8863b,0x7a3b2e,0x9c6a3a],[0xe0665a,0xf2c14e,0x7ab648],[0xf3efe4,0xd8c9a0,0x6b3d22],[0xd8433a,0xe88ca0,0xf2c14e]];
  let n=0;
  for(let z=-35;z<38;z+=3.7)for(const s of [-1,1]){
    if(z>6.5&&z<19)continue;if(s>0&&z>-3&&z<9)continue;n++;
    const x=s*3,c=C[n%4],G=items[n%4];
    k.box('wood',1.1,.08,2.8,x,.82,z,{c:0x9a7440}).box('cloth',1.12,.7,2.82,x,.46,z,{c:0xb8281a});
    for(const dz of [-1.35,1.35])for(const dx of [-.5,.5])k.cyl('metal',.025,.025,2.5,x+dx,1.3,z+dz,{c:0xb9bec0,seg:6});
    for(let i=0;i<6;i++)k.box('cloth',1.5,.04,.5,x-s*.12,2.56,z-1.25+i*.5,{rz:s*.16,c:i%2?0xfdf6e6:c});
    for(let i=0;i<8;i++){const gx=x+(i%2?.25:-.25),gz=z-1.05+(i>>1)*.7,gc=G[(i+n)%3];k.box('plain',.42,.14,.56,gx,.93,gz,{c:0xe8dcc0});for(let j=0;j<7;j++)k.sph('plain',.085+r()*.03,gx+(r()-.5)*.28,1.03+r()*.06,gz+(r()-.5)*.4,{c:gc,seg:7,seg2:5});}
    k.box('plain',.3,.22,.02,x-s*.56,1.12,z+.2,{ry:HP,c:0xf7e27a});
    if(n%3===0){const p=make({group:'ny',pose:'work',style:styleFor(5,r),x:x+s*.95,z,ry:-s*HP,home:-s*HP,y:.07});p.style.bag=null;}
  }
  ny.add(k.build());ny.add(lanternStrings([-34,-30,-22,-14,-6,2,8,19,26,34],6.4));
  for(let i=0;i<46;i++){
    const st=styleFor(5,r);if(r()<.6){st.bag='tote';st.bagCol=new THREE.Color(pick([0xd8433a,0xf2c14e,0xefe6d2],i));}
    make({group:'ny',pose:'walk',style:st,x:0,z:0,s:-34+r()*70,dir:r()<.5?1:-1,sp:.45+r()*.5,lane:(r()-.5)*3.4,wait:0,update(p,dt){
      if(p.talk>0){p.v+=(0-p.v)*dt*8;if(p.turn!=null)p.ry=turnTo(p.ry,p.turn,dt*6);}
      else if(p.wait>0){p.wait-=dt;p.v+=(0-p.v)*dt*6;p.ry=turnTo(p.ry,p.lane<0?-HP:HP,dt*3);}
      else{p.v+=(p.sp-p.v)*dt*3;p.s+=p.dir*p.v*dt;if(p.s>37){p.s=37;p.dir=-1;}if(p.s<-36){p.s=-36;p.dir=1;}p.ry=turnTo(p.ry,p.dir>0?0:Math.PI,dt*5);if(Math.random()<dt*.06)p.wait=1.5+Math.random()*4;}
      p.x=p.lane;p.z=p.s;
    }});
  }
  ny.visible=false;scene.add(ny);
}
/* ---------- 河岸煙火 ---------- */
const bursts=[];let nextFire=0;
function buildFire(){
  for(let b=0;b<9;b++){
    const N=150,g=new THREE.BufferGeometry(),d=new Float32Array(N*3),q=new Float32Array(N);
    for(let i=0;i<N;i++){const u=Math.random()*2-1,a=Math.random()*6.283,s=Math.sqrt(1-u*u),r=.82+Math.random()*.25;d.set([Math.cos(a)*s*r,u*r,Math.sin(a)*s*r],i*3);q[i]=Math.random();}
    g.setAttribute('position',new THREE.BufferAttribute(d,3));g.setAttribute('q',new THREE.BufferAttribute(q,1));
    const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:{value:9},c:{value:new THREE.Color()},c2:{value:new THREE.Color()},r:{value:9}},
      vertexShader:'attribute float q;uniform float t,r;varying float a;varying float k;void main(){k=q;float e=1.-exp(-t*2.1);vec3 p=position*r*e;p.y-=t*t*1.7;a=clamp(1.-t/2.7,0.,1.)*(.6+.4*sin(t*34.+q*40.));vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=min(9.,420./-v.z)*(.5+a);gl_Position=projectionMatrix*v;}',
      fragmentShader:'uniform vec3 c,c2;varying float a;varying float k;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(mix(c,c2,k)*2.2,a*smoothstep(.5,.0,d));}'});
    const p=new THREE.Points(g,m);p.frustumCulled=false;p.visible=false;scene.add(p);bursts.push({p,m,t:9,up:0});
  }
}
const FC=[0xff5a3a,0xffd27a,0x7ad8ff,0xff8ad0,0x9aff8a,0xffffff,0xb48aff];
function fire(dt){
  const on=S.festival==='fire';let fl=0;
  if(on){nextFire-=dt;if(nextFire<0){nextFire=S.reduced?1.6:.35+Math.random()*.9;const b=bursts.find(b=>b.t>3);if(b){b.t=0;b.p.position.set(-58-Math.random()*26,26+Math.random()*18,-34+Math.random()*62);b.m.uniforms.r.value=8+Math.random()*7;b.m.uniforms.c.value.setHex(FC[Math.random()*7|0]);b.m.uniforms.c2.value.setHex(FC[Math.random()*7|0]);b.p.visible=true;sfx('boom',.3+Math.random()*.5);}}}
  for(const b of bursts){if(b.t>3){b.p.visible=false;continue;}b.t+=dt;b.m.uniforms.t.value=b.t;if(b.t<.3)fl=Math.max(fl,1-b.t/.3);}
  skyFlash.value=S.reduced?0:fl*.5;
}
/* ---------- 碼頭挑夫、主要人物 ---------- */
function buildFolk(){
  for(let i=0;i<7;i++)make({group:'porter',pose:'carry',style:dress({hair:'hair',bottom:0x2c3440},{top:pick([0x8a7a62,0x6b5a44,0x5a6a72],i),hat:i%2?'cone':null,sleeve:1}),noBrolly:true,u:i/7,lane:8.9+(i%3)*.75,update(p,dt){
    if(p.talk>0){p.v=0;if(p.turn!=null)p.ry=turnTo(p.ry,p.turn,dt*6);return;}
    p.v=.95;p.u=(p.u+dt*.034)%1;const a=p.u<.5,k=a?p.u*2:(1-p.u)*2;p.pose=a?'carry':'walk';p.x=-33.4+k*14;p.z=p.lane+(a?0:2.4);p.ry=turnTo(p.ry,a?HP:-HP,dt*5);
  }});
  for(const n of NPCS)make({kind:'npc',npc:n,inY:n.inY,outY:n.outY,x:n.pos[0],z:n.pos[1],ry:n.ry,home:n.ry,pose:n.pose,style:dress({hair:'hair'},n.look)});
}
/* ---------- 立面光圈 ---------- */
function buildAtlas(){
  ATLAS.forEach((a,i)=>{
    const r=new THREE.Mesh(new THREE.TorusGeometry(4.6,.14,8,60),new THREE.MeshBasicMaterial({color:0xffd98a}));r.rotation.x=HP;r.position.set(a.pos[0],.4,a.pos[1]);atlas.add(r);atlasRings.push(r);
    const t=canvasTex(512,128,(g,w,h)=>{g.fillStyle='#10303c';g.fillRect(0,0,w,h);g.strokeStyle='#f3ead6';g.lineWidth=6;g.strokeRect(8,8,w-16,h-16);g.fillStyle='#f3ead6';g.font=`900 62px ${SERIF}`;g.textAlign='center';g.textBaseline='middle';g.fillText(`${i+1} ${a.name}`,w/2,h/2+3);});
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false}));s.scale.set(7.2,1.8,1);s.position.set(a.pos[0],15,a.pos[1]);s.renderOrder=9;atlas.add(s);
  });
  atlas.visible=false;scene.add(atlas);
}
/* ---------- 雨 ---------- */
let rain;
function buildRain(){
  const N=2600,p=new Float32Array(N*6),e=new Float32Array(N*2);
  for(let i=0;i<N;i++){const x=(Math.random()-.5)*64,y=Math.random()*34,z=(Math.random()-.5)*64;p.set([x,y,z,x,y,z],i*6);e[i*2+1]=1;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('e',new THREE.BufferAttribute(e,1));
  rain=new THREE.LineSegments(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0}},vertexShader:'attribute float e;uniform float t;varying float a;void main(){vec3 p=position;p.y=mod(p.y-t*24.,34.)-e*.75;p.x+=e*.09;a=1.-e*.8;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'varying float a;void main(){gl_FragColor=vec4(.82,.9,.96,a*.42);}'}));
  rain.frustumCulled=false;rain.visible=false;scene.add(rain);
}
export const setRain=v=>{if(rain)rain.visible=v;};

export function buildFestival(){buildFolk();buildParade();buildNY();buildFire();buildAtlas();buildRain();}
export function setFestivalVisible(){
  parade.visible=groupVisible.parade=S.festival==='parade';
  ny.visible=groupVisible.ny=S.festival==='ny';
  atlas.visible=S.atlas;
  if(S.festival==='parade')head=-20;
}
export function yearFolk(y){groupVisible.porter=y>1862&&y<1945;}
let beat=0;
export function animateFestival(dt,t){
  if(parade.visible){
    head+=dt*.95;if(head>43)head-=88;
    for(const s of sway){let z=head+s.dz;while(z>43)z-=88;while(z<-45)z+=88;s.g.position.set(s.x,S.reduced?0:Math.abs(Math.sin(t*2.6+s.i*2))*(s.god?.12:.06),z);if(!S.reduced){s.g.rotation.z=Math.sin(t*2.6+s.i*2)*(s.god?.07:.03);s.g.rotation.y=s.god?Math.sin(t*1.3+s.i)*.18:0;}}
    const b=Math.floor(t*4.3);if(b!==beat){beat=b;const q=b%8;if([0,2,3,4,6].includes(q))sfx('drum',q===0?.9:.5,q===0?84:120);if(q===0||q===4)sfx('gong');}
  }
  if(atlas.visible&&!S.reduced)atlasRings.forEach((r,i)=>{const s=1+Math.sin(t*2.4+i*1.3)*.04;r.scale.set(s,s,1);});
  if(rain.visible){rain.material.uniforms.t.value=S.reduced?t*.35:t;rain.position.set(camera.position.x,Math.max(0,camera.position.y-18),camera.position.z);}
  fire(dt);
}
