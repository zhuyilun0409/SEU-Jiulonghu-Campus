import {mkdirSync,copyFileSync,existsSync,unlinkSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
// Repackage an already tested offline file without regenerating its assets.
if(!process.argv.includes('--from-web'))await import('../../tools/build.mjs?hd');

const app='output/九龙湖来信高清版/九龙湖来信高清版.app',d=app+'/Contents';
const run=(tool,...args)=>execFileSync(tool,args,{stdio:'inherit',env:{...process.env,TMPDIR:resolve('.tmp'),COPYFILE_DISABLE:'1'}});
mkdirSync('.tmp',{recursive:true});
for(const part of ['MacOS','Resources']) mkdirSync(d+'/'+part,{recursive:true});
copyFileSync('hd/tools/Info.plist',d+'/Info.plist');
copyFileSync('hd/lib/JLH.icns',d+'/Resources/JLH.icns');
copyFileSync('hd/tests/native.js',d+'/Resources/diagnostics.js');
run('clang','-fobjc-arc','-mmacosx-version-min=14','-O2','-framework','Cocoa','-framework','WebKit','hd/tools/Campus.m','-o',d+'/MacOS/Campus');
// On ExFAT the compiler can leave an AppleDouble sidecar beside the executable.
for(const p of ['._Contents','Contents/._Info.plist','Contents/._MacOS','Contents/._Resources','Contents/MacOS/._Campus','Contents/Resources/._diagnostics.js','Contents/Resources/._JLH.icns','Contents/.__CodeSignature','Contents/_CodeSignature/._CodeResources']){
  const metadata=app+'/'+p;
  if(existsSync(metadata))unlinkSync(metadata);
}
run('codesign','--force','--sign','-','--timestamp=none',app);
run('codesign','--verify','--strict',app);
