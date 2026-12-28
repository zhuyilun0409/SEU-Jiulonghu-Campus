import assert from 'node:assert/strict';
import {rushSolo,rushInput,stepRush} from '../src/party/rush.js';
import {rushTape} from '../src/party/rush-replay.js';
import {sprintRace,sprintClient,advanceRun,queueRun,dropRunner} from '../src/party/sprint.js';
import {followTrail,useGifts} from './rush-drive.mjs';
let seeks=0,flights=0,watch=0,hits=0,worst=0;
const same=g=>JSON.stringify([g.phase,g.elapsed,g.left,g.arrival,g.penalty,g.first,g.stage,g.pickup,g.power,g.powerTime,
   g.objects.slice(g.first,g.first+36),g.players[0].d,g.players[0].y,g.players[0].lane,g.players[0].points,
   g.players[0].jumps,g.players[0].pocket,g.players[0].credit,g.players[0].watches,g.players[0].hits,
   g.players[0].badges,g.players[0].flights,g.players[0].clears,g.players[0].speed,g.players[0].finish]);
for(let n=1;n<=6;n++){
  const table={index:0,course:n%2?'normal':'late',seed:n*841,names:Array.from({length:n},(_,i)=>'学生'+i),
    female:Array.from({length:n},(_,i)=>!!(i%2))};
  const net=n!==1;
  const server=net?sprintRace(table):null,client=net?sprintClient(table):null;
  const games=net?client.runs:[rushSolo({seed:table.seed,student:{name:'学生0',female:false}})];
  const tape=rushTape(games,0),samples=[];
  while(net?!server.done:games[0].phase!=='end'){
    const t=tape.length;
    if(net){
      if(n>=4&&server.tick>4111&&!server.players[n-1].out)dropRunner(server,n-1);
      for(const [i,g] of server.runs.entries()){
        const a=i%3===0?useGifts(g):i%3===1?followTrail(g):[];
        if(a.length&&!server.players[i].out)assert(queueRun(server,i,a));
      }
      const m=advanceRun(server,n===2?2:(t*5%7+1));
      assert(client.receive(m));tape.packet(m);
      assert.equal(tape.length,server.tick);
    }else{
      const g=games[0];
      rushInput(g,useGifts(g));tape.before();stepRush(g);tape.after();
    }
    if(Math.floor(tape.length/37)!==Math.floor(t/37))samples.push([tape.length,games.map(same)]);
  }
  const film=tape.open(),snapshot=JSON.stringify(games);
  samples.push([tape.length,games.map(same)]);
  for(const i of games.keys()){
    const p=games[i].players[0];flights+=p.flights;watch+=p.watches;hits+=p.hits;
    if(p.out){assert(!film.watch(i));continue}
    assert(film.watch(i));
    for(let j=0;j<samples.length;j++){
      const [t,expected]=samples[(j*317+43)%samples.length];
      const start=performance.now(),g=film.jump(t);worst=Math.max(worst,performance.now()-start);
      assert.equal(same(g),expected[i],'state at '+n+'/'+i+'/'+t);
      if(net)assert.equal(g.sprint.team[i],g.players[0]);
      seeks++;
    }
    assert.equal(same(film.jump(tape.length)),same(games[i]));
    if(p.finish)assert.equal(film.actor.marks.at(-1).caption,'冲线');
  }
  assert.equal(snapshot,JSON.stringify(games));assert(tape.count<tape.length*.2);
}
assert(flights>0&&watch>0&&hits>0&&seeks>1400);
console.log('PASS 1–6 runner replay and out-of-order seeking, no score mutation',{seeks,flights,watch,hits,worst:+worst.toFixed(2)});
