import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import {testSite,server} from '../web/tests/server.mjs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';

const mobile=process.argv.includes('--mobile');
const dir='.tmp/display'+(mobile?'-touch':'-keyboard');
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},hasTouch:mobile,isMobile:mobile,
  deviceScaleFactor:mobile?2:1,serviceWorkers:'block',reducedMotion:'reduce'});
p.setDefaultTimeout(12000);
const errors=[];
p.on('pageerror',e=>errors.push(e.message.slice(0,148)));
const shot=k=>p.screenshot({path:dir+'/'+k+'.jpg',quality:95,scale:'css'});
const tap=s=>mobile?p.tap(s):p.click(s);
try{
  const page=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
  await p.goto(page+'#qa');
  if(mobile)await p.tap('#startGame');
  await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:90000});
  const key=code=>p.keyboard.press(code);
  const start=async mode=>{
    await tap('#pause');await tap('#partyMenu');await tap('[data-mode="'+mode+'"]');
  };
  const read=()=>p.evaluate(()=>{
    const m=document.getElementById('fps'),r=m.getBoundingClientRect();
    return {host:m.parentElement.id,hidden:m.hidden,text:m.textContent,seen:r.width>0&&r.height>0&&r.top>0&&r.bottom<innerHeight&&r.left>=0&&r.right<=innerWidth};
  });
  const check=async(id,k)=>{
    if((await read()).hidden)await key('F3');
    await p.waitForFunction(owner=>{
      const node=document.getElementById('fps');
      return !node.hidden&&node.parentNode.id===owner&&/^\d+ FPS/.test(node.textContent);
    },id);
    const m=await read();assert(m.seen,k);await shot(k);
    await key('F3');assert((await read()).hidden);
    await key('F3');assert(!(await read()).hidden);
    console.log(k,m.text);
  };
  await check('','campus');
  await start('basket');await tap('[data-basket-type="three"]');
  await tap('#cupGo');await p.waitForFunction(()=>qa.party.game?.phase==='live');
  await check('party','hoops');
  await tap('#cupPause');await tap('#cupBack');
  await p.waitForFunction(()=>!qa.party.active);
  await tap('#pause');await tap('#lawnMenu');await tap('[data-relay="practice"]');await tap('#lfStart');
  await check('discHud','relay');
  await tap('#lfPause');await tap('#lfHome');
  await tap('#pause');await tap('#kiteMenu');await tap('#kiteFree');
  await check('kite3dHud','kite');
  await tap('#kite3dExit');await check('','return');
  await start('cup');await tap('[data-seeker="1"]');await tap('#cupGo');
  const phase=async(kind,phase)=>{
    await p.waitForFunction(([k,s])=>qa.party.game?.kind===k&&qa.party.game.phase===s,[kind,phase]);
    await p.evaluate(()=>{qa.party.game.left=.014});
  };
  await phase('hide','ready');await phase('hide','cover');await phase('hide','live');
  await p.waitForFunction(()=>qa.party.game.phase==='break');
  assert.equal(await p.evaluate(()=>qa.state.partyRecords.hideBest),100);
  await shot('hide');await phase('hide','break');
  await phase('race','ready');await phase('race','live');
  await p.waitForFunction(()=>qa.party.game.phase==='end');
  assert.equal(await p.evaluate(()=>qa.state.partyRecords.cupBest),100);
  await shot('cup');
  await p.reload();if(mobile&&await p.isVisible('#startGame'))await tap('#startGame');
  await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:90000});
  assert.deepEqual(await p.evaluate(()=>[qa.state.partyRecords.hideBest,qa.state.partyRecords.cupBest]),[100,100]);
  await tap('#pause');await tap('#duelMenu');await tap('#duelStart');
  await check('duelSession','duel');
  assert.deepEqual(errors,[]);console.log('PASS F3, 4 HUDs, game transitions and complete double-cup record on reload');
}catch(e){
  console.log(errors,await p.evaluate(()=>({fps:document.getElementById('fps')?.outerHTML,
    phase:qa.party.game?.phase,open:[...document.querySelectorAll('dialog[open]')].map(x=>x.id)})).catch(()=>null));
  await shot('failed').catch(()=>{});throw e;
}finally{await p.close();await browser.close();if(server.listening)server.close()}
