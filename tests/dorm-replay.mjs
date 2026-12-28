import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile'),folder='.tmp/playback-'+(mobile?'touch':'desktop');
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
    window.setTimeout=(fn,ms,...args)=>delay(fn,(window.qa?.dorm?.view&&[440,530,640,760,780,790,920].some(t=>t===ms||t===ms*2||Math.round(t/4)===ms))?4:ms,...args);
  });
  async function open(){
    if(mobile)await tap('#startGame');
    await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:87000});
    await tap('#pause');await tap('#dormMenu');
    await p.waitForSelector('#dormTable[open]');
  }
  const saved=()=>p.evaluate(()=>JSON.parse(window.campusSave()).dormStats);
  const check=async name=>{
    const e=await p.evaluate(()=>({
      overflow:dtSheet.scrollWidth-dtSheet.clientWidth,
      stage:document.querySelector('.dt-film-stage')?.scrollWidth-document.querySelector('.dt-film-stage')?.clientWidth,
      clip:[...document.querySelectorAll('.dt-film-row .dt-piece')].some(n=>n.getBoundingClientRect().right>dtSheet.getBoundingClientRect().right+1)
    }));
    await shot(name);
    assert(e.overflow<2&&!e.clip&&e.stage<2,JSON.stringify(e));
  };
  const at=()=>p.evaluate(()=>dtFilmStep.valueAsNumber);
  const max=()=>p.evaluate(()=>Number(dtFilmStep.max));
  const go=n=>p.locator('#dtFilmStep').evaluate((node,n)=>{node.value=n;node.dispatchEvent(new Event('input',{bubbles:true}))},n);
  await p.goto(loc+'#qa',{waitUntil:'domcontentloaded',timeout:85000});
  await open();
  const held={mahjong:{v:2,num:1,moves:[],total:[0,0,0,0],rows:[],seed:633},landlord:{v:2,num:1,moves:[],total:[0,0,0],seed:356}};
  await p.evaluate(held=>Object.assign(qa.state.dormStats.held,held),held);
  for(const kind of ['mahjong','landlord']){
    await tap('[data-dt="choose"][data-kind="'+kind+'"]');
    await action('auto');await p.waitForSelector('#dtShade[data-view="end"]',{timeout:23000});
    const original=await saved(),old=await p.evaluate(()=>qa.dorm.view);
    assert(original[kind].record);
    await action('review');await action('playback');
    await check(kind+'-start');
    assert.equal(await at(),0);
    assert.equal(await max(),original[kind].record.moves.length);
    await action('film-auto');await p.waitForFunction(()=>dtFilmStep.value>0);
    await action('film-auto');const j=await at();await p.waitForTimeout(120);assert.equal(await at(),j);
    await action('film-back');assert.equal(await at(),j-1);
    await action('film-next');assert.equal(await at(),j);
    await go(await max());await check(kind+'-end');
    await action('film-prev');await check(kind+'-late');
    if(mobile){
      await p.setViewportSize({width:844,height:390});await go(0);await check(kind+'-wide');
      await p.setViewportSize({width:320,height:568});await check(kind+'-small');
      await p.setViewportSize({width:390,height:844});
    }
    await go(0);await action('film-mine');
    const n=await at();assert(n>0);
    await check(kind+'-mine');await action('film-fork');
    await p.waitForSelector('#dormTable[data-trial]');
    const trial=await p.evaluate(()=>qa.dorm.view);
    assert.equal(trial.turn,0);assert.equal(trial.seq,n);
    await shot(kind+'-trial');await action('pace');await action('auto');
    await p.waitForSelector('.dt-film-delta',{timeout:23000});
    assert.deepEqual(await saved(),original);
    await shot(kind+'-result');
    await action('again');assert.deepEqual(await p.evaluate(()=>qa.dorm.view),trial);
    await action('exit');assert.equal(await at(),n);
    await action('dismiss');assert.deepEqual(await p.evaluate(()=>qa.dorm.view),old);
    await action('dismiss');await action('back');await shot(kind+'-archive');
    assert.deepEqual(await saved(),original);
  }
  const previous=await saved();await action('exit');
  await p.reload({waitUntil:'domcontentloaded',timeout:85000});await open();
  assert.equal(await p.locator('[data-dt="playback"]').count(),2);
  await shot('restored');
  for(const kind of ['mahjong','landlord']){
    await tap('[data-dt="playback"][data-kind="'+kind+'"]');
    await go(0);await action('film-fork');
    assert.equal(await p.evaluate(()=>qa.dorm.view.seq),0);
    await action('exit');await action('dismiss');
    assert.deepEqual(await saved(),previous);
  }
  await tap('[data-dt="choose"][data-kind="mahjong"]');
  assert.equal(await p.evaluate(()=>qa.dorm.view.handNo),1);
  assert.deepEqual(errors,[]);
  console.log('PASS playback, controls, trial fork, re-run, return to real result, held match and history unchanged');
}catch(e){await shot('error');console.error(errors);throw e}
finally{await p.close();await browser.close();if(server.listening)server.close()}
