import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';
import {flipAt,sweetAt} from '../src/canteen/shift.js';

const mobile=process.argv.includes('--mobile'),full=process.argv.includes('--full');
const folder='.tmp/canteen-'+(mobile?'mobile':'desktop');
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
 await route('leisure:all');await route('canteenRush');
 await p.waitForSelector('#kitchenDoor[open]');
};

const layout=async()=>{
 const problems=await p.evaluate(()=>{
   const issues=[],door=kitchenDoor.open;
   if(door&&kitchenDoor.scrollWidth>kitchenDoor.clientWidth+1)issues.push('overflow');
   const root=door?kitchenDoor:kitchenHud;
   for(const n of root.querySelectorAll('button,#ktPartner,#ktCue')){
     if(!n.offsetWidth)continue;
     const r=n.getBoundingClientRect();
     if(r.left<-.5||r.right>innerWidth+.5||!door&&(r.top<-.5||r.bottom>innerHeight+.5))issues.push([n.className,n.id,n.textContent,'off screen',r]);
     if(n.scrollWidth>n.clientWidth+2)issues.push([n.className,n.id,n.textContent,'too wide',n.scrollWidth,n.clientWidth]);
   }
   if(!door){
     const [a,b]=Array.from(root.querySelectorAll('.kt-meter'),n=>n.getBoundingClientRect());
     if(a.right>b.left&&a.bottom>b.top&&b.right>a.left)issues.push(['overlap',a,b]);
   }
   return issues;
 });
 assert.deepEqual(problems,[]);
};
const stored=()=>p.evaluate(()=>JSON.parse(campusSave()).kitchen);
const timestamp=()=>p.evaluate(()=>qa.kitchen.game.tick);
const playing=()=>p.waitForFunction(()=>qa.kitchen.active&&!kitchenDoor.open&&qa.kitchen.game.pans[0].phase==='prep');
const control=async (k,selector)=>mobile?tap(selector):key(k);
const pan=(i=0)=>control('Space','.kt-pot[data-pan="'+i+'"]');
const add=k=>control(String(k+1),'[data-food="'+k+'"]');
// Measure the touch target before the timing window. Re-running actionability
// checks on a moving stove after the gold band starts can cost several frames.
async function serveGold(i){
 const target=p.locator('.kt-pot[data-pan="'+i+'"]');
 const act=async (threshold,serving)=>{
   let point;
   if(mobile){
     await target.waitFor({state:'visible'});
     const box=await target.boundingBox();
     assert(box&&box.width>0&&box.height>0);
     point=[box.x+box.width/2,box.y+box.height/2];
   }
   await p.waitForFunction(([i,start])=>{
     const w=qa.kitchen.game.pans[i];
     return w.phase==='cook'&&w.heat>=start;
   },[i,threshold]);
   if(mobile)await p.touchscreen.tap(...point);
   else await key('Space');
   const state=await p.evaluate(i=>{
     const {energy,flip,perfect,served,pans}=qa.kitchen.game,w=pans[i];
     return {pan:i,heat:w.heat,phase:w.phase,flipped:w.flipped,perfect,served,flip,energy,ready:!ktRush.disabled};
   },i);
   const dishes=i+Number(serving);
   assert.deepEqual([state.flip,state.served,state.perfect,state.energy,state.ready],
    [i+1,dishes,dishes,2*dishes,dishes===2],JSON.stringify(state));
   if(serving)console.log('Gold serving',state.pan+1,state.heat.toFixed(3),'energy',state.energy);
 };
 await act(flipAt,false);
 await act(sweetAt,true);
}
const check=()=>p.evaluate(()=>[qa.state.handset.balance,qa.state.term?.meal,qa.foot.x,qa.foot.z]);
try{
 const url=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
 await p.goto(url+'#qa',{waitUntil:'domcontentloaded',timeout:74000});await ready();
 const home=await check();
 await open();await shot('door');await layout();
 await tap('[data-shift="book"]');await shot('book');await layout();
 assert.equal(await p.locator('#ktDishes>div[data-sea="true"]').count(),3);
 await tap('#ktLake');await p.waitForSelector('#fishClub[open]');
 await tap('#afClose');await open();
 await tap('[data-shift="study"]');await tap('#ktStart');await playing();await shot('study');
 assert(await p.evaluate(()=>qa.kitchen.game.study&&ktRush.hidden));
 await add(3);assert.equal(await timestamp(),0);
 await add(0);await add(0);await add(1);
 await p.waitForFunction(()=>qa.kitchen.game.pans[0].heat>.36);
 await pan();await shot('toss');
 assert.equal(await p.evaluate(()=>qa.kitchen.game.flip),1);
 await control('p','#ktPause');
 const now=await timestamp();await pause(320);assert.equal(await timestamp(),now);
 await tap('#ktReturn');
 await p.waitForFunction(()=>qa.kitchen.game.tick>=387);
 await layout();await shot('safe');
 assert.equal(await p.evaluate(()=>qa.kitchen.game.burnt),0);
 await pan();await shot('plate');assert.equal(await p.evaluate(()=>qa.kitchen.game.served),1);
 await tap('#ktPause');await tap('#ktAgain');
 await tap('[data-shift="rush"]');await tap('[data-kitchen-tool="2"]');
 await tap('#ktStart');await playing();
 assert(await p.evaluate(()=>!qa.kitchen.game.study&&qa.kitchen.game.tool===2&&qa.state.kitchen.shifts===0));
 await add(0);await add(1);
 await serveGold(0);await shot('points');
 assert.equal(await p.evaluate(()=>qa.kitchen.game.perfect),1);
 await p.waitForFunction(()=>qa.kitchen.game.pans[1].phase==='prep');
 await control('d','.kt-pot[data-pan="1"]');await add(4);await add(2);
 await serveGold(1);
 await control('f','#ktRush');await shot('rush');
 assert(await p.evaluate(()=>qa.kitchen.game.rush>0));
 await tap('#ktPause');await shot('pause');await layout();
 await tap('#ktReturn');
 if(mobile){
   for(const [width,height] of [[320,568],[568,320],[414,896],[844,390],[740,960],[390,844]]){
     await p.setViewportSize({width,height});await pause(270);
     await shot(width);await layout();
   }
 }
 if(full){
   await p.evaluate(()=>{
     function frame(){
       const g=qa.kitchen.game;if(!g||g.over)return;
       for(let i=0;i<2;i++){
         const pan=document.querySelector('.kt-pot[data-pan="'+i+'"]'),w=g.pans[i];
         if(w.phase==='prep'){
           if(qa.kitchen.focus!==i)pan.click();
           document.querySelector('.kt-ing[data-want=true]')?.click();
         }else if(w.phase==='cook'&&(w.heat>.764||!w.flipped&&w.heat>.33))pan.click();
       }
       if(g.energy===4&&g.rush===0)ktRush.click();
       requestAnimationFrame(frame);
     }
     frame();
   });
   await p.waitForFunction(()=>kitchenDoor.open&&qa.kitchen.game?.over,null,{timeout:139000});
   await shot('end');await layout();
   const high=await stored();console.log('solo',high);
   assert.equal(high.shifts,1);assert(high.best>1700&&high.bestServed>13&&high.perfect>8);
   await tap('#ktReturn');await playing();
   assert.equal(await p.evaluate(()=>qa.kitchen.game.score),0);
 }
 await tap('#ktPause');await tap('#ktQuit');
 const back=await check();
 assert.deepEqual(back.slice(0,2),home.slice(0,2));
 assert(Math.hypot(back[2]-home[2],back[3]-home[3])<.01,'moved while cooking');
 const snap=await stored();assert.equal(snap.shifts,full?1:0);
 await p.reload({waitUntil:'domcontentloaded',timeout:75000});await ready();
 await open();await tap('[data-shift="book"]');await shot('ledger');assert.deepEqual(await stored(),snap);
 assert.equal(await p.locator('#ktDishes>div[data-done="true"]').count(),Object.keys(snap.dishes).length);
 await tap('#ktClose');
 await p.evaluate(()=>{qa.enterRoom('canteen',null,[0,-9.13,0])});
 await p.waitForFunction(()=>qa.state.interior?.id==='canteen'&&!qa.hall.busy&&qa.hall.action(qa.foot)==='daily'&&!academyUse.hidden);
 await control('e','#academyUse');
 await p.getByRole('button',{name:'来窗口帮厨'}).click();await p.waitForSelector('#kitchenDoor[open]');
 await tap('[data-shift="study"]');await tap('#ktStart');await playing();await add(0);
 await tap('#ktPause');await tap('#ktQuit');
 assert.equal(await p.evaluate(()=>qa.state.interior.id),'canteen');
 assert.deepEqual((await check()).slice(0,2),home.slice(0,2));
 await shot('window');
 await control('e','#academyUse');
 await p.getByRole('button',{name:'番茄炒蛋',exact:true}).click();
 assert.equal(await p.evaluate(()=>qa.state.term.meal),'番茄炒蛋');
 assert((await check())[0]<home[0]);
 assert.deepEqual(errors,[]);console.log('PASS',mobile,full,'practice, timing, food, start, both woks, rematch, reload, position and wallet');
}catch(e){
 console.log('errors',errors);await shot('failed').catch(()=>{});throw e;
}finally{await browser.close();if(server.listening)server.close()}
