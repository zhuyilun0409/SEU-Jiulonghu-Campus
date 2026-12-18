// Run only on the Mac packaging host after building the phone site.
import {existsSync,copyFileSync,readFileSync,writeFileSync,mkdirSync,readdirSync,statSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {dirname,resolve} from 'node:path';
import assert from 'node:assert/strict';

const web='output/web',app='output/手机扫码试玩.app',folder=app+'/Contents';
if(!process.argv.includes('--from-web'))await import('../web/build.mjs');
const run=(tool,...args)=>execFileSync(tool,args,{stdio:'inherit',env:{...process.env,COPYFILE_DISABLE:'1',TMPDIR:resolve('.tmp')}});
mkdirSync('.tmp',{recursive:true});
for(const path of ['/MacOS','/Resources/Site'])mkdirSync(folder+path,{recursive:true});
const source=readFileSync('tools/Info.plist','utf8');
const info=source.replace('local.jiulonghu.letters.roam','local.jiulonghu.letters.trial')
  .replace('<string>Campus</string>','<string>LocalTrial</string>')
  .replace('<string>九龙湖来信</string>','<string>手机扫码试玩</string>')
  .replace(/(<key>NSLocalNetworkUsageDescription<\/key>\s*<string>)[^<]+/,'$1手机连接这台 Mac，读取九龙湖来信的试玩网页。');
writeFileSync(folder+'/Info.plist',info);
copyFileSync('hd/lib/JLH.icns',folder+'/Resources/JLH.icns');
const names=readdirSync(web,{recursive:true}).filter(key=>/^(index\.html|quick\/index\.html|credits\.txt|sw\.js|campus-[a-f0-9]+\.webmanifest|files\/[a-z0-9-]+\.(bin|svg|webp|woff2|png))$/.test(key)).sort();
assert(names.includes('index.html')&&names.includes('quick/index.html')&&names.some(k=>k.startsWith('files/game-')));
const manifest=`<?xml version="1.0" encoding="UTF-8"?><plist version="1.0"><array>${names.map(k=>'<string>'+k+'</string>').join('')}</array></plist>`;
writeFileSync(folder+'/Resources/site.plist',manifest);
let bytes=0;
for(const key of names){
  const f=folder+'/Resources/Site/'+key;
  mkdirSync(dirname(f),{recursive:true});
  copyFileSync(web+'/'+key,f);bytes+=statSync(f).size;
}
// Do not carry stale hashed resources into a rebuilt application's seal.
for(const k of readdirSync(folder+'/Resources/Site',{recursive:true}))if(!names.includes(k)&&statSync(folder+'/Resources/Site/'+k).isFile()){
  const path=folder+'/Resources/Site/'+k;
  if(!/^files\/[a-z0-9-]+-[a-f0-9]{16}\.(bin|svg|webp|woff2|png)$|^campus-[a-f0-9]+\.webmanifest$/.test(k))throw Error('Unexpected file: '+path);
  const {unlinkSync}=await import('node:fs');
  if(existsSync(path))unlinkSync(path);
}
run('clang','-fobjc-arc','-mmacosx-version-min=14','-O2','-Wall','-Wextra','-Wno-unused-parameter','-framework','Cocoa','-framework','CoreImage','-framework','QuartzCore','tools/LocalTrial.m','-o',folder+'/MacOS/LocalTrial');
run('plutil','-lint',folder+'/Info.plist',folder+'/Resources/site.plist');
run('codesign','--force','--sign','-','--timestamp=none',app);
run('codesign','--verify','--strict',app);
console.log(app,names.length,bytes);
