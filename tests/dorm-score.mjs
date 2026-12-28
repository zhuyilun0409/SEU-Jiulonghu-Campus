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
const folder='.tmp/dorm-score-'+(mobile?'touch':'desktop');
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
  for(const {seed,moves,id,test} of scoreCases){
    const seq=moves.length;
    const held={mahjong:{v:2,num:1,seed,moves,total:[0,0,0,0],rows:[]}};
    const local=seatLocal(held,'mahjong','我'),g=local.game;
    assert.equal(g.seq,seq);
    assert.equal(g.turn,0);
    await p.evaluate(held=>{qa.state.dormStats.held.mahjong=held.mahjong},held);
    await tap('#pause');await tap('#dormMenu');await choose('mahjong');
    assert.equal((await read()).seq,seq);
    if(id!=null)await tap('#dtHand [data-piece="'+id+'"]');
    await doIt(id!=null?'waits':'bidScore');await p.waitForTimeout(200);
    const body=await p.textContent('#dtSheet');
    assert.match(body,({self:/只够自摸/,claim:/可点和，自摸不足/,low:/还差 1 番/,win:/可和 /,many:/点和/})[test]);
    if(test==='many'){
      assert(await p.locator('.dt-wait-list details').count()>=4);
      await tap('.dt-wait-list details:last-child summary');
    }
    await shot(test);
    assert.equal((await read()).seq,seq);
    assert(await p.evaluate(()=>dtSheet.scrollWidth<=dtSheet.clientWidth+1));
    await doIt('dismiss');await doIt('exit');await doIt('back');await doIt('exit');
    await p.waitForFunction(()=>!document.querySelector('dialog[open]'));
  }
  assert.deepEqual(errors,[]);
  console.log('PASS 5 seeded public wait forecasts, both kinds of one-sided wait, 7 fan, winning score, multi-wait accordion');
}catch(e){await shot('failed').catch(()=>{});throw e}
finally{await p.close();await browser.close();if(server.listening)server.close()}
