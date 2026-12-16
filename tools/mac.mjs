import {mkdirSync,copyFileSync,existsSync,unlinkSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
// Repackage an already tested offline file without regenerating its assets.
if(!process.argv.includes('--from-web'))await import('./build.mjs');

const app='output/九龙湖来信.app',d=app+'/Contents';
const run=(tool,...args)=>execFileSync(tool,args,{stdio:'inherit',env:{...process.env,TMPDIR:resolve('.tmp'),COPYFILE_DISABLE:'1'}});
mkdirSync('.tmp',{recursive:true});
for(const part of ['MacOS','Resources']) mkdirSync(d+'/'+part,{recursive:true});
copyFileSync('hd/lib/JLH.icns',d+'/Resources/JLH.icns');
copyFileSync('tools/Info.plist',d+'/Info.plist');
copyFileSync('output/九龙湖来信.html',d+'/Resources/campus.html');
run('clang','-fobjc-arc','-mmacosx-version-min=14','-O2','-framework','Cocoa','-framework','WebKit','tools/Campus.m','-o',d+'/MacOS/Campus');
// On ExFAT the compiler can leave an AppleDouble sidecar beside the executable.
for(const p of ['._Contents','Contents/._Info.plist','Contents/._MacOS','Contents/._Resources','Contents/MacOS/._Campus','Contents/Resources/._campus.html','Contents/.__CodeSignature','Contents/_CodeSignature/._CodeResources']){
  const metadata=app+'/'+p;
  if(existsSync(metadata))unlinkSync(metadata);
}
run('codesign','--force','--sign','-','--timestamp=none',app);
run('codesign','--verify',app);
