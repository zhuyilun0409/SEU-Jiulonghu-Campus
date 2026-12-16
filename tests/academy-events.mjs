import {launch} from './campus-tester.mjs';
import {events} from '../src/year-activities.js';
import {affection} from '../src/duet.js';
import assert from 'node:assert/strict';
const {run,p,shot,j,use,pick,button,click,next,reload,status}=await launch('events');
const year=()=>p.evaluate(()=>qa.state.term.year);
const score=()=>p.evaluate(()=>qa.state.pair).then(affection);
async function open(e){
  await j();await click('#houseTab');
  await p.locator('#entry .course').filter({hasText:e.title}).first().click();
}
async function attend(e,again=false){
  await open(e);await button(again?'重返活动现场':'预约并前往');await next();
  assert.equal((await status()).room,'book');
  await use('attendance');assert.equal((await year()).booking,e.id);
  assert.equal(await p.getAttribute('#episode','data-view'),e.place);
}
await run(async()=>{
  // Guard against early story bypass through a public venue.
  await open(events.ten);
  assert(!await p.getByRole('button',{name:'预约并前往'}).count());await click('#journal .close');
  await p.evaluate(()=>{qa.state.term.stage=3;Object.assign(qa.state.term.year,{index:6,phase:'senior'})});
  let n=0;
  for(const e of Object.values(events)){
    await attend(e);await shot(e.id);
    if(e.id==='ten'){
      await button('翻开十问');
      for(let i=0;i<10;i++){
        await button('第 '+(i+1)+' 问');await pick(i%2);
        if(i===9)await button('封存这一问');else await button('再答一问');
      }
      assert.deepEqual((await year()).letters.male.responses,[0,1,0,1,0,1,0,1,0,1]);
    }else{
      await pick(n%2);await pick(1-n%2);
      assert.deepEqual((await year()).record[e.id],[n%2,1-n%2]);
    }
    await button('收好笔记，离场');await next();
    assert(!(await year()).booking);
    assert.equal((await year()).visits.length,++n);
  }
  assert.equal(n,12);
  const points=await score();
  await attend(events.ten,true);await button('读封存的便笺');await button('收好笔记，离场');
  await attend(events.meet,true);await pick();await pick();await button('收好笔记，离场');
  assert.equal(await score(),points);
  await reload();assert.equal((await year()).visits.length,12);
  assert.equal((await year()).letters.male.responses.length,10);
  assert.equal((await year()).phase,'senior');await j();await click('#houseTab');await shot('已参加');
  console.log('12 bookings, 10 questions, two repeat visits, saved without duplicate points');
});
