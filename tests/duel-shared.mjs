import './chrome-shutdown.mjs';
import {localGames} from '../src/together.js';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile');
const folder='.tmp/duel-shared-'+(mobile?'mobile':'desktop');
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
   assert.match(await p.locator('#gbLaunch').textContent(),/双人|同屏/);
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
const view=mode=>p.waitForFunction(v=>duelSession.open&&duelSession.dataset.view===v,mode);
const json=()=>p.evaluate(()=>JSON.parse(campusSave()));
const live=()=>p.waitForFunction(()=>qa.duel.game?.stage==='live');
const seat=(i,k)=>'#sdRack'+i+' [data-duel-key="'+k+'"]';
async function size(w,h){await p.setViewportSize({width:w,height:h});await pause(200)}
async function check(id){
 await shot(id);
 const issues=await p.evaluate(()=>{
   const found=[];
   for(const el of [sdRoster,sdLayout,sdSeat0,sdSeat1,sdDecks,sdRack0,sdRack1,duelStats,duelResult,duelGuide]){
     if(el.clientWidth&&el.scrollWidth>el.clientWidth+1)found.push([el.id,el.scrollWidth-el.clientWidth]);
   }
   for(const el of document.querySelectorAll('#sdDecks button,#duelPause,#sdBottom button,#duelResult button')){
     const r=el.getBoundingClientRect();
     if(!r.width)continue;
     if(r.x<-.5||r.y<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)found.push([el.id||el.dataset.duelKey,'off screen',Math.round(r.bottom)]);
     if(!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))found.push([el.id||el.outerHTML.slice(0,48),'blocked']);
   }
   return found;
 });
 assert.deepEqual(issues,[],id+' · '+JSON.stringify(issues));
}
async function complete(){
 // Send independent commands through the actual key bindings. Advance the
 // display clock four ticks per paint for deterministic end-to-end tests.
 const info=await p.evaluate(()=>{
   const session=qa.duel,g=session.game;
   const keys=[['KeyQ','KeyW','KeyE','KeyS','KeyA'],['KeyL','KeyI','KeyK','KeyO','KeyU']];
   for(let n=0;n<3820&&g.stage!=='done';n++){
     for(let i=0;i<2;i++){
       const k=i?31:11;
       if(n%k)continue;
       const code=keys[i][n/k%5];
       for(const kind of ['keydown','keyup'])dispatchEvent(new KeyboardEvent(kind,{code,cancelable:true,bubbles:true}));
     }
     session.frame(4/60);
   }
   return [g.stage,g.wins,g.stats.map(s=>s.damage),g.inputs?.length,qa.renderer.getContext().getError()];
 });
 assert.equal(info[0],'done');assert.equal(Math.max(...info[1]),2);assert(info[2].every(x=>x>0));assert(info[3]>18);assert.equal(info[4],0);
 return info;
}
try{
 const loc=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
 await p.goto(loc+'#qa',{waitUntil:'domcontentloaded',timeout:76000});await ready();await pause(350);
 const before=await json();
 await open('party:duel');await view('pairs');
 await p.waitForSelector('#sdStart:enabled');
 await check('setup');
 if(mobile){
   await size(320,568);await check('small');await size(568,320);await check('land320');
   await size(844,390);await check('landscape');await size(412,892);
 }else{
   await key('d');assert.equal(await p.getAttribute('#sdSeat0 [aria-pressed="true"][data-sd-id]','data-sd-id'),'computer');await key('a');
   await key('j');await key('l');
 }
 await tap('#sdRandom');await tap('#sdSeat0 [data-sd-tab="1"]');
 await tap('#sdSeat1 [data-sd-tab="1"]');
 await tap('#sdSeat0 [data-sd-id=electronics]');await tap('#sdSeat1 [data-sd-id=materials]');
 await check('matchup');await tap('#sdStart');await live();
 if(mobile){
   await hit(seat(0,1),seat(1,3));await to('touchEnd',[]);
 }else {await down('q');await down('o');await up('o');await up('q')}
 await p.waitForFunction(()=>qa.duel.game.fighters.every(f=>f.cd[1]+f.cd[3]>0));
 await check('duel');await pause(490);await check('combo');
 if(mobile){await size(844,390);await check('duel-wide')}
 if(mobile)await tap('#duelPause');else await key('p');
 await view('pause');await shot('pause');
 const tick=await p.evaluate(()=>qa.duel.game.clock);await pause(360);assert.equal(await p.evaluate(()=>qa.duel.game.clock),tick);
 await tap('#duelResume');await view('play');
 const result=await complete();await view('result');await check('outcome');
 const end=await json();
 assert.deepEqual(end.duel,before.duel);assert.deepEqual(end.lastDuel,before.lastDuel);
 assert(end.lastPairDuel?.v===2);assert.equal(end.together['party:duel'].played,1);
 assert.equal(end.together['party:duel'].wins.reduce((a,b)=>a+b),1);
 await tap('#duelWatch');await view('film');assert.match(await p.innerText('#dfLens'),/侧场/);
 await tap('#dfLens');assert.match(await p.innerText('#dfLens'),/2P/);
 await tap('#dfNext');await shot('replay');await tap('#dfExit');await view('result');
 await tap('#duelReplay');await live();
 assert(await p.evaluate(()=>qa.duel.game.localPair&&qa.duel.game.wins.every(x=>x===0)&&qa.duel.game.fighters.every(f=>f.hp===100)));
 await key('a');await key('l');await p.waitForFunction(()=>qa.duel.game.fighters.every(f=>f.cd[4]));
 await key('p');await view('pause');await tap('#duelPaused [data-duel-reset]');await view('pairs');
 assert.equal(await p.getAttribute('#sdSeat0 [aria-pressed="true"][data-sd-id]','data-sd-id'),'electronics');
 await tap('#sdBack');await p.waitForFunction(()=>!duelSession.open);
 assert.deepEqual((await json()).lastPairDuel,end.lastPairDuel);
 if(mobile)await size(412,892);
 await p.reload({waitUntil:'domcontentloaded'});await ready();await pause(300);
 await open('party:duel',true);await view('pairs');await tap('#sdLast');await view('film');
 await key('Escape');await view('pairs');await tap('#sdBack');await p.waitForFunction(()=>!duelSession.open);
 await key('z');await view('setup');await tap('#duelStart');await live();
 assert(await p.evaluate(()=>!qa.duel.game.localPair&&!duelSession.classList.contains('sdActive')&&duelHand.children.length===6));
 await key('p');await tap('#duelPaused [data-duel-close]');
 assert.deepEqual(errors,[]);console.log('PASS',mobile?'touch':'desktop','duel, dual moves, keyboard, distinct film, resume after reload, replay, rematch, return solo',result);
}catch(e){await shot('error').catch(()=>{});console.error(errors);throw e}
finally{await browser.close();if(server.listening)server.close()}
