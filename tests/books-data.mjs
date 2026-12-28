import assert from 'node:assert/strict';
import {ascent,advance,steer,resetHeld,vanish,reopen,ropeRest,ropeTravel,landing} from '../src/skybooks/model.js';
import {pages,at,today} from '../src/skybooks/course.js';
import {ledger,bookmark,record,replay,track,flightTape,medals,validTape} from '../src/skybooks/ledger.js';
import {newMatch,advanceMatch,clearMatch,applyFrame,optionsFor,inputOf} from '../src/clubs/match.js';
import {plan} from './books-pilot.mjs';

const plain=ascent(0),seat=plain.seats[0],first=plain.pages[1];
assert.equal(at(first,0),first.base);
for(let i=0;i<120;i++)advance(plain);
assert.equal(plain.t,0);
steer(plain,0,2);
while(seat.on>=0)advance(plain);
for(let i=0;i<3;i++)advance(plain);
steer(plain,0,6);advance(plain);
assert(seat.dy>0&&seat.jumps===1,'coyote');
for(let i=0;i<40;i++)advance(plain);
assert(seat.flying&&seat.wings>0&&seat.wings<80);
steer(plain,0,0);advance(plain);assert(!seat.flying&&seat.dy<0);
steer(plain,0,16);advance(plain);resetHeld(plain);
for(let i=0;i<54;i++)advance(plain);
assert(seat.falls===1&&seat.on===0&&seat.go===0);
steer(plain,0,4);advance(plain);steer(plain,0,0);
while(!(seat.dy<0&&seat.y<600))advance(plain);
steer(plain,0,4);advance(plain);steer(plain,0,0);
for(let i=0;i<5;i++)advance(plain);
assert.equal(seat.jumps,3,'buffered jump');

const pair=ascent(0,1,true),[a,b]=pair.seats;
while(a.on!==4&&pair.t<450){
 steer(pair,0,plan(pair,0));advance(pair);
}
steer(pair,0,0);assert.equal(a.on,4);assert.equal(pair.camp,0);
for(let j=0;j<9;j++)advance(pair);
steer(pair,0,8);
for(let j=0;j<17;j++)advance(pair);
assert(!b.haul&&a.link,'one player cannot pull the other forcibly');
steer(pair,1,8);advance(pair);
assert.equal(pair.cool,ropeRest);assert(b.haul&&a.saved);
resetHeld(pair);assert(!a.link&&!a.go);
for(let i=0;i<ropeTravel+3;i++)advance(pair);
assert.equal(b.on,4);assert.equal(pair.camp,4);
assert(Math.abs(a.x-b.x)>=700,'side by side after rescue');
const fold=ascent(2,1,true),leaf=fold.pages[1];
leaf.pressed=0;
for(let i=0;i<vanish;i++)advance(fold);
assert.equal(leaf.opens,reopen+vanish);
for(let i=0;i<reopen;i++)advance(fold);
assert.equal(leaf.pressed,-1);assert.equal(leaf.opens,0);
const out=ascent(2,1,true);
out.t=60*420-1;advance(out);assert(out.over&&out.reason==='time');

let segments=0,lives=0,team=0,modelTests=0;
const pagesFound=ledger();
for(let mode=0;mode<4;mode++){
 for(let run=0;run<(mode===3?552:112);run++){
   const seed=mode===3?today()+run:1;
   const g=ascent(mode,seed,!!(run%2));
   const trail=[],history=[],save=run===0;
   const speed=1+(run%5),wait=3+run%34;
   for(let t=0;t<9200&&!g.over;t++){
     for(const p of g.seats){
       if(t%speed!==0)continue;
       const v=plan(g,p.side,wait+3*p.side);
       if(v!==p.go){steer(g,p.side,v);if(save)track(trail,g.t,v)}
     }
     const camp=g.camp;advance(g);
     if(save){
       const p=g.seats[0];history.push([p.x,p.y,p.on]);
       if(camp!==g.camp&&!g.over){
         bookmark(pagesFound,g);
         const item=ledger(JSON.parse(JSON.stringify(pagesFound))).check;
         const resumed=ascent(mode,seed,false,item);
         assert(item&&item.camp===g.camp&&resumed.seats[0].on===g.camp);
         assert.equal(resumed.stamps,g.stamps);assert.equal(resumed.t,g.t);
         for(let n=0;n<4000&&!resumed.over;n++){steer(resumed,0,plan(resumed));advance(resumed)}
         assert(resumed.over&&resumed.reason==='top');
         segments++;
       }
     }
   }
   assert(g.over&&g.reason==='top'&&g.stamps===g.last/4,[mode,seed,run,g.camp]);
   assert(g.seats.every(p=>p.on===g.last));
   if(save){
     assert(record(pagesFound,g,trail).better);
     assert.equal(record(pagesFound,g,trail),null);
     const sim=replay(mode,seed,flightTape(ledger(pagesFound),mode,seed));
     assert(sim);
     for(const [j,row] of history.entries()){
       const q=sim(j+1);assert.deepEqual([q.x,q.y,q.on],row);
       lives++;
     }
     assert.equal(sim(g.t+1),null);
   }
   if(g.team)team++;
   modelTests++;
 }
}
assert.equal(medals(pagesFound),3);
assert(!validTape([128,4,9]));assert(!validTape([3]));
assert.equal(ledger({check:{camp:6,t:10,mode:1,seed:1,falls:0,pages:[7]}}).check,null);
for(const bad of [null,-1,3,4,5,.1,Infinity,NaN,'1',{}])assert.equal(optionsFor('ascent',{mode:bad}),null);
for(const bad of [null,3,-1,32,19,.1,'2',true,'',{},Infinity])assert.equal(inputOf('ascent',{keys:bad}),null);
assert.equal(inputOf('ascent',{keys:1,x:10}),null);
let packets=0,wire=0;
for(let m=0;m<3;m++){
 const room=newMatch('ascent',{mode:m},135);
 const view=structuredClone(room);
 const queues=[[],[]];
 for(let j=0;j<1900&&!room.over;j++){
   if(!room.countdown)for(let side=0;side<2;side++){
     const v=plan(room.ascent,side,18);
     if(room.ascent.seats[side].go!==v)queues[side].push(inputOf('ascent',{keys:v}));
   }
   const packet=advanceMatch(room,queues,j%3+2);
   assert(applyFrame(view,JSON.parse(JSON.stringify(packet))));
   wire=Math.max(wire,JSON.stringify(packet).length);packets++;
   if(j===124){clearMatch(room);clearMatch(view)}
   if(j%43===0)assert.deepEqual(room,view);
 }
 assert(room.over&&room.ascent.reason==='top');assert.deepEqual(room,view);
}
console.log('PASS',modelTests,'routes,',team,'pairs,',lives,'ghost poses,',segments,'checkpoints,',packets,'packets, maximum',wire,'bytes');


// Every displayed landing must agree with a real release including one-way
// collisions, the final jump, moving targets and timed folds.
let suggestions=0,dynamic=0,misses=0;
for(let run=0;run<16;run++){
 const match=ascent(run%4,run+124);
 for(let n=0;n<4800&&!match.over;n++){
   const p=match.seats[0];
   steer(match,0,plan(match,0,10+run));advance(match);
   const hit=landing(match,p);
   if(!hit||n%4)continue;
   const branch=structuredClone(match),seat=branch.seats[0],goal=seat.book+1;
   steer(branch,0,0);
   while(branch.t<hit.tick&&seat.on<0&&!seat.return)advance(branch);
   assert.equal(hit.fits,seat.on===goal,'landing indicator');
   if(hit.fits){
     assert.deepEqual([seat.x,seat.y,branch.t],[hit.x,hit.y,hit.tick]);
     suggestions++;if(branch.pages[goal].amp)dynamic++;
   }else misses++;
 }
}
assert(suggestions>800&&dynamic>120&&misses>200);
console.log('PASS release predictor',{suggestions,dynamic,misses});
