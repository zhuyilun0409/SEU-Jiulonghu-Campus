import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile');
const folder='.tmp/court-sites-'+(mobile?'touch':'desktop');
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
  for(const [site,room] of [['桃园篮球场',false],['主馆',true],['橘园篮球场',false]]){
    if(room){
      await p.evaluate(()=>{qa.state.term.stage=3;qa.enterRoom('arena',null,[0,4,0])})
    }else{
      await p.evaluate(()=>qa.blink.open());
      await p.waitForSelector('#blinkWindow[open]');
      await p.fill('#blinkQuery',site);
      await tap('.blinkItem[data-key="out-'+site+'"]');
      assert(await p.evaluate(()=>qa.blink.read().landing?.offset<.34));
      await tap('#blinkGo');
      await p.waitForSelector('#blinkWindow[open]',{state:'hidden',timeout:16000});
    }
    await p.waitForTimeout(520);
    console.log(site,await p.evaluate(()=>[qa.foot.toArray(),document.getElementById('academyLabel').textContent,qa.state.interior?.id]));
    await shot(site);
    await p.waitForSelector('#academyUse:not([hidden])');
    assert.match(await p.innerText('#academyLabel'),/篮球/);
    if(!room)assert.equal(await p.innerText('#area'),site);
    if(mobile)await tap('#academyUse');else await p.keyboard.press('e');
    await tap('#cupGo');
    await p.waitForFunction(()=>qa.party.game?.kind==='basket');
    assert.equal(await p.evaluate(()=>qa.party.game.court),room?'gym':'outdoor');
    await p.waitForTimeout(550);await shot(site+'-play');
    await p.keyboard.press('Escape');await p.waitForTimeout(140);
    await tap('#cupBack');
    await p.waitForFunction(()=>!qa.party.active);
    await p.waitForSelector('#academyUse:not([hidden])');
    assert.equal(await p.evaluate(()=>qa.hall.active),room);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS courts and gym',mobile);
}finally{await p.close();await browser.close();if(server.listening)server.close()}
