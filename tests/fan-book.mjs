import assert from 'node:assert/strict';
import {examples,readExample,compareSource,exampleByName,alphabet,fanQuestions,listening} from '../src/dorm-games/fan-examples.js';
import {fans,scoreHand} from '../src/dorm-games/mcr.js';
import {rank} from '../src/dorm-games/deal.js';

assert.equal(examples.length,82);
const names=[...Object.keys(fans),'明暗杠'];
assert.deepEqual([...exampleByName.keys()].sort(),names.sort());
let calls=0,total=0;
for(const row of examples){
  const s=readExample(row);
  const result=scoreHand(s);
  assert(result?.canWin,row.name);
  assert.equal(result.fan.find(x=>x.name===row.name)?.points>=row.points,true,row.name);
  assert.equal(s.hand.length,14-3*s.melds.length);
  for(const m of s.melds){
    const r=m.cards.map(rank);
    if(m.type==='eat'){
      assert.equal(r[0]%9<=6,true);
      assert.deepEqual(r,[r[0],r[0]+1,r[0]+2]);
    }else assert.deepEqual(r,Array(m.type==='peng'?3:4).fill(r[0]));
  }
  const plain=compareSource(s);
  for(const a of plain)assert(a&&a.core===a.fan.filter(z=>z.name!=='花牌').reduce((n,z)=>n+z.points,0));
  calls+=s.last||s.kong?3:2;
  const wait=listening(s);
  assert.equal(wait.hand.length,s.hand.length-1);
  const win=wait.alternatives.find(x=>x.r===rank(s.win));
  assert(win,row.name);assert.deepEqual(win.claim,plain[0]);assert.deepEqual(win.draw,plain[1]);
  total+=wait.alternatives.length;
}
const waits=name=>listening(readExample(exampleByName.get(name))).alternatives;
assert.equal(waits('九莲宝灯').length,9);
assert.equal(waits('十三幺').length,13);
assert.deepEqual(waits('无番和').map(({r,claim,draw})=>[alphabet[r],claim.core,draw.core]),[['a',8,1],['d',8,1]]);
const flower=readExample(exampleByName.get('花牌'));
assert.deepEqual(compareSource(flower).map(x=>[x.canWin,x.total]),[[true,11],[false,1]]);
let seed=91;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const played=new Set();
for(let i=0;i<500;i++){
  const test=fanQuestions(random);
  assert.equal(test.length,5);assert.equal(new Set(test.map(t=>t.id)).size,5);
  for(const {id,options} of test){
    played.add(id);
    const paid=scoreHand(readExample(examples[id])).fan.map(f=>f.name);
    assert.equal(new Set(options).size,3);
    assert.deepEqual(options.filter(k=>paid.includes(examples[k].name)),[id]);
  }
}
assert.equal(played.size,82);
console.log('PASS 81 MCR patterns + mixed kong,',calls,'source comparisons,',total,'alternative draws and 2500 questions');
