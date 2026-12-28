import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile'),full=process.argv.includes('--full');
const folder='.tmp/putt-'+(mobile?'mobile':'desktop');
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
 await route('leisure:all');await route('putting');
 await p.waitForSelector('#puttDoor[open]');
};

import {entrance,drive} from './putting-controls.mjs';
const layout=async()=>{
 await pause(143);
 const issues=await p.evaluate(()=>{
   const door=puttDoor.open;
   const root=door?puttDoor:puttHud;
   const bad=[];
   if(root.scrollWidth>root.clientWidth+2)bad.push('overflow');
   for(const b of root.querySelectorAll('input,button,#pgCollected,#pgName,#pgMine,#pgTheir,#pgTip,#pgSummary,#pgRows')){
     if(!b.offsetWidth)continue;
     const r=b.getBoundingClientRect();
     if(r.x<-.35||r.right>innerWidth+.35||b.scrollWidth>b.clientWidth+2||b.scrollHeight>b.clientHeight+2||!door&&r.bottom>innerHeight+1)
      bad.push([b.id||b.outerHTML.slice(0,56),b.clientWidth,b.scrollWidth,r.right]);
   }
   if(door&&!pgWelcome.hidden&&pgClose.getBoundingClientRect().bottom>pgWelcome.getBoundingClientRect().top+.5)bad.push('header');
   return bad;
 });
 assert.deepEqual(issues,[]);
};
const stored=()=>p.evaluate(()=>JSON.parse(campusSave()).putting);
const live=()=>p.waitForFunction(()=>qa.putting.active&&!puttDoor.open&&!pgStrike.disabled);
const end=()=>p.waitForFunction(()=>qa.putting.game.over&&puttDoor.open&&!pgReport.hidden);
const cdp=mobile?await p.context().newCDPSession(p):null;
async function pull(cancel=false){
 const [x,y,x1,y1]=await p.evaluate(()=>{
   const x=innerWidth*.53,y=innerHeight*.495,w=qa.putting.scene;
   const [x1,y1]=w.screen(0,1),[x2,y2]=w.screen(0,0);
   const k=Math.max(84,Math.min(216,Math.min(innerWidth,innerHeight)*.28))*.68/Math.hypot(x1-x2,y1-y2);
   return [x,y,x+(x1-x2)*k,y+(y1-y2)*k];
 });
 const point=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y,id:41}]});
 if(mobile){
   await point('touchStart',x,y);await point('touchMove',x1,y1);
   if(cancel)await point('touchMove',x,y);
   await point('touchEnd');
 }else{
   await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x1,y1,{steps:6});
   if(cancel)await p.mouse.move(x,y);
   await p.mouse.up();
 }
}
try{
 const url=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
 await p.goto(url+'#qa',{waitUntil:'domcontentloaded',timeout:74000});await ready();
 const home=await p.evaluate(()=>[qa.state.hour,qa.foot.x,qa.foot.z,qa.state.handset.balance]);
 await open();await shot('door');await layout();
 await tap('[data-pg-type="2"]');await tap('[data-pg-course="12"]');await shot('choice');
 const sizes=mobile?[[320,568],[568,320],[844,390],[375,667],[390,844]]:[[1152,722],[1366,768],[1320,780]];
 for(const [width,height] of sizes){await p.setViewportSize({width,height});await layout()}
 await tap('#pgEnter');await live();await shot('bridge');await layout();
 for(const [width,height] of sizes){await p.setViewportSize({width,height});await layout();if(width===568)await shot('compact')}
 await tap('#pgView');await shot('over');await tap('#pgView');
 await tap('#pgPause');await shot('pause');const frozen=await p.evaluate(()=>qa.putting.game.time);
 await pause(360);assert.equal(await p.evaluate(()=>qa.putting.game.time),frozen);
 await tap('#pgOther');await live();await tap('#pgPause');await tap('#pgHome');
 await p.waitForFunction(()=>!qa.putting.active);
 await tap('#pause');await tap('#lawnMenu');await tap('#lfPutt');
 await tap('[data-pg-type="2"]');await tap('[data-pg-course="4"]');await tap('#pgEnter');await live();
 assert.equal((await stored()).played,0);
 await pull(true);await pause(128);
 assert.equal(await p.evaluate(()=>qa.putting.game.seats[0].shots),0);
 await pull();await p.waitForFunction(()=>qa.putting.game.seats[0].shots===1);
 await shot('rolling');await end();await shot('ace');assert.equal((await stored()).aces,1);
 await tap('#pgContinue');await live();await tap('#pgPause');await tap('#pgHome');
 assert.equal((await stored()).played,1);
 await open();await tap('[data-pg-type="1"]');await tap('#pgEnter');await live();
 if(!mobile){await key('a');await key('d');await key('w');await key('s');await key('r');await key('v');await key('v')}
 await drive(p,0,68,mobile);await p.waitForFunction(()=>qa.putting.game.index===1);
 await tap('#pgPause');await tap('#pgHome');
 const progress=await stored();assert.deepEqual(progress.pending.done.map(h=>h.shots),[1]);
 await p.reload({waitUntil:'domcontentloaded',timeout:69000});await ready();await open();await layout();await shot('resume');
 assert(await p.isVisible('#pgSaved'));await tap('#pgSaved');await live();
 assert.deepEqual(progress,await stored());assert.equal(await p.evaluate(()=>qa.putting.game.index),1);
 if(full){
   for(let j=1;j<3;j++){
     for(const [yaw,power] of entrance[j]){await live();await drive(p,yaw,power,mobile)}
     await p.waitForFunction(j=>qa.putting.game.report[0][j]?.made,j);
     await shot('done'+j);
     await p.waitForFunction(j=>qa.putting.game.index===j+1,j);
   }
   assert.deepEqual((await stored()).pending.done.map(r=>r.shots),[1,2,1]);
 }
 await tap('#pgPause');await tap('#pgHome');
 await p.waitForFunction(()=>!qa.putting.active&&!puttDoor.open&&document.querySelector('#hud'));
 const [x,z,balance]=await p.evaluate(()=>[qa.foot.x,qa.foot.z,qa.state.handset.balance]);
 assert(Math.hypot(home[1]-x,home[2]-z)<.0001,'return to the spawn point after reloading and settling');
 assert.equal(home[3],balance);
 assert.deepEqual(errors,[]);console.log('PASS',mobile,full,'UI, viewport, gestures, rematch, 9-hole resume, shared lawn, bag',await stored());
}catch(e){
 console.log('errors',errors);await shot('failed').catch(()=>{});throw e;
}finally{await browser.close();if(server.listening)server.close()}
