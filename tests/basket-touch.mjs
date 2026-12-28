import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {chromium} from 'playwright-core';
import {testSite,server} from '../web/tests/server.mjs';

const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,serviceWorkers:'block'});
const errors=[];
const touch=await p.context().newCDPSession(p);
const contacts=(type,touchPoints=[])=>touch.send('Input.dispatchTouchEvent',{type,touchPoints});
async function center(selector,id){
  const r=await p.locator(selector).boundingBox();
  return {id,x:r.x+r.width/2,y:r.y+r.height/2};
}
p.on('pageerror',e=>errors.push(e.message));
p.setDefaultTimeout(16000);
mkdirSync('.tmp/half-touch',{recursive:true});
try{
  await p.goto((await testSite())+'#qa');
  await p.tap('#startGame');
  await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:90000});
  for(const [width,height,venue,type] of [[390,844,'gym','practice'],[844,390,'outdoor','bot']]){
    await p.setViewportSize({width,height});
    await p.tap('#pause');await p.tap('#partyMenu');await p.tap('[data-mode="basket"]');
    await p.tap('[data-basket-venue="'+venue+'"]');
    await p.tap('[data-basket-type="'+type+'"]');
    await p.screenshot({path:'.tmp/half-touch/menu-'+venue+'.jpg',quality:94});
    await p.tap('#cupGo');
    await p.waitForFunction(v=>qa.party.game?.court===v&&qa.party.game.phase==='live',venue);
    assert.equal(await p.evaluate(()=>qa.party.game.players.length),type==='bot'?2:1);
    await p.tap('#cupCourtView');
    await p.waitForFunction(()=>qa.party.look.overview&&qa.camera.fov<35.2);
    await p.screenshot({path:'.tmp/half-touch/overview-'+venue+'.jpg',quality:94});
    await p.tap('#cupCourtView');
    await p.waitForFunction(()=>!qa.party.look.overview&&qa.camera.fov>42.8);
    await p.waitForTimeout(690);
    await p.screenshot({path:'.tmp/half-touch/play-'+venue+'.jpg',quality:94});
    if(type==='practice'){
      const stick=await center('#cupStick',0),key=await center('#cupActions [data-act="1"]',1);
      stick.y-=37;
      await contacts('touchStart',[stick]);
      await p.waitForFunction(()=>qa.party.game.players[0].boost&&qa.party.game.players[0].z< -1.81);
      await contacts('touchStart',[stick,key]);
      await p.waitForFunction(()=>qa.party.game.ball.kind==='layup');
      await contacts('touchEnd');
      await p.waitForFunction(()=>qa.party.game.players[0].mt>.55);
      await p.screenshot({path:'.tmp/half-touch/layup-'+venue+'.jpg',quality:94});
      console.log('PASS simultaneous joystick sprint + layup tap');
    }else{
      const key=await center('#cupActions [data-act="1"]',0);
      await contacts('touchStart',[key]);
      await p.waitForFunction(()=>qa.party.game.players[0].motion==='set'&&qa.party.game.players[0].mt>.26);
      assert(await p.isVisible('#cupRelease'));
      await p.screenshot({path:'.tmp/half-touch/timing-'+venue+'.jpg',quality:94});
      await contacts('touchEnd');
      await p.waitForFunction(()=>!!qa.party.game.ball.grade);
      console.log('PASS hold and release on touch');
    }
    await p.waitForFunction(()=>qa.party.game.players[0].shots===1);
    assert.equal(await p.evaluate(()=>qa.renderer.getContext().getError()),0);
    await p.tap('#cupPause');await p.tap('#cupBack');
    await p.waitForFunction(()=>!qa.party.active);
    console.log('PASS mobile web touch',width,height,venue,type,'menu, overview, follow, shot and exit');
  }
  assert.deepEqual(errors,[]);
}catch(error){
  await p.screenshot({path:'.tmp/half-touch/failure.jpg',quality:94}).catch(()=>{});
  throw error;
}finally{await p.close();await browser.close();server.close()}
