import './chrome-shutdown.mjs';
import {localGames} from '../src/together.js';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile');
const folder='.tmp/together-'+(mobile?'mobile':'desktop');
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
 args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const viewport=mobile?{width:412,height:892}:{width:1320,height:780};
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


const cd=mobile?await p.context().newCDPSession(p):null;
const down=key=>p.keyboard.down(key),up=key=>p.keyboard.up(key);
async function open(id,find=false,solo=false){
 if(mobile){await tap('#pause');await tap('#openGallery')}else await key('Shift+o');
 await p.waitForSelector('#activityBook[open]');
 if(!solo){
   if(find)await p.fill('#gbQuery','同屏');
   else await tap('#gbTabs [data-filter="同屏"]');
   assert.equal(await p.locator('#gbList button').count(),Object.keys(localGames).length);
 }
 await tap('#gbList [data-game="'+id+'"]');
 if(!solo){
   await shot(id+'-gallery');
   assert.match(await p.locator('#gbLaunch').textContent(),/双人/);
 }
 await tap('#gbLaunch');await pause(100);
}
async function to(type,points){
 await cd.send('Input.dispatchTouchEvent',{type,touchPoints:points});
}
async function hit(...sels){
 const q=[];
 for(const s of sels){
   const b=await p.locator(s).boundingBox();assert(b,s);
   q.push({x:b.x+b.width/2,y:b.y+b.height/2,id:1+q.length});
 }
 return to('touchStart',q);
}
async function layout(id){
 const errors=await p.evaluate(()=>{
   let fails=[];
   for(const b of document.querySelectorAll('#postHud button,#kitchenHud button,#lanternHud button,#lanternDoor,#kitchenDoor,#postDesk')){
     const box=b.getBoundingClientRect();if(!box.width||b.closest('#llStudy'))continue;
     if(box.left<-.5||box.right>innerWidth+.5||box.top<-.5||box.bottom>innerHeight+.5)
       fails.push([b.id||b.className,Math.round(box.x),Math.round(box.y),Math.round(box.width),Math.round(box.height)]);
   }
   for(const k of [lanternDoor,kitchenDoor,postDesk,activityBook,gbBody,gbFocus]){
     if(k.clientWidth&&k.scrollWidth>k.clientWidth+1)fails.push(k.id+' clips '+(k.scrollWidth-k.clientWidth));
   }
   return fails;
 });
 if(errors.length)console.log('layout',id,errors);
 return errors;
}
const all=[];
const check=async id=>{await shot(id);all.push(...await layout(id))};
const flip=async wide=>{if(mobile){await p.setViewportSize(wide?{width:892,height:412}:viewport);await pause(240)}};
const snapshot=()=>p.evaluate(()=>[qa.state.post,qa.state.kitchen,qa.state.lantern]);
const score=()=>p.evaluate(()=>qa.state.together);
try{
 const loc=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
 await p.goto(loc+'#qa',{waitUntil:'domcontentloaded',timeout:76000});await ready();await pause(300);
 const single=await snapshot();
 await open('mailRide',true);await tap('[data-pm-mode="1"]');await tap('[data-pm-leg="1"]');
 await check('post-menu');await tap('#pmGo');await p.waitForFunction(()=>qa.post.ready);
 await check('post');assert.equal(await p.evaluate(()=>qa.post.game.localPair),true);
 // Hold one signed delivery simultaneously with two different inputs.
 const mark=await p.evaluate(()=>{
   const f=qa.post,g=f.game;
   const n=g.mail.findIndex(e=>e.seal);
   window.showRide=f.frame;f.frame=()=>{};
   const a=g.mail[n];
   for(const seat of g.seats){
     seat.index=n;seat.results=g.mail.slice(0,n).map(e=>({time:e.time,side:0,why:'miss',points:0}));seat.lock=0;
   }
   g.counted=n;g.t=a.time-38;showRide(.001,false);
   return a.side;
 });
 const l=mark===1?'a':'d',r=mark===1?'ArrowLeft':'ArrowRight';
 if(mobile)await hit('#pmPair [data-seat="0"][data-toss="'+mark+'"]','#pmPair [data-seat="1"][data-toss="'+mark+'"]');
 else{await down(l);await down(r)}
 const grips=()=>p.evaluate(()=>qa.post.game.seats.map(p=>p.grip));
 assert.deepEqual(await grips(),[mark,mark]);
 await p.evaluate(()=>{qa.post.game.t+=38;showRide(.001,false)});
 await check('post-charge');
 if(mobile)await to('touchEnd',[]);
 else{
   await up(l);assert.deepEqual(await grips(),[0,mark]);
   await p.evaluate(()=>{qa.post.game.t+=3;showRide(.001,false)});await up(r);
 }
 await p.evaluate(()=>{showRide(.041,false);qa.post.frame=showRide});
 assert.deepEqual(await grips(),[0,0]);
 assert.equal(await p.evaluate(()=>qa.post.game.together),1);
 await flip(true);await check('post-throw');
 await key('p');await key('p');
 await p.evaluate(()=>{qa.post.game.t=qa.post.game.duration-1});
 await p.waitForSelector('#pmReport:visible');await check('post-results');
 const result=(await score()).mailRide;
 assert.equal(result.played,1);assert(result.last>=250);assert.equal(result.last,result.best);
 await tap('#pmGo');assert.equal(await p.evaluate(()=>qa.post.game.localPair&&qa.post.game.score===0),true);
 await tap('#pmPause');await tap('#pmChoose');await tap('[data-pm-team="2"]');await tap('#pmGo');
 assert.equal(await p.evaluate(()=>qa.post.game.team),2);
 await tap('#pmPause');await tap('#pmCampus');
 assert.equal((await score()).mailRide.played,1);
 await flip(false);
 console.log('PASS post',result);
 await open('canteenRush');await tap('[data-kitchen-tool="1"]');await check('canteen-menu');await tap('#ktStart');
 await check('canteen');
 assert.equal(await p.evaluate(()=>!qa.kitchen.game.live&&qa.kitchen.game.localPair),true);
 if(mobile){
   for(const id of ['food="0"','right-food="2"','food="1"','right-food="4"'])await tap('[data-'+id+']');
 }else for(const c of ['1','i','2','j'])await key(c);
 const pots=()=>p.evaluate(()=>qa.kitchen.game.pans.map(a=>a.food));
 assert.deepEqual(await pots(),[[0,1],[2,4]]);
 await p.evaluate(()=>{
   const f=qa.kitchen;window.showWok=f.frame;f.frame=()=>{};
   for(const p of f.game.pans)p.elapsed=115;
   showWok(0,false);
 });
 const toss=async()=>{for(const i of [0,1])mobile?await tap('.kt-pot[data-pan="'+i+'"]'):await key(i?'Enter':'Space')};
 await toss();assert.equal(await p.evaluate(()=>qa.kitchen.game.flip),2);
 await p.evaluate(()=>{for(const p of qa.kitchen.game.pans)p.elapsed=245;showWok(.01,false)});
 await check('canteen-gold');await toss();
 await p.evaluate(()=>{showWok(.01,false);qa.kitchen.frame=showWok});
 assert.deepEqual(await p.evaluate(()=>qa.kitchen.game.hands),[1,1]);
 await flip(true);await check('canteen-plate');
 await tap('#ktRush');assert(await p.evaluate(()=>qa.kitchen.game.rush>0));
 await tap('#ktPause');await tap('#ktReturn');await p.evaluate(()=>{qa.kitchen.game.tick=6299});
 await p.waitForSelector('#ktRecap:visible');await check('canteen-results');
 const served=(await score()).canteenRush;
 assert.equal(served.played,1);assert(served.last>200);
 await tap('#ktReturn');assert(await p.evaluate(()=>qa.kitchen.game.localPair&&qa.kitchen.game.score===0));
 await tap('#ktPause');await tap('#ktAgain');await tap('#ktClose');await flip(false);
 console.log('PASS kitchen',served);


 await open('lantern');await tap('[data-ll-role="0"]');await tap('[data-ll-buddy="2"]');
 await check('guard-menu');await tap('#llGo');await p.waitForFunction(()=>qa.lantern.ready);
 await check('guard');
 const seats=()=>p.evaluate(()=>qa.lantern.game.seats);
 assert.deepEqual((await seats()).map(p=>p.major),[0,2]);
 if(mobile){
   await to('touchStart',[{id:1,x:110,y:410},{id:2,x:290,y:410}]);
   await to('touchMove',[{id:1,x:73,y:410},{id:2,x:340,y:410}]);
 }else{await down('a');await down('ArrowRight')}
 await pause(195);assert.deepEqual((await seats()).map(p=>p.held),[25,9]);
 if(mobile)await to('touchEnd',[]);
 else {await up('a');assert.deepEqual((await seats()).map(p=>p.held),[0,9]);await up('ArrowRight')}
 await pause(120);assert.deepEqual((await seats()).map(p=>p.held),[0,0]);
 await p.evaluate(()=>{for(const s of qa.lantern.game.seats)s.charge=100});
 for(const [c,id] of [['Space','llStep'],['Enter','llStep2'],['e','llSkill'],['m','llSkill2']]){
   if(mobile)await tap('#'+id);else await key(c);
 }
 await pause(190);
 assert.deepEqual((await seats()).map(p=>p.casts),[1,1]);
 assert((await seats()).every(p=>p.cd>0));
 await check('guard-abilities');await flip(true);await check('guard-wide');
 await p.evaluate(()=>{
   const [a,b]=qa.lantern.game.seats;
   a.x=b.x;a.z=b.z;a.hp=0;a.revive=10;a.down=qa.lantern.game.t;
 });
 await p.waitForFunction(()=>qa.lantern.game.seats[1].saves===1);
 assert((await seats())[0].hp>0);
 await p.evaluate(()=>{const g=qa.lantern.game;g.light=g.target});
 await p.waitForSelector('#llStudy:visible');await check('courses');
 if(mobile)await tap('#llCards [data-seat="1"][data-ll-card="2"]');else await key('9');
 await pause(360);
 assert.deepEqual((await seats()).map(s=>s.picked),[-1,2]);
 assert.equal(await p.evaluate(()=>qa.lantern.game.wait),0);
 await flip(false);await check('courses-one-picked');
 if(mobile)await tap('#llCards [data-seat="0"][data-ll-card="1"]');else await key('2');
 await p.waitForFunction(()=>qa.lantern.game.phase==='wave');
 assert((await seats()).every(p=>p.c.includes(1)));
 await tap('#llPause');await tap('#llGo');
 await p.evaluate(()=>{qa.lantern.game.remaining=1});
 await p.waitForSelector('#llEnd:visible');await check('guard-results');
 const guarded=(await score()).lantern;assert(guarded.last>=200);assert.equal(guarded.played,1);
 await tap('#llGo');assert(await p.evaluate(()=>qa.lantern.game.localPair&&qa.lantern.game.score===0));
 await tap('#llPause');await tap('#llMenu');await tap('#llClose');
 console.log('PASS guard',guarded);
 assert.deepEqual(await snapshot(),single);
 const saved=await score();
 // Switch back without reloading. Native and web share each HUD instance.
 await open('lantern',false,true);
 assert(await p.evaluate(()=>llPairMajors.hidden));
 await tap('#llGo');await p.waitForFunction(()=>qa.lantern.ready);
 await down('ArrowRight');assert.deepEqual((await seats()).map(a=>a.held),[9]);await up('ArrowRight');
 assert(await p.evaluate(()=>llSpells2.hidden&&!llSpells.hidden));
 await tap('#llPause');await tap('#llReturn');
 await open('mailRide',false,true);await tap('#pmGo');
 assert(await p.evaluate(()=>pmPair.hidden&&!pmDock.hidden&&!qa.post.game.team));
 await tap('#pmPause');await tap('#pmCampus');
 await open('canteenRush',false,true);await tap('#ktStart');
 assert(await p.evaluate(()=>!qa.kitchen.game.team&&kitchenHud.dataset.pair==='false'));
 await key('d');assert.equal(await p.evaluate(()=>qa.kitchen.focus),1);
 await tap('#ktPause');await tap('#ktQuit');
 assert.deepEqual(await score(),saved);
 await p.reload({waitUntil:'domcontentloaded'});await ready();await pause(510);
 assert.deepEqual(await score(),saved);
 await open('lantern');await tap('#llClose');
 assert.deepEqual(all,[]);assert.deepEqual(errors,[]);
 console.log('PASS shared saves, solos untouched, restart, layout, '+(mobile?'touch':'keyboard'));
}catch(e){await shot('error').catch(()=>{});console.error(e);throw e}
finally{await p.close();await browser.close();if(server.listening)server.close()}
