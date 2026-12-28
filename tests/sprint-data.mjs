import assert from 'node:assert/strict';
import {sprintRace,queueRun,dropRunner,advanceRun,sprintClient,standingsRun,validSprint,replayRun} from '../src/party/sprint.js';
import {followTrail,useGifts} from './rush-drive.mjs';

const lobby=(n,seed=2)=>({names:Array.from({length:n},(_,i)=>'同学'+(i+1)),female:Array.from({length:n},(_,i)=>!!(i%2)),seed,course:seed%2?'normal':'late',underway:true});
assert(!validSprint(lobby(7)));assert(!validSprint({...lobby(3),course:'test'}));
assert(!validSprint({...lobby(3),female:[true]}));assert(!validSprint(lobby(1)));
const bad=sprintRace(lobby(2));
const ok={from:0,to:1,moves:[],out:0};
for(const change of [{to:0},{to:19},{from:1},{out:-1},{out:9},{moves:[[0,null]]},{moves:[[4,['jump']]]},
 {moves:[[0,['ghost']]]},{moves:[[0,['left']],[0,['jump']]]},{scores:[[1,2],null]},{moves:[[1,['jump']]],out:2}]){
  assert(!replayRun(bad,{...ok,...change}));assert.equal(bad.tick,0);
}
assert(replayRun(bad,ok));assert(!replayRun(bad,ok));
const rankings=standingsRun([[101000,0],[100000,91],null,[100000,90],[100000,91],[0,3333]]);
assert.deepEqual(rankings.map(x=>[x.i,x.rank]),[[1,1],[4,1],[3,3],[0,4],[5,5]]);
assert.deepEqual(standingsRun([[120000,900],[110000,530],[113000,900]],'score').map(x=>x.i),[2,0,1]);
const pair=sprintRace(lobby(2));
assert(!queueRun(pair,0,['jump']));
for(let i=0;i<12;i++)advanceRun(pair,15);
assert(!queueRun(pair,1,['finish']));assert(!queueRun(pair,7,['left']));
assert(!queueRun(pair,0,{finish:1}));
assert(queueRun(pair,0,['left','jump','right','duck','jump','use']));
assert(!queueRun(pair,0,['left']));
dropRunner(pair,0);assert(pair.cancelled);assert(!advanceRun(pair,2));

let flights=0,watches=0,ticks=0,total=0,withdrawn=0,legs=0,bytes=0,largest=0,pilots=0;
for(let n=2;n<=6;n++)for(let seed=0;seed<6;seed++){
  const table=lobby(n,seed*1573);
  assert(validSprint(table));
  const race=sprintRace(table);
  const clients=[0,n-1].map(index=>sprintClient({...table,index}));
  const identical=()=>race.runs.every(x=>x.objects.map(o=>o.kind+o.d+o.lane).join()===race.runs[0].objects.map(o=>o.kind+o.d+o.lane).join());
  assert(identical());
  while(!race.done){
    for(let i=0;i<n;i++){
      const g=race.runs[i];
      if(race.players[i].out)continue;
      const acts=i%3===0?useGifts(g):i%3===1?followTrail(g):[];
      if(acts.length)assert(queueRun(race,i,acts));
    }
    if(n>2&&seed%2&&!race.players[1].out&&race.tick>3900){
      dropRunner(race,1);withdrawn++;assert(!race.cancelled);assert(!queueRun(race,1,['jump']));
    }
    const m=advanceRun(race,seed===0?1:seed===1?2:1+(race.tick*7+seed)%11);
    const text=JSON.stringify(m);
    largest=Math.max(largest,text.length);bytes+=text.length;
    for(const c of clients)assert(c.receive(JSON.parse(text)));
    ticks+=m.to-m.from;pilots+=n*(m.to-m.from);
    if(race.tick%94===0)for(const client of clients)
      assert.deepEqual(client.view.sprint.team,race.players);
    assert(race.tick<14400);
  }
  const [a,b]=clients.map(c=>c.view);
  for(const v of [a,b]){
    assert.equal(v.phase,'end');
    assert.deepEqual(v.sprint.team,race.players);
    assert.deepEqual(v.sprint.scores,race.scores);
    assert.equal(v.sprint.remaining,0);
  }
  assert.notEqual(a.players[0].seat,b.players[0].seat);
  for(const r of race.runs){
    const p=r.players[0];
    if(p.out){assert.equal(race.scores[p.seat],null);continue}
    assert.equal(r.phase,'end');assert(p.finish>50);
    assert.deepEqual(race.scores[p.seat],[Math.round(p.finish*1000),p.points,p.badges,p.hits,p.clears]);
    legs++;flights+=p.flights;watches+=p.watches;
  }
  total++;
}
assert(flights>0&&watches>0&&withdrawn>0);
console.log('PASS group run',JSON.stringify({total,ticks,pilots,legs,flights,watches,withdrawn,largest,bytesPerSecond:Math.round(bytes*60/ticks)}));
