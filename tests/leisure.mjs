import {stampIds} from '../src/activity-stamps.js';
import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile');
const folder='.tmp/leisure-'+(mobile?'touch':'desktop');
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
  const go=id=>tap('#handset [data-do="'+id+'"]');
  const launch=async()=>{
    if(mobile)await tap('#handsetToggle');else await p.keyboard.press('n');
    await go('leisure:all');
    await p.waitForSelector('#hScreen[data-page="leisure"] .h-play-hero');
  };
  const layout=async()=>{
    assert(await p.evaluate(()=>['hScreen','hShell','hBar','hHeading'].every(id=>{
      const n=document.getElementById(id);
      return n.scrollWidth<=n.clientWidth+1;
    })));
  };
  const exit=async()=>{
    for(const btn of ['exit','back','exit'])await tap('#dormTable [data-dt="'+btn+'"]:visible');
    await p.waitForFunction(()=>!document.querySelector('dialog[open]'));await p.waitForTimeout(120);
  };
  await launch();
  await layout();await shot('home');
  assert.equal(await p.locator('#hScreen .h-play-start').count(),stampIds.length);
  await go('selectGames:liked');await p.waitForSelector('.h-play-empty');await go('selectGames:all');
  for(const key of ['disc','tableTile','party:rush'])await go('likeGame:'+key);
  await go('selectGames:liked');
  assert.equal(await p.locator('#hScreen .h-play-start').count(),3);
  await go('tableTile');await p.waitForFunction(()=>qa.dorm.view?.turn===0);
  const hand=await p.evaluate(()=>qa.dorm.view.players[0].hand);
  assert.equal(hand.length,14);
  await exit();await launch();await go('tablePoker');
  await p.waitForFunction(()=>qa.dorm.view?.turn===0);await exit();
  const resume=await p.evaluate(()=>JSON.parse(window.campusSave()).dormStats.held);
  assert(resume.mahjong&&resume.landlord);
  await p.reload({waitUntil:'domcontentloaded',timeout:60000});
  if(mobile)await tap('#startGame');
  await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:85000});
  await launch();
  await p.waitForSelector('.h-play-start em');
  assert.equal(await p.locator('#hScreen .h-play-start em').count(),2);
  await shot('return');await go('tableTile');
  await p.waitForFunction(()=>qa.dorm.view?.turn===0);
  assert.deepEqual(await p.evaluate(()=>qa.dorm.view.players[0].hand),hand);
  await exit();
  await p.evaluate(()=>{
    const s=qa.state;
    s.handset.dark='dark';
    Object.assign(s,{kiteBest:662,photoBest:450,photoCorrect:4,
      partyRecords:{lap1:87.45,lap2:147.88,rushNormal:98.179,rushLate:86.527,shootGym:7,shootOutdoor:6},
      discStats:{games:2,chain:5,score:825},
      rangeBests:{'bow-fixed-25':62,'pistol-signal-18':92}
    });
    s.duel.record={wind1:[9,15]};
    Object.assign(s.dormStats.mahjong,{games:60,matches:3,firsts:2,high:32});
    Object.assign(s.dormStats.landlord,{games:4,won:3});
  });
  await launch();await go('selectGames:liked');
  assert.equal(await p.locator('.h-play-row').count(),3);
  await shot('starred');await go('likeGame:disc');assert.equal(await p.locator('.h-play-row').count(),2);
  await go('selectGames:best');await layout();await shot('best');
  const body=await p.innerText('#hScreen');
  for(const word of ['825 分','32 番','3 胜','662 分','92 环','9 胜','6 球','98.18 秒','147.88 秒','450 分'])assert(body.includes(word),word+' missing from '+body);
  assert(!body.includes('undefined'));
  await p.setViewportSize({width:320,height:595});await layout();await shot('small');
  await p.setViewportSize({width:844,height:390});await layout();await shot('wide');
  await go('party:basket');await p.waitForSelector('#party[open][data-view="setup"]');
  await tap('#cupBack');await p.waitForFunction(()=>!qa.party.active);
  assert.deepEqual(errors,[]);
  console.log('PASS leisure, all games, favourites, ten scores, 2 held tables, full reload, returning to exact 14 tiles, small layouts');
}catch(e){await shot('failed').catch(()=>{});throw e}
finally{await p.close();await browser.close();if(server.listening)server.close()}
