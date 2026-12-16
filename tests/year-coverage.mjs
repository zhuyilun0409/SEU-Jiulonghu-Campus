import {launch} from './campus-tester.mjs';
import {semesters,byId} from '../src/semester-data.js';
import {pageFor,sports,siteFor} from '../src/year-courses.js';
import {affection} from '../src/duet.js';
import assert from 'node:assert/strict';
const {run,p,next,shot,j,goal,use,pick,button,click,status,reload,jump}=await launch('coverage');
const choose=async(i,k,mark=false)=>p.evaluate(([i,k,mark])=>{
  const $=q=>document.querySelector(q);
  qa.hall.journal(1);
  document.querySelectorAll('#entry .weekStrip button')[i].click();
  const target=document.querySelectorAll('#entry .course')[k];
  const label=target.querySelector('b').textContent;
  target.click();
  document.querySelectorAll('#entry .choices button')[mark?1:0].click();
  return label;
},[i,k,mark]);
const y=()=>p.evaluate(()=>qa.state.term.year);
await run(async()=>{
  await p.evaluate(()=>{qa.state.term.stage=3;Object.assign(qa.state.term.year,{phase:'term',index:0})});
  await choose(0,0,true);
  const pin=await p.evaluate(()=>qa.state.pin);
  assert.equal(pin[0],'教学楼3');
  await jump('x','blink');await click('#blinkGo');await use('doorClass');await use('class');await pick();await button('下课');
  assert.equal((await y()).booking,'ten');
  await j();await click('#houseTab');await p.locator('#entry .course').filter({hasText:'大学十问'}).click();
  await button('结束本场预约');assert(!(await y()).booking);
  assert.equal(await p.evaluate(()=>qa.hall.year.booked()?.id),undefined);
  await click('#journal .close');await next();
  await jump('x','blink');await button('室内');await click('[data-key="in-welcome"]');await click('#blinkGo');await next();
  assert.equal((await status()).action,'mentor');assert(!(await status()).peer.seated);
  await p.evaluate(()=>Object.assign(qa.state.term.year,{phase:'senior',index:6}));
  let n=0;
  for(const [i,t] of semesters.slice(0,6).entries()){
    for(const [k,s] of t.sessions.entries()){
      const label=await choose(i,k);
      assert.equal(label,s.name);await next();
      const {room,action,peer}=await status();
      assert.equal(room,!s.room?'suite':sports(s)?undefined:'classroom',s.id);
      assert.equal(action,'class',s.id);assert.equal(peer.lesson,s.id);
      const where=await p.evaluate(()=>qa.hall.outside?.[0]);
      if(s.room&&!sports(s))assert.equal(where,siteFor(s,n=>n),s.id);
      await p.evaluate(()=>qa.hall.interact('class'));await next();
      const card=pageFor(s);
      assert.equal(await p.innerText('#speaker'),s.name);
      assert((await p.innerText('#message')).includes(card.q));
      if(!s.room||sports(s)||s.name.length>16)await shot(s.id+'-'+s.name.slice(0,7));
      await p.evaluate(k=>{
        document.querySelectorAll('#message .choices button')[k].click();
        if(!document.querySelector('#speaker').textContent.includes('回答正确'))throw Error('wrong answer key');
        [...document.querySelectorAll('#message .choices button')].find(b=>b.textContent==='下课').click();
      },card.right);await next();
      n++;
      const record=await p.evaluate(id=>[qa.state.term.year.result[id],qa.state.term.year.attended.length],s.id);
      if(n>1)assert.deepEqual(record,[card.right,n],s.id);
    }
    for(const [k,text] of t.other.entries()){
      await choose(i,k+t.sessions.length);
      assert(await p.isVisible('#journal'));
      assert((await p.innerText('#entry')).includes(pageFor({name:text}).note));
      await click('#journal .close');
    }
    console.log('completed',t.label,t.sessions.length,t.other.length);
  }
  assert.equal(n,byId.size);assert.equal((await y()).attended.length,n);
  const state=await p.evaluate(()=>JSON.parse(campusSave()));
  assert.equal(affection(state.pair),100);
  const count=state.pair.log.filter(m=>m.id.startsWith('lesson:')).length;
  assert.equal(count,n);
  assert.equal(state.term.year.index,6);
  const size=Buffer.byteLength(JSON.stringify(state));assert(size<65536);console.log('save bytes',size);
  await reload();assert.equal((await y()).attended.length,n);await j();await click('#notesTab');await shot('所有笔记');
});
