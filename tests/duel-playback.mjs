import assert from 'node:assert/strict';
import {duel,stepDuel} from '../src/duel/battle.js';
import {allSchools} from '../src/duel/powers.js';
import {beginTape,command,clearBuffer,pack,unpack,playback} from '../src/duel/playback.js';
import {accept,newRun,startLeg,finishLeg,restoreTrials,finished,completed,offers} from '../src/duel/trials/course.js';
import {performance} from 'node:perf_hooks';

function point(g){
 return [g.clock,g.tick,g.stage,g.round,g.winner,...g.wins,...g.stats.flatMap(t=>Object.values(t)),
   ...g.fighters.flatMap(f=>[f.hp,f.step,f.lock,f.palms,...f.cd,f.action?.slot,f.traits?.hits]),
   ...g.bolts.flatMap(b=>[b.slot,b.at,b.due,b.damage])];
}
let clips=0,average=0,bytes=0,maximum=0,pruned=0;
function check(g){
 const trial=!!g.trial;
 beginTape(g);
 const trace=[],dice=g.seed%67;
 let ms=0;
 while(g.clock<15500&&(trial?g.stage!=='break':g.stage!=='done')){
   trace.push(point(g));
   if(g.clock%9===0){
     const [a,b]=g.fighters;
     if(g.clock%41===0)command(g,0);
     if(g.clock%64===0)command(g,4,1);
     if(g.bolts.some(s=>s.from&&s.due-g.tick<18)&&!a.cd[4])command(g,4,g.tick%2?1:-1);
     else if(!a.cd[1]&&!b.resist)command(g,1);
     else if(!a.cd[2])command(g,2);
     else if(!a.cd[3])command(g,3);
     else if(b.action||(!a.cd[0]&&a.cd[1]>70))command(g,0);
     if((g.clock+dice)%137===0&&a.queue){clearBuffer(g);pruned++}
   }
   stepDuel(g);
 }
 trace.push(point(g));
 const tape=pack(g);
 assert(tape);
 const serial=JSON.stringify(tape),copy=unpack(JSON.parse(serial),trial);assert.deepEqual(tape,copy);
 const now=performance.now(),timeline=playback(copy);ms=performance.now()-now;
 assert(timeline);assert.equal(timeline.state.clock,0);assert(timeline.marks.length>0);
 for(let i=0;i<30;i++){
   const k=Math.floor(trace.length*((i*.389+dice)%1));
   const frame=timeline.seek(k);
   assert.deepEqual(point(frame),trace[k]);
   assert(timeline.jump(1)>=k&&timeline.jump(-1)<=k);
 }
 assert.deepEqual(point(timeline.seek(tape.clock)),trace.at(-1));
 assert.equal(timeline.seek(1e8).clock,timeline.end);
 assert.deepEqual(point(timeline.seek(0)),trace[0]);
 assert.equal(playback({...tape,winner:tape.winner?0:1}),null);
 assert.equal(unpack({...tape,keys:[7]},trial),null);
 assert.equal(unpack({...tape,keys:[8,0]},trial),null);
 assert.equal(unpack({...tape,clock:1e6},trial),null);
 assert.equal(unpack({...tape,keys:Array(2200).fill(4)},trial),null);
 assert.equal(unpack({...tape,hero:'__proto__'},trial),null);
 assert.equal(unpack(tape,!trial),null);
 assert.equal(serial,JSON.stringify(tape));
 clips++;average+=ms;bytes+=serial.length;maximum=Math.max(maximum,serial.length);
}
for(const [i,s] of allSchools.entries()){
 const pref={hero:s.id,rival:allSchools[(i+6)%allSchools.length].id,rank:i%3};
 check(duel(pref,111+420*i));
 const book=restoreTrials(),r=book.pending=newRun(pref,String(i+2).padStart(6,'0'));
 while(!finished(r)){
   if(offers(r).length)accept(r,offers(r)[(completed(r)+i)%3]);
   const g=startLeg(r);
   check(g);finishLeg(book,r,g);
   const saved=restoreTrials(JSON.parse(JSON.stringify(book)));
   assert.deepEqual(saved,book);
 }
}
assert(pruned);
for(const bad of [null,{},true,{v:4},'test'])assert.equal(playback(bad),null);
for(const d of [{peer:true},{drill:true}]){beginTape(d);assert(!d.inputs);assert.equal(pack(d),null)}
console.log('PASS',clips,'real replays, regular + trial, arbitrary seeks, buffered keys canceled, rejected stale records',
 {avgBytes:Math.round(bytes/clips),largestBytes:maximum,meanMs:+(average/clips).toFixed(2),pruned});
