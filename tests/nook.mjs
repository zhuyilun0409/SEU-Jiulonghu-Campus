import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile');
const folder='.tmp/nook-'+(mobile?'mobile':'desktop');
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


import {tickets,daily} from '../src/study-nook/tasks.js';
import {size} from '../src/study-nook/catalog.js';
const wait=fn=>p.waitForFunction(fn,null,{timeout:13000});
const inspect=()=>p.evaluate(()=>JSON.parse(campusSave()).nook);
const pick=id=>tap('[data-nk-id="'+id+'"]');
const at=(x,z,h=0)=>p.evaluate(([x,z,h])=>qa.nook.world.screen(x,z,h),[x,z,h]);
const put=async(x,z)=>{
 const [u,v]=await at(x,z);
 if(mobile)await p.touchscreen.tap(u,v);
 else await p.mouse.click(u,v);
};
async function choose(i){
 await tap('#nkModes');await tap('[data-nk-order="'+i+'"]');
 await p.waitForFunction(i=>qa.nook.game.index===i&&!qa.nook.overlay,i);
 await pause(100);
}
async function layout(){
 const errs=await p.evaluate(()=>{
   const bad=[];
   for(const el of [nkMast,nkBag,nkAction,nkTabs,nkMessage,nkRack,nkGoals]){
     const b=el.getBoundingClientRect();if(!b.height)continue;
     if(b.x<0||b.right>innerWidth+.5||b.y<0||b.bottom>innerHeight+.5)bad.push([el.id,'outside']);
     if(el.scrollWidth>el.clientWidth+2)bad.push([el.id,'overflow']);
   }
   for(const el of nkRack.querySelectorAll('button')){
     const pic=el.querySelector('i');
     if(pic.offsetHeight+el.querySelector('span').offsetHeight>el.offsetHeight+1||pic.offsetWidth>pic.offsetHeight*1.39)bad.push([el.dataset.nkId,'thumbnail cropped']);
   }
   for(const el of nkStudio.querySelectorAll('button:enabled')){
     if(nkRack.contains(el))continue;
     const b=el.getBoundingClientRect();
     if(b.width&&b.height&&!el.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)))bad.push([el.id,'covered']);
   }
   return bad;
 });
 assert.deepEqual(errs,[]);
}
async function album(){
 await p.evaluate(()=>{
   const c=qa.catwalk;
   c.open(0,true);ctCall.click();c.frame(.63,false);ctCenter.click();c.frame(0,false);
   ctSnap.click();ctKeep.click();ctExit.click();
 });
 assert(await p.evaluate(()=>!!qa.state.catBook.pages[0].picture));
}
async function realPuzzle(i){
 const puzzle=tickets[i-1];
 await choose(i);await layout();
 await tap('#nkClue');assert(await p.evaluate(()=>qa.nook.game.selected.id==='light'));
 await tap('#nkTurn');await key('r');await tap('#nkDiscard');
 for(const a of puzzle.sample){
   await pick(a.id);
   for(let i=0;i<a.r;i++)await tap('#nkTurn');
   const [w,d]=size(a);
   await put(a.x+w/2,a.z+d/2);
   const current=await p.evaluate(id=>qa.nook.game.placed(id),a.id);
   assert.deepEqual(current,a);
 }
 await tap('#nkNext');await wait(()=>qa.nook.overlay==='result');
 assert.equal((await inspect()).best[i-1],3);
 await shot('reward');await tap('[data-nk-act="copy"]');
 assert.deepEqual((await inspect()).layouts[0],puzzle.sample);
 await tap('#nkUndo');
}
try{
 const site=mobile?await testSite()+'?mode=lite':pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
 await p.goto(site+'#qa',{waitUntil:'domcontentloaded',timeout:76000});await ready();
 await p.evaluate(()=>{
   const r=qa.renderer,draw=r.render;window.nkLog=[];
   r.render=function(s,c){if(!r.getRenderTarget())nkLog.push(s===qa.nook.world?.scene?'desk':'other');return draw.apply(this,arguments)};
   qa.nook.open();
 });
 if(mobile)await wait(()=>!document.documentElement.classList.contains('cover'));
 await pause(340);
 assert.equal(await p.evaluate(()=>nkLog.at(-1)),'desk');
 const count=await p.evaluate(()=>nkLog.length);await pause(420);assert.equal(await p.evaluate(()=>nkLog.length),count);
 await layout();await shot('first');
 const base=await inspect();
 assert.equal(base.layouts[0].length,8);
 await tap('[data-nk-tab="1"]');assert.equal(await p.locator('#nkRack [data-lock=true]').count(),8);
 await pick('fish');assert.match(await p.locator('#nkNotice').textContent(),/湖畔垂钓/);
 await tap('#nkClose');await pause(220);await album();
 if(mobile){await tap('#handsetToggle');await route('leisure:all');await route('nook')}
 else{await key('Shift+o');await tap('#gbList [data-game="nook"]');await tap('#gbLaunch')}
 await wait(()=>nkStudio.open);
 await tap('[data-nk-tab="1"]');
 assert.equal(await p.locator('[data-nk-id="cat"]').getAttribute('data-lock'),'false');
 await pick('cat');await tap('#nkPlace');await shot('cat');
 await tap('[data-nk-tab="0"]');
 await pick('frame');await tap('#nkPick');await tap('[data-nk-photo="0"]');await tap('#nkPlace');
 const special=await inspect();
 assert.equal(special.photo,0);assert(special.layouts[0].some(a=>a.id==='frame'));
 await tap('#nkErase');assert.equal((await inspect()).layouts[0].length,0);
 await tap('#nkUndo');assert.deepEqual((await inspect()).layouts[0],special.layouts[0]);
 await tap('#nkRedo');assert.equal((await inspect()).layouts[0].length,0);
 if(!mobile){
   const b=await p.locator('[data-nk-id="light"]').boundingBox();
   const [x,y]=await at(4,3);
   await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.mouse.down();
   await p.mouse.move(x,y,{steps:16});await p.mouse.up();
   assert.deepEqual((await inspect()).layouts[0],[{id:'light',x:3,z:2,r:0}]);
   const [a,z]=await at(9,4);
   await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(a,z,{steps:17});await p.mouse.up();
   assert.deepEqual((await inspect()).layouts[0],[{id:'light',x:8,z:3,r:0}]);
   await pick('pot');await put(9,4);assert(await p.locator('#nkPlace').isDisabled());
   await key('ArrowLeft');await key('ArrowLeft');await key('r');await key('Enter');
   assert.equal((await inspect()).layouts[0].length,2);await key('z');await key('z');await key('z');
 }
 await tap('#nkUndo');assert.deepEqual((await inspect()).layouts[0],special.layouts[0]);
 await tap('#nkStyle');await tap('#nkStyle');await shot('night');
 await tap('#nkShot');await wait(()=>nkPreview.naturalWidth===1536&&nkPreview.naturalHeight===1024);
 if(!mobile){const e=p.waitForEvent('download');await tap('[data-nk-act="print"]');assert.match((await e).suggestedFilename(),/^C310.*jpg$/)}
 await shot('preview');await tap('#nkBack');
 await realPuzzle(1);
 assert.deepEqual((await inspect()).layouts[0],special.layouts[0]);
 for(const i of [2,3,4,5,6,7]){
   await choose(i);
   if(i===6){
     if(mobile){await p.setViewportSize({width:844,height:390});await pause(230)}
     await layout();await shot('puzzle');
   }
   await p.evaluate(()=>{
     const {game:g}=qa.nook;
     for(const a of g.stage.sample){
       document.querySelector('[data-nk-id="'+a.id+'"]').click();
       Object.assign(g.selected,a);g.rotate(1);g.rotate(-1);
       Object.assign(g.selected,a);g.drop();
     }
     nkNext.click();
   });
   await wait(()=>qa.nook.overlay==='result');
   await tap('#nkBack');
 }
 const b=await inspect();
 assert.deepEqual(b.best,[3,3,3,3,3,3]);assert.equal(b.today,3);assert.equal(b.clears,1);
 if(mobile){await p.setViewportSize(viewport);await pause(260)}
 await choose(0);await tap('#nkClose');await pause(250);
 await p.reload({waitUntil:'domcontentloaded'});await ready();
 if(mobile)await wait(()=>!document.documentElement.classList.contains('cover'));
 const loaded=await inspect();assert.deepEqual(loaded.layouts,b.layouts);assert.equal(loaded.today,3);
 await p.evaluate(()=>{qa.state.term.stage=3;qa.enterRoom('suite',null,[-.71,1.33,Math.PI/2]);qa.state.pitch=.34});
 await wait(()=>!nkVisit.hidden&&qa.nook.mini?.root.visible);
 await shot('room');
 if(mobile)await tap('#nkVisit');else await key('v');
 await wait(()=>nkStudio.open);await layout();
 await tap('#nkStyle');await shot('fromRoom');await key('Escape');
 await wait(()=>!nkStudio.open&&qa.nook.mini?.root.visible);
 assert(await p.evaluate(()=>qa.state.interior.id==='suite'&&!qa.keys.size&&!qa.renderer.getContext().getError()));
 assert.deepEqual(errors,[]);
 console.log('PASS',mobile?'touch':'desktop','no idle draws, 7 three-star boards, souvenirs, camera export, undo, C310 miniature and reload');
}catch(e){console.log(errors);await shot('error').catch(()=>{});throw e}
finally{await browser.close();if(server.listening)server.close()}
