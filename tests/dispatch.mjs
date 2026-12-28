import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {testSite,server} from '../web/tests/server.mjs';
import {virtualPads} from './gamepad-shim.mjs';
const mobile=process.argv.includes('--mobile');
const folder='.tmp/dispatch-'+(mobile?'mobile':'desktop');
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const viewport=mobile?{width:390,height:844}:{width:1280,height:800};
const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,offline:!mobile});
await p.addInitScript(virtualPads);
p.setDefaultTimeout(11500);
const errors=[];
const shot=async id=>{await rest(113);await p.screenshot({path:folder+'/'+id+'.jpg',quality:94,scale:'css'})};
p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
const read=f=>p.evaluate(f),rest=t=>p.waitForTimeout(t);
const tap=s=>mobile?p.tap(s):p.click(s),click=id=>tap('#'+id);
const key=k=>p.keyboard.press(k),wait=(f,v)=>p.waitForFunction(f,v);
const pick=(n,i=0)=>tap('button[data-db-i="'+i+'"][data-db-key="'+n+'"]');
const save=()=>read(()=>JSON.parse(campusSave()));
async function ready(){
 if(mobile)await click('startGame');
 await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:85000});
 await rest(280);
}
async function open(team=false){
 if(mobile){await click('pause');await click('openGallery')}else await key('Shift+o');
 if(team)await tap('#gbTabs [data-filter="同屏"]');
 await tap('#gbList [data-game="dispatch"]');await click('gbLaunch');
 await wait(()=>dbDesk.open&&qa.depot.phase==='menu');
}
async function look(name){
 await shot(name);
 const offenders=await read(()=>{
   const host=dbDesk,out=[];
   if(host.scrollWidth-host.clientWidth>1)out.push('body width');
   for(const btn of [...host.querySelectorAll('button,.dbSlip,.dbCar')]){
     if(!btn.clientWidth)continue;
     if(btn.scrollWidth>btn.clientWidth+2||btn.scrollHeight>btn.clientHeight+2)out.push([btn.innerText,btn.scrollWidth,btn.clientWidth]);
     if(btn.clientHeight<25||btn.clientWidth<23)out.push([btn.innerText,btn.clientHeight,btn.clientWidth]);
   }
   return out;
 });
 if(offenders.length)console.log('layout',name,offenders);assert.deepEqual(offenders,[]);
}
async function resize(width,height){await p.setViewportSize({width,height});await rest(190)}
async function pad(i,key){
 await p.evaluate(([i,key])=>virtual.write(i,[key]),[i,key]);await rest(80);
 await p.evaluate(i=>virtual.write(i),i);await rest(80);
}
try{
 const href=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
 await p.goto(href+'#qa',{waitUntil:'domcontentloaded',timeout:81000});
 await ready();
 await key('m');await click('transit');await shot('map');await click('dbFromMap');await look('menu');
 await click('dbHelp');await look('guide');await click('dbKnow');
 await click('dbGo');
 const renders=()=>read(()=>qa.renderer.info.render.frame);
 await rest(360);const n=await renders();
 for(const k of [1,2,3])mobile?await pick(k):await key(String(k));
 assert.deepEqual(await read(()=>{const t=qa.depot.game.buses[0].trip;return [t.people,t.peak,t.cost]}),[9,6,2]);
 await look('board');
 await rest(380);assert.equal(n,await renders());
 await pick(9);await rest(580);await shot('ride');
 await click('dbClose');await wait(()=>qa.depot.phase==='pause');
 const age=await read(()=>qa.depot.game.age);
 assert(age>1);await rest(220);assert.equal(age,await read(()=>qa.depot.game.age));
 await click('dbStart');await wait(()=>qa.depot.game.turn===1);
 await pick(2);await click('dbClose');await click('dbExit');
 const first=await save();
 assert.equal(first.dispatch.saved[0].log.length,1);
 await p.reload({waitUntil:'domcontentloaded',timeout:80000});await ready();await open();
 await look('resume');await click('dbGo');
 const second=await read(()=>qa.depot.game);
 assert.equal(second.turn,1);assert.equal(second.people,9);assert.deepEqual(second.buses[0].picks,[1]);
 await pick(10);
 for(let i=1;i<5;i++){
   await pick(1);await pick(9);
   await key('Space');await wait(p=>qa.depot.game.turn>p,i);
 }
 assert.equal(await read(()=>qa.depot.phase),'end');await look('end');
 const end=await save();
 assert.equal(end.dispatch.completed,1);assert.equal(end.dispatch.saved[0],null);
 await click('dbChange');await tap('[data-db-mode="2"]');await click('dbGo');
 assert.equal(await p.locator('.dbCut').count(),3);
 await pick(1);await look('detour');await click('dbClose');await click('dbExit');
 await open(true);await tap('[data-db-mode="0"]');await click('dbGo');
 assert(await read(()=>qa.depot.game.localPair));
 if(!mobile){
   await read(()=>{virtual.write(0);virtual.write(1)});await rest(200);
   await pad(0,13);await pad(0,0);await pad(1,12);await pad(1,0);
   assert.deepEqual(await read(()=>qa.depot.game.buses.map(b=>b.picks)),[[0],[7]]);
   await pad(0,2);await pad(1,2);await read(()=>{virtual.write(0,null);virtual.write(1,null)});
   await wait(()=>qa.depot.phase==='pause');await click('dbStart');
 }
 for(const j of [1,2,3])mobile?await pick(j):await key(String(j));
 for(const j of [5,6,7])mobile?await pick(j,1):await key('qwertyui'[j-1]);
 await look('pair');
 for(const [w,h] of mobile?[[320,568],[568,320],[390,844],[844,390]]:[[1366,768],[1024,700],[920,683]]){
   await resize(w,h);await look('pair'+w);
 }
 await pick(9);await pick(9,1);await wait(()=>qa.depot.game.turn===1);
 assert.equal(await read(()=>qa.depot.game.people),16);
 await click('dbClose');await click('dbExit');
 const shared=await save();
 assert.equal(shared.dispatch.completed,1);assert.equal(shared.dispatch.saved[4].log.length,1);
 assert.equal(await read(()=>qa.renderer.getContext().getError()),0);
 assert.deepEqual(errors,[]);
 console.log('PASS',mobile?'touch':'desktop','trip map, 0 idle redraws, 9 in six seats, pause, restore, finish, detour, dual 16 and save');
}catch(e){await shot('error').catch(()=>{});throw e}
finally{await browser.close();if(server.listening)server.close()}
