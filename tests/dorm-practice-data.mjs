import assert from 'node:assert/strict';
import {endgame,endgameSolver,deals,moveEndgame,symbolKey} from '../src/dorm-games/endgame.js';
import {lessons,studyHand} from '../src/dorm-games/tile-school.js';
import {plays,pattern,beats} from '../src/dorm-games/landlord.js';
import {restoreLessons} from '../src/dorm-games/practice.js';

const correct=[2,2,1,1,0,3,10,3,7,2,8,27];
assert.equal(lessons.length,12);
for(const [i,d] of lessons.entries()){
  const a=studyHand(d);
  assert.deepEqual(a.choices,[correct[i]],d.name);
  if(i>=6)assert.equal(a.best,[10,7,2,4,89,23][i-6]);
  const outs=a.outs||a.cuts.flatMap(c=>c.outs);
  for(const o of outs)for(const [core,fan] of [[o.claim,o.claimFan],[o.draw,o.drawFan]]){
    assert.equal(core,fan.reduce((n,f)=>n+f.points,0));
    assert(!fan.some(f=>f.name==='花牌'));
  }
}
assert.deepEqual(restoreLessons({landlord:[1,0,1,-1,'3',15,4,12,2.5],mahjong:'oops'}),{landlord:[1,0,4],mahjong:[]});

let positions=0,branches=0;
const answers=['99','Q','45678','556677','9','99','33','Q','8','4999','7JTTTT','TTT'];
for(const [i,{deal}] of deals.entries()){
  const solver=endgameSolver(),g=endgame(deal);
  const wins=solver.evaluate(g).filter(a=>a.score>0).map(a=>symbolKey(a.cards));
  assert.deepEqual(wins,[answers[i]],deal);
  // Prove each attack can finish against every legal defense, including
  // passing when a beat is possible. Check every physical subset against
  // the rank generator, so a missed or extra defense fails the test.
  const visited=new Set();
  function check(g){
    if(g.phase==='over'){assert.equal(g.winner,0);branches++;return}
    const key=JSON.stringify([g.players.map(p=>p.hand),g.turn,g.prior,g.passed]);
    if(visited.has(key))return;
    visited.add(key);positions++;
    const hand=g.players[g.turn].hand;
    const physical=new Set();
    for(let mask=1;mask<1<<hand.length;mask++){
      const cards=hand.filter((_,j)=>mask&(1<<j));
      if(beats(pattern(cards),g.prior))physical.add(symbolKey(cards));
    }
    const permitted=plays(hand,g.prior);
    assert.deepEqual(new Set(permitted.map(c=>symbolKey(c.cards))),physical);
    if(g.prior)permitted.push({cards:[]});
    const best=solver.ask(g);
    assert(best.score>0);
    for(const {cards} of g.turn===0?[best]:permitted){
      const child=structuredClone(g);
      assert(moveEndgame(child,cards));
      check(child);
    }
  }
  check(g);
}
console.log('PASS 12 MCR lessons, 12 unique landlord openings, all defenses',positions,'positions',branches,'finishes');
