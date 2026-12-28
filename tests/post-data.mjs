import assert from 'node:assert/strict';
import {itinerary,legs,speeds,manifest,dailyLeg,localDay} from '../src/post/course.js';
import {routeGame,toss,postStep,releaseInputs} from '../src/post/model.js';
import {restorePost,savePost,stampCount} from '../src/post/book.js';
import {optionsFor,inputOf,advanceMatch,applyFrame,newMatch,clearMatch} from '../src/clubs/match.js';

const perfect=(g,i=0)=>{
 const s=g.seats[i],next=g.mail[s.index];
 if(!next)return;
 const dt=next.time-g.t;
 if(next.seal&&dt===27)return next.side;
 if(dt===0)return next.seal?0:next.side;
};
const b=restorePost(null);
for(let j=0;j<3;j++)for(let l=0;l<4;l++){
 const course=itinerary(l,j),g=routeGame(l,j,20261201),r=routeGame(l,j,20261201);
 assert.equal(g.duration,course.duration);
 assert.equal(course.metre(-1),legs[l].from);assert.equal(course.metre(g.duration),legs[l].to);
 let last=-1000,m=course.from;
 for(const e of g.mail){
  assert(e.time-last>speeds[j].window*2+22);
  assert(e.time+speeds[j].window+9<g.duration);
  assert.equal(e.m,course.metre(e.time+49));last=e.time;
 }
 while(!g.over){
  const distance=course.metre(g.t);
  assert(distance>=m&&distance-m<.3);m=distance;
  const k=perfect(g);if(k!==undefined)toss(g,0,k);
  postStep(g);postStep(r);
 }
 assert.equal(g.seats[0].perfect,g.mail.length);
 assert.equal(r.seats[0].hits,0);assert.equal(r.counted,g.mail.length);
 assert.equal(savePost(b,g).grade,'S+');assert.equal(savePost(b,g),null);
 assert.deepEqual(restorePost(JSON.parse(JSON.stringify(b))),b);
}
assert.equal(stampCount(b),9);
assert.equal(localDay(new Date(2024,1,29,23,59)),20240229);
for(const i of [1,11,611,162,20260412,20261010])assert([0,1,2].includes(dailyLeg(i)));
assert.deepEqual(manifest(2,0,9),manifest(2,0,13));
assert.notDeepEqual(manifest(2,2,9),manifest(2,2,13));
assert.equal(optionsFor('post',{leg:3,mode:2,team:2}),null);
assert.equal(optionsFor('post',{leg:'3',mode:1,team:1}),null);
for(const bad of [-1,5,'2',3.4,NaN,undefined])assert(!inputOf('post',{keys:bad}));
assert(!inputOf('post',{keys:1,x:12}));
for(const team of [1,2])for(const mode of [0,1])for(const leg of [0,1,2,3]){
 const m=newMatch('post',{leg,mode,team},33),c=structuredClone(m);
 while(!m.over){
  const edge=perfect(m.post);
  const q=edge!==undefined?[[[edge]],[[edge]]]:[[],[]];
  const f=advanceMatch(m,q,1);
  assert(applyFrame(c,f));
  if(m.tick===647){clearMatch(m);clearMatch(c)}
 }
 assert.deepEqual(m,c);assert.equal(m.post.together,m.post.mail.length);
 assert.equal(savePost(b,m.post),null);
}
const d=routeGame(1,1,0);
for(let i=0;i<3;i++){d.t=d.mail[i].time;toss(d,0,d.mail[i].side);for(let k=0;k<15;k++)postStep(d)}
assert.equal(d.seats[0].stamps,3);toss(d,0,3);assert.equal(d.seats[0].wind,2);
d.t=d.mail[3].time-45;toss(d,0,d.mail[3].side);releaseInputs(d);toss(d,0,0);
assert.equal(d.seats[0].index,3);
d.t=d.mail[3].time-31;toss(d,0,d.mail[3].side);d.t+=20;toss(d,0,0);
assert.equal(d.seats[0].perfect,4);assert.equal(d.seats[0].wind,1);
console.log('PASS 12 solo mail schedules, signed envelopes, wind, misses, 16 two-seat server/client simulations');
