// Three isolated game clients on a private loopback table. The first hider
// to be caught can guess once, without access to the second hider's state.
import assert from 'node:assert/strict';
import {pair} from './party-pair.mjs';

const {client,shot,both,pages,errors,close}=await pair('.tmp/party-watch');
const phase=key=>both(p=>p.waitForFunction(s=>qa.party.game?.phase===s,key,{timeout:25000}));
const positions=p=>p.evaluate(()=>qa.party.game.players.map(v=>[v.x,v.z,v.found,v.form]));
async function walk(p,k,goal){
  await p.keyboard.down(k);
  try{
    await p.waitForFunction(x=>Math.sign(x)*qa.party.game.players[0].x>Math.abs(x),goal,{timeout:4900});
  }finally{await p.keyboard.up(k)}
  await p.waitForTimeout(255);
  await p.keyboard.press('e');
}
try{
  const a=await client('青梅');
  const invitation=await a.evaluate(()=>qa.online.room.invite);
  const b=await client('竹影',invitation),c=await client('小芮',invitation);
  await a.keyboard.press('o');await a.click('[data-mode="hide"]');await a.click('#cupGo');
  for(const player of [b,c]){
    await player.click('#partyInvite');await player.click('#cupGo');
    await player.waitForFunction(()=>qa.party.table.index>=0);
  }
  await both(p=>p.waitForFunction(()=>qa.party.table.names.length===3));
  await a.click('#cupGo');await phase('cover');
  assert.equal(await a.evaluate(()=>qa.party.game.players[2].form),undefined);
  await b.keyboard.press('f');await c.keyboard.press('f');
  await phase('live');
  await walk(a,'a',-4.6);
  await b.waitForSelector('#cupGuess',{timeout:3200});
  const roster=await b.evaluate(()=>qa.party.game.players);
  assert(roster[1].found>0&&roster[2].concealed);
  for(const key of ['x','z','turn','yaw','form','speed'])assert(!(key in roster[2]));
  assert.equal((await positions(a))[2][3],2);
  assert.equal((await positions(c))[2][3],2);
  await b.click('#cupGuessToggle');
  await b.locator('#cupGuessBody').getByRole('button',{name:'盆栽',exact:true}).click();
  assert.match(await b.textContent('#cupGuessToggle'),/已选 · 盆栽/);
  await shot(b,'watch');
  for(const other of [a,c])assert(await other.isHidden('#cupGuess'));
  await walk(a,'d',4.6);
  await phase('end');
  await b.waitForSelector('#cupGuessResult');
  assert.match(await b.textContent('#cupGuessResult'),/1 \/ 1.*盆栽/);
  await shot(b,'reveal');
  for(const other of [a,c])assert(await other.isHidden('#cupGuessResult'));
  const scores=await both(p=>p.evaluate(()=>qa.party.game.players.map(v=>v.points)));
  assert.deepEqual(scores[0],scores[1]);assert.deepEqual(scores[1],scores[2]);assert.equal(scores[0][0],100);
  await both(p=>p.click('#cupBack'));
  for(const p of pages)assert(await p.evaluate(()=>qa.online.room.connected&&!qa.party.active&&window.campusSave()===null));
  assert.deepEqual(errors,[]);
  console.log('PASS three clients, concealed positions, private choice, reveal, identical scores, no save');
}catch(error){
  for(const [i,p] of pages.entries()){
    console.log('player',i,await positions(p).catch(()=>null));
    await shot(p,'fail-'+i).catch(()=>{});
  }
  throw error;
}finally{await close()}
