export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const lerp=(a,b,t)=>a+(b-a)*t;
export function ss(y,a,b){let t=clamp((y-a)/(b-a),0,1);return t*t*(3-2*t);}
/** 年代進出：inY 起 7 年升起，outY 前 7 年收回 */
export const presence=(y,inY,outY)=>(inY<=1850?1:ss(y,inY,inY+7))*(1-ss(y,outY-7,outY));
export function rng(seed){let s=(seed*2654435761)>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
export const pick=(arr,i)=>arr[((i%arr.length)+arr.length)%arr.length];
