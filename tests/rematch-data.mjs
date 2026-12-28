import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
import {rematches} from '../server/rematch.mjs';

const notices=[],a={ws:'a'},b={ws:'b'},c={ws:'c'};
const r=rematches((peer,data)=>notices.push([peer,data]));
const old={id:33,mode:'basket',team:[a,b],court:'gym',game:{players:[{out:false},{out:false}]}};
const yes=(p,power,id=33)=>r.answer(p,{ready:true,id,power});
r.enable(a);assert.equal(r.finish(old),0);r.enable(b);
assert.equal(r.finish({...old,mode:'hide'}),0);
assert.equal(r.finish({...old,mode:'cup'}),0);
assert.equal(r.finish({...old,game:{players:[{out:true},{}]}}),0);
assert.equal(r.finish(old),45);
assert(!yes(c));assert(!yes(b,null,32));assert.equal(notices.length,0);
assert(!yes(a));assert(!yes(a));
assert.deepEqual(notices.map(([p,m])=>[p,m.stage]),[['a','waiting'],['b','invited']]);
const replay=yes(b);
assert.equal(replay.rematchOf,33);assert.equal(replay.court,'gym');
assert.deepEqual(replay.team,[b,a]);assert.deepEqual(old.team,[a,b]);assert(!yes(b));
const next={...old,mode:'duel',game:{stage:'done'}};
assert.equal(r.finish(next),45);
assert(!yes(a,'bogus'));assert(!yes(b,'electronics'));assert(!yes(b,'math'));
assert(!notices.slice(-2).some(([,m])=>'power'in m));
const duel=yes(a,'math');
assert.deepEqual(duel.team,[a,b]);assert.deepEqual(duel.powers,['math','electronics']);
for(const reason of ['left','declined','new']){
  assert.equal(r.finish(old),45);assert(!yes(a));r.leave(c);
  if(reason==='left')r.leave(b);
  if(reason==='declined')r.answer(b,{ready:false,id:33});
  if(reason==='new')r.reset('new');
  assert.equal(notices.at(-1)[1].stage,reason);
  assert(!yes(b));assert(!yes(a));
}
console.log('PASS mixed versions, correct pair only, one confirmation per player, seat rotation, private picks, decline, disconnect and new table');
if(process.argv.includes('--expiry')){
  const seconds=r.finish(old);assert(!yes(a));
  await wait((seconds-.1)*1000);
  assert.equal(notices.at(-1)[1].stage,'invited');
  await wait(300);
  assert.equal(notices.at(-1)[1].stage,'timeout');
  assert(!yes(b));assert(!yes(a));
  console.log('PASS expired invitation after',seconds,'seconds');
}
r.reset();
