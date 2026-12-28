import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile'),full=process.argv.includes('--full');
const folder='.tmp/angling-'+(mobile?'mobile':'desktop');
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
const phase=async (s,ms=12000)=>p.waitForFunction(s=>qa.fishing.game?.phase===s,s,{timeout:ms});
const open=async()=>{
 if(mobile)await tap('#handsetToggle');else await key('n');
 await route('leisure:all');await route('angling');
 await p.waitForSelector('#fishClub[open]');
};
const checkLayout=async()=>{
 const issues=await p.evaluate(()=>{
  const root=document.getElementById('fishClub');
  const list=[];
  if(root.open&&root.scrollWidth>root.clientWidth+1)list.push('dialog overflow');
  const ids=[...document.querySelectorAll('#fishClub *,#fishHud *')].map(n=>n.id).filter(Boolean);
  for(const id of ids)if(document.querySelectorAll('#'+id).length!==1)list.push('duplicate '+id);
  for(const n of document.querySelectorAll('#fishClub button,#fishHud button,#afPanel,#afPrize')){
    if(!n.offsetWidth)continue;
    const r=n.getBoundingClientRect();
    if(r.left<-.5||r.right>innerWidth+.5)list.push([n.id,'off screen',r.left,r.right,innerWidth]);
    if(n.scrollWidth>n.clientWidth+2)list.push([n.id,'overflow',n.textContent,n.scrollWidth,n.clientWidth]);
    if(!root.open&&(r.top<-.5||r.bottom>innerHeight+1))list.push([n.id,'y',r.top,r.bottom,innerHeight]);
  }
  return list;
 });
 assert.deepEqual(issues,[]);
};
const mark=()=>p.evaluate(()=>JSON.parse(campusSave()).angling);
const cdp=mobile&&await p.context().newCDPSession(p);
let pos;
async function button(on){
 if(!mobile)return on?p.keyboard.down('Space'):p.keyboard.up('Space');
 if(on){
  const {x,y,width,height}=await p.locator('#afPress').boundingBox();
  pos={x:x+width/2,y:y+height/2,id:7};
 }
 await cdp.send('Input.dispatchTouchEvent',{type:on?'touchStart':'touchEnd',touchPoints:on?[pos]:[]});
}
async function cast(zone=0){
 await tap(zone?'#afFar':'#afNear');await button(true);
 await p.waitForFunction(i=>{
   const g=qa.fishing.game;
   return g.phase==='load'&&g.distance>=g.shoals[i].r-.84;
 },zone);
 await button(false);
 await phase('wait');
}
try{
 const url=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
 await p.goto(url+'#qa',{waitUntil:'domcontentloaded',timeout:76000});await ready();
 const before=await p.evaluate(()=>qa.state.hour);
 await open();await checkLayout();await shot('setup');
 await tap('#afAssist');await tap('[data-fish-mode="2"]');await checkLayout();await shot('journal');
 assert.equal(await p.locator('[data-fish]').count(),12);
 await tap('[data-fish=crucian]');await tap('#afTrack');await tap('#afLaunch');
 await phase('ready');await pause(450);await checkLayout();await shot('ginkgo');
 assert.equal(await p.evaluate(()=>qa.fishing.game.focus),'crucian');
 assert.equal(await p.evaluate(()=>qa.fishing.game.assist),true);
 await tap('#afPause');
 const freeze=await p.evaluate(()=>qa.fishing.game.elapsed);await pause(440);
 assert.equal(await p.evaluate(()=>qa.fishing.game.elapsed),freeze);
 await tap('#afContinue');
 await cast();
 await shot('float');
 await phase('bite');await button(true);await phase('fight');
 await checkLayout();await shot('tension');
 await phase('catch');await button(false);await pause(450);await shot('record');
 assert.equal(await p.innerText('#afFish'),'鲫鱼');
 assert.equal((await mark()).catches.crucian.n,1);
 assert.equal((await mark()).total,1);
 assert.equal(await p.evaluate(()=>qa.fishing.game.count),1);
 const after=await p.evaluate(()=>qa.state.hour);
 assert(Math.abs(after-before)<.14,'campus clock unexpectedly changed');
 if(!mobile){
   await key('Shift+p');await p.waitForSelector('#freezeCam[open]');
   await shot('portrait');await key('Escape');await p.waitForFunction(()=>!fishClub.open&&!freezeCam.open);
 }
 await tap('#afPress');await phase('ready');
 await tap('#afLure');assert.equal(await p.evaluate(()=>qa.fishing.game.bait),1);
 await cast();await tap('#afPress');await phase('lost');await phase('ready');
 await tap('#afPause');await tap('#afAgain');
 await tap('[data-fish-mode="1"]');await tap('[data-fish-select=bank3]');await tap('[data-fish-select=slot3]');
 await tap('#afLaunch');await phase('ready');await shot('night');
 assert(await p.evaluate(()=>qa.fishing.game.race&&!qa.fishing.game.assist&&!qa.fishing.game.live));
 if(!full)await p.evaluate(()=>{qa.fishing.game.remaining=2.2});
 await button(true);await phase('load');await pause(340);await button(false);
 if(full){
   // The race really runs to the end. Only player inputs are generated.
   await p.evaluate(()=>{
     let down=false,side=0;
     const send=(code,pressed)=>dispatchEvent(new KeyboardEvent(pressed?'keydown':'keyup',{code,bubbles:true}));
     const frame=()=>{
       const g=qa.fishing.game;if(!g||g.over)return;
       let k=false,axis=0;
       switch(g.phase){
         case 'ready':afNear.click();k=!g.button;break;
         case 'load':k=g.distance<g.shoals[0].r-.26;break;
         case 'bite':k=g.age>.18;break;
         case 'fight':k=g.tension<.34||g.button&&g.tension<.67;axis=-g.direct;break;
         case 'catch':k=g.age>.32;break;
       }
       if(k!==down)send('Space',down=k);
       if(axis!==side){
         if(side)send(side>0?'KeyD':'KeyA',false);
         if(axis)send(axis>0?'KeyD':'KeyA',true);
         side=axis;
       }
       requestAnimationFrame(frame);
     };frame();
   });
 }
 await phase('done',full?187000:11000);await shot('contest');
 const score=await mark();assert.equal(score.tournaments,1);
 if(full)assert(score.best>0&&score.bestHaul>=4);
 await tap('#afContinue');await phase('ready');
 assert.equal(await p.evaluate(()=>qa.fishing.game.remaining),90);
 await tap('#afPause');await tap('#afQuit');
 await p.waitForFunction(()=>!qa.fishing.active&&!document.querySelector('dialog[open]'));
 assert(!await p.evaluate(()=>qa.scene.children.some(c=>c.name.startsWith('湖畔垂钓'))));
 if(!mobile){
   await key('e');await p.waitForSelector('#fishClub[open]');await tap('#afClose');
 }
 await p.reload({waitUntil:'domcontentloaded',timeout:75000});await ready();
 assert.equal((await mark()).total,score.total);
 await open();await tap('[data-fish-mode="2"]');await shot('saved');
 if(mobile)for(const [width,height] of [[320,568],[844,390],[667,375],[970,715]]){
   await p.setViewportSize({width,height});await pause(144);await checkLayout();
 }
 await tap('#afClose');assert.deepEqual(errors,[]);
 console.log('PASS',mobile?'touch':'keyboard','angler, ledger, school clock, motion, real controls, pause, miss, contest, rematch, reload',score);
}catch(e){
 await shot('failure').catch(()=>{});console.log(await p.evaluate(()=>[qa?.fishing?.game?.phase,document.querySelector('dialog[open]')?.id,fishHud?.textContent.slice(-250)]).catch(()=>''));throw e;
}finally{await browser.close();if(server.listening)server.close()}
