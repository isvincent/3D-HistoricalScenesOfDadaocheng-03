/* 全域狀態與本機進度保存 */
const KEY='dadaocheng-v7';
let saved={};
try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch(e){/* 私密瀏覽或 file:// 可能停用 */}

const mq=q=>!!(window.matchMedia&&window.matchMedia(q).matches);
export const S={
  year:2026,shownEra:-1,festival:null,atlas:false,saved:null,
  lang:saved.lang==='en'?'en':'zh',
  compare:false,comparePct:50,
  explored:saved.explored||{},badgeShown:false,
  badges:saved.badges||{},checks:saved.checks||{},met:saved.met||{},
  voice:false,speech:false,speechPaused:false,replaying:false,
  reduced:saved.reduced!=null?saved.reduced:mq('(prefers-reduced-motion: reduce)'),
  fontLarge:!!saved.fontLarge,
  quality:saved.quality||'auto',
  night:0,elapsed:0,peopleShown:0,vehiclesShown:0,
  atmo:{time:'era',weather:'sunny'}
};
export const IS_TOUCH=mq('(pointer: coarse)');
export const isNarrow=()=>window.innerWidth<820;
export const isShort=()=>window.innerHeight<520;
export function persist(){
  try{
    localStorage.setItem(KEY,JSON.stringify({lang:S.lang,explored:S.explored,badges:S.badges,checks:S.checks,
      met:S.met,reduced:S.reduced,fontLarge:S.fontLarge,quality:S.quality}));
  }catch(e){/* 無法保存時仍可正常使用 */}
}
export function resetProgress(){
  for(const k of ['explored','badges','checks','met'])for(const n of Object.keys(S[k]))delete S[k][n];
  S.badgeShown=false;persist();
}
