// npm run build produces a self-contained, file:// playable HTML.
// The optional HD edition uses a sibling packs/pbr directory for extra textures.
import './check-inscriptions.mjs';
import {uiTypeCss,uiTypeNotices} from './ui-type.mjs';
import {build} from 'esbuild';
import {mkdirSync, readFileSync, writeFileSync, renameSync, existsSync} from 'node:fs';
const hd = process.argv.includes('--hd') || new URL(import.meta.url).searchParams.has('hd');
const src=hd?'hd/src/':'src/';
const out=hd?'output/九龙湖来信高清版/':'output/';
const read=file=>readFileSync(file,'utf8');
const result=await build({
  entryPoints:[src+'game.js'],bundle:true,minify:true,write:false,
  define:{__LOCAL_MENU__:String(!hd)},
  loader:{'.html':'text','.jpg':'dataurl','.svg':'text','.ttf':'binary','.gz':'binary','.geojson':'json','.css':'text'},
  target:'es2022',format:'iife',legalComments:'inline',
  logOverride:{'import-is-undefined':'error'}
});
const notices=[read('references/credits.txt'),uiTypeNotices()];
if(hd)notices.push(read('references/hd.txt'));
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
if(hd&&!existsSync(out+'packs/pbr/steps-00.js'))
 console.warn('高清版需要材质包。请将 Release 高清版中的 packs 文件夹放在新生成的 HTML 旁。');
