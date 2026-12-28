import assert from 'node:assert/strict';
import {holes,width,length,radius,floor,rail} from '../src/putting/course.js';
import {roundOf,stepRound,aimTo,hit,projection,packet,firePacket,standing,score,raceTime,limit,decode} from '../src/putting/round.js';
import {ledger,resumeTour,recordHole,holesPlayed,leafCount} from '../src/putting/records.js';
import {newMatch,inputOf,advanceMatch,applyFrame,predictMatch,optionsFor,clearMatch} from '../src/clubs/match.js';

const plans=[[[3590,66]],[[1113,76],[3115,57]],[[3168,93]],[[76,68]],[[189,60]],[[3106,65]],[[504,97]],[[2008,86],[3057,97]],[[225,99],[34,27]]];
const copy=n=>JSON.parse(JSON.stringify(n));
const until=(g,fn,cap=1000)=>{
 while(!fn()&&cap-->0)stepRound(g);
 assert(cap>=0);
};
function shot(g,n,yaw,power){
 const s=g.seats[n],before=structuredClone(g);
 const a=projection(g,n,yaw,power);
 assert.deepEqual(g,before);
 const p=packet(g,n,yaw,power);
 assert(firePacket(g,n,p.keys,p.x));assert(!firePacket(g,n,p.keys,p.x));
 let left=500;
 while(!s.result&&s.phase!=='aim'&&left-->0){
   stepRound(g);
   assert(Math.abs(s.x)<=width-radius+.0001&&Math.abs(s.z)<=length-radius+.0001);
   assert(Number.isFinite(s.y)&&Number.isFinite(s.vx)&&Number.isFinite(s.vz));
 }
 assert(left>0);assert(!firePacket(g,n,p.keys,p.x));
 if(a.wet){assert.equal(s.x,s.last.x);assert.equal(s.z,s.last.z);assert.equal(s.leaf,s.last.leaf)}
 else {
   assert(Math.abs(a.x-s.x)+Math.abs(a.z-s.z)<.0001);
   assert.equal(a.made,!!s.result?.made);
 }
 return a;
}
for(const h of holes){
 assert.equal(floor(h,...h.tee),'green');
 assert.equal(floor(h,...h.goal),'green');
}
for(const data of [null,3,'3',NaN,5000,{}, {course:4}])assert.equal(optionsFor('putting',data),null);
assert.deepEqual(optionsFor('putting',{course:2,shots:0}),{course:2});
for(const [k,x] of [[89,-1],['0',15000],[18,9999999],[0,4095*7],[0,NaN],[0,32767.5],[90,6*4096],[0,0],[0,48*4096+3600]]){
 assert(!decode(k,x));assert(!inputOf('putting',{keys:k,x}));
}
const book=ledger();
let tour=roundOf(3);
for(let i=0;i<9;i++){
 const h=holes[i],g=tour;
 assert.equal(i,g.id);
 for(const [y,p] of plans[i]){
   const result=shot(g,0,y,p);
   if(i===4)assert(result.jump);
   if(i===5)assert(result.warp);
 }
 assert(g.seats[0].result.made,h.name);
 const reward=recordHole(book,g);assert(reward.improved);assert(!recordHole(book,g));
 assert.deepEqual(ledger(copy(book)),book);
 until(g,()=>g.over||g.index!==i);
 if(i<8){
   assert.equal(book.pending.done.length,i+1);
   tour=resumeTour(copy(book));
   assert.deepEqual(g.seats,tour.seats);assert.deepEqual(g.report,tour.report);
 }
}
assert(tour.over);assert(!book.pending);assert.equal(holesPlayed(book),9);assert.equal(leafCount(book),8);
assert.equal(book.routes[3],12);assert.equal(book.aces,6);
assert.equal(ledger({pending:{done:[{id:9}]}}).pending,null);
{
 const g=roundOf(6);
 for(let i=0;i<limit;i++)assert(shot(g,0,0,68).wet);
 assert.equal(g.seats[0].result.shots,limit+1);
 assert(!g.seats[0].result.made);
}
let t=3821;
const random=()=>((t=(Math.imul(t,1664525)+1013904223)>>>0)/4294967296);
let count=0;
for(let i=0;i<9;i++)for(let j=0;j<41;j++){
 const g=roundOf(4+i);
 g.age=Math.floor(random()*20000);
 for(let k=0;k<4&&!g.done;k++){
   shot(g,0,Math.floor(random()*3600),6+Math.floor(random()*95));count++;
 }
}
for(const course of [0,1,2]){
 const a=newMatch('putting',{course},73);
 const b=structuredClone(a),queues=[[],[]];
 let handles=0,bytes=0;
 while(!a.over){
   const g=a.putting;
   if(!a.countdown&&!g.done)for(let j=0;j<2;j++){
     const s=g.seats[j];
     if(s.phase!=='aim'||j&&s.shots>=3)continue;
     const [y,p]=plans[g.id][s.shots]||[aimTo(s,holes[g.id]),45];
     const args=packet(g,j,j?0:y,j?8:p);
     queues[j].push(inputOf('putting',args));
   }
   const frame=advanceMatch(a,queues,1+Math.floor(random()*18));
   bytes+=JSON.stringify(frame).length;
   assert(applyFrame(b,copy(frame)));
   if(++handles%44===0){const tmp=structuredClone(b);predictMatch(tmp,4);clearMatch(b);assert.deepEqual(b,a)}
   assert(handles<14000);
 }
 assert.deepEqual(b,a);
 assert.equal(a.putting.report[0].length,3);assert.equal(a.putting.report[1].length,3);
 assert.equal(standing(a.putting),0);assert(!recordHole(book,a.putting));
 assert(score(a.putting.report[0]).shots<score(a.putting.report[1]).shots);
 assert(bytes<120000);
}
{
 const g=roundOf(0,true);g.age=raceTime-1;
 assert(hit(g,0,0,67));stepRound(g);
 assert(!hit(g,1,0,67));assert(!g.seats[1].result.made);
 until(g,()=>g.done);assert(g.seats[0].result.made);
}
console.log('PASS 9 holes, 12 strokes, tour restore, water, rails, jump, portals, carry, late shots, 3 paired courses, projection parity on',count,'random shots');
