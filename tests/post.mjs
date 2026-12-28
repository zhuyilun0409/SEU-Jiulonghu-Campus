import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile'),full=process.argv.includes('--full');
const folder='.tmp/post-'+(mobile?'mobile':'desktop');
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
import {pilot} from './post-pilot.mjs';
const play=async()=>{
 if(mobile)await tap('#handsetToggle');else await key('n');
 await route('leisure:all');await route('mailRide');await p.waitForSelector('#postDesk[open]');
};
const live=()=>p.waitForFunction(()=>qa.post.ready&&!postDesk.open);
const run=async()=>{await tap('#pmGo');await live()};
const match=()=>p.evaluate(()=>qa.post.game);
const saved=()=>p.evaluate(()=>JSON.parse(campusSave()).post);
const layout=async()=>{
 const errs=await p.evaluate(()=>{
   const result=[];
   const popup=postDesk.open;
   const root=popup?postDesk:postHud;
   if(!popup&&getComputedStyle(hud).display!=='none')result.push('world controls showing');
   if(root.scrollWidth>root.clientWidth+1)result.push('horizontal clipping');
   for(const b of root.querySelectorAll('button')){
     if(!b.getClientRects().length)continue;
     const q=b.getBoundingClientRect();
     if(q.x<-.5||q.right>innerWidth+.5||q.width<30||q.height<28)result.push([b.id,q.toJSON()]);
     if(popup&&root.scrollHeight>root.clientHeight+1)continue;
     if(q.y<-.5||q.bottom>innerHeight+.5||!b.contains(document.elementFromPoint(q.x+q.width*.5,q.y+q.height*.5)))result.push([b.id,'not reachable']);
   }
   if(!popup){
    const a=pmPrompt.getBoundingClientRect(),b=pmWind.getBoundingClientRect();
    if(a.bottom>b.top+1&&a.top<b.bottom&&a.right>b.left&&a.left<b.right)result.push('obscured');
   }
   return result;
 });
 assert.deepEqual(errs,[],JSON.stringify([p.viewportSize(),errs]));
};
const sizes=mobile?[[320,568],[568,320],[667,375],[844,390],[390,844]]:[[1024,600],[1320,780]];
const rotate=async()=>{
 for(const [w,h] of sizes){
   await p.setViewportSize({width:w,height:h});await pause(122);
   await layout();await shot('shape-'+w+'-'+await p.evaluate(()=>qa.post.phase));
 }
};
const path=()=>p.evaluate(()=>[qa.foot.x,qa.foot.y,qa.foot.z,qa.state.hour,qa.state.bike,qa.scene.children.filter(n=>n.name==='湖畔邮差').length]);
// The world controller resumes immediately after the modal is dismissed.
// Check a centimetre envelope for physics jitter, with the campus clock
// frozen in this test so real elapsed time cannot hide a changed hour.
async function restored(initial){
 const v=await path();
 assert(Math.hypot(...v.slice(0,3).map((x,i)=>x-initial[i]))<.01);
 assert.deepEqual(v.slice(3),initial.slice(3));
}
const waitFor=dt=>p.waitForFunction(dt=>{
 const g=qa.post.game,s=g.seats[0],e=g.mail[s.index];
 return e.time-g.t<=dt;
},dt);
const keyFor=e=>e.side===1?'a':'d';
const btn=e=>e.side===1?'#pmLeft':'#pmRight';
const normal=async()=>{
 const g=await match(),i=g.seats[0].index,e=g.mail[i];
 await waitFor(mobile?5:3);
 if(mobile)await tap(btn(e));else await key(keyFor(e));
 await p.waitForFunction(i=>qa.post.game.seats[0].index>i,i);
 const s=(await match()).seats[0];assert(s.results[i].hit,JSON.stringify([e,s.results[i]]));
};
try{
 const loc=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
 await p.goto(loc+'#qa',{waitUntil:'domcontentloaded',timeout:76000});await ready();await pause(400);
 await p.evaluate(()=>{qa.state.cycle=false});
 await play();await rotate();
 await tap('[data-pm-mode="2"]');assert.equal(await p.locator('#pmLegs button:disabled').count(),4);
 await tap('[data-pm-mode="1"]');await tap('[data-pm-leg="0"]');await shot('setup');
 const initial=await path();await run();await layout();
 await normal();await shot('send');await normal();await normal();
 const seal=(await match()).mail[3];assert(seal.seal);
 const client=mobile?await p.context().newCDPSession(p):null;
 const hold=async()=>{
   if(!client){await p.keyboard.down(keyFor(seal));return}
   const q=await p.locator(btn(seal)).boundingBox();
   await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:q.x+q.width/2,y:q.y+q.height/2,id:9}]});
 };
 const release=async()=>{
   if(client)await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await p.keyboard.up(keyFor(seal));
 };
 await waitFor(87);await hold();assert.equal((await match()).seats[0].grip,seal.side);
 await key('p');await release();await p.waitForSelector('#postDesk[open]');const halted=await match();await pause(500);
 assert.equal(halted.seats[0].grip,0);assert.equal((await match()).t,halted.t);
 await shot('held');await run();await hold();await pause(265);await shot('seal');
 await waitFor(4);await release();await pause(205);
 assert.equal((await match()).seats[0].hits,4);await shot('stamp');
 await rotate();await tap('#pmPause');await tap('#pmCampus');await pause(150);
 await restored(initial);assert.equal((await saved()).played,0);
 await play();await tap('[data-pm-leg="1"]');await run();
 await pilot(p);await p.waitForFunction(()=>qa.post.phase==='end',null,{timeout:105000});
 await layout();await shot('result');
 const end=await match();assert(end.seats[0].hits>=21,JSON.stringify(end.seats[0].results.map(e=>e.why)));assert.equal((await saved()).played,1);
 await run();assert.equal((await match()).seats[0].score,0);await tap('#pmPause');await tap('#pmCampus');
 await pause(290);await restored(initial);
 assert.equal(await p.evaluate(()=>qa.renderer.getContext().getError()),0);
 await p.reload({waitUntil:'domcontentloaded'});await ready();assert.equal((await saved()).played,1);
 await play();assert.match(await p.innerText('#pmMark'),/邮戳 [123]/);
 await tap('#pmClose');
 assert.deepEqual(errors,[]);
 console.log('PASS',mobile?'touch':'desktop',end.seats[0].hits,end.seats[0].score,'throws, hold and release, pause, layout, complete, rematch and reload');
}catch(e){await shot('error');console.log(errors);throw e}
finally{await p.close();await browser.close();if(server.listening)server.close()}
