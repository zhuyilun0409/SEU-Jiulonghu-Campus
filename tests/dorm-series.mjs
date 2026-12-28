import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';
import {standings} from '../src/dorm-games/series.js';

const mobile=process.argv.includes('--mobile'),folder='.tmp/series-'+(mobile?'touch':'desktop');
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1320,height:790},isMobile:mobile,hasTouch:mobile});
const errors=[];
p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6700);
const tap=selector=>mobile?p.tap(selector):p.click(selector);
const action=k=>tap('[data-dt="'+k+'"]:visible');
const shot=async name=>{await p.waitForTimeout(225);await p.screenshot({path:folder+'/'+name+'.jpg',quality:93})};
try{
  const loc=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
  await p.addInitScript(()=>{
    // Accelerate just the local bots' pauses. Use real decisions, UI, turn
    // queues, scoring and browser writes. Never inject a result or a hand.
    const delay=window.setTimeout.bind(window);
    window.setTimeout=(fn,ms,...args)=>delay(fn,(window.qa?.dorm?.view?.kind==='mahjong'&&[440,640,790].includes(ms))?4:ms,...args);
  });
  async function open(){
    if(mobile)await tap('#startGame');
    await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:87000});
    await tap('#pause');await tap('#dormMenu');
    await p.waitForSelector('#dormTable[open]');
  }
  const choose=()=>tap('[data-dt="choose"][data-kind="mahjong"]');
  const saved=()=>p.evaluate(()=>JSON.parse(window.campusSave()).dormStats);
  const sum=[0,0,0,0],easts=[];
  await p.goto(loc+'#qa',{waitUntil:'domcontentloaded',timeout:85000});
  await open();await choose();
  for(let k=0;k<16;k++){
    await p.waitForFunction(k=>qa.dorm.view.handNo===k&&qa.dorm.view.phase!=='over',k);
    const g=await p.evaluate(()=>qa.dorm.view);easts.push(g.dealer);
    if(k===2){
      await action('log');await action('scores');
      assert.equal(await p.locator('.dt-register:not(.dt-cap)').count(),2);
      await shot('current');await action('dismiss');
    }
    await action('auto');
    await p.waitForSelector('#dtShade[data-view="end"]',{timeout:31000});
    const {delta,reason}=await p.evaluate(()=>qa.dorm.view);
    for(let i=0;i<4;i++)sum[i]+=delta[i];
    const stats=await saved();
    assert.equal(stats.mahjong.games,k+1);
    assert.deepEqual((k===15?stats.mahjong.last:stats.held.mahjong).total,sum);
    if(k===12||k===15){
      await shot('end'+k);await action('scores');
      const layout=await p.evaluate(()=>{
        const e=document.getElementById('dtSheet'),r=[...e.querySelectorAll('.dt-register:not(.dt-cap)')];
        return {rows:r.length,clip:e.scrollWidth-e.clientWidth,rank:[...e.querySelectorAll('.dt-ladder b')].map(n=>Number(n.textContent))};
      });
      assert.equal(layout.rows,k+1);assert(layout.clip<3);
      assert.deepEqual(layout.rank,standings(sum).map(v=>v.score));
      await shot('ranks'+k);await action('dismiss');
    }
    console.log(k+1,reason,sum);
    if(k===7){
      await action('back');await action('exit');
      await p.reload({waitUntil:'domcontentloaded',timeout:85000});await open();
      await shot('resume');await choose();
    }else if(k<15)await action('again');
  }
  for(let k=0;k<16;k+=4)assert.equal(new Set(easts.slice(k,k+4)).size,4);
  await action('back');
  await shot('hall');await action('last');
  assert.equal(await p.locator('.dt-register:not(.dt-cap)').count(),16);
  assert.equal(await p.locator('.dt-ladder em').count(),4);
  await shot('archive');
  if(mobile){
    await p.setViewportSize({width:844,height:390});await shot('short');
    await p.setViewportSize({width:320,height:568});await shot('tiny');
  }
  await action('dismiss');await choose();
  assert.equal(await p.evaluate(()=>qa.dorm.view.handNo),0);
  assert.deepEqual((await saved()).held.mahjong.total,[0,0,0,0]);
  assert.deepEqual(errors,[]);
  console.log('PASS 16 hands over a real page reload, scores, seat rotation, previous results and next series',sum);
}catch(e){await shot('error');console.error(errors);throw e}
finally{await p.close();await browser.close();if(server.listening)server.close()}
