import assert from 'node:assert/strict';
import {newTandem,advanceTandem,steer,toss,snapshot,validSnapshot,windFor,targetFor,laneLength} from '../src/lawn/tandem.js';
import {limits,atDistance,launch,drift,begin,pointOf} from '../src/lawn/model.js';
import {teamView} from '../src/lawn/team-view.js';
const s=newTandem();
const players=[0,1].map(i=>teamView(i,()=>true));
const power=atDistance(laneLength,1.17);
function good(leg){
  const wind=windFor(leg);
  const aim=targetFor(leg)-drift(launch(laneLength,power,wind).time,wind);
  return {aim,power,leg};
}
const both=()=>{
  const m=snapshot(s);assert(validSnapshot(m));
  for(const v of players)assert(v.apply(m));
  if(m.phase==='ready'){
    const view=players[m.turn].g;
    assert.equal(view.targetX,targetFor(m.tries));
    assert.equal(view.targetX-view.bias,good(m.tries).aim);
  }
  for(const v of players)v.animate({},0);
  const [a,b]=players.map(v=>v.g);
  assert.equal(a.score,b.score);assert.equal(a.chain,b.chain);assert.equal(a.caught,b.caught);
  if(a.discAt==='flight'){
    assert(Math.abs(a.disc.x+b.disc.x)<1e-8);
    assert(Math.abs(a.disc.y-b.disc.y)<1e-8);
    assert(Math.abs(a.disc.z+b.disc.z+laneLength+2*limits.reach)<1e-8);
  }
};
both();
assert.equal(players[0].g.phase,'ready');assert.equal(players[1].g.discAt,'mate');
assert(!steer(s,0,{leg:-1,armed:true}));
assert(!steer(s,1,{leg:0,axis:1,move:20}));
assert(!toss(s,1,good(0)));
assert(!toss(s,0,{...good(0),power:1.2}));
assert(!toss(s,0,{...good(0),aim:Infinity}));
assert(!validSnapshot({...snapshot(s),xy:[NaN,0,0,0]}));
assert(!validSnapshot({...snapshot(s),phase:'out'}));
let last=0,frames=0;
while(s.phase!=='end'&&frames++<2400){
  const k=s.tries;
  if(s.phase==='ready'&&s.age<.08){
    assert(steer(s,1-s.turn,{leg:k,axis:0,move:-targetFor(k)}));
    assert(steer(s,s.turn,{leg:k,armed:true}));
  }
  if(s.phase==='ready'&&s.age>=1.24){
    const m=good(k);
    assert(toss(s,s.turn,m));assert(!toss(s,s.turn,m));
    last++;
  }
  advanceTandem(s,1/20);both();
}
assert.equal(s.phase,'end');assert.equal(s.playTime,60);
assert.equal(s.caught,last);assert.equal(s.perfect,last);assert.equal(s.best,last);
function time(g,duration){for(let t=0;t<duration;t+=.02)advanceTandem(g,.02)}
for(const [what,variation] of [['low',{power:.08}],['high',{power:.98}],['wide',{aim:3}]]){
  const a=newTandem();
  assert(toss(a,0,{...good(0),...variation}));time(a,3);
  assert.equal(a.tag,what);assert.equal(a.score,0);assert.equal(a.turn,1);
}
const buzzer=newTandem();
steer(buzzer,0,{leg:0,armed:true});time(buzzer,59.9);
assert(toss(buzzer,0,good(0)));
time(buzzer,4);
assert.equal(buzzer.caught,1);assert.equal(buzzer.phase,'end');
console.log('PASS fixed clock duet, perfect catches, mirrors, no duplicate throws, misses, buzzer',last,s.score);
