import './chrome-shutdown.mjs';
import {launch} from './campus-tester.mjs';
import {mailStops} from '../src/post/stations.js';
import {legs} from '../src/post/course.js';
import assert from 'node:assert/strict';

const {p,run,jump,next,shot,click,mobile}=await launch('post-stations');
await run(async()=>{
 for(const place of mailStops){
  await jump('x','blink');await p.waitForSelector('#blinkWindow[open]');await next();
  await p.fill('#blinkQuery','邮筒');
  assert.equal(await p.locator('.blinkItem').count(),3);
  await click('.blinkItem[data-key="out-'+place.pin[0]+'"]');await next();
  assert(await p.isEnabled('#blinkGo'),await p.innerText('#blinkHint'));
  await click('#blinkGo');await p.waitForFunction(()=>!blinkWindow.open&&!academyUse.hidden);
  await p.waitForTimeout(870);
  assert.match(await p.innerText('#academyLabel'),new RegExp(place.area));
  const point=await p.evaluate(({x,z})=>{
    const p=qa.foot.clone();p.set(x,qa.foot.y+1.12,z);p.project(qa.camera);
    return [p.x,p.y,p.z,qa.clear(x,qa.foot.y+.07,z)];
  },place);
  assert(Math.abs(point[0])>.12&&Math.abs(point[0])<.95&&Math.abs(point[1])<.86&&point[2]<1&&!point[3],JSON.stringify(point));
  await shot('stop-'+place.leg);
  if(mobile)await click('#academyUse');else await p.keyboard.press('e');
  await p.waitForSelector('#postDesk[open]');
  assert.equal(await p.innerText('#pmPlace'),legs[place.leg].title);
  await click('#pmClose');await p.waitForFunction(()=>!postDesk.open);await next();
 }
 console.log('PASS three interactable stops and default routes');
});
