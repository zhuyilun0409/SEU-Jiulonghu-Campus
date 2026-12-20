// Complete cup, including the blind window and shared finish order.
import assert from 'node:assert/strict';
import {pair} from './party-pair.mjs';

const {client,shot,both,pages,errors,close}=await pair(process.env.SHOTS||'.tmp/party-pair');
const underway=(kind,phase,timeout=20000)=>both(p=>p.waitForFunction(([k,s])=>qa.party.game?.kind===k&&qa.party.game.phase===s,[kind,phase],{timeout}));
async function start(a,b,mode){
  await a.keyboard.press('o');await a.click('[data-mode="'+mode+'"]');await a.click('#cupGo');
  await b.waitForSelector('#partyInvite');
  assert.equal(await b.evaluate(()=>qa.party.active),false);
  await b.click('#partyInvite');await b.click('#cupGo');
  await both(p=>p.waitForFunction(()=>qa.party.table?.names.length===2));
  assert(await b.isDisabled('#cupGo'));
  if(mode==='cup'){
    assert.equal(await b.locator('[data-choose]').count(),0);
    await a.click('[data-choose="1"]');await both(p=>p.waitForFunction(()=>qa.party.table.seeker===1));
    await a.click('[data-choose="0"]');await both(p=>p.waitForFunction(()=>qa.party.table.seeker===0));
  }
  await shot(a,'lobby');
  await a.click('#cupGo');
}
try{
  const a=await client('青梅'),b=await client('竹影',await a.evaluate(()=>qa.online.room.invite));
  const before=await both(p=>p.evaluate(()=>qa.foot.toArray()));
  await start(a,b,'cup');
  await underway('hide','cover');
  assert(await a.evaluate(()=>qa.party.index===0&&qa.party.game.players[1].x===undefined&&qa.party.game.players[1].form===undefined));
  assert(await b.evaluate(()=>qa.party.index===1&&qa.party.game.players[1].x===-6));
  await b.keyboard.press('e');await b.waitForFunction(()=>qa.party.game.players[1].form===2);
  await b.keyboard.press('f');await b.waitForFunction(()=>qa.party.game.players[1].locked);
  await b.keyboard.down('d');await b.waitForTimeout(320);await b.keyboard.up('d');
  assert.equal(await b.evaluate(()=>qa.party.game.players[1].x),-6);
  await shot(a,'blind');await shot(b,'disguise');
  console.log('PASS blind preparation and lock');
  await underway('hide','live');
  await a.keyboard.down('a');
  try{await a.waitForFunction(()=>qa.party.game.players[0].x< -3.15)}finally{await a.keyboard.up('a')}
  await a.mouse.move(650,260);await a.mouse.down();await a.mouse.move(488,260,{steps:4});await a.mouse.up();
  await a.waitForTimeout(350);await shot(a,'caught');await a.keyboard.press('e');
  await underway('hide','break',3800);
  await both(p=>p.waitForSelector('#cupStandings>div'));
  assert.equal(await a.evaluate(()=>qa.party.game.players[0].points),100);
  console.log('PASS server catch and intermission');
  await underway('race','ready');
  await both(p=>p.keyboard.down('w'));await a.keyboard.down('Shift');
  await underway('race','live');
  await both(p=>p.waitForFunction(()=>qa.party.game.players.every(v=>v.speed>10)));
  await shot(b,'race');
  await a.waitForFunction(()=>qa.party.game.players[0].d>89);
  await a.keyboard.up('Shift');
  await underway('race','end',78000);
  await both(p=>p.keyboard.up('w'));
  const final=await both(p=>p.evaluate(()=>qa.party.game.players.map(v=>[v.finish,v.gate,v.points,v.results])));
  assert.deepEqual(final[0],final[1]);assert(final[0].every(([t,n,,r])=>t>24&&n===6&&r.length===2));
  await shot(a,'result');
  console.log('PASS cup finishes',final[0]);
  await both(p=>p.click('#cupBack'));
  for(const [i,p] of pages.entries()){
    const pos=await p.evaluate(()=>qa.foot.toArray());
    assert(Math.hypot(pos[0]-before[i][0],pos[2]-before[i][2])<.05);
    assert(await p.evaluate(()=>!qa.party.active&&qa.online.room.connected&&window.campusSave()===null));
  }
  await start(a,b,'hide');await underway('hide','cover');
  await b.keyboard.press('Escape');await b.click('#cupBack');
  await a.waitForFunction(()=>qa.party.game?.cancelled&&qa.party.table===null);
  await a.click('#cupBack');
  await b.keyboard.press('Enter');await b.fill('#roomInput','还能聊天');await b.press('#roomInput','Enter');
  await a.waitForFunction(()=>document.getElementById('roomHistory').textContent.includes('还能聊天'));
  assert.deepEqual(errors,[]);
  console.log('PASS withdrawal, room still online, no save changes');
}catch(e){
  console.error(e);
  for(const [i,p] of pages.entries()){
    console.log(await p.evaluate(()=>[qa.party.table,qa.party.game?.phase,qa.party.game?.players,document.getElementById('cupProblem').innerText]).catch(()=>null));
    await shot(p,'fail-'+i).catch(()=>{});
  }
  throw e;
}finally{await close()}
