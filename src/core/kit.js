/* 建築幾何工具：以少數共用材質堆疊構件，合併後批次繪製 */
import * as THREE from 'three';
import {makeSurfaces} from './textures.js';

const _c=new THREE.Color();
const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_p=new THREE.Vector3(),_s=new THREE.Vector3();

export class Kit{
  constructor(){this.parts={};this.stack=[new THREE.Matrix4()];}
  get top(){return this.stack[this.stack.length-1];}
  push(x=0,y=0,z=0,ry=0,rx=0,rz=0){
    const m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz));m.setPosition(x,y,z);
    this.stack.push(this.top.clone().multiply(m));return this;
  }
  pop(){this.stack.pop();return this;}
  geo(key,g,x=0,y=0,z=0,o={}){
    _e.set(o.rx||0,o.ry||0,o.rz||0);_q.setFromEuler(_e);_p.set(x,y,z);
    const s=o.s;if(Array.isArray(s))_s.set(...s);else _s.setScalar(s||1);
    const m=_m.compose(_p,_q,_s).premultiply(this.top).clone();
    (this.parts[key]||(this.parts[key]=[])).push({g,m,c:o.c==null?0xffffff:o.c,keep:o.keepColor});
    return this;
  }
  /** 方塊；UV 以公尺為單位，貼圖密度一致 */
  box(key,w,h,d,x,y,z,o={}){
    const g=new THREE.BoxGeometry(w,h,d),uv=g.attributes.uv,dim=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
    for(let f=0;f<6;f++)for(let i=0;i<4;i++){const k=f*4+i;uv.setXY(k,uv.getX(k)*dim[f][0]+x,uv.getY(k)*dim[f][1]+y);}
    return this.geo(key,g,x,y,z,o);
  }
  cyl(key,r1,r2,h,x,y,z,o={}){
    const g=new THREE.CylinderGeometry(r1,r2,h,o.seg||12,1,!!o.open),uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.PI*2*r2,uv.getY(i)*h);
    return this.geo(key,g,x,y,z,o);
  }
  sph(key,r,x,y,z,o={}){return this.geo(key,new THREE.SphereGeometry(r,o.seg||12,o.seg2||8),x,y,z,o);}
  torus(key,r,t,x,y,z,o={}){return this.geo(key,new THREE.TorusGeometry(r,t,o.seg2||6,o.seg||18,o.arc||Math.PI*2),x,y,z,o);}
  lathe(key,pts,x,y,z,o={}){return this.geo(key,new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),o.seg||14),x,y,z,o);}
  ext(key,shape,depth,x,y,z,o={}){
    return this.geo(key,new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:!!o.bevel,bevelSize:o.bevel||0,bevelThickness:o.bevel||0,bevelSegments:1,curveSegments:o.curve||10}),x,y,z,o);
  }
  /** 合併同材質構件，回傳 {key:BufferGeometry} */
  merge(){
    const out={};
    for(const key in this.parts){
      let nv=0,ni=0;const list=this.parts[key];
      for(const p of list){nv+=p.g.attributes.position.count;ni+=p.g.index?p.g.index.count:p.g.attributes.position.count;}
      const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),uv=new Float32Array(nv*2),col=new Float32Array(nv*3),idx=new Uint32Array(ni);
      let v=0,k=0;const nm=new THREE.Matrix3(),t=new THREE.Vector3();
      for(const p of list){
        const a=p.g.attributes,n=a.position.count;nm.getNormalMatrix(p.m);_c.setHex(p.c);
        const flip=p.m.determinant()<0;
        for(let i=0;i<n;i++){
          t.fromBufferAttribute(a.position,i).applyMatrix4(p.m).toArray(pos,(v+i)*3);
          t.fromBufferAttribute(a.normal,i).applyMatrix3(nm).normalize().toArray(nor,(v+i)*3);
          if(a.uv){uv[(v+i)*2]=a.uv.getX(i);uv[(v+i)*2+1]=a.uv.getY(i);}
          const pc=p.keep&&a.color;
          col[(v+i)*3]=pc?a.color.getX(i):_c.r;col[(v+i)*3+1]=pc?a.color.getY(i):_c.g;col[(v+i)*3+2]=pc?a.color.getZ(i):_c.b;
        }
        const m=p.g.index?p.g.index.count:n;
        for(let i=0;i<m;i+=3)for(let j=0;j<3;j++){const jj=flip?2-j:j;idx[k++]=(p.g.index?p.g.index.getX(i+jj):i+jj)+v;}
        v+=n;
      }
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));
      g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('color',new THREE.BufferAttribute(col,3));
      g.setIndex(new THREE.BufferAttribute(idx,1));
      out[key]=g;
    }
    this.parts={};
    return out;
  }
  /** 合併成一個可獨立移動的 Group */
  build(mats=M,{cast=true}={}){
    const grp=new THREE.Group(),gs=this.merge();
    for(const key in gs){
      const m=new THREE.Mesh(gs[key],mats[key]);
      m.castShadow=cast&&!NOCAST.has(key);m.receiveShadow=key!=='neon'&&key!=='glow';grp.add(m);
    }
    return grp;
  }
}
const NOCAST=new Set(['glass','glassLit','glow','neon']);

/* ---------- 共用材質 ---------- */
export const M={};       /* 一般 */
export const MS={};      /* 迪化街兩側（拓寬幕會變透明） */
const std=o=>new THREE.MeshStandardMaterial({vertexColors:true,...o});
export function initMaterials(){
  const T=makeSurfaces();
  const defs={
    plain:()=>std({roughness:.82}),
    plaster:()=>std({...T.plaster,roughness:.9}),
    brick:()=>std({...T.brick,roughness:.92}),
    tile:()=>std({...T.tile,roughness:.38}),
    roof:()=>std({...T.roof,roughness:.86,side:THREE.DoubleSide}),
    wood:()=>std({...T.wood,roughness:.78}),
    stone:()=>std({...T.stone,roughness:.95}),
    metal:()=>std({roughness:.42,metalness:.72}),
    gold:()=>std({roughness:.32,metalness:.85}),
    glass:()=>std({roughness:.08,metalness:.25,emissive:0xffb45e,emissiveIntensity:0}),
    glassLit:()=>std({roughness:.12,metalness:.1,emissive:0xffa64a,emissiveIntensity:.25}),
    glow:()=>std({roughness:.5,emissive:0xff5a22,emissiveIntensity:.5}),
    cloth:()=>std({roughness:.95,side:THREE.DoubleSide}),
    leaf:()=>std({roughness:.95})
  };
  for(const k in defs){M[k]=defs[k]();MS[k]=defs[k]();}
  M.neon=new THREE.MeshBasicMaterial({vertexColors:true});MS.neon=new THREE.MeshBasicMaterial({vertexColors:true});
  return T;
}
/** 夜間係數 0..1 套用到所有發光材質 */
export function setNight(n){
  for(const set of [M,MS]){
    set.glass.emissiveIntensity=Math.max(0,n-.25)*.55;
    set.glassLit.emissiveIntensity=.12+n*1.5;
    set.glow.emissiveIntensity=.35+n*1.5;
    set.neon.color.setScalar(.85+n*1.7);
  }
}
export function setStreetOpacity(op){
  const tr=op<.999;
  for(const k in MS){const m=MS[k];if(m.transparent!==tr){m.transparent=tr;m.needsUpdate=true;}m.opacity=op;}
}

/* ---------- 批次繪製：同材質所有建築只需一次 draw call ---------- */
export class Batcher{
  constructor(scene,mats){this.scene=scene;this.mats=mats;this.q={};this.items=[];}
  /** 登錄一棟建築；回傳 item，可設定年代縮放 */
  add(kit,x,y,z,ry,inY,outY,meta){
    const item={x,y,z,ry,inY,outY,refs:[],p:-1,meta};
    const gs=kit.merge();
    for(const k in gs)(this.q[k]||(this.q[k]=[])).push({g:gs[k],item});
    this.items.push(item);return item;
  }
  finalize(){
    this.meshes=[];
    for(const k in this.q){
      const list=this.q[k];let nv=0,ni=0;
      for(const e of list){nv+=e.g.attributes.position.count;ni+=e.g.index.count;}
      const b=new THREE.BatchedMesh(list.length,nv,ni,this.mats[k]);
      b.castShadow=!NOCAST.has(k);b.receiveShadow=k!=='neon';b.sortObjects=false;
      for(const e of list){const gid=b.addGeometry(e.g);e.item.refs.push([b,b.addInstance(gid)]);e.g.dispose();}
      b.frustumCulled=false;this.scene.add(b);this.meshes.push(b);
    }
    this.q=null;
  }
  setPresence(item,p){
    if(Math.abs(item.p-p)<.0005)return;
    item.p=p;const vis=p>.015,s=.94+.06*p;
    _e.set(0,item.ry,0);_q.setFromEuler(_e);_p.set(item.x,item.y,item.z);_s.set(s,Math.max(p,.02),s);
    _m.compose(_p,_q,_s);
    for(const [b,id] of item.refs){b.setVisibleAt(id,vis);if(vis)b.setMatrixAt(id,_m);}
  }
}

/* ---------- 常用造型 ---------- */
export const rectHole=(x,y,w,h)=>{const p=new THREE.Path();p.moveTo(x-w/2,y);p.lineTo(x+w/2,y);p.lineTo(x+w/2,y+h);p.lineTo(x-w/2,y+h);p.closePath();return p;};
export const archHole=(x,y,w,h)=>{const r=w/2,p=new THREE.Path();p.moveTo(x-r,y);p.lineTo(x+r,y);p.lineTo(x+r,y+h-r);p.absarc(x,y+h-r,r,0,Math.PI,false);p.lineTo(x-r,y);return p;};
export const rectShape=(w,h,y=0)=>{const s=new THREE.Shape();s.moveTo(-w/2,y);s.lineTo(w/2,y);s.lineTo(w/2,y+h);s.lineTo(-w/2,y+h);s.closePath();return s;};
export function archShape(x,y,w,h){const r=w/2,s=new THREE.Shape();s.moveTo(x-r,y);s.lineTo(x+r,y);s.lineTo(x+r,y+h-r);s.absarc(x,y+h-r,r,0,Math.PI,false);s.lineTo(x-r,y);return s;}
/** 拱圈外框（環狀） */
export function archRing(w,h,t){const r=w/2,R=r+t,y=h-r,s=new THREE.Shape();s.moveTo(R,0);s.lineTo(R,y);s.absarc(0,y,R,0,Math.PI,false);s.lineTo(-R,0);s.lineTo(-r,0);s.lineTo(-r,y);s.absarc(0,y,r,Math.PI,0,true);s.lineTo(r,0);s.closePath();return s;}
/** 有瓦壟起伏的雙坡屋頂；屋脊沿 X */
export function tileRoof(w,run,rise,{curve=0,pitch=.3}={}){
  const g=new THREE.BufferGeometry(),pos=[],uv=[],idx=[];
  const nx=Math.round(w/pitch)*4,ny=curve?6:1;
  for(const side of [1,-1])for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const t=j/ny,x=-w/2+w*i/nx,wv=Math.abs(Math.sin(i/4*Math.PI))*.085;
    const lift=curve*Math.pow(Math.abs(x)/(w/2),3)*(1-t*.3);
    const y=rise*(1-t)-Math.sin(t*Math.PI)*curve*.35+wv+lift;
    pos.push(x,y,side*run*t);uv.push(x,t*Math.hypot(run,rise));
  }
  const row=nx+1,off=(ny+1)*row;
  for(let s=0;s<2;s++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const a=s*off+j*row+i,b=a+1,c=a+row,d=c+1;
    if(s===0)idx.push(a,c,b,b,c,d);else idx.push(a,b,c,b,d,c);
  }
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();return g;
}
export function gable(w,h,t){const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,h);s.closePath();return new THREE.ExtrudeGeometry(s,{depth:t,bevelEnabled:false});}
