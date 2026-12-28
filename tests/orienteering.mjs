import './chrome-shutdown.mjs';
import {ray,plan,delta} from '../src/orienteering/course.js';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile');
const folder='.tmp/orient-'+(mobile?'mobile':'desktop');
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



const routeCode=102776,tasks=plan(routeCode);
async function enter(resume=false){
 await tap('#pause');await tap('#openGallery');
 if(resume)await tap('#gbTabs [data-filter="继续"]');
 else await p.fill('#gbQuery','定向');
 await tap('#gbList [data-game="photoQuiz"]');await tap('#gbLaunch');
 if(resume){await p.waitForSelector('#routeQuest[data-view=aim]');return}
 await tap('#photoOrient');await p.waitForSelector('#rqToday');
}
const read=fn=>p.evaluate(fn);
async function screen(){
 const result=await read(()=>{
   const visible=el=>el.offsetWidth>0&&el.offsetHeight>0;
   const bad=[];
   for(const el of [routeQuest,rqMapPanel,rqLock,rqClose,rqWhere,...routeQuest.querySelectorAll('button')]){
     if(!visible(el))continue;
     const r=el.getBoundingClientRect();
     if(r.left<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||r.top<-.5||el.scrollWidth>el.clientWidth+1||
       (el===rqMapPanel&&el.scrollHeight>el.clientHeight+1))bad.push([el.id,r.x,r.y,r.width,r.height,el.scrollWidth,el.scrollHeight]);
   }
   return bad;
 });
 assert.deepEqual(result,[]);
}
async function resize(w,h,id){
 await p.setViewportSize({width:w,height:h});await pause(220);await shot(id);await screen();
}
async function idle(){
 await p.evaluate(()=>{
   const r=qa.renderer,old=r.render;
   window.calls=0;r.render=function(...args){window.calls++;return old.apply(this,args)};
 });
 await pause(240);await read(()=>window.calls=0);await pause(610);assert.equal(await read(()=>window.calls),0);
}
const inputDir=async target=>{
 const angle=await read(()=>qa.compassGame.bearing);
 const steps=Math.round(delta(target,angle)/5);
 for(let n=0;n<Math.abs(steps);n++)await key(steps>0?'ArrowRight':'ArrowLeft');
};
async function aim(i){
 const {start,goal}=tasks[i];
 await p.waitForFunction(id=>qa.compassGame.station.start.id===id,start.id);
 if(i===0){
   await idle();await shot('first');
   await tap('#rqTags');await tap('#rqSize');await pause(220);await screen();await shot('map');
   await tap('#rqMore');await pause(110);assert((await read(()=>qa.compassGame.view.k))>1);
   await tap('#rqFit');await tap('#rqSize');await tap('#rqHint');
   assert((await p.textContent('#rqMsg')).includes('线索'));await tap('#rqHint');
   await tap('#rqZoom');await tap('#rqReset');await tap('#rqFold');
   const old=await read(()=>qa.compassGame.bearing);
   if(mobile){
     const cd=await p.context().newCDPSession(p);
     for(const [type,points] of [['touchStart',[{x:70,y:218}]],['touchMove',[{x:187,y:226}]],['touchEnd',[]]])
       await cd.send('Input.dispatchTouchEvent',{type,touchPoints:points});
   }else{
     await p.mouse.move(190,336);await p.mouse.down();await p.mouse.move(480,345,{steps:7});await p.mouse.up();
   }
   await pause(130);assert.notEqual(await read(()=>qa.compassGame.bearing),old);
   await tap('#rqReset');await tap('#rqFold');
 }
 await pause(190);
 assert.equal(await read(()=>qa.renderer.getContext().getError()),0);
 assert(await read(()=>qa.renderer.info.render.triangles>10000));
 const [x,y]=await p.evaluate(t=>qa.compassGame.view.pixel(t),start);
 await (mobile?p.tap('#rqMap',{position:{x,y}}):p.click('#rqMap',{position:{x,y}}));
 assert(await p.isEnabled('#rqLock'));
 if(i===2){await key('Shift+j');await key('Shift+l')}
 if(i===1||i===2||i===3||i===4)await shot('site'+i);
 await inputDir(ray(start,goal));if(i===0)await shot('arrow');
 await tap('#rqLock');await pause(170);await screen();
 const r=await read(()=>qa.compassGame.game.turns.at(-1));
 assert.equal(r.total,1000,JSON.stringify(r));
 if(i===0||i===4)await shot('solve'+i);
 if(i===0){
   await tap('#rqHint');await pause(180);
   assert(Math.abs(delta(await read(()=>qa.compassGame.bearing),r.answer))<.001);
   if(mobile){
     for(const [w,h] of [[320,568],[568,320],[844,390],[412,892]])await resize(w,h,'result'+w);
   }
 }
}
try{
 const loc=mobile?await testSite()+'?mode=lite':pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
 await p.goto(loc+'#qa',{waitUntil:'domcontentloaded',timeout:76000});
 await ready();await pause(240);
 const snap=()=>read(()=>[...qa.state.pos,qa.state.photoBest||0,qa.state.photoCorrect||0,JSON.stringify(qa.state.pin)]);
 const initial=await snap();await enter();await shot('setup');
 await p.fill('#rqNum','AAA012');await tap('#rqJoin');assert.match(await p.textContent('#rqExplain'),/六位/);
 await p.fill('#rqNum',String(routeCode));await tap('#rqJoin');await aim(0);
 await tap('#rqClose');await tap('#photoClose');await pause(120);
 const after=await snap();assert(Math.hypot(after[0]-initial[0],after[1]-initial[1])<.025);assert.deepEqual(after.slice(2),initial.slice(2));
 assert(await read(()=>qa.state.orient.pending.picks.length===1));
 await p.reload({waitUntil:'domcontentloaded'});await ready();await pause(150);
 await enter(true);
 for(let i=1;i<5;i++){await aim(i);await tap('#rqLock')}
 await p.waitForSelector('#rqPrint');await shot('results');
 const log=await read(()=>qa.state.orient);
 assert.equal(log.best,5000);assert.equal(log.rounds,1);assert(!log.pending);
 await tap('[data-check="2"]');await pause(220);await screen();await shot('review');
 assert.equal(await read(()=>qa.compassGame.station.start.id),20);
 await tap('#rqLock');const [dl]=await Promise.all([p.waitForEvent('download'),tap('#rqPrint')]);await dl.saveAs(folder+'/card.jpg');
 await tap('#rqFinish');await tap('#rqPrev');
 assert.deepEqual(await read(()=>qa.state.orient),log);
 await tap('#rqFinish');await tap('#rqToday');await pause(240);
 assert(await read(()=>qa.compassGame.game.daily));
 await key('j');await key('Enter');await pause(140);assert(await read(()=>qa.state.orient.pending.picks.length===1));
 await tap('#rqClose');await tap('#photoOrient');await tap('#rqRandom');assert(await p.isVisible('#rqReplace'));
 await tap('#rqKeep');await pause(135);assert(await read(()=>qa.compassGame.game.daily));
 await tap('#rqClose');await tap('#photoStart');await p.waitForSelector('#photoImage:visible');
 await key('Escape');await pause(160);
 assert(await read(()=>!qa.compassGame.active&&!routeQuest.open&&!photoChallenge.open&&rqMap.width===1));
 assert.deepEqual(errors,[]);
 console.log('PASS',mobile?'touch':'desktop',routeCode,'5 stations x 1000, idle zero draws, resume, day, history, export');
}catch(e){console.log('stage',await read(()=>[routeQuest.dataset.view,rqMsg.textContent,qa.state.orient]).catch(()=>{}));await shot('error').catch(()=>{});throw e}
finally{await browser.close();if(server.listening)server.close()}
