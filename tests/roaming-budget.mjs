import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
import {server,testSite} from '../web/tests/server.mjs';
const standard=process.argv.includes('--standard');
const mobile=standard||process.argv.includes('--mobile');
const dir='.tmp/saver-'+(mobile?'phone':'mac');mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--enable-gpu','--use-angle=metal']});
const p=await browser.newPage({offline:!mobile,isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:390,height:844}:{width:1440,height:900},deviceScaleFactor:2});
p.setDefaultTimeout(12500);
const errors=[];p.on('pageerror',e=>errors.push(e.message));
const tap=k=>mobile?p.tap(k):p.click(k);
const snap=async name=>{await p.waitForTimeout(223);await p.screenshot({path:dir+'/'+name+'.jpg',quality:94,scale:'css'})};
const option=(k,v)=>tap('[data-option="'+k+'"][data-value="'+v+'"]');
const toggle=k=>tap('[data-option="'+k+'"]');
async function open(){
 if(await p.isVisible('#quickKeys'))await tap('#quickKeys');
 else{await tap('#pause');await tap('#keyOverview')}
 await tap('#displayTab');
}
async function close(){
 await p.keyboard.press('Escape');
 if(await p.isVisible('#panel[open]'))await p.keyboard.press('Escape');
 await p.waitForTimeout(376);
}
async function ready(){
 if(mobile)await tap('#startGame');
 await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:75000});
 await p.waitForTimeout(355);
}
const sample=()=>p.evaluate(()=>[game.width,game.height,qa.state.frameLimit,qa.state.renderCap,qa.state.walkSaver,qa.renderer.getContext().getError()]);
try{
 await p.goto((mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href)+(standard?'?mode=full':'')+'#qa',{timeout:74000,waitUntil:'domcontentloaded'});await ready();
 const start=await sample();
 await open();await option('quality',2);await option('frameLimit',60);await toggle('walkSaver');await toggle('adaptiveScale');await toggle('stats');
 await snap('settings');await close();const full=await sample();console.log('full',full);
 await open();await option('renderCap',1080);await close();
 const middle=await sample();console.log('middle',middle);
 assert(middle[0]*middle[1]<=1920*1080&&middle[0]<=full[0]);
 await open();await option('renderCap',720);await snap('720');await close();
 const limit=await sample();console.log('cap',limit);
 assert(limit[0]*limit[1]<=1280*720&&limit[0]<=middle[0]);assert(limit[4]);
 if(!mobile)assert(limit[0]<middle[0]&&middle[0]<full[0]);
 await p.waitForFunction(()=>fps.textContent.includes('漫游限帧'));
 await snap('campus');
 await p.evaluate(()=>{
   const r=qa.renderer,old=r.setDrawingBufferSize;
   window.resizes=[];
   r.setDrawingBufferSize=function(...args){old.apply(this,args);resizes.push([game.width,game.height])};
   document.getElementById('shoot').click();
 });
 await p.waitForTimeout(376);
 const writes=await p.evaluate(()=>resizes);
 if(full[0]>limit[0]){
   assert.deepEqual(writes[0],full.slice(0,2));assert.deepEqual(writes.at(-1),limit.slice(0,2));
 }
 if(!mobile){
   await p.waitForTimeout(270);
   await p.evaluate(()=>{
     const r=qa.renderer,reset=r.info.reset;
     window.times=[];
     r.info.reset=function(){times.push(performance.now());return reset.apply(this,arguments)};
   });
   async function clock(){
     await p.evaluate(()=>times.length=0);await p.waitForTimeout(2040);
     return p.evaluate(()=>Math.round((times.length-1)*10000/(times.at(-1)-times[0]))/10);
   }
   await p.keyboard.down('ArrowRight');const world=await clock();await p.keyboard.up('ArrowRight');
   await tap('#pause');await tap('#puttMenu');await tap('#pgEnter');await p.waitForTimeout(539);
   await p.keyboard.down('d');const playing=await clock();await p.keyboard.up('d');await snap('putting');
   console.log('limits',world,playing);
   assert(world>23&&world<32&&playing>39&&playing<64);
   await tap('#pgPause');await tap('#pgHome');
   await p.waitForTimeout(5996);
   const idle=await clock();console.log('idle',idle);assert(idle>12&&idle<17);
 }
 await p.reload({waitUntil:'domcontentloaded'});await ready();
 // A fresh lightweight WebView starts in safe mode even after an earlier
 // session raised the frame rate. Its independent cap and saver persist.
 if(mobile&&!standard){
   assert.deepEqual(await sample(),[start[0],start[1],30,720,true,0]);
   assert.equal(await p.evaluate(()=>qa.state.quality),0);
 }else assert.deepEqual(await sample(),limit);
 await open();
 if(mobile&&!standard)assert.match(await p.textContent('#saveHint'),/省内存/);
 await tap('#defaultSettings');await close();
 const reset=await sample();assert.equal(reset[3],0);assert.equal(reset[4],false);
 assert.deepEqual(errors,[]);
 console.log('PASS independent pixel budget, camera, persistence, reset',mobile);
}catch(e){await snap('fail');console.log(errors);throw e}
finally{await browser.close();if(server.listening)server.close()}
