import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile'),full=process.argv.includes('--full');
const folder='.tmp/watch-'+(mobile?'mobile':'desktop');
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
 args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const viewport=mobile?{width:390,height:844}:{width:1320,height:780};
const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,offline:!mobile});
p.setDefaultTimeout(11600);
const errors=[],key=k=>p.keyboard.press(k),pause=m=>p.waitForTimeout(m);
p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
const shot=async id=>{await pause(160);await p.screenshot({path:folder+'/'+id+'.jpg',quality:95,scale:'css'})};
const tap=selector=>mobile?p.tap(selector):p.click(selector);
const route=id=>tap('#handset [data-do="'+id+'"]');
const ready=async()=>{
 if(mobile)await tap('#startGame');
 await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:84000});
};
const open=async()=>{
 if(mobile)await tap('#handsetToggle');else await key('n');
 await route('leisure:all');await route('nightwatch');
 await p.waitForSelector('#watchDoor[open]');
};

import {centers} from '../src/nightwatch/zones.js';
const coord=async (x,y)=>p.evaluate(([x,y])=>{
 const r=nwFilm.getBoundingClientRect();return [r.left+x*r.width/1280,r.top+y*r.height/800];
},[x,y]);
async function fire(x,y){
 const [a,b]=await coord(x,y);
 if(mobile)await p.touchscreen.tap(a,b);else await p.mouse.click(a,b);
}
const state=()=>p.evaluate(()=>qa.watch.game);
const stored=()=>p.evaluate(()=>JSON.parse(campusSave()).nightwatch);
const end=()=>p.waitForFunction(()=>qa.watch.game.over&&watchDoor.open&&!nwResult.hidden);
const live=()=>p.waitForFunction(()=>qa.watch.active&&!watchDoor.open&&!qa.watch.game.wait);
const layout=async()=>{
 await pause(158);
 const result=await p.evaluate(()=>{
   const root=watchDoor.open?watchDoor:watchHud;
   const bad=[];
   if(root.scrollWidth>root.clientWidth+2)bad.push('overflow');
   for(const el of root.querySelectorAll('button,#nwFrame,#nwLead,#nwRoom,#nwTop,#nwDetails,#nwFeedback')){
     if(!el.offsetWidth)continue;
     const r=el.getBoundingClientRect();
     if(r.left<-1||r.right>innerWidth+1||el.scrollWidth>el.clientWidth+3)bad.push([el.id||el.innerText.slice(0,5),r.left,r.right,el.scrollWidth,el.clientWidth]);
     if(root===watchHud&&(r.bottom>innerHeight+2||r.top<-2))bad.push(['y',el.id,r.top,r.bottom]);
     if(root===watchHud&&el.tagName==='BUTTON'&&!el.disabled){
       const v=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
       if(!el.contains(v))bad.push(['occluded',el.id,v?.id]);
     }
   }
   if(root===watchHud){
    const r=nwFrame.getBoundingClientRect();
    if(r.height<150||Math.abs(r.width/r.height-1.6)>.025)bad.push([r.width,r.height,'frame dimensions']);
   }
   return [innerWidth,innerHeight,bad];
 });
 assert(!result[2].length,JSON.stringify(result));
};
async function solve(){
 const g=await state(),i=g.stage,site=g.route[i],left=g.masks[i]&~g.found;
 if(left===0)await tap('#nwClean');
 else await fire(...centers[site][Math.log2(left&-left)]);
 await p.waitForFunction(([stage,found])=>{
  const g=qa.watch.game;
  return g.over||g.wait||g.stage!==stage||g.found!==found;
 },[i,g.found],{timeout:1850});
}
async function complete(){
 for(let j=0;j<13;j++){
   const g=await state();
   if(g.over)break;
   if(g.wait){
     await p.waitForFunction(()=>!qa.watch.game.wait||qa.watch.game.over,null,{timeout:5000});
     if((await state()).over)break;
   }
   await solve();
 }
 await end();
}
const cdp=mobile?await p.context().newCDPSession(p):null;
const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y,id:27}]});
const press=async()=>{
 if(mobile){
   const r=await p.locator('#nwCompare').boundingBox();
   await touch('touchStart',r.x+r.width/2,r.y+r.height/2);
 }else await p.keyboard.down('Space');
 await p.waitForFunction(()=>!nwThen.hidden);await shot('compare');
 if(mobile)await touch('touchEnd');else await p.keyboard.up('Space');
 await p.waitForFunction(()=>nwThen.hidden);
};
try{
 const url=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
 await p.goto(url+'#qa',{waitUntil:'domcontentloaded',timeout:74000});await ready();
 const home=await p.evaluate(()=>[qa.foot.x,qa.foot.z,qa.state.handset.balance]);
 await open();await shot('welcome');await layout();
 await tap('[data-mode="3"]');await shot('files');await layout();
 await tap('#nwFiles button:nth-child(3)');await tap('#nwStart');await live();
 const sizes=mobile?[[320,568],[568,320],[844,390],[375,667],[430,932],[390,844]]:[[1152,722],[1366,768],[1320,780]];
 for(const [width,height] of sizes){
   await p.setViewportSize({width,height});await layout();
   if(width===568||width===375||width===320)await shot('view-'+width);
 }
 await shot('archive');await press();await tap('#nwZoom');await pause(215);
 const [x,y]=await coord(640,400);
 if(mobile){
   await touch('touchStart',x,y);await touch('touchMove',x+64,y-38);await touch('touchEnd');
 }else{
   await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+64,y-38,{steps:5});await p.mouse.up();
 }
 await shot('lens');
 assert(await p.evaluate(()=>nwFilm.style.transform.includes('scale(2.25)')&&nwFilm.style.transform===nwTop.style.transform));
 assert.equal((await state()).errors,0);
 await tap('#nwZoom');await tap('#nwHint');await shot('hint');
 assert.equal((await state()).tips,1);
 assert.equal(await p.evaluate(()=>qa.watch.draws),2);
 await solve();await end();assert.deepEqual((await stored()).seen.length,1);
 const before=(await state()).masks[0];await tap('#nwResume');await live();
 assert.notEqual((await state()).masks[0],before);await solve();await end();
 assert.equal((await stored()).seen.length,2);
 await tap('#nwMore');await tap('[data-mode="2"]');await tap('#nwStart');await live();await shot('daily');
 const daily=await state();
 await fire(113,92);assert.equal((await state()).errors,1);await pause(612);
 await tap('#nwPause');await shot('pause');
 const left=(await state()).time;await pause(322);assert.equal((await state()).time,left);
 await tap('#nwResume');await live();
 if(mobile)await p.setViewportSize({width:844,height:390});
 await complete();await shot('result');await layout();
 const last=await state();assert.equal(last.pass,8);assert.equal(last.reports.length,11);
 assert.equal(last.errors,1);assert.equal((await stored()).score,last.points);
 assert.equal(await p.evaluate(()=>qa.watch.draws),16);
 const seen=(await stored()).seen.slice();
 await tap('#nwResume');await live();assert.deepEqual((await state()).masks,daily.masks);
 await tap('#nwPause');await tap('#nwQuit');
 await p.waitForFunction(()=>!qa.watch.active&&!watchDoor.open);
 if(mobile)await p.setViewportSize(viewport);
 await tap('#pause');await tap('#watchMenu');await tap('[data-mode="0"]');await tap('#nwStart');await live();
 assert.equal((await state()).time,-1);
 if(full)await complete();else await tap('#nwPause');
 await tap('#nwQuit');await p.waitForFunction(()=>!qa.watch.active&&!watchDoor.open);
 await p.reload({waitUntil:'domcontentloaded'});await ready();
 const book=await p.evaluate(()=>qa.state.nightwatch);assert(seen.every(n=>book.seen.includes(n)));assert.equal(book.score,last.points);
 assert.equal(book.runs,1);await open();await tap('[data-mode="3"]');await shot('saved');await tap('#nwClose');
 const current=await p.evaluate(()=>[qa.foot.x,qa.foot.z,qa.state.handset.balance]);
 assert.equal(home[2],current[2]);assert(Math.hypot(home[0]-current[0],home[1]-current[1])<.0001);
 assert.deepEqual(errors,[]);console.log('PASS nightwatch',mobile,full,book);
}catch(e){
 console.log('errors',errors,await state().catch(()=>''));await shot('failed').catch(()=>{});throw e;
}finally{await browser.close();if(server.listening)server.close()}
