import assert from 'node:assert/strict';
import {launch} from './campus-tester.mjs';
const {p,run,mobile,button,pick,goal,j,jump,click,shot,use,next,status,reload}=await launch('year');
const year=()=>p.evaluate(()=>qa.state.term.year);
const custom='第一次坐在最后一排，也想举手试试。';
const full=!process.argv.includes('--quick');
const pre=process.argv.includes('--registered');
if(!pre)await p.addInitScript(()=>{
  const key=decodeURIComponent(location.pathname).includes('高清')?'jiulonghu-letters-hd-v1':'jiulonghu-letters-v1';
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({pos:[6,119],term:{stage:3,selected:1,notes:[0],reviewed:[0]}}))
});
await run(async()=>{
  if(pre){
    await p.evaluate(()=>{qa.state.term.stage=2;qa.enterRoom('suite')});await next();await use('unpack');await pick();await pick();
  }else{
    // Same shape as pre-story saves. Resume after moving in.
    assert.deepEqual(await p.evaluate(()=>qa.state.term.reviewed),[0]);
    await j();await shot('01-集合通知');await goal();
  }
  await next();await shot('02-广场');await use('gather');await pick();await shot('03-军训');
  await button('右脚');for(const step of ['左脚','右脚','左脚','右脚'])await button(step);
  await pick();await use('paper');await shot('04-发卷');await pick();
  await click('#message .listening summary');await shot('05-听力');await pick(1);
  if(full){
    await click('#episode .close');await reload();
    assert.equal((await year()).answers.length,1);await use('paper');
  }
  for(const i of [0,2,1,1])await pick(i);
  await pick(1);await pick(0);await pick(0);await shot('06-交卷');
  assert.equal((await year()).phase,'finish');
  await pick();await use('closing');await pick();await shot('07-大一上');
  if(full){
    await click('#classTab');await shot('08-课表');
    await button('大三上');assert.match(await p.innerText('#entry'),/编译原理/);
    await button('大四');assert.match(await p.innerText('#entry'),/没有安排课程/);
    await click('#storyTab');
  }
  for(let i=0;i<6;i++){
    console.log('semester',i+1);assert.equal((await year()).index,i);
    await goal();await use('class');
    if(i===0)await shot('09-新生研讨课');
    await pick(i%2);await pick();await next();
    assert.equal((await year()).attended.length,i+1);
    if(!i)await shot('10-书院');
    await click('#storyTab');await goal();await next();
    if(!i)await shot('11-报告厅');
    await use('attendance');
    if(i===0){
      await shot('12-大学十问');await pick();await shot('13-十张纸条');
      await button('第 5 问');await pick();await p.fill('.inscription',custom);await pick();
      assert.equal((await year()).letters.male.inscription,custom);
      if(full){
        await click('#episodeSwap');await button('翻开十问');await button('第 2 问');await pick(1);
        await p.fill('.inscription','等一阵风。');await click('#episodeSwap');await click('#episodeSwap');
        await button('接着写便笺');assert.equal(await p.inputValue('.inscription'),'等一阵风。');
        await pick();await click('#episodeSwap');assert.equal((await year()).letters.female.inscription,'等一阵风。');
      }
      if(full){await click('#episode .close');await reload();assert.equal((await year()).letters.male.inscription,custom);await j();await goal()}
      else await pick();
    }else{
      await shot('14-活动'+i);
      await pick(i%2);await pick(1-i%2);await pick();
    }
    await use('field');
    if(i===0)await shot('15-图书馆');
    await pick(i%2);await pick();
    await use('closeTerm');await pick(1);await pick();await next();
    assert.equal((await year()).phase,'holiday');
    if(i===0)await shot('16-寒假');
    await goal();await pick(i%2);
  }
  assert.equal((await year()).phase,'senior');
  await shot('17-大四');await goal();await use('newcomer');await shot('18-迎新');
  assert((await p.textContent('#message')).includes(custom));
  if(full)assert((await p.textContent('#message')).includes('等一阵风。'));
  await pick();await pick();await shot('19-纪念页');
  assert.equal((await year()).phase,'done');
  assert.equal((await year()).visits.length,6);
  await click('#notesTab');await shot('20-笔记');
  if(full){
    await click('#journal .close');await reload();assert.equal((await year()).phase,'done');
    await j();await click('#houseTab');
    for(const k of ['逻辑与批判性思维','戏曲艺术鉴赏','中国传统文化','生态政治与生态文明','模拟电子线路及实验','第一次导师午谈']){
      await p.locator('#entry .course').filter({hasText:k}).first().click();
      await button('预约并前往');await use('attendance');await pick(0);await pick(1);await button('再看活动册');
    }
    assert.equal((await year()).visits.length,12);
  }
});
