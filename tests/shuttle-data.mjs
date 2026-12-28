import assert from 'node:assert/strict';
import {match,tick,press,windowNow,legal,validAction,sweet,relayTarget} from '../src/shuttle/model.js';
import {flight,velocity,court,net,sample,validLine} from '../src/shuttle/flight.js';
import {newMatch,advanceMatch,applyFrame,clearMatch,inputOf,predictMatch} from '../src/clubs/match.js';
import {saveRound,record,awards} from '../src/shuttle/record.js';

assert(legal({mode:2}));
for(const k of [1,2,3,4,5])assert(validAction(k));
for(const k of [NaN,Infinity,0,-1,6,'2',1.2,null,[]]){
 assert(!validAction(k));assert.equal(inputOf('shuttle',{keys:k}),null);
}
assert.equal(inputOf('shuttle',{keys:2,x:0}),null);
assert.equal(newMatch('shuttle',{mode:3},0),null);
assert.deepEqual(record({ranks:[1,true],won:-4}),record({ranks:[false,true,false]}));
assert.equal(net(0),1.524);assert.equal(net(court.post),1.55);
assert(validLine(6.70,-2.59,0));assert(!validLine(6.7001,-2.59,0));
assert(!validLine(-5,-2.591,1));assert(!validLine(-4,1.5,0));
assert(validLine(-1.98,2,1,-1));assert(!validLine(-1.97,2,1,-1));
assert(!validLine(-3,-1.1,1,-1));
let arcs=0;
for(const i of [1,-1])for(const x of [.4,1,3,5,6.1])for(const y of [.48,1.01,1.91,2.4])
for(const z of [-2.2,0,2.2])for(const end of [1,2,4,6.33])for(const kind of [0,1,2,3]){
 const b=flight({x:-x*i,y,z},end*i,2.4,kind,true);
 const p=sample(b,b.crossing),a=sample(b,b.frames);
 assert(Math.abs(p.x)<1e-7&&Math.abs(p.y-b.netY)<1e-7);
 assert.equal(b.fault,p.y<net(p.z)+.02);
 assert.equal(a.y,0);assert(Math.abs(a.x-end*i)<1e-7);
 assert(velocity(b,0).x*i>velocity(b,b.frames).x*i);
 assert(b.frames>b.contact&&b.contact>b.crossing&&b.contact>=6);
 assert(sample(b,b.frames-1).y>0);
 arcs++;
}
const g=match({players:2,first:1});
assert(!press(g,0,1));assert(press(g,1,1));assert(!press(g,1,3));
for(let n=0;n<15;n++)tick(g);
assert.equal(g.receiver,0);assert(g.ball.serve);
assert(validLine(g.ball.tx,g.ball.tz,1,g.ball.serve));
assert(!press(g,1,2));assert(!press(g,1,5));
assert(press(g,0,5));assert(!press(g,0,5));
while(windowNow(g)>12)tick(g);
assert(sweet(g));assert(press(g,0,4));assert(press(g,0,3));assert(!press(g,0,2));
for(let j=0;j<12;j++)tick(g);
assert.equal(g.seats[0].stats.smash,1);
assert.equal(g.seats[0].stats.perfect,1);
assert(g.ball.crossed);
let grounds=0,strokes=0,miss=0,hang=0,won=[0,0,0];
for(const rank of [0,1,2])for(const mode of [0,1,2])for(let seed=1;seed<=42;seed++){
 const a=match({rank,mode,seed:seed*41,first:seed%2});
 while(!a.over&&a.t<27500){
   if(!a.receiver){
     if(a.stage==='serve'&&a.age===30)press(a,0,1+seed%2);
     if(a.stage==='play'){
       if(a.ball.age===4&&a.total%4===1)press(a,0,4);
       if(a.ball.age===6&&a.ball.shot===2)press(a,0,5);
       if(windowNow(a)===14)press(a,0,a.relay?1:(a.total+seed)%3+1);
     }
   }
   tick(a);
   assert(Number.isFinite(a.shuttle.x+a.shuttle.y+a.shuttle.z));
   if(a.stage==='play'&&a.age===0){
     assert(!a.ball.fault);strokes++;
     assert.equal(a.ball.hit,1-a.receiver);
     if(a.ball.serve)assert(validLine(a.ball.tx,a.ball.tz,a.ball.hit,a.ball.serve));
   }
   if(a.stage==='point'&&a.age===0){
     if(a.reason==='floor'){grounds++;assert(a.shuttle.y===0);assert.equal(a.ball.hit,a.point)}
     else if(a.reason!=='relay')miss++;
   }
 }
 if(!a.over)hang++;
 assert(a.over);assert(a.points>0&&a.history.length===a.points);
 if(a.relay)assert(a.total===relayTarget||a.lives===0);
 else{
   const m=Math.max(...a.score);
   assert(m>=a.target&&(m===a.cap||Math.abs(a.score[0]-a.score[1])>=2));assert(m<=a.cap);
   won[rank]+=+(a.winner===0);
 }
 const book=record();assert(saveRound(book,a));assert(!saveRound(book,a));assert.equal(book.played,1);
 assert.equal(awards(book),+(!a.relay&&a.winner===0));
}
assert(won[0]>won[1]&&won[1]>won[2]);
for(let mode=0;mode<3;mode++){
 const auth=newMatch('shuttle',{mode},84),copy=structuredClone(auth);
 const keys=[[],[]];let paused=false;
 for(let i=0;i<4500&&!auth.over;i++){
   const g=auth.rally,j=g.receiver;
   if(!auth.countdown&&g.stage==='serve'&&g.age>38)keys[j].push([1]);
   if(g.stage==='play'&&windowNow(g)<=16&&!g.seats[j].plan&&(j===0||mode===2)){
     keys[j].push([1]);
     if(!paused){paused=true;clearMatch(auth);clearMatch(copy)}
   }
   const frame=advanceMatch(auth,keys,(i%6)+1);assert(applyFrame(copy,frame));
   if(i%67===0){assert.deepEqual(auth,copy);predictMatch(structuredClone(copy),4)}
 }
 assert.equal(auth.over,true);assert.deepEqual(auth,copy);
 if(mode===2)assert.equal(auth.rally.winner,2);
}
console.log('PASS',arcs,'paths',strokes,'strokes',grounds,'ground calls',miss,'faults or outs',hang,'hangs, 378 matches, wins',won,'network replay and pause');


import {pointBook,replay} from '../src/shuttle/tape.js';
let rallyCount=0,shotsCount=0;
for(const players of [1,2])for(let seed=0;seed<27;seed++){
 const g=match({players,mode:seed%3,rank:seed%3,first:seed%2,seed});
 const tape=pointBook(g);
 for(let n=0;n<20000&&!g.over;n++){
   const i=g.receiver;
   if(!i||players===2){
     if(g.stage==='serve'&&g.age===33){
       tape.key(i,1+(n+seed)%2);
     }
     if(g.stage==='play'){
       if(g.ball.age===9&&(seed+g.count)%2===0)tape.key(i,4);
       if(g.ball.age===12&&n%4===0)tape.key(i,5);
       if(windowNow(g)===15&&(n+seed+g.count)%9!==0){
         tape.key(i,1+(n%3));
         assert.equal(tape.key(i,1),false);
       }
     }
   }
   tape.step();
   if(!g.age&&g.stage==='point'){
     const part=tape.list.at(-1),clip=replay(part);
     const before=structuredClone(g);
     const frame=clip.duration-42;
     for(const k of [frame,3,Math.floor(frame*.4),frame,clip.duration,frame]){
       const m=clip.seek(k);
       if(k===frame){
         assert.deepEqual(m.shuttle,g.shuttle);
         assert.deepEqual(m.score,g.score);
         assert.deepEqual(m.seats,g.seats);
         assert.deepEqual(m.events,g.events);
         assert.deepEqual([m.t,m.count,m.total,m.reason,m.rng],[g.t,g.count,g.total,g.reason,g.rng]);
       }
     }
     for(const mark of [...clip.marks].reverse()){
       const m=clip.seek(mark.at),e=m.events.findLast(q=>q.kind==='hit');
       assert.equal(m.t,e.t);assert.equal(m.ball.age,0);assert(mark.speed>0);
       shotsCount++;
     }
     assert.deepEqual(g,before);
     rallyCount++;
   }
 }
 assert(g.over);assert.equal(tape.list.length,g.points);
}
console.log('PASS',rallyCount,'rallies and',shotsCount,'individual strokes, including rewind and interrupted seeks');
