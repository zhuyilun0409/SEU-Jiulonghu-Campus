import {build} from 'esbuild';
import {readFileSync,mkdirSync,writeFileSync,renameSync} from 'node:fs';
const out='output/百团大战.html';
mkdirSync('output',{recursive:true});
const {outputFiles}=await build({entryPoints:['src/fair/quick.js'],bundle:true,write:false,minify:true,format:'iife',
 loader:{'.css':'text','.jpg':'dataurl'},target:'es2022',logOverride:{'import-is-undefined':'error'}});
const notice=readFileSync('LICENSE','utf8')+'\nLucide\n'+readFileSync('node_modules/lucide/LICENSE','utf8');
const shell=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>百团大战 · 九龙湖来信</title>
<style>body{background:#132b41;margin:0;overflow:hidden}</style></head><body>
<noscript>请用启用 JavaScript 的浏览器打开本地文件。</noscript>
<!-- ${notice.replaceAll('--','—')} -->
<script>${outputFiles[0].text.replace(/<\\?\/script/gi,'<\\/script')}</script></body></html>`;
writeFileSync(out+'.partial',shell);renameSync(out+'.partial',out);
console.log(out,(Buffer.byteLength(shell)/1048576).toFixed(2)+' MiB');
