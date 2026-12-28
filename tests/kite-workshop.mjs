import './chrome-shutdown.mjs';
import {kiteRing} from '../src/kite/model.js';
import {testSite,server} from '../web/tests/server.mjs';
import {mkdirSync} from 'node:fs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

const mobile=process.argv.includes('--mobile');
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},isMobile:mobile,hasTouch:mobile});
const errors=[];page.on('pageerror',error=>errors.push(error.message));page.setDefaultTimeout(15000);
const click=selector=>mobile?page.tap(selector):page.click(selector);
const folder='.tmp/kite-workshop-'+(mobile?'touch':'desktop');
mkdirSync(folder,{recursive:true});
const shot=name=>page.screenshot({path:folder+'/'+name+'.jpg',quality:93,scale:'css'});
const cdp=await page.context().newCDPSession(page);
try{
  await page.goto((mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href)+'#qa',{timeout:90000});
  if(mobile)await page.tap('#startGame');
  await page.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:90000});
  const point=await page.evaluate(()=>{const a=.063,v=302;return {x:Math.sin(a)*v,z:Math.cos(a)*v}});
  await page.evaluate(({x,z})=>qa.teleport(['中央大草坪 · 风筝区',x,z,0]),point);
  await page.waitForFunction(()=>!document.getElementById('kiteUse').hidden);
  await page.keyboard.press('e');await page.waitForSelector('#kiteSession[open]');
  assert.equal(await page.locator('#kitePatterns [data-pattern]').count(),4);
  await shot('start');
  if(!mobile){
    for(const id of ['star','swallow','ginkgo']){
      await click('[data-pattern="'+id+'"]');await page.waitForTimeout(88);await shot('style-'+id);
    }
  }
  await click('[data-pattern="ginkgo"]');await click('[data-kite-part="base"]');
  await click('#kitePalette [data-color="#e68d36"]');await click('[data-kite-part="tail"]');
  await click('#kitePalette [data-color="#e06d59"]');
  await click('[data-kite-part="brush"]');await click('[data-color="#273b72"]');
  await page.fill('#kiteName','金陵蝶');
  await page.locator('#kiteLength').focus();await page.keyboard.press('End');
  await page.locator('#kiteEditor').scrollIntoViewIfNeeded();
  const r=await page.locator('#kiteEditor').boundingBox();
  const x=r.x+r.width*.5,y=r.y+r.height*.43;
  const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  if(mobile)await touch('touchStart',{x:x-r.width*.12,y,id:1});else {await page.mouse.move(x-r.width*.12,y);await page.mouse.down()}
  for(let i=0;i<=21;i++){
    const dx=x+r.width*(i-10.5)*.012,dy=y+r.height*Math.sin(i*.45)*.06;
    if(mobile)await touch('touchMove',{x:dx,y:dy,id:1});else await page.mouse.move(dx,dy);
  }
  if(mobile)await touch('touchEnd');else await page.mouse.up();
  const read=()=>page.evaluate(()=>qa.kite.design);
  const design=await read();
  assert.equal(design.name,'金陵蝶');assert.equal(design.strokes.length,3);assert.equal(design.base,'#e68d36');
  assert.equal(design.tail,'#e06d59');assert.equal(design.tailLength,1);assert(design.strokes[2].points.length>7);
  await click('#kiteUndo');assert.equal((await read()).strokes.length,2);
  await click('#kiteRedo');assert.deepEqual(await read(),design);
  await shot('custom');
  await page.evaluate(()=>{
    const r=qa.renderer,render=r.render;window.calls=0;
    r.render=function(...args){window.calls++;return render.apply(this,args)};
  });
  const idle=async()=>{
    await page.waitForTimeout(220);
    const start=await page.evaluate(()=>window.calls);await page.waitForTimeout(720);
    assert.equal(await page.evaluate(()=>window.calls),start);
  };
  await idle();
  await click('#kiteFree');await page.waitForFunction(()=>window.qa.kite3d?.active&&qa.kite3d.game.time>.6);
  const check=await page.evaluate(()=>[qa.kite3d.game.free,!!qa.scene.getObjectByName('穿圈目标'),qa.kite3d.game.rings,qa.kite3d.game.score]);
  assert.deepEqual(check,[true,false,0,0]);await shot('free');
  await click('#kite3dView');await page.waitForTimeout(1360);await shot('overview');
  await page.evaluate(()=>qa.kite3d.game.time=65);await page.waitForTimeout(560);
  assert(!await page.evaluate(()=>qa.kite3d.game.finished));
  await click('#kite3dPause');await page.waitForSelector('#kiteBreak[open]');
  await idle();await click('#kite3dPhoto');assert.match(await page.innerText('#kite3dPhoto'),/已存到游戏相册/);
  await shot('pause');
  await click('#kite3dNext');await page.waitForFunction(()=>qa.kite3d.game.time<1.6);
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  await page.waitForSelector('#kiteBreak[open]');
  await click('#kite3dEdit');await page.waitForSelector('#kiteSession[open]');
  assert.deepEqual(await read(),design);assert.equal(await page.evaluate(()=>qa.state.kiteBest??0),0);
  await click('#kiteLaunch3D');await page.waitForFunction(()=>qa.kite3d?.active&&qa.kite3d.game.time>0);
  await page.evaluate(()=>qa.kite3d.game.time=54.9);
  await page.waitForFunction(()=>qa.kite3d.game.finished);await idle();
  await click('#kite3dPause');await page.waitForFunction(()=>qa.kite3d.game.time<1.6&&!qa.kite3d.game.finished);
  await click('#kite3dExit');await page.waitForFunction(()=>!qa.kite3d?.active);
  assert.equal(await page.evaluate(()=>qa.renderer.getContext().getError()),0);
  assert.deepEqual(errors,[]);
  console.log('PASS kite paint, undo, redo, free flight > 55s, stop/pause 0 GL draws, game photo, restart, edit',mobile);
}catch(e){await shot('failure');console.error(errors);throw e}finally{await page.close().catch(()=>{});if(server.listening)server.close();await browser.close()}
