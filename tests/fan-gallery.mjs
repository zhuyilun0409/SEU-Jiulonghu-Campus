import {examples} from '../src/dorm-games/fan-examples.js';
import {scoreCases} from './dorm-score-cases.mjs';
import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile');
const folder='.tmp/fan-gallery-'+(mobile?'touch':'desktop');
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
  const {seed,moves}=scoreCases.find(a=>a.test==='win');
  const held={mahjong:{v:2,num:1,seed,moves,total:[0,0,0,0],rows:[]}};
  await p.evaluate(held=>Object.assign(qa.state.dormStats.held,held),held);
  await tap('#pause');await tap('#dormMenu');
  const s0=await saved();
  await doIt('atlas');
  await check('catalogue');
  assert.equal(await p.locator('.fb-tier .fb-entry').count(),82);
  await p.fill('#fbSearch','九莲');assert.equal(await p.locator('.fb-entry').count(),1);
  await tap('.fb-entry');await check('nine');await doIt('fb-peek');await check('outs');
  assert.equal(await p.locator('.fb-wait').count(),9);
  for(const b of await p.locator('.fb-wait').all()){
    const id=await b.getAttribute('data-fb');await tap('.fb-wait[data-fb="'+id+'"]');
    assert.equal(await p.getAttribute('.fb-wait[aria-pressed=true]','data-fb'),id);
    assert.match(await p.textContent('.fb-pick'),/九莲宝灯/);
  }
  await doIt('fb-index');
  assert.equal(await p.inputValue('#fbSearch'),'九莲');
  await p.fill('#fbSearch','');
  await p.selectOption('#fbFilter','8');
  assert.equal(await p.locator('.fb-entry').count(),examples.filter(x=>x.points===8).length);
  await p.fill('#fbSearch','十三幺');await doIt('fb-clear');
  await tap('.fb-feature:first-child');
  await tap('.fb-source[data-fb="1"]');await check('no-fan');
  assert.match(await p.innerText('.fb-total'),/未达 8 番/);
  await tap('.fb-source[data-fb="0"]');
  assert.match(await p.innerText('.fb-total'),/和牌者/);
  await doIt('fb-index');
  await p.fill('#fbSearch','十三幺');await tap('.fb-entry');await doIt('fb-peek');await check('thirteen');
  assert.equal(await p.locator('.fb-wait').count(),13);
  if(mobile){
    await p.setViewportSize({width:320,height:568});await check('tiny');
    await p.setViewportSize({width:844,height:390});await check('wide');
    await p.setViewportSize({width:390,height:844});
  }
  await p.keyboard.press('Escape');
  await doIt('fb-quiz');
  let count=0;
  for(let i=0;i<5;i++){
    assert.equal(await p.locator('.fb-answer').count(),3);
    if(!i)await check('quiz');
    await tap('.fb-answer:first-child');
    assert.equal(await p.locator('.fb-answer:disabled').count(),3);
    assert.equal(await p.locator('.fb-answer[data-feedback=fb-pass]').count(),1);
    if(await p.locator('.fb-answer:first-child[data-feedback=fb-pass]').count())count++;
    if(i===1)await check('reveal');
    await doIt('fb-advance');
  }
  await check('result');
  assert.match(await p.innerText('.fb-result'),new RegExp('答对 '+count+' 题'));
  await tap('.fb-detail:first-child');
  await doIt('fb-index');
  assert.equal(await p.locator('.fb-detail').count(),5);
  await doIt('fb-close');
  assert.deepEqual(await saved(),s0);
  await choose('mahjong');
  const g=await read();
  await doIt('rules');await tap('#dtSheet [data-dt="atlas"]');await tap('.fb-feature:last-child');
  await doIt('fb-close');assert.equal(await p.getAttribute('#dtShade','data-view'),'rules');
  assert.equal(await p.locator('#dtSheet .fb-name').count(),0);
  await doIt('dismiss');
  assert.deepEqual(await read(),g);
  await tap('#dtMoves [data-call=win]');await check('scored');
  const original=await p.innerText('#dtSheet');
  const sample=await p.getAttribute('.dt-fanchip','data-fan');
  await tap('.dt-fanchip:first-child');
  assert.equal(await p.textContent('.fb-name h2'),sample);
  await doIt('fb-close');
  assert.equal(await p.innerText('#dtSheet'),original);
  await doIt('again');assert.equal((await read()).handNo,1);
  assert.deepEqual(errors,[]);
  console.log('PASS MCR atlas, 9-way and 13-way waits, 5 quizzes, rules and settlement back to the next hand');
}catch(e){await shot('error').catch(()=>{});console.error(errors);throw e}
finally{await p.close();await browser.close();if(server.listening)server.close()}
