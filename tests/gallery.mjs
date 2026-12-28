import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile');
const folder='.tmp/gallery-'+(mobile?'mobile':'desktop');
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

import {library} from '../src/gallery/data.js';
import {stampIds} from '../src/activity-stamps.js';
const ids=library.map(row=>row[0]);
assert.equal(ids.length,stampIds.length);
assert.equal(ids.length,new Set(ids).size);
const open=async()=>{
 if(mobile){await tap('#pause');await tap('#openGallery')}else await key('Shift+o');
 await p.waitForSelector('#activityBook[open]');await pause(70);
};
const pick=id=>tap('#gbList [data-game="'+id+'"]');
const tab=name=>tap('#gbTabs [data-filter="'+name+'"]');
const selected=()=>p.locator('#gbList [aria-pressed=true]').getAttribute('data-game');
const screen=async()=>{
 const fails=await p.evaluate(()=>{
  const errors=[];
  for(const k of [activityBook,gbPage,gbHead,gbBar,gbBody,gbFocus,gbList]){
   if(k.scrollWidth>k.clientWidth+1)errors.push(k.id+' clips '+(k.scrollWidth-k.clientWidth));
  }
  for(const k of [gbClose,gbAlbum,gbQuery,gbLaunch,gbStar,gbRandom,gbMeet]){
   const r=k.getBoundingClientRect(),top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
   if(r.left<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||r.top<-.5||!k.contains(top))errors.push([k.id,r.toJSON(),top?.id]);
  }
  if(gbLaunch.offsetHeight<31||gbStar.offsetHeight<27)errors.push('small button');
  return errors;
 });assert.deepEqual(fails,[],JSON.stringify([p.viewportSize(),await selected(),fails]));
};
const closeModal=async id=>{
 const modals={fair:['fairDesk','fairDesk [data-f=close]'],gala:['gaDesk','gaClose'],football:['fcDesk','fcLeaveMenu'],ink:['inkDesk','inkClose'],nook:['nkStudio','nkClose'],cats:['ctDesk','ctExit'],dispatch:['dbDesk','dbClose'],shuttle:['birdDesk','bfClose'],ascent:['booksDesk','baClose'],mailRide:['postDesk','pmClose'],lantern:['lanternDoor','llClose'],nightwatch:['watchDoor','nwClose'],
 angling:['fishClub','afClose'],putting:['puttDoor','pgClose'],canteenRush:['kitchenDoor','ktClose'],
 trial:['duelSession','trLeave'],kite:['kiteSession','kiteClose'],disc:['lawnHub','lfClose'],photoQuiz:['photoChallenge','photoClose']};
 if(id.startsWith('party:')){
  await p.waitForSelector('#party[open][data-view="setup"]');
  assert.equal(await p.getAttribute('#party [data-mode="'+id.slice(6)+'"]','aria-pressed'),'true');
  await tap('#cupBack');await p.waitForFunction(()=>!qa.party.active);
 }else if(id.startsWith('table')){
  await p.waitForFunction(()=>qa.dorm.view?.turn===0);
  assert.equal(await p.locator('#dormTable').getAttribute('data-kind'),id==='tableTile'?'mahjong':'landlord');
  for(const name of ['exit','back','exit'])await tap('#dormTable [data-dt="'+name+'"]:visible');
 }else if(id==='site:range'){
  await p.waitForSelector('#handset [data-do="go:range"]');await route('pin:range');
 }else{
  const [dialog,exit]=modals[id];await p.waitForSelector('#'+dialog+'[open]');
  await tap('#'+exit);
 }
 await p.waitForFunction(()=>!document.querySelector('dialog[open]'));await pause(100);
};
try{
 const loc=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
 await p.goto(loc+'#qa',{waitUntil:'domcontentloaded',timeout:76000});await ready();
 await pause(450);await open();await shot('overview');
 assert.equal(await p.locator('#gbList button').count(),ids.length);
 assert.equal(await p.locator('#gbList strong:visible').count(),0);
 assert.equal(await p.locator('#gbList em:visible').count(),0);
 assert.equal(await p.locator('#gbList i:visible').count(),library.filter(g=>g[5]).length);
 if(!mobile){
  await key('ArrowRight');assert.equal(await selected(),ids[1]);
  await key('ArrowDown');assert.equal(await selected(),ids[4]);
  await key('/');assert(await p.evaluate(()=>document.activeElement===gbQuery));
 }
 await p.fill('#gbQuery','篮球 三分');assert.equal(await selected(),'party:basket');
 await p.evaluate(()=>gbQuery.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true,isComposing:true})));
 assert(await p.isVisible('#activityBook'));await key('Escape');
 assert.equal(await p.inputValue('#gbQuery'),'');
 await p.fill('#gbQuery','不存在的活动');await tap('#gbReset');await screen();
 await tab('常玩');await tap('#gbReset');await tab('联机');await shot('multiplayer');
 assert.equal(await p.locator('#gbList button').count(),library.filter(g=>g[5]).length);
 const before=await selected();await tap('#gbRandom');assert.notEqual(await selected(),before);
 assert.match(await p.innerText('#gbIntro'),/局域网/);
 await tab('全部');
 for(const [w,h] of mobile?[[320,568],[568,320],[844,390],[768,1024],[390,844]]:[[800,600],[1366,768],[1320,780]]){
  await p.setViewportSize({width:w,height:h});await pause(140);
  for(const id of ids){
   await p.evaluate(id=>document.querySelector('#gbList [data-game="'+id+'"]').click(),id);await screen();
  }
  console.log('layout',w,h);
 }
 for(const id of ids){
  await pick(id);assert.equal(await selected(),id);
  await tap('#gbStar');assert.equal(await p.getAttribute('#gbStar','aria-pressed'),'true');
 }
 await tab('常玩');assert.equal(await p.locator('#gbList button').count(),ids.length);
 await p.evaluate(async()=>{for(const img of gbList.querySelectorAll('img')){img.loading='eager';await img.decode();if(img.naturalWidth<250)throw Error('broken cover')}});
 await shot('stars');await tap('#gbAlbum');
 await p.waitForSelector('#handset[open]');await route('selectGames:liked');
 assert.equal(await p.locator('#hScreen .h-play-start').count(),ids.length);
 await route('selectGames:all');await route('browseGallery');await p.waitForSelector('#activityBook[open]');
 await tap('#gbClose');await p.waitForSelector('#handset[open]');await route('dismiss');
 await p.reload({waitUntil:'domcontentloaded'});await ready();await pause(370);await open();await tab('常玩');
 assert.equal(await p.locator('#gbList button').count(),ids.length);
 await tap('#gbStar');assert.equal(await p.locator('#gbList button').count(),ids.length-1);
 await tab('全部');await tap('#gbClose');
 if(mobile){await p.waitForSelector('#panel[open]');await key('Escape')}
 await p.waitForFunction(()=>!document.querySelector('dialog[open]'));
 console.log('stars persisted',ids.length);
 for(const id of ids){
  await open();await pick(id);assert.equal(await selected(),id);
  if(id==='party:basket'&&!mobile)await key('Enter');else await tap('#gbLaunch');
  await closeModal(id);
  if(id!=='site:range')assert.equal(await p.evaluate(()=>qa.state.handset.recentGames.at(-1)),id);
  console.log('opened',id);
 }
 await open();await tab('最近');
 assert.equal(await selected(),ids.at(-1));assert.equal(await p.locator('#gbList button').count(),8);
 await tab('继续');await shot('resume');assert.equal(await p.locator('#gbList button').count(),2);
 assert.match(await p.innerText('#gbLaunch'),/继续牌局/);
 await tap('#gbLaunch');await closeModal('tableTile');
 if(!mobile){await key('o');await p.waitForSelector('#party[open]');await tap('#cupBack')}
 assert.deepEqual(errors,[]);console.log('PASS',ids.length,'activities, layouts, IME, offline covers, stars, recents, back, resume');
}catch(e){await shot('error');console.error(await p.evaluate(()=>document.querySelector('dialog[open]')?.id),errors);throw e}
finally{await p.close();await browser.close();if(server.listening)server.close()}
