/* 上傳前檢查：離線清單、manifest 圖示、頁面元件是否齊全 */
import {readFile,readdir,access} from 'node:fs/promises';
const bad=[],has=f=>access(f).then(()=>1,()=>0),rd=f=>readFile(f,'utf8');
const html=await rd('index.html'),sw=await rd('sw.js'),mf=JSON.parse(await rd('manifest.webmanifest'));
const shell=JSON.parse(sw.match(/const SHELL=(\[[^\]]*\])/)[1]);
if(shell.length<5||/VERSION='dev'/.test(sw))bad.push('sw.js 尚未由 npm run build 更新');
for(const f of shell.filter(x=>x!=='./'))if(!await has(f))bad.push('離線清單缺少檔案：'+f);
for(const i of [...mf.icons,...mf.screenshots])if(!await has(i.src))bad.push('manifest 缺少檔案：'+i.src);
for(const m of html.matchAll(/(?:src|href)="((?!https?:|#)[^"]+)"/g))if(!await has(m[1]))bad.push('index.html 缺少檔案：'+m[1]);
const ids=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
const all=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);for(const i of new Set(all))if(all.filter(x=>x===i).length>1)bad.push('重複的 id：'+i);
let src='';for(const f of await readdir('src',{recursive:true}))if(f.endsWith('.js'))src+=await rd('src/'+f);
const made=new Set([...src.matchAll(/id=\\?["']([\w-]+)/g),...src.matchAll(/\.id\s*=\s*["']([\w-]+)/g)].map(m=>m[1]));
for(const m of src.matchAll(/\$\(["']([\w-]+)["']\)/g))if(!ids.has(m[1])&&!made.has(m[1]))bad.push('程式使用了不存在的元件：#'+m[1]);
if(bad.length){console.error([...new Set(bad)].join('\n'));process.exit(1);}
console.log(`檢查通過：離線清單 ${shell.length} 項、頁面元件 ${ids.size} 個。`);
