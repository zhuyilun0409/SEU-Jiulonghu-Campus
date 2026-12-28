import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile'),full=process.argv.includes('--full');
const folder='.tmp/lamp-'+(mobile?'mobile':'desktop');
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
 await route('leisure:all');await route('lantern');
 await p.waitForSelector('#lanternDoor[open]');
};

import {pilot} from './lantern-play.mjs';
const current=()=>p.evaluate(()=>qa.lantern.game);
const stored=()=>p.evaluate(()=>JSON.parse(campusSave()).lantern);
const live=()=>p.waitForFunction(()=>qa.lantern.ready&&!lanternDoor.open);
const clickStart=async()=>{await tap('#llGo');await live()};
const result=()=>p.waitForFunction(()=>qa.lantern?.phase==='end',null,{timeout:91000});
const layout=()=>p.evaluate(()=>{
 const b=llGo.getBoundingClientRect(),d=lanternDoor.getBoundingClientRect();
 return [b.top>=0,b.bottom<=d.bottom+1,lanternDoor.scrollWidth<=lanternDoor.clientWidth+1];
});
const inspect=()=>p.evaluate(()=>{
 const r=qa.renderer;
 return [r.info.memory.geometries,r.info.memory.textures,r.info.render.calls,qa.actor.root.parent===qa.scene,r.getContext().getError()];
});
try{
 const loc=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
 await p.goto(loc+'#qa',{waitUntil:'domcontentloaded',timeout:76000});await ready();
 await pause(550);
 // Rotating the campus by itself makes more geometry and textures resident
 // in the landscape frustum. Warm both orientations before comparison.
 if(mobile){await p.setViewportSize({width:844,height:390});await pause(640);await p.setViewportSize(viewport);await pause(480)}
 const start=await inspect();await open();
 await tap('[data-ll-role="1"]');await shot('menu');
 assert.deepEqual(await layout(),[true,true,true]);
 await tap('[data-ll-role="0"]');await clickStart();await shot('play');
 const [,,,,gl]=await inspect();assert.equal(gl,0);
 if(mobile){
   const cdp=await p.context().newCDPSession(p);
   const point=(x,y,id)=>({x,y,id,radiusX:3,radiusY:3});
   const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
   const b=await p.locator('#llStep').boundingBox(),dash=point(b.x+b.width*.5,b.y+b.height*.5,2);
   await send('touchStart',[point(87,766,1)]);
   await send('touchMove',[point(159,766,1)]);
   await pause(200);await send('touchStart',[point(159,766,1),dash]);
   await pause(179);await send('touchEnd',[]);
 }else{
   await p.keyboard.down('d');await pause(266);await key('Space');await pause(222);await p.keyboard.up('d');
 }
 const now=(await current()).seats[0];assert(now.x>3400&&now.cd>0);
 await tap('#llPause');await shot('rest');
 const stopped=(await current()).t;await pause(365);assert.equal((await current()).t,stopped);
 await tap('#llGo');await live();await pilot(p,false);
 await p.waitForFunction(()=>!llStudy.hidden||qa.lantern.game.over,null,{timeout:71000});
 const choice=await current();assert.equal(choice.phase,'study');await shot('study');
 if(mobile){await p.setViewportSize({width:844,height:390});await shot('landscape')}
 const still=await p.evaluate(async()=>{
   const r=qa.renderer,reset=r.info.reset;let n=0;
   r.info.reset=function(){n++;return reset.apply(this,arguments)};
   await new Promise(r=>setTimeout(r,620));r.info.reset=reset;return n;
 });
 assert.equal(still,0,'unnecessary redraw on solo study');assert.equal((await current()).t,choice.t);
 await key('Escape');await p.waitForSelector('#lanternDoor[open]');await tap('#llGo');
 assert.deepEqual((await current()).seats[0].offers,choice.seats[0].offers);
 await p.evaluate(()=>window.autoPick=true);
 await p.waitForFunction(()=>qa.lantern.game.phase==='boss'||qa.lantern.game.over,null,{timeout:81000});
 await pause(2320);await shot('boss');await result();await shot('result');
 const done=await current(),history=await stored();
 console.log('clear',done.reason,done.t,done.score,done.seats[0].sent,await p.evaluate(()=>qa.lantern.world.peaks));
 assert.equal(done.reason,'clear');assert.equal(history.won[0],1);assert.equal(history.played,1);
 assert.deepEqual(await layout(),[true,true,true]);
 await clickStart();assert.equal((await current()).wave,0);
 await tap('#llPause');await tap('#llReturn');await pause(620);
 const finish=await inspect();
 console.log('memory',start,finish);assert(finish[3]&&!finish[4]);
 assert(finish[0]<=start[0]+2&&finish[1]<=start[1]+1);
 assert.equal((await stored()).played,1);
 if(mobile)await p.setViewportSize(viewport);
 await open();await tap('[data-ll-mode="3"]');await clickStart();
 const same=await current();assert.equal(same.mode,3);
 await p.evaluate(()=>dispatchEvent(new Event('blur')));
 await p.waitForSelector('#lanternDoor[open]');await tap('#llMenu');await clickStart();assert.equal((await current()).seed,same.seed);
 await tap('#llPause');await tap('#llReturn');
 await p.reload({waitUntil:'domcontentloaded'});await ready();assert.equal((await stored()).won[0],1);
 assert.deepEqual(errors,[]);console.log('PASS N activity, dash, paused study, screen rotation, boss, again, same day, reload',mobile);
}catch(e){await shot('fail');console.log('failed',(await current().catch(()=>null))?.phase,errors);throw e}
finally{await browser.close();if(server.listening)server.close()}
