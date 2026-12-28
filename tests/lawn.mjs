import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile');
const folder='.tmp/lawn-'+(mobile?'touch':'desktop');
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1320,height:790},isMobile:mobile,hasTouch:mobile});
const errors=[];
p.on('pageerror',e=>{console.error(e);errors.push(e.message)});p.setDefaultTimeout(7000);
const tap=selector=>mobile?p.tap(selector):p.click(selector);
const shot=name=>p.screenshot({path:folder+'/'+name+'.jpg',quality:94,scale:'css'});
try{
  const loc=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
  await p.goto(loc+'#qa',{waitUntil:'domcontentloaded',timeout:75000});
  if(mobile)await tap('#startGame');
  await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:85000});
  const cdp=mobile?await p.context().newCDPSession(p):null;
  async function hold(selector){
    if(!mobile){
      if(selector==='#lfThrow'){await p.keyboard.down('Space');return ()=>p.keyboard.up('Space')}
      const key=selector.includes('-1')?'a':'d';
      await p.keyboard.down(key);return ()=>p.keyboard.up(key);
    }
    const r=await p.locator(selector).boundingBox();
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width*.5,y:r.y+r.height*.5,id:21}]});
    return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  const phase=val=>p.waitForFunction(s=>qa.lawn.game?.phase===s,val);
  const check=async selector=>{
    const r=await p.locator(selector).boundingBox();
    assert(r&&r.x>=0&&r.y>=0&&r.x+r.width<=p.viewportSize().width+.5&&r.y+r.height<=p.viewportSize().height+.5,selector+' cropped '+JSON.stringify(r));
  };
  if(mobile){
    await tap('#handsetToggle');await tap('#handset [data-do="search"]');await p.fill('#hQuery','飞盘');
    await tap('#hResults [data-do="disc"]');
  }else{
    await p.evaluate(()=>qa.blink.open());await p.waitForSelector('#blinkWindow[open]');
    await p.fill('#blinkQuery','飞盘');
    await tap('.blinkItem[data-key="out-中央大草坪 · 飞盘接力"]');await tap('#blinkGo');
    await p.waitForSelector('#blinkWindow[open]',{state:'hidden',timeout:14000});
    await p.waitForSelector('#academyUse:not([hidden])');await p.waitForTimeout(780);await shot('spot');
    assert.match(await p.innerText('#academyLabel'),/飞盘/);await p.keyboard.press('e');
  }
  await p.waitForSelector('#lawnHub[open]');
  await shot('choose');await check('#lfStart');
  await tap('[data-skin="1"]');await tap('[data-relay="practice"]');
  if(mobile){
    await p.setViewportSize({width:844,height:390});await p.waitForTimeout(219);await shot('choose-wide');await check('#lfStart');
    await p.setViewportSize({width:390,height:844});
  }
  await tap('#lfStart');await phase('ready');await p.waitForTimeout(840);
  await check('#lfThrow');await check('#lfMeter');await shot('aim');
  const toss=async shoot=>{
    const up=await hold('#lfThrow');
    await p.waitForFunction(()=>qa.lawn.game?.charge);
    if(shoot){await p.waitForTimeout(158);await shot('coil')}
    await p.waitForFunction(()=>qa.lawn.game.power>=qa.lawn.game.ideal-.012);
    await up();
  };
  await toss(true);await phase('out');await p.waitForTimeout(128);await shot('throw');
  await phase('turn');await p.waitForTimeout(112);await shot('target');
  await phase('back');await p.waitForTimeout(250);await shot('back');
  const release=await hold('#discHud [data-dir="1"]');
  await p.waitForFunction(()=>qa.lawn.game.x>=.7);
  await release();
  await phase('catch');await shot('catch');
  await phase('ready');assert.equal(await p.evaluate(()=>qa.lawn.game.caught),1);
  await p.evaluate(()=>{qa.state.hour=19.6});await p.waitForTimeout(531);await shot('night');
  if(mobile){await p.setViewportSize({width:844,height:390});await p.waitForTimeout(620);await shot('wide')}
  const cancel=await hold('#lfThrow');
  await p.waitForFunction(()=>qa.lawn.game.charge);
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
  await cancel();await p.waitForSelector('#lawnHub[open]');
  await shot('pause');
  const sleep=await p.evaluate(()=>qa.lawn.game.elapsed);
  await p.waitForTimeout(503);
  assert.equal(sleep,await p.evaluate(()=>qa.lawn.game.elapsed));
  await tap('#lfContinue');await p.waitForTimeout(161);
  assert.equal(await p.evaluate(()=>qa.lawn.game.thrown),1);
  await tap('#lfPause');await tap('#lfAgain');await phase('ready');
  assert.equal(await p.evaluate(()=>qa.lawn.game.thrown),0);
  await p.evaluate(()=>{qa.state.hour=16.7});
  await tap('#lfPause');await tap('#lfHome');
  await p.waitForFunction(()=>!qa.lawn.active);
  await p.waitForSelector('#academyUse:not([hidden])');await tap('#academyUse');
  await tap('[data-relay="challenge"]');await tap('#lfStart');await phase('ready');
  await p.waitForTimeout(529);await shot('challenge');
  assert.equal(await p.evaluate(()=>qa.lawn.game.playTime),0);
  await toss(false);
  await phase('out');
  // End the clock mid-flight. The already airborne disc must still count.
  await p.evaluate(()=>qa.lawn.game.playTime=59.89);
  await phase('back');
  const release2=await hold('#discHud [data-dir="1"]');
  await p.waitForFunction(()=>qa.lawn.game.x>=1.07);
  await release2();
  await phase('end');await p.waitForSelector('#lawnHub[open]');await shot('result');
  const stats=await p.evaluate(()=>JSON.parse(campusSave()).discStats);
  assert.equal(stats.games,1);assert.equal(stats.passes,1);assert.equal(stats.chain,1);assert(stats.score>=160);
  await tap('#lfContinue');await phase('ready');
  assert.equal(await p.evaluate(()=>qa.lawn.game.score),0);
  await tap('#lfPause');await tap('#lfHome');
  await p.waitForTimeout(635);await shot('exit');
  const back=await p.evaluate(()=>({root:qa.scene.getObjectByName('中央大草坪 · 飞盘接力')?.name||'',actor:qa.actor.root.visible,people:qa.scene.getObjectByName('同学 · 日常').visible,err:qa.renderer.getContext().getError()}));
  assert.deepEqual(back,{root:'',actor:true,people:true,err:0});
  await tap('#academyUse');await tap('#lfKite');
  await p.waitForSelector('#kiteSession[open]');await tap('#kiteClose');
  assert.deepEqual(errors,[]);console.log('PASS lawn',mobile,stats);
}catch(error){
  console.log(await p.evaluate(()=>({g:qa?.lawn?.game,visible:[...document.querySelectorAll('dialog[open]')].map(x=>x.id)})).catch(()=>null));
  await shot('error').catch(()=>{});throw error
}finally{await p.close();await browser.close();if(server.listening)server.close()}
