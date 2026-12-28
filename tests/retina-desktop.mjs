// Reuse the Mac workload in the shipped file: build at a true 2x browser DPR.
// A fresh context keeps saves isolated. No network connection or RAF replacement.
import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const hd=process.argv.includes('--hd');
const target=resolve(process.env.GAME||'output/九龙湖来信.html');
const name=process.env.REPORT||'.tmp/retina-desktop/'+(hd?'hd':'standard')+'.json';
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
try{
 const p=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2,offline:true});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(target).href+'#qa');
 await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:75000});
 const info=await p.evaluate(hd=>{
   window.frameBudgetProfile=hd?'2-hd-60':'2-standard-60';
   const gl=qa.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
   return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',ratio:devicePixelRatio,
     hidden:document.hidden,activePack:!!qa.hd,astc:!!qa.hd?.astc};
 },hd);
 console.log(info);assert.equal(info.hidden,false);assert.equal(info.ratio,2);
 if(hd)assert(info.activePack);
 const file=resolve(dirname(fileURLToPath(import.meta.url)),'native-retina.mjs');
 await p.evaluate(readFileSync(file,'utf8'));
 await p.waitForFunction(()=>window.nativeResult,null,{timeout:125000});
 const r=await p.evaluate(()=>nativeResult);
 mkdirSync(dirname(name),{recursive:true});
 writeFileSync(name,JSON.stringify({...r,info,errors},null,2));
 if(r.failure)console.log('failure',r.failure,r.events);
 assert(!r.error,r.error);assert.equal(r.tests.length,8);assert.deepEqual(errors,[]);
 console.log('PASS',r.tests.map(t=>[t.name,t.fps.toFixed(1),t.res.join('x')]),r.stream||'standard');
}finally{await browser.close()}
