import {endgame,endgameSolver,deals,moveEndgame} from '../src/dorm-games/endgame.js';
import {lessons,studyHand} from '../src/dorm-games/tile-school.js';
import {rank} from '../src/dorm-games/deal.js';
import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile');
const folder='.tmp/dorm-study-'+(mobile?'touch':'desktop');
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1320,height:790},isMobile:mobile,hasTouch:mobile});
const errors=[];
p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});p.setDefaultTimeout(7000);
const tap=selector=>mobile?p.tap(selector):p.click(selector);
const shot=name=>p.screenshot({path:folder+'/'+name+'.jpg',quality:94,scale:'css'});
try{
  const loc=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
  await p.goto(loc+'#qa',{waitUntil:'domcontentloaded',timeout:75000});
  if(mobile)await tap('#startGame');
  await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:85000});
  const read=()=>p.evaluate(()=>qa.dorm.view);
  const doIt=x=>tap('[data-dt="'+x+'"]:visible');
  const choose=k=>tap('[data-dt="choose"][data-kind="'+k+'"]');
  const visible=async()=>p.waitForSelector('.dt-study-bar');
  const start=async kind=>{await tap('[data-dt=study][data-kind='+kind+']');await visible()};
  const study=(key,i)=>tap('#dtSheet [data-dt="study-'+key+'"]'+(i===undefined?'':'[data-i="'+i+'"]'));
  const wait=()=>p.waitForFunction(()=>dtSheet.clientWidth+1>=dtSheet.scrollWidth,null,{timeout:1400});
  const snap=async id=>{await p.waitForTimeout(175);await shot(id);await wait()};
  const steps=()=>p.evaluate(()=>qa.state.dormStats.lessons);
  const stored=()=>p.evaluate(()=>JSON.parse(window.campusSave()).dormStats);
  const isFull=process.argv.includes('--full');
  const held={mahjong:{v:2,num:1,moves:[],total:[0,0,0,0],rows:[],seed:633},landlord:{v:2,num:1,moves:[],total:[0,0,0],seed:356}};
  await p.evaluate(held=>Object.assign(qa.state.dormStats.held,held),held);
  await tap('#pause');await tap('#dormMenu');await snap('foyer');
  await start('mahjong');await study('list');await snap('list');await study('jump',0);
  await study('answer',3);await study('confirm');await snap('miss');
  assert.equal((await steps()).mahjong.length,0);await study('retry');
  for(const [i,l] of lessons.entries()){
    const d=studyHand(l);
    assert.equal(await p.locator('#dtSheet h2').first().textContent(),l.name);
    if(i===0||i===2||i===8)await study('clue');
    if(d.target==null){
      const card=d.hand.find(id=>rank(id)===d.choices[0]);
      await study('cut',card);
    }else await study('answer',d.choices[0]);
    if([0,2,6,8,11].includes(i))await snap('tile'+i);
    await study('confirm');
    await p.waitForSelector('.dt-study-result');
    assert((await steps()).mahjong.includes(i));
    if([0,2,6,8,11].includes(i))await snap('answer'+i);
    if(i<lessons.length-1)await study('jump',i+1);
  }
  await doIt('dismiss');await start('landlord');await snap('card0');
  await study('card',endgame(deals[0].deal).players[0].hand.at(-1));await study('play');
  await p.waitForSelector('.dt-study-result');
  assert.equal((await steps()).landlord.length,0);await snap('loss');
  await study('undo');await study('clue');await study('clue');await snap('clue');
  await study('play');await study('undo');await p.waitForTimeout(690);assert.equal(await p.locator('[data-dt=study-card]:enabled').count(),3);
  const tests=isFull?deals.map((_,i)=>i):[0,6,8,10,11];
  for(const j of tests){
    const d=deals[j];
    await study('list');await study('jump',j);
    const solver=endgameSolver(),g=endgame(d.deal);
    while(g.phase==='play'){
      const a=solver.ask(g);
      if(g.turn===0){
        await p.waitForFunction(()=>dtSheet.querySelector('[data-dt="study-card"]:enabled'));
        if(a.cards.length){
          for(const card of a.cards)await study('card',card);
          if(g.seq===0&&[6,8,10,11].includes(j))await snap('card'+j);
          await study('play');
        }else await study('pass');
      }
      assert(moveEndgame(g,a.cards));
    }
    await p.waitForSelector('.dt-study-result');
    assert((await steps()).landlord.includes(j));
    if([6,8,10,11].includes(j))await snap('won'+j);
  }
  await doIt('dismiss');
  const save=await stored();
  assert.deepEqual(save.held,held);
  assert(!save.mahjong.games&&!save.landlord.games);
  assert.equal(save.lessons.mahjong.length,12);assert.equal(save.lessons.landlord.length,tests.length);
  await doIt('exit');await p.waitForTimeout(180);await p.reload({waitUntil:'domcontentloaded',timeout:70000});
  if(mobile)await tap('#startGame');
  await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:85000});
  assert.deepEqual((await stored()).held,held);assert.deepEqual(await steps(),save.lessons);
  await tap('#pause');await tap('#dormMenu');await snap('complete');
  await start('mahjong');await study('list');await study('jump',11);
  for(const [width,height] of [[320,575],[844,390],[667,375],[393,852]]){
    await p.setViewportSize({width,height});await snap('screen'+width);
  }
  await p.keyboard.press('Escape');await p.waitForSelector('#dtHall');await doIt('exit');
  assert.deepEqual(errors,[]);
  console.log('PASS national scoring lessons',save.lessons.mahjong.length,'landlord puzzles',save.lessons.landlord.length,'retry, undo, deterministic defense, restore, no regular stats or checkpoint changed');
}catch(e){await shot('failed').catch(()=>{});throw e}
finally{await p.close();await browser.close();if(server.listening)server.close()}
