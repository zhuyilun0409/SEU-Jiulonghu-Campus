import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
const shots=process.env.SHOTS||'.tmp/phone-host';
mkdirSync(shots,{recursive:true});
const file=pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
const b=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--enable-gpu','--use-angle=metal']});
try{
 const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
   window.started=[];
   window.webkit={messageHandlers:{roomHost:{postMessage:async m=>{started.push(m);throw Error('本机测试完成')}}}};
 });
 await p.goto(file+'#title-qa');
 await p.click('#online');
 assert(!await p.isVisible('#phoneChoice'));
 await p.click('#localHost');assert(await p.isVisible('#phoneChoice'));
 assert(!await p.isChecked('#allowPhone'));
 await p.fill('#nickname','南风');
 await p.click('#roomGo');await p.waitForSelector('#roomProblem');
 await p.click('#phoneChoice');assert(await p.isChecked('#allowPhone'));
 await p.click('#protectRoom');await p.fill('#roomPassword','123a');await p.click('#roomGo');
 await p.waitForSelector('#roomProblem');
 assert.deepEqual(await p.evaluate(()=>started),['start','startPhone']);
 await p.click('#joinRoom');assert(!await p.isVisible('#phoneChoice'));
 await p.click('#hostRoom');await p.click('#localHost');
 if(!await p.isChecked('#allowPhone'))await p.click('#allowPhone');
 await p.click('#protectRoom');await p.fill('#nickname','南风');
 for(const [width,height] of [[1440,900],[1168,746],[920,600],[740,480]]){
   await p.setViewportSize({width,height});
   await p.locator('#roomGo').scrollIntoViewIfNeeded();
   const bounds=await p.locator('#roomGo').boundingBox();
   assert(bounds?.height>30&&bounds.y+bounds.height<=height);
   await p.screenshot({path:shots+'/host-'+width+'.jpg',quality:90});
   await p.locator('#allowPhone').scrollIntoViewIfNeeded();
   assert(await p.locator('#allowPhone').evaluate(el=>el.offsetWidth>12));
 }
 assert.deepEqual(errors,[]);await p.close();
 console.log('PASS opt-in only, local owner only, default stays off, four Mac window sizes');
}finally{await b.close()}
