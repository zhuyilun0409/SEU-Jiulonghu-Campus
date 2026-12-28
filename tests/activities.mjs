import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile');
const folder='.tmp/activities-'+(mobile?'touch':'desktop');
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
  const open=async()=>{
    if(!await p.isVisible('#handset[open]')){
      if(mobile)await tap('#handsetToggle');else await p.keyboard.press('n');
      await tap('#handset [data-do="search"]');
    }
  };
  for(const [word,id] of Object.entries({'打球':'party:basket','篮球':'party:basket','上篮':'party:basket',
    '跑酷':'party:rush','早八':'party:rush','射箭':'site:range','打靶':'site:range','飙车':'party:race',
    '赛车':'party:race','捉迷藏':'party:hide','异能':'party:duel','风筝':'kite','猜图':'photoQuiz'})){
    await open();await p.fill('#hQuery',word);
    const selector='#hResults [data-do="'+id+'"]';
    assert(await p.isVisible(selector),word+' not linked to '+id);
    if(['打球','上篮','跑酷','射箭','飙车'].includes(word))continue;
    if(word==='篮球')await shot('basket-search');
    await tap(selector);
    if(id.startsWith('party:')){
      await p.waitForSelector('#party[open][data-view="setup"]');
      assert.equal(await p.getAttribute('#party [data-mode="'+id.slice(6)+'"]','aria-pressed'),'true');
      await tap('#cupBack');await p.waitForFunction(()=>!qa.party.active);
    }else if(id==='site:range'){
      await p.waitForSelector('#handset [data-do="go:range"]');
      await tap('#handset [data-do="pin:range"]');
      assert.match(await p.evaluate(()=>qa.state.pin[0]),/射箭|靶/);
    }else if(id==='kite'){
      await p.waitForSelector('#kiteSession[open]');await tap('#kiteClose');
    }else{
      await p.waitForSelector('#photoChallenge[open]');await tap('#photoClose');
    }
    await p.waitForFunction(()=>!document.querySelector('dialog[open]'));
    console.log('PASS',word,id);
  }
  assert.deepEqual(errors,[]);
}catch(e){await shot('error');console.error(errors);throw e}
finally{await p.close();await browser.close();if(server.listening)server.close()}
