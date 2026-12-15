/* 程序化貼圖：全部在瀏覽器即時產生，不需下載任何圖檔 */
import * as THREE from 'three';
import {rng} from './util.js';

export const SERIF="'Noto Serif TC','Songti TC','PMingLiU',serif";
export const SANS="'Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif";

export function canvasTex(w,h,draw,opt={}){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  draw(cv.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(cv);
  if(!opt.linear)t.colorSpace=THREE.SRGBColorSpace;
  t.anisotropy=8;
  if(opt.repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(opt.repeat[0],opt.repeat[1]);}
  return t;
}
/** 由灰階高度畫布計算法線貼圖（可無縫拼接） */
function normalFrom(cv,strength,repeat){
  const w=cv.width,h=cv.height,src=cv.getContext('2d').getImageData(0,0,w,h).data;
  const out=document.createElement('canvas');out.width=w;out.height=h;
  const g=out.getContext('2d'),img=g.createImageData(w,h),d=img.data;
  const H=(x,y)=>src[(((y+h)%h)*w+((x+w)%w))*4]/255;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const dx=(H(x-1,y)-H(x+1,y))*strength,dy=(H(x,y+1)-H(x,y-1))*strength;
    const l=1/Math.hypot(dx,dy,1),i=(y*w+x)*4;
    d[i]=(dx*l*.5+.5)*255;d[i+1]=(dy*l*.5+.5)*255;d[i+2]=(l*.5+.5)*255;d[i+3]=255;
  }
  g.putImageData(img,0,0);
  const t=new THREE.CanvasTexture(out);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeat[0],repeat[1]);t.anisotropy=4;
  return t;
}
function speckle(g,w,h,n,r,alpha,dark=true,size=2){
  for(let i=0;i<n;i++){
    const v=r();
    g.fillStyle=(dark?v<.5:false)?`rgba(0,0,0,${alpha*r()})`:`rgba(255,255,255,${alpha*r()})`;
    const s=1+r()*size;g.fillRect(r()*w,r()*h,s,s);
  }
}
function blotch(g,w,h,n,r,alpha,color='0,0,0'){
  for(let i=0;i<n;i++){
    const x=r()*w,y=r()*h,rad=w*(.06+r()*.2);
    for(const ox of [-w,0,w])for(const oy of [-h,0,h]){
      if(x+ox<-rad||x+ox>w+rad||y+oy<-rad||y+oy>h+rad)continue;
      const gr=g.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,rad);
      gr.addColorStop(0,`rgba(${color},${alpha*r()})`);gr.addColorStop(1,`rgba(${color},0)`);
      g.fillStyle=gr;g.fillRect(x+ox-rad,y+oy-rad,rad*2,rad*2);
    }
  }
}
/** 產生一組 albedo + normal。貼圖以「公尺」為單位，meters 為一張圖涵蓋的實際長度 */
function surface(size,meters,color,height,strength=2){
  const a=document.createElement('canvas');a.width=a.height=size;
  color(a.getContext('2d'),size,size);
  const b=document.createElement('canvas');b.width=b.height=size;
  const g=b.getContext('2d');g.fillStyle='#808080';g.fillRect(0,0,size,size);
  height(g,size,size);
  const rep=[1/meters,1/meters];
  const map=new THREE.CanvasTexture(a);
  map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(...rep);map.anisotropy=8;
  return {map,normalMap:normalFrom(b,strength,rep)};
}

export function makeSurfaces(){
  const out={};
  /* 紅磚：貼圖偏亮，由頂點色決定磚色 */
  const bricks=(g,w,h,fillJoint,paint)=>{
    g.fillStyle=fillJoint;g.fillRect(0,0,w,h);
    const r=rng(7),rows=16,cols=8,bh=h/rows,bw=w/cols;
    for(let y=0;y<rows;y++)for(let x=-1;x<=cols;x++){
      const ox=(y%2)*bw/2;paint(g,x*bw+ox+1.5,y*bh+1.5,bw-3,bh-3,r);
    }
  };
  out.brick=surface(512,1.6,(g,w,h)=>{
    bricks(g,w,h,'#b9aea2',(c,x,y,bw,bh,r)=>{const v=200+r()*55|0;c.fillStyle=`rgb(${v},${v-8-r()*14|0},${v-12-r()*16|0})`;c.fillRect(x,y,bw,bh);});
    speckle(g,w,h,5000,rng(3),.16);blotch(g,w,h,10,rng(4),.16);
  },(g,w,h)=>{bricks(g,w,h,'#3c3c3c',(c,x,y,bw,bh,r)=>{const v=170+r()*60|0;c.fillStyle=`rgb(${v},${v},${v})`;c.fillRect(x,y,bw,bh);});speckle(g,w,h,3000,rng(5),.2);},2.2);
  /* 灰泥／洗石子 */
  out.plaster=surface(512,3,(g,w,h)=>{
    g.fillStyle='#f3f0ea';g.fillRect(0,0,w,h);blotch(g,w,h,26,rng(11),.05,'70,55,35');speckle(g,w,h,9000,rng(12),.13);
    const r=rng(13);for(let i=0;i<14;i++){const x=r()*w;const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(60,50,35,0)');gr.addColorStop(.5,`rgba(60,50,35,${.05*r()+.02})`);gr.addColorStop(1,'rgba(60,50,35,0)');g.fillStyle=gr;g.fillRect(x,0,2+r()*9,h);}
  },(g,w,h)=>speckle(g,w,h,14000,rng(14),.4),.9);
  /* 面磚 */
  const tiles=(g,w,h,joint,f)=>{g.fillStyle=joint;g.fillRect(0,0,w,h);const n=8,m=24,r=rng(21);for(let y=0;y<m;y++)for(let x=0;x<n;x++)f(g,x*w/n+1.5,y*h/m+1.2,w/n-3,h/m-2.4,r);};
  out.tile=surface(512,1.6,(g,w,h)=>tiles(g,w,h,'#9b978f',(c,x,y,a,b,r)=>{const v=215+r()*40|0;c.fillStyle=`rgb(${v},${v},${v-6})`;c.fillRect(x,y,a,b);}),
    (g,w,h)=>tiles(g,w,h,'#404040',(c,x,y,a,b)=>{c.fillStyle='#c8c8c8';c.fillRect(x,y,a,b);}),1.6);
  /* 屋瓦：橫向疊瓦線，縱向瓦壟由幾何表現 */
  out.roof=surface(256,1.2,(g,w,h)=>{
    g.fillStyle='#ece6df';g.fillRect(0,0,w,h);const r=rng(31);
    for(let y=0;y<4;y++){for(let x=0;x<4;x++){const v=205+r()*50|0;g.fillStyle=`rgb(${v},${v-6},${v-10})`;g.fillRect(x*w/4,y*h/4,w/4,h/4);}
      const gr=g.createLinearGradient(0,y*h/4,0,y*h/4+h/4);gr.addColorStop(0,'rgba(0,0,0,.42)');gr.addColorStop(.22,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,y*h/4,w,h/4);}
    speckle(g,w,h,2400,r,.16);blotch(g,w,h,8,r,.2,'40,50,30');
  },(g,w,h)=>{for(let y=0;y<4;y++){const gr=g.createLinearGradient(0,y*h/4,0,y*h/4+h/4);gr.addColorStop(0,'#222');gr.addColorStop(.15,'#eee');gr.addColorStop(1,'#777');g.fillStyle=gr;g.fillRect(0,y*h/4,w,h/4);}},1.6);
  /* 木板 */
  out.wood=surface(512,1.6,(g,w,h)=>{
    const r=rng(41),n=8;
    for(let i=0;i<n;i++){const v=190+r()*50|0;g.fillStyle=`rgb(${v},${v-10},${v-22})`;g.fillRect(i*w/n,0,w/n,h);
      for(let k=0;k<26;k++){g.strokeStyle=`rgba(50,28,10,${.05+r()*.14})`;g.lineWidth=.6+r()*1.4;const x=i*w/n+r()*w/n;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+r()*8-4,h*.3,x+r()*8-4,h*.7,x,h);g.stroke();}
      g.fillStyle='rgba(20,10,4,.65)';g.fillRect(i*w/n,0,2.5,h);}
  },(g,w,h)=>{const r=rng(42),n=8;for(let i=0;i<n;i++){const v=140+r()*60|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(i*w/n,0,w/n,h);g.fillStyle='#111';g.fillRect(i*w/n,0,3,h);}},1.3);
  /* 石板 */
  const slabs=(g,w,h,joint,f)=>{g.fillStyle=joint;g.fillRect(0,0,w,h);const r=rng(51),rows=4;for(let y=0;y<rows;y++){let cuts=[0,.28+r()*.1,.6+r()*.12,1];const off=y*.17;for(let i=0;i<3;i++){const x=(cuts[i]+off)*w,ww=(cuts[i+1]-cuts[i])*w;for(const o of [0,-w])f(g,x+o+2,y*h/rows+2,ww-4,h/rows-4,i*7+y*13);}}};
  out.stone=surface(512,2.6,(g,w,h)=>{slabs(g,w,h,'#8f897d',(c,x,y,a,b,s)=>{const v=205+(s*37%44);c.fillStyle=`rgb(${v},${v-3},${v-10})`;c.fillRect(x,y,a,b);});speckle(g,w,h,9000,rng(52),.17);blotch(g,w,h,14,rng(53),.16);},
    (g,w,h)=>{slabs(g,w,h,'#333',(c,x,y,a,b,s)=>{const v=150+(s*29%60);c.fillStyle=`rgb(${v},${v},${v})`;c.fillRect(x,y,a,b);});speckle(g,w,h,6000,rng(54),.25);},1.5);
  /* 路面（土路與柏油共用，由材質色調控制） */
  out.road=surface(512,5,(g,w,h)=>{g.fillStyle='#efece6';g.fillRect(0,0,w,h);blotch(g,w,h,34,rng(61),.2,'60,48,34');speckle(g,w,h,22000,rng(62),.22);},
    (g,w,h)=>{blotch(g,w,h,20,rng(63),.3);speckle(g,w,h,22000,rng(64),.6);},1.2);
  out.grass=surface(512,7,(g,w,h)=>{g.fillStyle='#e6ead8';g.fillRect(0,0,w,h);blotch(g,w,h,40,rng(71),.34,'40,60,20');const r=rng(72);for(let i=0;i<15000;i++){g.fillStyle=r()<.5?`rgba(30,50,10,${r()*.28})`:`rgba(250,255,200,${r()*.28})`;g.fillRect(r()*w,r()*h,1.4,2+r()*4);}},
    (g,w,h)=>speckle(g,w,h,16000,rng(73),.6,true,3),1.4);
  return out;
}
/** 水面法線 */
export function waterNormal(){
  const s=256,cv=document.createElement('canvas');cv.width=cv.height=s;
  const g=cv.getContext('2d'),img=g.createImageData(s,s),k=Math.PI*2/s;
  for(let y=0;y<s;y++)for(let x=0;x<s;x++){
    const v=Math.sin(x*3*k+Math.sin(y*2*k)*1.6)+Math.sin(y*5*k+Math.sin(x*2*k+1)*1.9)+.6*Math.sin((x*4+y*7)*k)+.45*Math.sin((x*11-y*6)*k)+.3*Math.sin((x*9+y*15)*k);
    const c=128+v*34,i=(y*s+x)*4;img.data[i]=img.data[i+1]=img.data[i+2]=c;img.data[i+3]=255;
  }
  g.putImageData(img,0,0);
  return normalFrom(cv,2.4,[1,1]);
}
/** 直式招牌（木匾或琺瑯風） */
export function signTex(text,bg,fg,{w=128,h=400,enamel=false}={}){
  return canvasTex(w,h,(g)=>{
    g.fillStyle=bg;g.fillRect(0,0,w,h);
    if(!enamel){g.globalAlpha=.16;for(let i=0;i<30;i++){g.fillStyle=i%2?'#000':'#fff';g.fillRect((i*37)%w,0,1.5,h);}g.globalAlpha=1;}
    g.strokeStyle=fg;g.lineWidth=5;g.strokeRect(9,9,w-18,h-18);
    if(enamel){g.lineWidth=1.5;g.strokeRect(17,17,w-34,h-34);}
    g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
    const n=text.length,step=Math.min((h-56)/n,w*.82),fs=Math.min(w*.66,step*.94);
    g.font=`900 ${fs}px ${SERIF}`;
    const y0=h/2-step*(n-1)/2;
    [...text].forEach((c,i)=>g.fillText(c,w/2,y0+i*step+2));
  });
}
/** 橫式匾額 */
export function plaqueTex(text,bg,fg,w=768,h=160){
  return canvasTex(w,h,(g)=>{
    g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle=fg;g.lineWidth=7;g.strokeRect(10,10,w-20,h-20);
    g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
    const n=[...text].length,step=Math.min((w-70)/n,h*.98),fs=Math.min(h*.64,step*.92);g.font=`900 ${fs}px ${SERIF}`;
    [...text].forEach((c,i)=>g.fillText(c,w/2+(i-(n-1)/2)*step,h/2+4));
  });
}
