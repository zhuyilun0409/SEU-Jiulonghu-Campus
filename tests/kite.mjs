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
const folder='.tmp/kite-'+(mobile?'touch':'desktop');
mkdirSync(folder,{recursive:true});
const shot=name=>page.screenshot({path:folder+'/'+name+'.jpg',quality:93,scale:'css'});
const cdp=await page.context().newCDPSession(page);
const read=key=>page.evaluate(key=>qa[key].game,key);
async function steer(key,id){
  const r=await page.locator(id).boundingBox();
  const x=Math.round(r.x+r.width*.52),y=Math.round(r.y+r.height*.6);
  const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  if(mobile)await touch('touchStart',{x,y,id:41});
  else{await page.mouse.move(x,y);await page.mouse.down()}
  const limit=Date.now()+13000;
  while(Date.now()<limit){
    const g=await read(key);
    if(g.rings>=2)break;
    const [tx,ty]=kiteRing(g.ringIndex),scale=v=>Math.max(-46,Math.min(46,Math.round(v*345)));
    const px=x+scale(tx-g.x-g.vx*.085),py=y-scale(ty-g.y-g.vy*.085);
    if(mobile)await touch('touchMove',{x:px,y:py,id:41});else await page.mouse.move(px,py);
    await page.waitForTimeout(51);
  }
  if(mobile)await touch('touchEnd');else await page.mouse.up();
  const after=await read(key);assert.equal(after.rings,2,JSON.stringify(after));
  assert.equal(after.chain,2);assert(after.score>=160);
}
try{
  await page.goto((mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href)+'#qa',{timeout:90000});
  if(mobile)await page.tap('#startGame');
  await page.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:90000});
  const point=await page.evaluate(()=>{const a=.063,v=302;return {x:Math.sin(a)*v,z:Math.cos(a)*v}});
  await page.evaluate(({x,z})=>qa.teleport(['中央大草坪 · 风筝区',x,z,0]),point);
  await page.waitForFunction(()=>!document.getElementById('kiteUse').hidden);
  await page.keyboard.press('e');await page.waitForSelector('#kiteSession[open]');
  assert.equal(await page.locator('#kitePatterns [data-pattern]').count(),4);
  await click('[data-pattern="star"]');
  await page.fill('#kiteName','');await page.locator('#kiteName').pressSequentially('WASD 2026');
  assert.equal(await page.inputValue('#kiteName'),'WASD 2026');
  await click('#kiteFlyFromWorkshop');await click('#kiteStart');
  await page.keyboard.down('ArrowUp');await page.waitForTimeout(1400);await page.keyboard.up('ArrowUp');
  await page.waitForFunction(()=>Number(document.getElementById('kiteAltitude').textContent)>12,null,{timeout:5000});
  await steer('kite','#kiteFlight');await shot('chain');
  await click('#kiteStart');const paused=(await read('kite')).time;
  await page.waitForTimeout(180);assert.equal((await read('kite')).time,paused);
  await click('#kiteEnd');
  assert.equal(await page.evaluate(()=>JSON.parse(campusSave()).kiteStamps),1);
  if(mobile){await page.setViewportSize({width:844,height:390});await shot('flat-wide');await click('#kiteBack');await page.setViewportSize({width:390,height:844})}
  await page.keyboard.press('Escape');assert.equal(await page.locator('#kiteSession[open]').count(),0);
  await page.waitForFunction(()=>!document.getElementById('kiteUse').hidden);await page.keyboard.press('e');await page.waitForSelector('#kiteSession[open]');await click('#kiteLaunch3D');await page.waitForFunction(()=>window.qa.kite3d?.active);assert.equal(await page.locator('#kite3dHud').isVisible(),true);
  await page.waitForTimeout(400);await shot('world');
  const project=()=>page.evaluate(()=>{
    const target=qa.scene.getObjectByName('穿圈目标');
    const xy=target.position.clone().project(qa.camera);return [xy.x,xy.y,xy.z];
  });
  assert((await project()).every(n=>Math.abs(n)<1));
  await steer('kite3d','#kite3dPad');await shot('world-chain');
  if(mobile){
    await page.setViewportSize({width:844,height:390});await page.waitForTimeout(320);await shot('world-wide');
    assert((await project()).every(n=>Math.abs(n)<1));
  }
  await page.evaluate(()=>{qa.kite3d.game.time=54.9});
  await page.waitForFunction(()=>qa.kite3d.game.finished);
  assert.match(await page.innerText('#kite3dHint'),/最高连穿/);await shot('world-result');
  if(mobile)await click('#kite3dExit');else await page.keyboard.press('Escape');
  await page.waitForFunction(()=>!window.qa.kite3d?.active);
  assert.equal(await page.locator('#kite3dHud').isVisible(),false);
  assert(await page.evaluate(()=>!qa.scene.getObjectByName('穿圈目标')&&!qa.scene.getObjectByName('九龙湖 · 三维风筝活动')));
  assert.deepEqual(errors,[]);
  console.log('PASS kite campus prompt, workshop, flight and close',mobile?'mobile':'desktop');
}catch(e){await shot('failure');console.error(errors);throw e}finally{await page.close().catch(()=>{});if(server.listening)server.close();await browser.close()}
