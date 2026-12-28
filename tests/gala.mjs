import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';
const mobile=process.argv.includes('--mobile');
const folder='.tmp/gala-'+(mobile?'mobile':'desktop');
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
 args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const viewport=mobile?{width:390,height:844}:{width:1410,height:836};
const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,offline:!mobile});
p.setDefaultTimeout(16700);
const errors=[],key=k=>p.keyboard.press(k),pause=m=>p.waitForTimeout(m);
p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
const shot=async id=>{await pause(110);await p.screenshot({path:folder+'/'+id+'.jpg',quality:95,scale:'css'})};
const tap=selector=>mobile?p.tap(selector):p.click(selector);
const cd=mobile?await p.context().newCDPSession(p):null;
const down=key=>p.keyboard.down(key),up=key=>p.keyboard.up(key);
const choose=(name,n)=>tap('[data-ga-choice="'+name+'"][data-value="'+n+'"]');
const select=n=>tap('[data-ga-pick="'+n+'"]');
const state=()=>p.evaluate(()=>qa.gala.game);
const saved=()=>p.evaluate(()=>JSON.parse(campusSave()).gala);
const enter=async duo=>{
 if(mobile){await tap('#pause');await tap('#openGallery')}else await key('Shift+o');
 await p.waitForSelector('#activityBook[open]');
 if(duo)await tap('#gbTabs [data-filter="同屏"]');
 else await p.fill('#gbQuery','机巧');
 await tap('#gbList [data-game="gala"]');await shot(duo?'same':'gallery');await tap('#gbLaunch');
 await p.waitForSelector('#gaDesk[open]');
 assert.equal(await p.getAttribute('[data-ga-choice="pair"][data-value="1"]','aria-pressed'),String(duo));
};
const exit=async()=>{
 if(!await p.isVisible('#gaDesk'))await tap('#gaPause');
 await tap('#gaExit');
 await p.waitForFunction(()=>!qa.gala.active&&!gaDesk.open&&!document.body.classList.contains('gaPlaying'));
 assert(await p.evaluate(()=>qa.actor.root.parent===qa.scene&&qa.renderer.getContext().getError()===0));
};
const check=async id=>{
 await pause(93);
 const issues=await p.evaluate(()=>{
   const d=gaDesk.open?gaDesk:gaHud;
   const errors=[];
   if(gaDesk.open&&(d.scrollWidth>d.clientWidth+1||d.scrollHeight>d.clientHeight+3&&innerHeight>=365))errors.push(['scroll',d.scrollWidth,d.clientWidth,d.scrollHeight,d.clientHeight]);
   const header=document.querySelector('#gaLeft header');
   if(gaDesk.open&&header.offsetWidth&&header.getBoundingClientRect().bottom>gaBrand.getBoundingClientRect().top+3)errors.push(['overlap']);
   for(const b of d.querySelectorAll('button,.gaChip,#gaHeading,#gaClock,#gaCountIn,.gaCoin')){
     const r=b.getBoundingClientRect();
     if(!r.width||!r.height)continue;
     const label=b.id||b.innerText;
     if(b.scrollWidth>b.clientWidth+2||b.scrollHeight>b.clientHeight+3)errors.push([label,'overflow',b.scrollWidth,b.clientWidth,b.scrollHeight,b.clientHeight]);
     if(r.left<-1||r.right>innerWidth+1||r.bottom>innerHeight+1&&(!gaDesk.open||innerHeight>=365)||r.top<-.5)errors.push([label,'bounds',r.x,r.y,r.width,r.height]);
     if(!b.disabled&&b.matches('button')&&r.bottom<=innerHeight&&!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))errors.push([label,'occluded']);
   }
   return errors;
 });
 await shot(id);assert.deepEqual(issues,[],id+' '+JSON.stringify(issues));
};
const resize=async (w,h)=>p.setViewportSize({width:w,height:h});
const layouts=async id=>{
 const sizes=mobile?[[320,568],[375,667],[390,844],[428,926],[568,320],[667,375],[844,390],[768,1024]]:[[960,640],[1180,700],[1410,836]];
 for(const [w,h] of sizes){await resize(w,h);await check(id+w)}
 await p.setViewportSize(viewport);await pause(190);
};
const sim=n=>p.evaluate(n=>fast(n),n);
const fingers=async n=>{
 const pts=await p.evaluate(n=>Array.from(document.querySelectorAll('.gaPad')).slice(0,n).flatMap((el,i)=>['.gaStick','[data-ga-btn="16"]','[data-ga-btn="32"]'].map((sel,j)=>{
   const r=el.querySelector(sel).getBoundingClientRect();
   return {x:r.left+r.width*(j?.5:i?.2:.8),y:r.top+r.height*.5,id:1+i*3+j};
 })),n);
 await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:pts});
};
const buttons=async pressed=>{
 const keys=['d','e','Space','ArrowLeft','j','k'];
 if(mobile){
  if(pressed)await fingers(2);
  else await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 }else for(const k of keys)await (pressed?down:up)(k);
};
try{
 const loc=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
 await p.goto(loc+'#qa',{waitUntil:'domcontentloaded',timeout:76000});
 if(mobile)await tap('#startGame');
 await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:90000});
 await pause(530);await enter(false);await layouts('menu');
 await tap('#gaGuide');
 for(let i=0;i<6;i++){
   await select(i);assert.equal(await p.textContent('#gaHeading'),await p.textContent('[data-ga-pick="'+i+'"] span'));
   await check('help'+i);
 }
 await tap('#gaGo');await choose('rounds','tricks');await check('trick-menu');
 await tap('#gaGuide');await check('trick-help');await tap('#gaGo');await choose('rounds',6);await choose('level',1);await tap('#gaGo');
 await p.waitForFunction(()=>qa.gala.ready&&qa.gala.game?.phase==='run');
 const real=await state();assert.equal(real.rounds,6);assert.equal(new Set(real.order).size,6);
 await tap('#gaPause');const paused=await state();await pause(260);assert.deepEqual(await state(),paused);
 await check('pause');await tap('#gaGuide');await tap('#gaGo');await tap('#gaGo');
 // Simulate elapsed intervals through the same 60 Hz game loop, keeping inputs,
 // awards and round transitions live. Do not wait three minutes per viewport.
 await p.evaluate(()=>{
   const q=qa.gala,frame=q.frame;
   q.frame=(dt,fresh)=>q.active&&q.phase==='play'?frame(0,false):frame(dt,fresh);
   window.fast=n=>{while(n>0&&q.phase==='play'){const steps=Math.min(10,n);frame(steps/60,false);n-=steps}};
 });
 for(let i=0;i<6;i++){
   const g=await state();assert.equal(g.index,i);assert.equal(g.phase,'run');
   await key('e');await sim(1);assert((await state()).seats[0].cd>0);
   await key('Space');await sim(1);assert((await state()).seats[0].tool>0);
   await sim(103);await check('play'+g.id);
   // The first racer to finish shortens the deadline for everyone else.
   await p.evaluate(()=>{const g=qa.gala.game;while(g.phase==='run'&&g.at<=2040)fast(Math.max(1,Math.min(10,g.limit-g.at)))});
   const end=await state();
   assert.equal(end.history.length,i+1);if(i===5){await sim(200);break}
   if(end.phase==='round')await sim(end.left);
   assert.equal((await state()).phase,'brief');
   await sim((await state()).left);
 }
 assert.equal(await p.evaluate(()=>qa.gala.phase),'end');
 await layouts('end');const data=await saved();
 assert.equal(data.cups,1);assert.deepEqual(data.plays,[1,1,1,1,1,1]);
 await tap('[data-ga-log="2"]');assert.equal(await p.textContent('#gaStation'),await p.textContent('[data-ga-log="2"] b'));
 await tap('#gaGo');await sim(253);const next=await state();assert.equal(next.index,0);assert.deepEqual(next.history,[]);
 await tap('#gaPause');await tap('#gaPick');await select(5);await tap('#gaGo');await sim(250);
 await exit();assert.equal((await saved()).cups,1);await enter(false);
 await choose('rounds','tricks');await tap('#gaGo');await sim(363);
 assert((await state()).tricks&&(await state()).part);
 await check('parts');await sim(8000);await check('scrap-end');await exit();
 assert.equal((await saved()).cups,1);await enter(true);
 await select(5);await choose('count',2);assert(!await p.isVisible('#gaLevel'));
 await tap('#gaGo');await sim(245);await layouts('duo');
 await buttons(true);await sim(1);
 const duo=await state();assert(duo.localPair);assert.equal(duo.people,2);
 assert.deepEqual(duo.seats.map(p=>p.go),mobile?[52,56]:[50,49]);assert(duo.seats.every(p=>p.tool&&p.cd));
 await buttons(false);await sim(4);assert((await state()).seats.every(p=>!p.go));
 if(mobile){
   await resize(844,390);await pause(120);await fingers(2);await sim(4);
   assert.deepEqual((await state()).seats.map(p=>p.go),[50,49]);await buttons(false);await p.setViewportSize(viewport);
 }
 await sim(1500);await check('duo-end');await exit();
 const end=await saved();assert.equal(end.pairs,1);assert.equal(end.cups,1);
 assert.deepEqual(end.plays,data.plays);
 assert.deepEqual(errors,[]);
 console.log('PASS',mobile?'touch':'keys','six games, replay, standings, paired controls, rotations, menu and campus');
}catch(e){
 await shot('error').catch(()=>{});console.log('errors',errors);
 console.log('last',await p.evaluate(()=>[qa.gala?.phase,qa.gala?.game?.id,qa.gala?.game?.t,qa.gala?.game?.phase,qa.gala?.game?.seats.map(p=>[p.go,p.tool,p.cd])]).catch(()=>{}));throw e;
}finally{await browser.close();if(server.listening)server.close()}
