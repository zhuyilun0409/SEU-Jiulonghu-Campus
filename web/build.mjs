// Run from the repository root. All input files come from the public edition.
import '../tools/check-inscriptions.mjs';
import {uiTypeCss,uiTypeNotices} from '../tools/ui-type.mjs';
import {build} from 'esbuild';
import sharp from 'sharp';
import {mkdirSync,readFileSync,writeFileSync,rmSync,renameSync} from 'node:fs';
import {resolve} from 'node:path';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {quick} from './tools/quick.mjs';
import {hash,prepare} from './tools/assets.mjs';

const read=file=>readFileSync(file,'utf8');
const guest=new URL(import.meta.url).searchParams.has('guest')||process.argv.includes('--guest');
const dest=guest?'output/phone-room':'output/web',stage=dest+'.partial';
rmSync(stage,{recursive:true,force:true});
mkdirSync(stage+'/files',{recursive:true});
const write=(path,data)=>writeFileSync(stage+'/'+path,data);
const {blobs,plugin}=await prepare();
const baseOptions={bundle:true,minify:true,write:false,target:'es2022',format:'iife',legalComments:'inline',
  logOverride:{'import-is-undefined':'error'}};
const engine=await build({
 ...baseOptions,entryPoints:[guest?'web/client/guest.mjs':'src/game.js'],define:{__LOCAL_MENU__:'false'},
 loader:{'.ttf':'binary','.gz':'binary','.geojson':'json','.css':'text','.html':'text','.jpg':'dataurl'},
 plugins:[plugin,{name:'web-profile',setup(b){
    // Keep first-run offline support. Re-encode the card atlases for the
    // phone build, with an even crop boundary between individual panels.
    b.onLoad({filter:/[\\/]assets[\\/]fair[\\/][^/\\]+\.jpg$/},async args=>{
      const width=args.path.endsWith('evening.jpg')?832:args.path.endsWith('leaders.jpg')?1120:1008;
      const contents=await sharp(args.path).resize({width,withoutEnlargement:true})
        .webp({quality:args.path.endsWith('evening.jpg')?60:83,effort:4}).toBuffer();
      return {loader:'js',contents:'export default "data:image/webp;base64,'+contents.toString('base64')+'"'};
    });
    b.onResolve({filter:/^\.\/web-bridge\.js$/},()=>({path:resolve('web/client/profile.mjs')}));
 }}]
});
const program=engine.outputFiles[0];
assert(program.text.includes('__lettersPage')&&program.text.includes('__lettersAsset'));
blobs.push({key:'game',type:'program',data:gzipSync(program.contents,{level:9})});
const files=blobs.map(({key,type,data})=>{
 const digest=hash(data);
 const path='files/'+key.split('.')[0]+'-'+digest.slice(0,16)+'.bin';
 write(path,data);
 return {key,type,path,bytes:data.length,hash:digest};
}).sort((a,b)=>b.bytes-a.bytes);
assert.equal(new Set(files.map(f=>f.path)).size,files.length);
const total=files.reduce((n,f)=>n+f.bytes,0);

const art=[];
function asset(file,data=readFileSync('web/art/'+file)){
 const path='files/'+file.replace(/\./,'-'+hash(data).slice(0,16)+'.');
 art.push(path);write(path,data);return path;
}
const pictures=[
 ['library','暮色 · 李文正图书馆'],['bridge','湖光 · 九曲桥'],['pink','春日 · 樱花庭院']
].map(([id,name])=>({name,wide:asset(id+'-wide.webp'),vertical:asset(id+'-vertical.webp')}));
const wordmark=asset('wordmark.svg'),icon=asset('icon.svg');
const icons=[];
for(const size of [180,192,512]){
 const png=await sharp(readFileSync('web/art/icon.svg'),{density:144}).resize(size,size).png().toBuffer();
 icons.push({src:asset('icon-'+size+'.png',png),sizes:size+'x'+size,type:'image/png'});
}
const title='九龙湖来信';
const description=guest?'从这台 Mac 的局域网邀请加入好友房。':'漫游东南大学九龙湖校区，骑车过九曲桥，飞到李文正图书馆上空，在健雄书院开启大学四年。非官方单机游戏。';
const manifest=JSON.stringify({id:'./',start_url:'./',scope:'./',name:title,short_name:title,description,
 lang:'zh-CN',display:'standalone',background_color:'#102535',theme_color:'#102535',icons:icons.slice(1)});
// Keep the manifest beside index.html so its relative scope also works under a project subpath.
const manifestPath='campus-'+hash(manifest).slice(0,16)+'.webmanifest';
art.push(manifestPath);write(manifestPath,manifest);
const head=[
 '<meta name="theme-color" content="#102535">',
 '<meta name="description" content="'+description+'">',
 '<meta name="apple-mobile-web-app-title" content="'+title+'">',
 '<meta name="apple-mobile-web-app-capable" content="yes">',
 '<meta name="mobile-web-app-capable" content="yes">',
 '<link rel="icon" type="image/svg+xml" href="'+icon+'">',
 '<link rel="apple-touch-icon" href="'+icons[0].src+'">',
 '<link rel="manifest" href="'+manifestPath+'">'
].join('\n');
const notices=[...(guest?['Forge · Digital Bazaar (BSD-3-Clause)\n'+read('web/node_modules/node-forge/LICENSE')]:[]),read('references/credits.txt'),uiTypeNotices(),'原创程序代码 · '+read('LICENSE'),
 'fflate\n'+read('references/fflate-MIT.txt'),
 'Three.js\n'+read('node_modules/three/LICENSE'),'Lucide\n'+read('node_modules/lucide/LICENSE'),
 'Rapier 3D (Dimforge)\n'+read('references/Apache-2.0.txt'),
 '校园标牌、封面与标题 · Lake Post 字体子集（基于 Ma Shan Zheng）\n'+read('references/MaShanZheng-OFL.txt')
].join('\n\n').replace(/[ \t]+$/gm,'');
write('credits.txt',notices);
write('.nojekyll','');
let shell=read('web/client/shell.html').replace('__WORD__',wordmark).replace('__MB__',String(Math.ceil(total/1e6)));
if(guest){
  shell=shell.replace(/<a id="(?:quickRetry|tour)"[^>]+>.*?<\/a>/g,'').replace('进入校园','加入好友房');
}
const css=['src/style.css','src/post.css','web/client/cover.css'].map(read).join('\n')+'\n'+uiTypeCss(asset);
const worker=read('web/client/worker.js');
const template=read('src/game.html')
 .replace('<meta charset="utf-8">','<meta charset="utf-8">'+head)
 .replace('<!--credits-->',()=>notices.replaceAll('&','&amp;').replaceAll('<','&lt;'))
 .replace('/*style*/',()=>css);
const cacheName=guest?'jlh-room-local':'seu-jiulonghu-campus-web-v1';
const tour=guest?[]:await quick({stage,write,files,cacheName,icon,wordmark});
const spec={pictures,files,total,cacheName,guest};
const buildId=hash(JSON.stringify([spec,template,shell,worker,guest?hash(read('web/client/phone-join.mjs')):hash(read(stage+'/quick/index.html')),read('web/client/start.mjs'),read('web/build.mjs')])).slice(0,16);
const start=await build({...baseOptions,target:'es2018',loader:{'.css':'text'},entryPoints:[guest?'web/client/phone-join.mjs':'web/client/start.mjs'],define:{__EDITION__:JSON.stringify({...spec,buildId})}});
const html=template
 .replace('<html lang="zh-CN">','<html lang="zh-CN" class="cover" data-build="'+buildId+'">')
 .replace('<script>/*script*/</script>',()=>shell+'<script>'+start.outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script')+'</script>');
assert(html.includes('id="startGame"')&&html.includes('data-build=')&&!html.includes('/*script*/'));
write('index.html',html);
if(!guest)write('sw.js',worker.replace('__CACHE__',()=>JSON.stringify({cacheName,buildId,art,tour,inputs:files.map(f=>f.path)})));
rmSync(dest,{recursive:true,force:true});
renameSync(stage,dest);
console.log(dest,buildId,'HTML',Buffer.byteLength(html),'game',total,'bytes');
export {dest,files,icon,wordmark,plugin};
