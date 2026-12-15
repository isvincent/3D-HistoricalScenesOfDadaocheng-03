/* 建置：把 src/ 打包成單一 assets/app.js，並複製 MapLibre、更新離線快取清單
   用法：npm run build｜npm run dev（本機預覽，http://localhost:5173） */
import {build,context} from 'esbuild';
import {copyFile,mkdir,readFile,writeFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const opt={entryPoints:['src/main.js'],bundle:true,format:'iife',target:['es2021','safari15'],minify:true,legalComments:'none',charset:'utf8',outfile:'assets/app.js',logLevel:'info',
  banner:{js:'/* 大稻埕 3D 場景。內含 three.js (MIT)、Tone.js (MIT)、GSAP (GreenSock Standard License)、Rapier (Apache-2.0)。原始碼見 src/ */'}};
await mkdir('assets/vendor',{recursive:true});
for(const f of ['maplibre-gl.js','maplibre-gl.css'])await copyFile('node_modules/maplibre-gl/dist/'+f,'assets/vendor/'+f);
if(process.argv.includes('--serve')){
  const c=await context({...opt,minify:false,sourcemap:'inline'});await c.watch();
  const s=await c.serve({servedir:'.',port:5173});console.log('http://localhost:'+s.port);
}else{await build(opt);await manifest();}
/** 依內容雜湊產生版本號，檔案有變更時 PWA 才會更新 */
async function manifest(){
  const list=['index.html','manifest.webmanifest','assets/style.css','assets/app.js','assets/vendor/maplibre-gl.js','assets/vendor/maplibre-gl.css'];
  for(const f of await readdir('assets/icons'))list.push('assets/icons/'+f);
  const h=createHash('sha256');let size=0;for(const f of list){const b=await readFile(f);h.update(b);size+=b.length;}
  const v=h.digest('hex').slice(0,10);let sw;try{sw=await readFile('sw.js','utf8');}catch{return;}
  sw=sw.replace(/const VERSION='[^']*'/,`const VERSION='${v}'`).replace(/const SHELL=\[[^\]]*\]/,`const SHELL=${JSON.stringify(['./',...list])}`);
  await writeFile('sw.js',sw);console.log(`離線清單 ${list.length} 個檔案，${(size/1048576).toFixed(1)} MB，版本 ${v}`);
}
