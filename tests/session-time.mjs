// Issue #4, 8–12. Use an isolated offline save, including the manual
// arrival path that does not press the journal's travel button.
import assert from 'node:assert/strict';
import {launch} from './campus-tester.mjs';

const {p,run,use,pick,button,next,reload}=await launch('session-time');
const read=()=>p.evaluate(()=>{
  const {hour,handset,term}=qa.state;
  return [handset.day,Math.round(hour*60),document.querySelector('#clock').textContent,
    term.year.attended.length,term.year.visits.length];
});
const lesson=async i=>{
  await p.evaluate(i=>{
    qa.hall.journal(1);
    document.querySelectorAll('#entry .course')[i].click();
    document.querySelector('#entry .choices button').click();
  },i);
  await use('class');await pick();await button('下课');await next();
};
const activity=async title=>{
  await p.evaluate(()=>qa.hall.journal(2));
  await p.locator('#entry .course').filter({hasText:title}).first().click();
  await button('预约并前往');await next();
};
await run(async()=>{
  await p.evaluate(()=>{
    const {state,places}=qa;
    state.term.stage=3;state.hour=471/60;
    qa.teleport(places.find(p=>p[0]==='体育馆南广场'));
  });
  await use('gather');
  assert.equal(await p.innerText('#speaker'),'还没到集合时间');
  await button('等到 08:00');
  assert.equal(await p.innerText('#speaker'),'准时集合');
  assert.equal((await read())[1],480);
  await p.click('#episode .close');
  await p.evaluate(()=>{
    Object.assign(qa.state.term.year,{phase:'term',index:0});
    qa.state.hour=7.75;
  });
  await next();
  await lesson(0);assert.deepEqual(await read(),[0,575,'09:35',1,0]);
  await lesson(1);assert.deepEqual(await read(),[0,685,'11:25',2,0]);
  await p.evaluate(()=>{
    qa.state.hour=627/60;
    qa.blink.open();document.querySelector('[data-key="in-hall"]').click();
    document.querySelector('#blinkGo').click();
  });
  await use('attendance');
  assert.equal(await p.evaluate(()=>qa.hall.scene.getObjectByName('健雄书院 · 特色活动')?.visible??false),false);
  await button('先去别处逛逛');
  assert.equal((await read())[1],627);
  assert.equal((await read())[4],0);
  await use('attendance');await button(/等到.*14:00/);
  assert.deepEqual(await read(),[0,840,'14:00',2,0]);
  await button('翻开十问');await pick();await button('封存这一问');
  await button('收好笔记，离场');
  assert.deepEqual(await read(),[0,960,'16:00',2,1]);
  // Logic has already started. Joining must not turn the clock backwards.
  await activity('逻辑与批判性思维');
  assert.equal((await read())[1],960);
  await use('attendance');await pick();await pick();await button('收好笔记，离场');
  assert.deepEqual(await read(),[0,1045,'17:25',2,2]);
  await p.evaluate(()=>qa.state.hour=952/60);
  await activity('第一次导师午谈');
  assert.deepEqual(await read(),[1,740,'12:20',2,2]);
  await use('attendance');await pick();await pick();await button('收好笔记，离场');
  await reload();
  assert.deepEqual(await read(),[1,830,'13:50',2,3]);
});
