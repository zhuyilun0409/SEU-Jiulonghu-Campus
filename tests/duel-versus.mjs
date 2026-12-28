import assert from 'node:assert/strict';
import {allSchools,campusSchools,schools} from '../src/duel/powers.js';
import {press,recordWin} from '../src/duel/battle.js';
import {advanceFight,replayFight,versus} from '../src/duel/versus.js';

// Keep the original 6 x 6 seeds. Add both seat orders, including mirrors.
const pairs=(left,right)=>left.flatMap(a=>right.map(b=>[a,b]));
const matchups=[...pairs(schools,schools),...pairs(schools,campusSchools),...pairs(campusSchools,allSchools)];
const traits=['phase','boost','ward','reflect','reset','jam','anchor','pierce'];
let tested=0,links=0,total=0;
for(const [hero,rival] of matchups){
  const powers=[hero.id,rival.id];
  const host=versus(powers),clients=[versus(powers),versus(powers,1)];
  assert.deepEqual(host.fighters.map(f=>f.id),powers);
  let seed=145+tested++;
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  assert(!press(host,1));assert(!press(host,0,0,1));
  while(host.stage!=='done'&&host.clock<16000){
    for(const f of host.fighters){
      if(roll()<.26){
        const slot=roll()<.35?1:Math.floor(roll()*5);
        press(host,slot,roll()<.5?1:-1,f.n);
      }
    }
    const m=advanceFight(host,1+Math.floor(roll()*5));
    assert(JSON.stringify(m).length<512);
    total++;
    for(const g of clients){
      const {seat}=g.peer;
      assert(replayFight(g,m),`${hero.id} vs ${rival.id}, seat ${seat}, tick ${m.clock}`);
      for(const f of g.fighters){
        const other=host.fighters[seat^f.n];
        assert.equal(f.id,other.id);
        assert.equal(f.lock,other.lock);assert.equal(f.dodgeSign,other.dodgeSign);
        assert.equal(f.x,other.x*(seat?-1:1)||0);
        assert.equal(f.action?.slot,other.action?.slot);
        assert.equal(f.palms,other.palms);assert.equal(f.shield,other.shield);
        assert.deepEqual(f.cd,other.cd);
        for(const key of traits)assert.equal(f[key],other[key],key);
      }
    }
  }
  assert.equal(host.stage,'done');assert(host.wins.includes(2));
  assert.deepEqual(clients[0].stats,host.stats);
  assert.deepEqual(clients[1].stats,host.stats.slice().reverse());
  links+=host.stats.reduce((n,v)=>n+v.followUps,0);
  const prefs={record:{}};recordWin(prefs,host);assert.deepEqual(prefs.record,{});
  assert(!replayFight(clients[0],{from:0,clock:1,actions:[]}));
}
assert.equal(tested,allSchools.length**2);
assert(links>0);
console.log('PASS',tested,'human vs human matchups,',total,'ordered packets,',links,'control combos, mirrored HUD and results');
