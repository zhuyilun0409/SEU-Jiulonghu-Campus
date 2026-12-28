import {seatLocal} from '../src/dorm-games/checkpoint.js';
import {scoreCases} from './dorm-score-cases.mjs';
import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile');
const folder='.tmp/dorm-tools-'+(mobile?'touch':'desktop');
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1320,height:790},isMobile:mobile,hasTouch:mobile});
const errors=[];
p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(7000);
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
  const saved=()=>p.evaluate(()=>JSON.parse(window.campusSave()).dormStats);
  const check=async name=>{
    await p.waitForTimeout(180);await shot(name);
    assert(await p.evaluate(()=>dtSheet.clientWidth>=dtSheet.scrollWidth-1&&
      dtHead.scrollWidth-dtHead.clientWidth<=1),'horizontal overflow at '+name);
  };
  const guide=async op=>{
    if(mobile)await doIt('log');
    await doIt(op);
  };
  const closeTable=async()=>{
    await doIt('dismiss');await doIt('exit');await doIt('back');await doIt('exit');
    await p.waitForFunction(()=>!document.querySelector('dialog[open]'));
  };
  const {seed,moves,id}=scoreCases.find(a=>a.test==='many');
  const held={mahjong:{v:2,num:1,seed,moves,total:[0,0,0,0],rows:[]},landlord:{v:2,num:1,seed:341,moves:[],total:[0,0,0]}};
  assert.equal(seatLocal(held,'mahjong','我').game.turn,0);
  await p.evaluate(held=>Object.assign(qa.state.dormStats.held,held),held);
  await tap('#pause');await tap('#dormMenu');await choose('mahjong');
  const game=await read(),v=await saved();
  await tap('#dtHand [data-piece="'+id+'"]');await guide('compare');
  await check('outs');
  assert(await p.locator('.dt-flow details[open] .dt-flow-outs>div').count()>=5);
  await tap('.dt-flow details:last-child summary');await check('better');
  await tap('.dt-flow details:last-child [data-dt=pickDiscard]');
  assert.deepEqual(await read(),game);assert.deepEqual(await saved(),v);
  assert.equal(await p.locator('[data-piece][aria-pressed=true]').count(),1);
  await guide('compare');
  if(mobile){
    await p.setViewportSize({width:320,height:568});await check('tiles-tiny');
    await p.setViewportSize({width:844,height:390});await check('tiles-wide');
    await p.setViewportSize({width:390,height:844});
  }
  await closeTable();await tap('#pause');await tap('#dormMenu');await choose('landlord');
  await tap('[data-bid="3"]');
  await guide('ledger');await check('ledger');
  const left=()=>p.evaluate(()=>Array.from(document.querySelectorAll('.dt-ledger>div>b')).reduce((s,n)=>s+Number(n.textContent),0));
  assert.equal(await left(),34);
  await doIt('dismiss');await doIt('hint');await doIt('go');
  await p.waitForFunction(()=>qa.dorm.view.turn===0);
  const after=await read();await guide('ledger');await check('left');
  assert.equal(await left(),after.players[1].count+after.players[2].count);
  if(mobile){
    await p.setViewportSize({width:320,height:568});await check('small');
    await p.setViewportSize({width:844,height:390});await check('wide');
  }
  await closeTable();
  assert.deepEqual(errors,[]);
  console.log('PASS single-player turn comparison and card count with selection, pause and unchanged hand');
}catch(e){await shot('error').catch(()=>{});console.error(errors);throw e}
finally{await p.close();await browser.close();if(server.listening)server.close()}
