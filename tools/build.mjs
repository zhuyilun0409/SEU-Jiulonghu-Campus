// npm run build produces a self-contained, file:// playable HTML.
// One local entry. Optional high resolution textures live next to the app/HTML.
import './check-inscriptions.mjs';
import {uiTypeCss,uiTypeNotices} from './ui-type.mjs';
import {build} from 'esbuild';
import {mkdirSync, readFileSync, writeFileSync, renameSync, existsSync} from 'node:fs';
const src='src/',out='output/';
const read=file=>readFileSync(file,'utf8');
const result=await build({
  entryPoints:[src+'game.js'],bundle:true,minify:true,write:false,
  define:{__LOCAL_MENU__:'true'},
  loader:{'.html':'text','.jpg':'dataurl','.svg':'text','.ttf':'binary','.gz':'binary','.geojson':'json','.css':'text'},
  target:'es2022',format:'iife',legalComments:'inline',
  logOverride:{'import-is-undefined':'error'}
});
const notices=[read('references/credits.txt'),uiTypeNotices()];
notices.push(read('references/hd.txt'));
notices.push('原创程序代码 · '+read('LICENSE'), 'Three.js\n'+read('node_modules/three/LICENSE'),
 'Lucide\n'+read('node_modules/lucide/LICENSE'),
 'Rapier 3D (Dimforge)\n'+read('references/Apache-2.0.txt'),
 '校园标牌与标题 · Lake Post 字体子集（基于 Ma Shan Zheng）\n'+read('references/MaShanZheng-OFL.txt'));
const template=read(src+'game.html')
 .replace('<h1>九龙湖来信</h1>',()=>'<h1><img class="inkTitle" alt="九龙湖来信" src="data:image/svg+xml;base64,'+readFileSync('web/art/wordmark.svg').toString('base64')+'"></h1>')
 .replace('<!--credits-->',()=>notices.join('\n\n').replaceAll('&','&amp;').replaceAll('<','&lt;'))
 .replace('/*style*/',()=>read(src+'style.css')+'\n'+read('src/post.css')+'\n'+uiTypeCss())
 .replace('/*script*/',()=>result.outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script'));
mkdirSync(out,{recursive:true});
const dest=out+'九龙湖来信.html';
writeFileSync(dest+'.partial',template);
renameSync(dest+'.partial',dest);
console.log(dest,Buffer.byteLength(template),'bytes');
if(!existsSync(out+'packs/pbr/steps-00.js'))
 console.log('标准材质已内置。如需高清材质，请把 packs 文件夹放到 output 下。');
