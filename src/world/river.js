/* 淡水河、遠山、船隻、臺北橋、淡水線火車、碼頭 */
import * as THREE from 'three';
import {scene,surfaces} from '../core/engine.js';
import {Kit,M} from '../core/kit.js';
import {waterNormal,plaqueTex} from '../core/textures.js';
import {S} from '../core/state.js';
import {rng,pick} from '../core/util.js';
import {reg} from './city.js';

let wn1;
export const boats=[];
export const train={g:null,z:-60,v:0,throttle:.45,brake:false,pressure:9.5,wheels:[],rods:[],steam:null,diesel:null};
export const bridgeCars=[];

/* ---------- 船 ---------- */
function hullGeo(len,wid,h,sheer=.5,tuck=.55){
  const nx=18,ny=5,pos=[],uv=[],idx=[];
  const prof=(i,j)=>{const t=i/nx*2-1,v=j/ny,taper=Math.pow(Math.max(0,1-Math.pow(Math.abs(t),t>0?2.4:3.2)),.62),z=wid/2*taper*(1-tuck*(1-v)*(1-v)),y=-h*.45+h*v+sheer*Math.pow(Math.abs(t),2.4)*v;return [t*len/2*(.9+.1*v),y,z];};
  for(const s of [1,-1])for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const p=prof(i,j);pos.push(p[0],p[1],p[2]*s);uv.push(p[0],p[1]);}
  const row=nx+1,off=row*(ny+1);
  for(let s=0;s<2;s++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=s*off+j*row+i,b=a+1,c=a+row,d=c+1;s?idx.push(a,c,b,b,c,d):idx.push(a,b,c,b,d,c);}
  const dk=pos.length/3;
  for(let i=0;i<=nx;i++)for(const s of [1,-1]){const p=prof(i,ny);pos.push(p[0],p[1]-.16,p[2]*s*.96);uv.push(p[0],p[2]*s);}
  for(let i=0;i<nx;i++){const a=dk+i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3);}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();return g;
}
function junk(k,s=1,sail=0xd9b98a){
  k.geo('wood',hullGeo(9.5*s,2.7*s,1.5*s,.8*s),0,0,0,{c:0x7d5433});
  k.box('wood',2.2*s,1*s,1.7*s,-2.6*s,1.1*s,0,{c:0x8a6038}).geo('wood',new THREE.CylinderGeometry(.95*s,.95*s,2.5*s,12,1,false,0,Math.PI),-2.6*s,1.45*s,0,{rz:Math.PI/2,c:0xb08a52});
  for(const [x,h,w] of [[.4,7.4,3.6],[3.1,5,2.4]]){
    k.cyl('wood',.07*s,.12*s,h*s,x*s,(h/2+.4)*s,0,{c:0x5c4128,seg:8});
    const n=6;
    for(let i=0;i<n;i++){const y0=1.5+i*(h-2)/n,hh=(h-2)/n,ww=w*(1-.06*i);
      k.geo('cloth',new THREE.PlaneGeometry(ww*s,hh*s*.97,4,1),(x-.2+ww*.18)*s,(y0+hh/2)*s,.13*s,{c:sail,ry:.16});
      k.cyl('wood',.035*s,.035*s,(ww+.2)*s,(x-.2+ww*.18)*s,y0*s,.17*s,{rz:Math.PI/2,c:0x6b4a2c,seg:5});}
  }
  for(let i=0;i<4;i++)k.sph('cloth',.3*s,(1+i*.5)*s,.62*s,(i%2-.5)*.7*s,{c:0xcbb183,s:[1.1,.75,1],seg:8});
  for(const z of [-1,1])k.sph('plain',.12*s,4.2*s,.75*s,.62*s*z,{c:0xf4f0e2});
}
function steamer(k){
  k.geo('plain',hullGeo(19,4.2,2.2,.9,.4),0,.1,0,{c:0x2b333a}).geo('plain',hullGeo(19.1,4.25,.5,.25,.4),0,-.55,0,{c:0x8c2f22});
  k.box('wood',9.5,.14,3.5,-1.4,1.45,0,{c:0xa47c50}).box('plain',8.6,1.7,2.7,-1.4,2.3,0,{c:0xf3eee0}).box('wood',9.6,.14,3.5,-1.4,3.2,0,{c:0xa47c50}).box('plain',3,1.4,2.2,1.2,3.9,0,{c:0xf3eee0}).box('plain',3.4,.12,2.6,1.2,4.65,0,{c:0x6b4a2e});
  for(const s of [-1,1]){
    for(let i=0;i<9;i++)k.box('glassLit',.5,.6,.06,-5.2+i*.95,2.45,s*1.36,{c:0x40525c});
    for(let i=0;i<4;i++)k.box('glassLit',.5,.6,.06,.15+i*.68,4,s*1.12,{c:0x40525c});
    for(let i=0;i<16;i++)k.cyl('metal',.02,.02,.75,-5.9+i*.62,3.62,s*1.65,{c:0xe8e2d2,seg:4});
    k.box('metal',9.5,.04,.04,-1.3,4,s*1.65,{c:0xe8e2d2}).geo('plain',hullGeo(2.2,.8,.5,.15),-4.4,3.75,s*1.2,{c:0xf3eee0});
  }
  k.cyl('metal',.52,.6,3.6,-2.2,5,0,{c:0x1f2224,seg:18}).cyl('plain',.56,.57,.8,-2.2,5.9,0,{c:0xa5301f,seg:18});
  k.cyl('wood',.07,.11,7,5.6,4.6,0,{c:0x6b4a2c}).cyl('wood',.07,.11,6,-7,4.2,0,{c:0x6b4a2c}).cyl('wood',.05,.06,4.2,6.6,4,0,{rz:-.9,c:0x6b4a2c});
}
function ferry(k){
  k.geo('plain',hullGeo(17,4.6,1.7,.5,.3),0,.1,0,{c:0xf3f6f7}).geo('plain',hullGeo(17.1,4.65,.35,.1,.3),0,.25,0,{c:0x1f7a8c});
  k.box('plain',10.5,1.9,3.7,-1.2,1.9,0,{c:0xf3f6f7}).box('glass',10,1,3.76,-1.2,2.1,0,{c:0x3d5560}).box('plain',11,.14,4,-1.2,2.95,0,{c:0x1f7a8c}).box('plain',2.6,1.4,2.8,2.4,3.7,0,{c:0xf3f6f7}).box('glass',2.64,.7,2.84,2.5,3.85,0,{c:0x3d5560});
  for(const s of [-1,1]){for(let i=0;i<14;i++)k.cyl('metal',.02,.02,.9,-6.4+i*.6,3.4,s*1.85,{c:0xdfe6e8,seg:4});k.box('metal',8,.04,.04,-2.5,3.85,s*1.85,{c:0xdfe6e8});}
  for(let i=0;i<4;i++)k.box('plain',.5,.4,3,-5.6+i*1.2,3.25,0,{c:0xe8873a});
}
function addBoat(fn,x,z,ry,inY,outY,o={}){
  const k=new Kit();fn(k,o.s,o.c);const g=k.build();g.position.set(x,.1,z);g.rotation.y=ry;reg(g,inY,outY);
  const b={g,x,z,range:o.range||0,speed:o.speed||.05,ph:o.ph||0,bob:o.bob||.1,title:o.title,text:o.text};
  g.userData.boat=b;boats.push(b);return g;
}

/* ---------- 臺北橋：1925 鐵橋、1969 年後水泥橋 ---------- */
function bridges(){
  const k=new Kit(),st=0x5f6f6a,L=72,n=6,sp=L/n;
  k.box('metal',L,.5,6,0,6.2,0,{c:st}).box('stone',L,.14,5.4,0,6.52,0,{c:0x8a867c});
  for(let i=0;i<=n;i++)k.box('stone',1.5,7.2,6.4,-L/2+i*sp,2.5,0,{c:0xb8ae9a}).box('stone',2,.5,6.9,-L/2+i*sp,6,0,{c:0xb8ae9a});
  for(let i=0;i<n;i++)for(const z of [-2.85,2.85]){
    const x0=-L/2+i*sp,m=6;let prev=null;
    for(let j=0;j<=m;j++){
      const x=x0+sp*j/m,h=6.9+Math.sin(j/m*Math.PI)*3.1;
      if(j&&j<m)k.box('metal',.16,h-6.5,.16,x,(h+6.5)/2,z,{c:st});
      if(prev){
        const bar=(ax,ay,bx,by,t)=>k.box('metal',Math.hypot(bx-ax,by-ay)+.06,t,t,(ax+bx)/2,(ay+by)/2,z,{c:st,rz:Math.atan2(by-ay,bx-ax)});
        bar(prev[0],prev[1],x,h,.22);
        j<=m/2?bar(prev[0],6.6,x,h,.1):bar(prev[0],prev[1],x,6.6,.1);
      }
      prev=[x,h];
    }
    if(z<0)for(const j of [2,3,4])k.box('metal',.12,.12,5.7,x0+sp*j/m,6.9+Math.sin(j/m*Math.PI)*3.1,0,{c:st});
  }
  const g=k.build();g.position.set(-62,0,-46);reg(g,1925,1969);
  const c=new Kit();c.box('plaster',92,1.1,10,0,6.3,0,{c:0xc3c5c2});
  for(let i=0;i<7;i++)c.box('plaster',1.8,7,3.4,-38+i*12.6,2.6,0,{c:0xb3b6b3}).box('plaster',2.2,1.2,9,-38+i*12.6,5.4,0,{c:0xb3b6b3});
  for(const z of [-4.9,4.9]){c.box('plain',92,.7,.2,0,7.2,z,{c:0xd9dcd8});for(let i=0;i<12;i++)c.cyl('metal',.06,.09,4.6,-44+i*8,9,z,{c:0x8a9296,seg:6}).box('glassLit',.9,.08,.2,-44+i*8,11.2,z*.9,{c:0xfff0cc});}
  for(let i=0;i<30;i++)c.box('plain',1.6,.02,.14,-44+i*3,6.87,0,{c:0xf1ead8});
  const g2=c.build();g2.position.set(-56,0,-46);reg(g2,1966);
}

/* ---------- 淡水線火車 ---------- */
function railway(){
  const k=new Kit();k.box('stone',3.2,.22,180,0,.1,0,{c:0x9b9386});
  for(let z=-88;z<88;z+=.85)k.box('wood',2.3,.12,.26,0,.24,z,{c:0x5a422c});
  for(const x of [-.55,.55])k.box('metal',.08,.15,180,x,.37,0,{c:0x8b8f92});
  const g=k.build(M,{cast:false});g.position.x=-29.3;reg(g,1900,1990);
  const T=new THREE.Group();train.g=T;
  const wheel=(p,x,y,z,r,spoke=6)=>{
    const w=new Kit();w.torus('metal',r,.06,0,0,0,{ry:Math.PI/2,c:0x32363a,seg:20}).cyl('metal',r*.2,r*.2,.16,0,0,0,{rz:Math.PI/2,c:0x7a2a20});
    for(let i=0;i<spoke;i++)w.box('metal',.06,r*1.9,.07,0,0,0,{rx:i*Math.PI/spoke,c:0x7a2a20});
    const m=w.build();m.position.set(x,y,z);p.add(m);train.wheels.push({m,r});
  };
  const l=new Kit();
  l.cyl('metal',.78,.78,4.2,0,1.95,1,{rx:Math.PI/2,c:0x1e2423,seg:24}).cyl('metal',.82,.82,.7,0,1.95,3.2,{rx:Math.PI/2,c:0x15191a,seg:24}).cyl('gold',.5,.5,.06,0,1.95,3.58,{rx:Math.PI/2,c:0x8c8f90,seg:20});
  for(const z of [-.6,.6,1.8])l.torus('gold',.8,.03,0,1.95,z,{c:0xc99a3c,seg:24});
  l.cyl('metal',.26,.2,.9,0,3.1,2.9,{c:0x15191a,seg:14}).cyl('metal',.36,.28,.22,0,3.6,2.9,{c:0x15191a,seg:14}).sph('gold',.36,0,2.75,1.1,{c:0xc99a3c,s:[1,1.1,1]}).sph('metal',.32,0,2.7,-.1,{c:0x1e2423});
  l.box('metal',1.9,.35,7.6,0,1,.2,{c:0x7a2a20}).box('metal',2.1,.1,5,0,1.24,1,{c:0x1e2423}).box('metal',2,1.5,1.7,0,2,-2.2,{c:0x1e2423}).box('metal',2.3,.12,2.3,0,3.45,-2.2,{c:0x15191a});
  for(const x of [-.92,.92]){for(const z of [-3,-1.45])l.box('metal',.12,.8,.12,x,3,z,{c:0x1e2423});l.cyl('metal',.2,.2,.9,x,.95,2.9,{rx:Math.PI/2,c:0x15191a});}
  l.cyl('glassLit',.17,.17,.16,0,2.95,3.55,{rx:Math.PI/2,c:0xfff0c8}).box('metal',2,.3,.2,0,.95,4.1,{c:0x7a2a20});
  for(const x of [-.5,.5])l.cyl('metal',.14,.14,.3,x,1,4.3,{rx:Math.PI/2,c:0x666666});
  for(let i=0;i<5;i++)l.box('metal',.07,.8,.07,-.8+i*.4,.6,4.35,{rx:.5,c:0x7a2a20});
  const loco=l.build();
  for(const x of [-.72,.72]){for(const z of [-.9,.3,1.5])wheel(loco,x,.78,z,.5,8);wheel(loco,x,.6,3,.3);}
  for(const x of [-.86,.86]){const r=new Kit().box('metal',.07,.1,2.6,0,0,0,{c:0xb9bec0}).build();r.position.set(x,.78,.3);loco.add(r);train.rods.push(r);}
  T.add(loco);train.steam=loco;
  const dk=new Kit();
  dk.box('plain',2.4,1.9,9,0,2.1,.2,{c:0xe9dfc4}).box('plain',2.44,.7,9.02,0,1.35,.2,{c:0x2c4f7a}).box('plain',2.5,.18,9.1,0,3.15,.2,{c:0x8f979b}).box('glass',2.46,.75,8.3,0,2.45,.2,{c:0x35464e}).box('glass',1.9,.8,.06,0,2.5,4.73,{c:0x35464e}).cyl('glassLit',.15,.15,.08,0,3,4.75,{rx:Math.PI/2,c:0xfff0c8});
  for(const x of [-.8,.8])dk.cyl('glassLit',.13,.13,.08,x,1.4,4.75,{rx:Math.PI/2,c:0xfff0c8});
  const die=dk.build();for(const x of [-.72,.72])for(const z of [-3,-2,2.6,3.6])wheel(die,x,.6,z,.4);T.add(die);train.diesel=die;
  for(let i=0;i<3;i++){
    const c=new Kit(),col=[0x6b4028,0x7a4a2e,0x6b4028][i];
    c.box('wood',2.3,1.1,6.6,0,1.6,0,{c:col}).box('wood',2.3,.3,6.6,0,3,0,{c:col}).box('glassLit',2.2,.9,6.3,0,2.5,0,{c:0x4c4436}).box('plain',2.5,.12,6.9,0,3.22,0,{c:0x8c8a80}).box('plain',1.9,.16,6.9,0,3.36,0,{c:0x85837a}).box('metal',1.6,.3,7,0,.98,0,{c:0x2b2b2b});
    for(let z=-3;z<=3;z+=.75)c.box('wood',2.34,.95,.1,0,2.5,z,{c:col});
    for(const z of [-3.2,3.2])c.box('wood',2.32,1.8,.2,0,2.2,z,{c:col});
    const g3=c.build();for(const x of [-.72,.72])for(const z of [-2.4,-1.5,1.5,2.4])wheel(g3,x,.6,z,.34);
    g3.position.z=-8-i*7.3;T.add(g3);
  }
  T.position.set(-29.3,.06,-60);reg(T,1901,1988);T.userData.machine='train';
}

/* ---------- 碼頭今昔 ---------- */
function wharf(){
  const k=new Kit();
  for(const [a,b] of [[-70,9],[17.4,70]]){
    const l=b-a;k.box('plaster',.6,3.4,l,0,1.7,(a+b)/2,{c:0xb7b5ab}).box('plaster',1,.2,l,0,3.45,(a+b)/2,{c:0xcfcdc2});
    for(let z=a+2,i=0;z<b-2;z+=4,i++)k.box('plain',.04,1.9,3.4,-.32,1.5,z,{c:pick([0x2f7f8c,0xd98a3a,0xc8553d,0x4d7d4a,0xe0c25a,0x8a5a8c],i)}).sph('plain',.5,-.34,1.6,z,{c:0xf5ead6,s:[.06,1,1]});
  }
  for(const z of [9,17.4])k.box('plaster',1.6,5,1,0,2.5,z,{c:0x9f9d94});
  k.box('plaster',1.8,1,9.4,0,5.4,13.2,{c:0x2f7f8c});
  const g=k.build();g.position.x=-27.5;reg(g,1972);
  const mat=new THREE.MeshStandardMaterial({map:plaqueTex('大稻埕碼頭','#2f7f8c','#ffffff'),roughness:.6});
  for(const s of [-1,1]){const q=new THREE.Mesh(new THREE.PlaneGeometry(7,.86),mat);q.rotation.y=s*Math.PI/2;q.position.set(-27.5+s*.93,5.4,13.2);reg(q,1990);}
  /* 貨櫃市集 */
  const c=new Kit();
  [[-33.6,2,0xc8553d],[-33.6,-9,0x2f7f8c],[-33.6,21,0xe0a63a],[-33.6,28,0x3f6b57]].forEach(([x,z,col],i)=>{
    c.box('metal',2.5,2.5,5.6,x,1.4,z,{c:col});for(let j=0;j<16;j++)c.box('metal',2.54,2.3,.1,x,1.4,z-2.6+j*.345,{c:col});
    c.box('glassLit',.08,1.2,3.6,x+1.27,1.7,z,{c:0xffdca0}).box('wood',.6,.08,3.8,x+1.55,1.05,z,{c:0x9a6b3c}).box('cloth',1.5,.05,4,x+1.9,2.75,z,{c:i%2?0xf5ead6:0xe8873a,rz:-.2});
    for(let j=0;j<6;j++)c.box('plain',.1,.3,.2,x+1.3,1.35+(j%2)*.4,z-1.4+j*.56,{c:pick([0xd8433a,0xf2c14e,0x4a90a4],j)});
    for(const dz of [-1.5,0,1.5])c.cyl('metal',.2,.2,.04,x+2.5,.95,z+dz,{c:0xd9d4c8}).cyl('metal',.03,.03,.9,x+2.5,.5,z+dz,{c:0x444444,seg:6}).cyl('wood',.16,.16,.5,x+2.9,.3,z+dz,{c:0x9a6b3c});
  });
  for(let z=-9;z<=33;z+=6)c.cyl('metal',.05,.07,4.4,-30.5,2.2,z,{c:0x33383a,seg:6});
  for(let i=0;i<43;i++)c.sph('neon',.07,-30.5,4.35-Math.sin((i%6)/6*Math.PI)*.5,-9+i,{c:0xffd28a,seg:6,seg2:4});
  reg(c.build(),2018);
  /* 自行車道 */
  const b=new Kit();b.box('plain',2,.03,150,0,.08,0,{c:0x9c4f3c});for(let z=-70;z<70;z+=4)b.box('plain',.1,.03,1.8,0,.09,z,{c:0xf5ead6});
  const bg=b.build();bg.position.x=-29.3;reg(bg,1996);
  /* 早期竹棚碼頭 */
  const e=new Kit();
  for(const z of [-12,8,20]){
    for(const x of [-1.4,1.4])for(const dz of [-1.6,1.6])e.cyl('wood',.06,.07,2.5,-33+x,1.25,z+dz,{c:0xa58a4e,seg:6});
    for(const s of [-1,1])e.box('cloth',2,.06,4.2,-33+s*.85,2.72,z,{rz:-s*.5,c:s>0?0xb89a58:0xc4a561});
  }
  for(let i=0;i<12;i++)e.cyl('wood',.09,.09,9,-38,-.1,-16+i*.2,{rz:Math.PI/2,c:0x8a7240,seg:6});
  reg(e.build(),1800,1905);
}
function scenery(){
  wn1=waterNormal();wn1.repeat.set(16,56);
  surfaces.water=new THREE.MeshStandardMaterial({color:0x3e6f78,roughness:.13,metalness:.15,normalMap:wn1,normalScale:new THREE.Vector2(.55,.55),envMapIntensity:1.6});
  const w=new THREE.Mesh(new THREE.PlaneGeometry(120,420),surfaces.water);w.rotation.x=-Math.PI/2;w.position.set(-96,-.32,0);w.receiveShadow=true;scene.add(w);
  const k=new Kit();k.box('leaf',120,1,420,-200,-.3,0,{c:0x86955a});
  const r=rng(90);for(let i=0;i<70;i++)k.geo('leaf',new THREE.IcosahedronGeometry(2.4+r()*2.4,1),-144-r()*26,1.6+r(),-190+i*5.5,{c:pick([0x5f7f48,0x6f8f52,0x547341],i),s:[1,.72,1]});
  scene.add(k.build(M,{cast:false}));
  /* 遠山稜線 */
  const ridge=(R,base,amp,col,seed,a0,a1)=>{
    const n=90,pos=[],idx=[];
    for(let i=0;i<=n;i++){const t=i/n,a=a0+(a1-a0)*t,h=base+amp*(Math.abs(Math.sin(t*5.1+seed))*.6+Math.sin(t*13+seed*2)*.18+Math.sin(t*31+seed)*.07+.2)*Math.sin(t*Math.PI);
      pos.push(Math.cos(a)*R,-3,Math.sin(a)*R,Math.cos(a)*(R+26),Math.max(0,h),Math.sin(a)*(R+26));if(i<n){const q=i*2;idx.push(q,q+1,q+2,q+1,q+3,q+2);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
    scene.add(new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:col,roughness:1,side:THREE.DoubleSide})));
  };
  ridge(300,4,52,0x5f7f74,1.2,2.2,4.4);ridge(260,2,30,0x66866a,2.7,2.5,4);ridge(290,4,46,0x6a8794,.4,4.1,6.6);
}
export function buildRiver(){
  scenery();bridges();railway();wharf();
  const info='河運曾是大稻埕最早的命脈：帆船載來稻米、茶葉與南北貨。';
  addBoat(junk,-45,6,.5,1840,1926,{range:12,speed:.05,title:'戎克船',text:info,bob:.12});
  addBoat(junk,-58,-22,-.7,1840,1922,{s:.85,c:0xc9a578,range:16,speed:.037,ph:2,title:'戎克船',text:info,bob:.12});
  addBoat(junk,-52,34,2.3,1840,1915,{s:.7,c:0xe2cda6,range:10,speed:.06,ph:4,title:'戎克船',text:info,bob:.12});
  addBoat(steamer,-55,-8,-Math.PI/2+.06,1866,1946,{range:20,speed:.03,ph:1,bob:.06,title:'輪船',text:'茶金年代，茶箱由大稻埕運往淡水河口，再轉大船外銷。1869 年臺灣茶送抵紐約。'});
  addBoat(ferry,-50,10,Math.PI/2-.08,2004,9999,{range:26,speed:.035,bob:.05,title:'河上遊船',text:'今天的碼頭可以搭船遊淡水河、看夕陽（示意）。'});
  const g=new THREE.Group();
  [0xd94f3d,0xf2ead8,0x35586c,0xf2c14e,0x3f6b57,0x8a8f92].forEach((c,i)=>{
    const k=new Kit();k.box('plain',3.9,.7,1.7,0,.65,0,{c}).box('glass',2.2,.65,1.5,-.1,1.25,0,{c:0x2c3a42});
    for(const x of [-1.25,1.25])for(const z of [-.8,.8])k.cyl('plain',.32,.32,.2,x,.32,z,{rx:Math.PI/2,c:0x1c1c1c,seg:12});
    const m=k.build(),d=i%2?1:-1;m.position.set(-90+i*13,6.85,-46+d*2.2);m.rotation.y=d>0?0:Math.PI;g.add(m);bridgeCars.push({m,d,v:8+i*1.1});
  });
  reg(g,1968);
}
export function animateRiver(dt,t,reduced){
  wn1.offset.set(t*.006,t*.012);
  const m=reduced?0:1;
  for(const b of boats){
    if(!b.g.visible)continue;
    b.g.position.z=b.z+Math.sin(t*b.speed*2+b.ph)*b.range;
    b.g.position.y=.05+Math.sin(t*.9+b.ph)*b.bob*m;b.g.rotation.z=Math.sin(t*.7+b.ph)*.022*m;b.g.rotation.x=Math.sin(t*.55+b.ph)*.03*m;
  }
  for(const c of bridgeCars){const p=c.m.position;p.x+=c.d*c.v*dt;if(p.x>-12)p.x=-100;if(p.x<-100)p.x=-12;}
  /* 火車：油門、煞車與鍋爐壓力 */
  if(!train.g.visible)return;
  const diesel=S.year>1966;train.steam.visible=!diesel;train.diesel.visible=diesel;
  const want=train.brake?0:train.throttle*16;
  train.v+=(want-train.v)*Math.min(1,dt*(train.brake?1.6:.35));if(train.v<.02)train.v=0;
  train.pressure+=((7+5*(1-train.throttle*.6))-train.pressure)*dt*.15;
  train.z+=train.v*dt;if(train.z>118)train.z=-100;
  train.g.position.z=train.z;
  for(const w of train.wheels)w.m.rotation.x+=train.v*dt/w.r;
  const a=train.wheels[0].m.rotation.x;for(const r of train.rods){r.position.y=.78+Math.cos(a)*.22;r.position.z=.3+Math.sin(a)*.22;}
}
