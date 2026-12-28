// Build the two deployment roots from the same public inputs. Never stage
// the parent output/ directory, which may also contain the user's saves.
import {build} from 'esbuild';
import {readFileSync,writeFileSync,cpSync,mkdirSync,rmSync,renameSync} from 'node:fs';
import {join,relative} from 'node:path';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {uiTypeCss} from '../tools/ui-type.mjs';
import {groups,hash} from './tools/assets.mjs';
import {dest,files,icon,wordmark,plugin} from './build.mjs';

const read=p=>readFileSync(p,'utf8');
const gzip=b=>gzipSync(b,{level:9});
const loader={'.html':'text','.css':'text','.svg':'text','.jpg':'file','.ttf':'binary','.gz':'binary','.geojson':'json'};
const bundle={bundle:true,minify:true,write:false,loader,target:'es2022',legalComments:'inline',
  logOverride:{'import-is-undefined':'error'},define:{__LOCAL_MENU__:'true'}};
// desktop.mjs imports the compressed game from a blob URL, so relative
// image files in the game engine cannot resolve against the site root.
// Keep all gallery and card art with the engine. Menu art stays separately cacheable.
const engine=await build({...bundle,loader:{...loader,'.jpg':'dataurl'},
  outdir:'output/site',format:'esm',entryPoints:['src/session.js'],plugins:[plugin]});
assert.equal(engine.outputFiles.length,1);
// Keep full desktop scene textures and building detail. Use the same
// optimized character models, lossless mesh and baked light on both devices.
const parts=files.filter(f=>!['program','dictionary'].includes(f.type))
  .map(f=>({...f,path:'mobile/'+f.path}));
const extra=new Map();
function store(key,type,data){
  const digest=hash(data),path='data/'+key.split('.')[0]+'-'+digest.slice(0,16)+'.bin';
  parts.push({key,type,path,bytes:data.length,hash:digest});
  extra.set(path,data);
}
for(const [key,names] of Object.entries(groups)){
  const dictionary=Object.fromEntries(names.map(n=>[n+'.json',JSON.parse(read('assets/'+n+'.json'))]));
  store(key,'dictionary',gzip(JSON.stringify(dictionary)));
}
store('engine','program',gzip(engine.outputFiles[0].contents));
parts.sort((a,b)=>b.bytes-a.bytes);
assert.equal(new Set(parts.map(f=>f.path)).size,parts.length);
const style=read('src/style.css')+read('src/post.css')+uiTypeCss((file,bytes)=>{
  const p='mobile/files/'+file.replace('.','-'+hash(bytes).slice(0,16)+'.');
  assert(readFileSync(dest+'/'+p.slice(7)).equals(bytes));
  return p;
});
const pkg=JSON.parse(read('package.json'));
const notice=read(dest+'/credits.txt')+'\n\n'+read('references/hd.txt');
async function site(online){
  const out=online?'output/site-rooms':'output/site';
  const stage=out+'.partial',root=online?stage+'/public':stage;
  rmSync(stage,{recursive:true,force:true});
  mkdirSync(root+'/data',{recursive:true});
  cpSync(dest,root+'/mobile',{recursive:true,filter:p=>!p.endsWith('/.nojekyll')});
  const write=(file,data)=>writeFileSync(join(root,file),data);
  for(const [path,bytes] of extra)write(path,bytes);
  const menu=await build({...bundle,format:'iife',entryPoints:['web/client/desktop.mjs'],outdir:root,
    entryNames:'data/menu-[hash]',assetNames:'data/[name]-[hash]',publicPath:'./',
    define:{...bundle.define,__SITE__:JSON.stringify({online,files:parts})}});
  let script;
  for(const file of menu.outputFiles){
    const path=relative(root,file.path);
    if(path.endsWith('.js'))script=path.replaceAll('\\','/');
    write(path,file.contents);
  }
  assert(script);
  const head='<meta name="description" content="九龙湖来信 · 在东南大学九龙湖校区，开启你的大学生活。非官方校园游戏。">'+
    '<meta name="theme-color" content="#143e48"><link rel="icon" href="mobile/'+icon+'">';
  const start=`<script>
  const search=new URLSearchParams(location.search);
  const mobile=/MicroMessenger|XWEB|XiaoHongShu|\\bRedApp\\b|Android|iPhone|iPod|iPad|Mobile|; wv\\)/i.test(navigator.userAgent)||
    navigator.maxTouchPoints>0&&matchMedia('(pointer:coarse)').matches;
  if((mobile&&!search.has('desktop'))||search.has('mobile')){
    location.replace('./mobile/'+location.search+location.hash);
  }else{
    const launcher=document.createElement('script');
    launcher.src='${script}';
    launcher.onerror=()=>{document.getElementById('boot').innerHTML='菜单未能加载，请刷新重试。<a class="action" href="./mobile/">打开轻量试玩</a>'};
    document.body.append(launcher);
  }
  </script>`;
  const credits=notice+(online?'\n\nws\n'+read('node_modules/ws/LICENSE'):'');
  const html=read('src/game.html')
    .replace('<meta charset="utf-8">','<meta charset="utf-8">'+head)
    .replace('<h1>九龙湖来信</h1>','<h1><img class="inkTitle" alt="九龙湖来信" src="mobile/'+wordmark+'"></h1>')
    .replace('单机版　·　非官方作品',online?'同人游戏　·　非官方作品':'单机版　·　非官方作品')
    .replace('<!--credits-->',()=>credits.replaceAll('&','&amp;').replaceAll('<','&lt;'))
    .replace('/*style*/',()=>style)
    .replace('<script>/*script*/</script>',()=>start);
  write('index.html',html);
  write('credits.txt',credits);
  if(online){
    await build({entryPoints:['server/site.mjs'],outfile:stage+'/server.cjs',bundle:true,platform:'node',
      format:'cjs',target:'node22',legalComments:'inline',minify:true,
      define:{'process.env.WS_NO_BUFFER_UTIL':'"1"','process.env.WS_NO_UTF_8_VALIDATE':'"1"'}});
    const {name,version}=pkg;
    const save=(file,doc)=>writeFileSync(stage+'/'+file,JSON.stringify(doc,null,2)+'\n');
    save('package.json',{name,version,private:true,scripts:{start:'node server.cjs'}});
    save('package-lock.json',{name,version,lockfileVersion:3,requires:true,packages:{'':{name,version}}});
  }
  rmSync(out,{recursive:true,force:true});
  renameSync(stage,out);
  console.log(out,'desktop assets',parts.reduce((s,f)=>s+f.bytes,0),'bytes');
}
await site(false);
if(!process.argv.includes('--single'))await site(true);
