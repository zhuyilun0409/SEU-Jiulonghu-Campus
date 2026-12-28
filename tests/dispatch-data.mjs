import assert from 'node:assert/strict';
import {maps,edges,plan,capacity,limit,extra} from '../src/dispatch/graph.js';
import {dispatch,command,service,estimate,stampDate,possible,travelFrames} from '../src/dispatch/model.js';
import {readDesk,restore,recordDesk,receipt} from '../src/dispatch/record.js';
import {inputOf,newMatch,advanceMatch,applyFrame,clearMatch} from '../src/clubs/match.js';
import {restoreTogether} from '../src/together.js';
const same=assert.deepEqual;
for(const [i,map] of maps.entries()){
 for(const a of map.open)for(const b of map.open){
   const path=map.paths[a][b];
   assert.equal(path.length,map.paths[b][a].length);
   if(a===b)assert.equal(path.length,0);else assert.equal(path.at(-1),b);
   if(i)assert(!path.includes(4)&&!path.includes(5));
 }
 for(const [a,b] of map.requests){
   assert(a!==b);
   for(const v of map.open)assert(map.paths[v][a].length+map.paths[a][b].length<=limit);
 }
}
const sample=dispatch(),intro=estimate(sample,0,[0,1,2]);
assert.equal(intro.peak,6);assert.equal(intro.people,9);same(intro.path,[6,5,4]);
assert.equal(intro.pool,2);
for(const k of [-1,0,12,1.2,Infinity,NaN,null,'4',[]])assert(!inputOf('dispatch',{keys:k,x:0}));
for(const x of [-1,8,1.2,Infinity,null,'1',[]])assert(!inputOf('dispatch',{keys:1,x}));
assert.equal(newMatch('dispatch',{mode:3},0),null);
const jobs=dispatch(0,1,true);
assert(!command(jobs,1,9));assert(command(jobs,0,1));assert(!command(jobs,1,1));
assert(command(jobs,0,9));assert(!command(jobs,0,1));assert(!command(jobs,0,10));
assert(command(jobs,0,9));assert(command(jobs,0,10));assert(command(jobs,1,1));
assert(command(jobs,1,11));same(jobs.buses[1].picks,[]);
const bad=receipt(jobs);
for(const corrupt of [null,{...bad,picks:[[1],[1]]},{...bad,picks:[[1,1],[]]},{...bad,log:[[[13],[]]]},
 {...bad,picks:[null,[]]},{...bad,mode:3,seed:19000101},{...bad,seed:-1},{...bad,team:0}])assert.equal(restore(corrupt),null);

let count=0,returnTrips=0,short=0,rejected=0;
for(const duo of [false,true])for(let mode=0;mode<4;mode++)for(let seed=1;seed<=45;seed++){
 const g=dispatch(mode,mode===3?stampDate():seed*5377,duo);
 g.localPair=duo;
 const state={dispatch:readDesk(),together:restoreTogether()};
 while(!g.over){
   assert(!command(g,0,1,g.turn+1));
   const sold=new Set();
   for(const [side,b] of g.buses.entries()){
     const available=g.slots.filter(c=>!sold.has(c.slot));
     let best,w=-Infinity;
     const walk=(j,picks)=>{
       if(picks.length){
         const route=estimate(g,side,picks);
         const score=route.people*5+route.pool-route.cost+picks.reduce((s,i)=>s+(g.slots[i].life===1?g.slots[i].size*4:0),0);
         if(route.cost<=limit+(b.boost?extra:0)&&score>w){best=picks;w=score}
       }
       if(picks.length<3)for(let i=j;i<available.length;i++)walk(i+1,[...picks,available[i].slot]);
     };
     walk(0,[]);
     assert(best);
     for(const j of best){assert(command(g,side,j+1));sold.add(j)}
     assert(possible(b));const trip=b.trip;
     let total=0,inside=new Set(),peak=0,carried=0;
     for(const task of trip.tasks){
       const row=g.slots[task.slot];
       assert.equal(trip.path[task.at],task.node);
       if(task.on){assert(!inside.has(row));assert.equal(row.a,task.node);total+=row.size;inside.add(row)}
       else{assert(inside.has(row));assert.equal(row.b,task.node);total-=row.size;inside.delete(row);carried+=row.size}
       assert.equal(total,task.load);assert(total>=0&&total<=capacity);
       peak=Math.max(total,peak);
     }
     assert(!inside.size&&peak===trip.peak&&carried===trip.people);
     for(let j=1;j<trip.path.length;j++)assert(edges.some(e=>e.includes(trip.path[j-1])&&e.includes(trip.path[j])));
     count++;if(trip.people>capacity)returnTrips++;
     if(trip.rush)short++;
     if(side===1)assert(!command(g,side,g.buses[0].picks[0]+1));
   }
   const fresh=restore(receipt(g));
   assert(fresh);same(fresh.slots,g.slots);same(fresh.buses,g.buses);same(fresh.log,g.log);
   for(const [i,b] of g.buses.entries())assert(command(g,i,9));
   assert.equal(g.stage,'ride');assert(!command(g,0,9));service(g);
 }
 assert.equal(g.turn,g.length);
 recordDesk(state,g);recordDesk(state,g);
 assert.equal(state.dispatch.completed,duo?0:1);assert.equal(state.together.dispatch.played,duo?1:0);
}
for(let seed=1;seed<26;seed++){
 const model=()=>newMatch('dispatch',{mode:seed%3},seed);
 const a=model(),b=model();
 const assertStep=(keys,n)=>{
   const m=advanceMatch(a,keys,n);
   assert(applyFrame(b,m));same(b,a);
 };
 while(a.countdown)assertStep([[],[]],24);
 for(let n=0;n<10&&!a.over;n++){
   const g=a.dispatch,t=g.turn;
   assertStep([[[1,t],[2,t]],[[1,t],[3,t]]],3);
   same(g.buses[0].picks,[0,1]);same(g.buses[1].picks,[2]);
   clearMatch(a);clearMatch(b);assertStep([[[10,t]],[]],2);
   assertStep([[[9,t]],[[9,t]]],2);assert.equal(g.stage,'ride');
   for(let k=0;k<travelFrames;k+=24)assertStep([[],[]],24);
   assertStep([[[11,t]],[[1,t]]],1);rejected++;
   if(!g.over)assert(g.buses.every(v=>!v.picks.length));
 }
 assert(a.over&&b.over);
}
console.log('PASS',count,'vehicle trips,',returnTrips,'reusing seats,',short,'extensions,',rejected,'old-turn pairs, 25 synchronized sessions');
