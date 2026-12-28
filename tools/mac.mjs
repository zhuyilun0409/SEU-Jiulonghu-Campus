import {mkdirSync,copyFileSync,existsSync,unlinkSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve,dirname} from 'node:path';
import './rooms.mjs';
import {phonePack} from './phone-pack.mjs';
// Repackage an already tested offline file without regenerating its assets.
if(!process.argv.includes('--from-web'))await import('./build.mjs');

const app='output/九龙湖来信.app',d=app+'/Contents';
const run=(tool,...args)=>execFileSync(tool,args,{stdio:'inherit',env:{...process.env,TMPDIR:resolve('.tmp'),COPYFILE_DISABLE:'1'}});
mkdirSync('.tmp',{recursive:true});
for(const part of ['MacOS','Resources','Helpers']) mkdirSync(d+'/'+part,{recursive:true});
// The official standalone macOS Node distribution is self-contained. Bundle
// it only for hosting, so players need no Node installation or shell setup.
const runtime=process.execPath,license=resolve(dirname(runtime),'../LICENSE');
if(!existsSync(license)||execFileSync('otool',['-L',runtime],{encoding:'utf8'}).split('\n').slice(1).some(line=>line.trim()&&!/^\s*\/(usr\/lib|System\/Library)\//.test(line)))
 throw Error('本机建房需使用带 LICENSE 的独立 Node.js macOS 发行包运行构建');
copyFileSync(runtime,d+'/Helpers/CampusRooms');
copyFileSync(license,d+'/Resources/node-LICENSE.txt');
copyFileSync('output/联机服务/room.cjs',d+'/Resources/room.cjs');
copyFileSync('output/联机服务/ws-LICENSE.txt',d+'/Resources/ws-LICENSE.txt');
const {dest}=await import('../web/build.mjs?guest');
phonePack(dest,d+'/Resources/phone.pack');
run('codesign','--force','--sign','-','--timestamp=none',d+'/Helpers/CampusRooms');
copyFileSync('tests/native.mjs',d+'/Resources/diagnostics.js');
copyFileSync('hd/lib/JLH.icns',d+'/Resources/JLH.icns');
copyFileSync('tools/Info.plist',d+'/Info.plist');
copyFileSync('output/九龙湖来信.html',d+'/Resources/campus.html');
run('clang','-fobjc-arc','-mmacosx-version-min=14','-O2','-framework','Cocoa','-framework','WebKit','-framework','CoreImage','tools/Campus.m','-o',d+'/MacOS/Campus');
// On ExFAT the compiler can leave an AppleDouble sidecar beside the executable.
for(const p of ['._Contents','Contents/._Info.plist','Contents/._MacOS','Contents/._Resources','Contents/MacOS/._Campus','Contents/Resources/._campus.html','Contents/.__CodeSignature','Contents/_CodeSignature/._CodeResources']){
  const metadata=app+'/'+p;
  if(existsSync(metadata))unlinkSync(metadata);
}
run('codesign','--force','--sign','-','--timestamp=none',app);
run('codesign','--verify','--deep','--strict',app);
