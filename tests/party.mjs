import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {testSite,server} from '../web/tests/server.mjs';
import {lap,gates} from '../src/party/circuit.js';

const mobile=process.argv.includes('--mobile'),kind=mobile?'touch':'desktop',dir='.tmp/party-'+kind;
const full=!mobile&&process.argv.includes('--full');
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},
  serviceWorkers:'block',offline:!mobile,hasTouch:mobile,isMobile:mobile,acceptDownloads:false});
const cdp=mobile?await p.context().newCDPSession(p):null,errors=[];
p.setDefaultTimeout(15000);
p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,340))});
p.on('websocket',()=>errors.push('solo network connection'));
const tap=s=>mobile?p.tap(s):p.click(s);
const press=k=>p.keyboard.press(k);
const wait=ms=>p.waitForTimeout(ms);
const active=phase=>p.waitForFunction(v=>qa.party.game?.phase===v,phase);
const next=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
async function shot(name){
  await next();
  const issues=await p.evaluate(()=>{
    const bad=[];
    for(const el of document.querySelectorAll('#party[open] :is(#cupBoard,#cupPlay,button)')){
      if(el.offsetWidth&&el.scrollWidth>el.clientWidth+3)bad.push([el.id||el.innerText,el.scrollWidth,el.clientWidth]);
    }
    if(document.querySelector('#party[data-view="play"]')){
      for(const el of document.querySelectorAll('#cupPlay button,#cupStick,#cupHUD,#cupPrompt,#cupMeter')){
        if(!el.offsetWidth)continue;
        const r=el.getBoundingClientRect();
        if(r.top<0||r.left<0||r.bottom>innerHeight+1||r.right>innerWidth+1)bad.push([el.id,'outside']);
      }
    }
    if(document.querySelector('#party[data-view="setup"]')&&innerWidth>=620&&innerHeight>=360){
      const board=document.getElementById('cupBoard');
      if(board.scrollHeight>board.clientHeight+1)bad.push(['setup scroll',board.scrollHeight,board.clientHeight]);
    }
    return bad;
  });
  assert.deepEqual(issues,[],name);
  await p.screenshot({path:dir+'/'+name+'.jpg',quality:94,scale:'css'});
}
const touch=(type,points=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
async function point(selector,id){
  const b=await p.locator(selector).boundingBox();assert(b,selector);
  return {x:b.x+b.width/2,y:b.y+b.height/2,id};
}
async function open(){
  if(mobile){await tap('#pause');await tap('#partyMenu')}
  else await press('o');
  await p.waitForSelector('#party[data-view="setup"]');
}
async function quit(){
  await tap('#cupPause');await tap('#cupBack');await next();
  assert(await p.evaluate(()=>!qa.party.active&&!qa.party.game&&!qa.keys.size&&!qa.gum.aiming));
}
const current=()=>p.evaluate(()=>[qa.state.hour,qa.state.term.stage,qa.state.gender,qa.state.zoom,
  qa.state.bike,qa.state.skate,qa.foot.x.toFixed(1),qa.foot.z.toFixed(1),qa.state.interior?.id||null,qa.state.academy?.length]);
const expire=()=>p.evaluate(()=>{qa.party.game.left=.016});
try{
  const file=pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
  await p.goto(mobile?(await testSite())+'#qa':file+'#title-qa',{timeout:78000});
  if(mobile)await tap('#startGame');
  else{await tap('#create');await p.fill('#studentName','晴川');await tap('#begin')}
  await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:85000});
  await p.evaluate(()=>{qa.state.cycle=false;qa.visit(2)});
  await wait(550);
  const start=await current();
  if(!mobile){
    await press('n');await tap('[data-do="party"]');
    assert(await p.isVisible('#cupSetup'));await press('Escape');
  }
  await open();await shot('picker');
  await tap('[data-seeker="1"]');await tap('#cupGo');await expire();await active('cover');
  await shot('bike');await tap('[data-act="1"]');await next();
  await tap('[data-act="3"]');
  await p.waitForFunction(()=>qa.party.game.players[0].locked);
  assert(await p.evaluate(()=>qa.party.game.players[0].form===1));
  const old=await p.evaluate(()=>qa.party.game.players[0].x);
  await p.keyboard.down('a');await wait(300);await p.keyboard.up('a');
  assert.equal(await p.evaluate(()=>qa.party.game.players[0].x),old);
  await tap('[data-act="3"]');await wait(250);await tap('[data-act="2"]');
  await p.waitForFunction(()=>qa.party.game.players[0].turn===1);
  if(mobile){
    const stick=await point('#cupStick',1);
    await touch('touchStart',[stick]);await touch('touchMove',[{...stick,x:stick.x+35}]);await wait(400);await touch('touchEnd');
  }else{
    await p.keyboard.down('d');await wait(440);await p.keyboard.up('d');
  }
  assert(await p.evaluate(v=>qa.party.game.players[0].x>v+.25,old));
  await shot('bench');
  await tap('#cupPause');await shot('pause');
  const time=await p.evaluate(()=>qa.party.game.left);await wait(230);assert.equal(await p.evaluate(()=>qa.party.game.left),time);
  await tap('#cupGo');await expire();await active('live');
  await press('x');await press('g');await press('c');await press('m');await press('3');await press('n');
  assert.deepEqual(await current(),start);
  assert(await p.isHidden('#cupGuess'));
  // Reproduce three public discoveries and check that a guess changes
  // neither a player input nor the final standings.
  await p.evaluate(()=>{const g=qa.party.game;g.players[0].found=.25;g.players[1].wait=10;g.elapsed=2});
  await tap('#cupGuessToggle');await shot('spectate');await tap('#cupGuessBody button:nth-of-type(3)');
  assert.match(await p.innerText('#cupGuessToggle'),/已选 · 盆栽/);
  await p.evaluate(()=>Object.assign(qa.party.game.players[2],{found:2.5,form:2}));
  await p.waitForFunction(()=>cupGuessToggle.textContent.includes('猜中了'));
  await tap('#cupGuessToggle');await tap('#cupGuessBody button:nth-of-type(1)');
  await p.evaluate(()=>Object.assign(qa.party.game.players[3],{found:3,form:1}));
  await active('end');
  assert.match(await p.innerText('#cupGuessResult'),/1 \/ 2/);
  await tap('#cupBack');await next();assert.deepEqual(await current(),start);
  console.log('PASS',kind,'campus entry, transform, rotate, lock, movement, pause, input isolation, restore');
  await open();await tap('[data-seeker="0"]');await tap('#cupGo');await expire();
  await active('cover');await shot('blind');await tap('#cupSkip');await active('live');await wait(1020);
  await tap('[data-act="2"]');await p.waitForFunction(()=>qa.party.game.players[0].scan>0);
  await shot('search');
  await p.evaluate(()=>{
    const g=qa.party.game;
    // Place one target in the search cone for a reproducible contact check.
    Object.assign(g.players[1],{x:0,z:-.3,ai:{age:22,move:-1,goal:{x:0,z:-.3}}});
    for(const p of g.players.slice(2))p.found=.1;
  });
  await next();await shot('target');await tap('[data-act="1"]');await active('end');
  assert(await p.evaluate(()=>qa.party.game.players[0].points===100));
  await shot('hide-result');await tap('#cupGo');await active('ready');await quit();
  await open();await tap('[data-mode="race"]');await tap('[data-laps="2"]');await tap('#cupGo');
  await expire();await active('live');await wait(900);
  if(mobile){
    const gas=await point('[data-key=KeyW]',1),boost=await point('[data-key=ShiftLeft]',2);
    await touch('touchStart',[gas]);await touch('touchStart',[gas,boost]);
  }else{
    await p.keyboard.down('w');await p.keyboard.down('Shift');
  }
  await p.waitForFunction(()=>qa.party.game.players[0].boost&&qa.party.game.players[0].speed>15);
  await shot('boost');
  if(full){
    await p.waitForFunction(()=>qa.party.game.players[0].d>=170,null,{timeout:25000});await shot('bend');
    await p.waitForFunction(()=>qa.party.game.players[0].gate===6,null,{timeout:75000});await shot('lap-two');
    await p.waitForFunction(()=>qa.party.game.players[0].finish>0,null,{timeout:85000});
    await p.keyboard.up('Shift');await p.keyboard.up('w');
    assert(await p.evaluate(()=>qa.party.game.players[0].gate===12));
    if(await p.isVisible('#cupSkipWatch'))await tap('#cupSkipWatch');
  }else{
    if(mobile)await touch('touchEnd');
    else{await p.keyboard.up('Shift');await p.keyboard.up('w')}
    await p.evaluate(()=>Object.assign(qa.party.game.players[0],{d:173,gate:1,speed:16}));
    await next();await shot('bend');
    // Sample the last few metres on lap two. The full test drives both laps.
    await p.evaluate(([d,n])=>{
      Object.assign(qa.party.game,{elapsed:80,left:90});
      Object.assign(qa.party.game.players[0],{d:d-1,gate:n-1,speed:18});
    },[2*lap,2*gates.length]);
    await p.waitForSelector('#cupSkipWatch');await tap('#cupSkipWatch');
  }
  await active('end');
  const best=await p.evaluate(()=>qa.party.game.players[0].finish);
  assert(best>45&&best<170);
  assert.equal(await p.evaluate(()=>JSON.parse(window.campusSave()).partyRecords.lap2),best);
  if(full){
    assert.equal(await p.evaluate(()=>JSON.parse(window.campusSave()).partyRecords.lap2Splits.length),12);
    await tap('#raceReview summary');
    assert.equal(await p.locator('#raceReview tr').count(),13);
    assert.match(await p.innerText('#raceReview'),/加速带/);
    await shot('sector-report');await tap('#raceReview summary');
  }
  await shot('race-result');await tap('#cupBack');await next();
  assert.deepEqual(await current(),start);
  assert(await p.evaluate(()=>qa.actor.root.visible&&!qa.party.active&&qa.renderer.getContext().getError()===0));
  console.log('PASS',kind,'blind skip, search, catch, replay, race, boost and restore');
  if(mobile){
    await p.setViewportSize({width:844,height:390});
    await open();await shot('wide');await tap('[data-mode=cup]');await tap('#cupGo');await expire();
    await active('cover');await tap('#cupSkip');await wait(1200);await shot('wide-search');await quit();
  }else{
    await tap('#pause');await tap('#returnTitle');await p.waitForSelector('#resume',{timeout:30000});await tap('#resume');
    await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:85000});
    assert.equal(await p.evaluate(()=>qa.state.partyRecords.lap2),best);
    await open();await tap('[data-mode="race"]');assert.equal(await p.innerText('#cupBest'),'');
    await tap('[data-laps="2"]');assert.match(await p.innerText('#cupBest'),/个人最佳/);
    await press('Escape');
    console.log('PASS title save, reload and separate lap records',best);
    await p.evaluate(()=>qa.enterHall());await wait(400);
    const inside=await current();
    await open();await tap('[data-mode=cup]');await tap('#cupGo');await expire();
    await active('cover');await tap('#cupSkip');await active('live');await expire();await active('break');
    await shot('intermission');await expire();await active('ready');
    assert.equal(await p.evaluate(()=>qa.party.game.kind),'race');await quit();
    assert.deepEqual(await current(),inside);
    console.log('PASS indoor return and intermission');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',kind);
}catch(error){
  console.error(error);
  await p.screenshot({path:dir+'/fail.jpg',quality:91}).catch(()=>{});
  throw error;
}finally{
  if(server.listening)server.close();
  await p.close().catch(()=>{});
  await browser.close();
}
