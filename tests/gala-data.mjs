import assert from 'node:assert/strict';
import {games,options,validKeys,stars,lap,goal,center,radial,sweepAt,startTicks,podium} from '../src/gala/rules.js';
import {game,tick,input,reset,scoreOf,placing} from '../src/gala/model.js';
import {parts} from '../src/gala/parts.js';
import {record,earned,keep} from '../src/gala/record.js';
import {newMatch,applyFrame,clearMatch,advanceMatch,inputOf,predictMatch} from '../src/clubs/match.js';

const config=(pick,count=2,rounds=1,level=1)=>({rounds,pick,count,level});
const ticks=(g,n)=>{for(let i=0;i<n;i++)tick(g)};
const setup=(n,count=2)=>{
 const g=game(config(n,count),7581,count);
 ticks(g,startTicks-1);assert.equal(g.phase,'brief');tick(g);
 assert.equal(g.phase,'run');return g;
};
const move=(p,a)=>Object.assign(p,a);
const press=(g,i,bits)=>{assert(input(g,i,bits));assert(input(g,i,0))};
assert.equal(games.length,6);
assert.equal(options(config(0),true),null);
for(const bad of [{count:1},{level:4},{pick:1.5},{pick:6},{rounds:5},{humans:1},{humans:3}]){
 const cfg={...config(1),humans:2,...bad};
 assert.equal(options(cfg,true),null);assert.equal(newMatch('gala',cfg,5),null);
}
for(const bad of [3,12,19,64,-1,.5,'3','',null,undefined,256]){
 assert(!validKeys(bad));assert.equal(inputOf('gala',{keys:bad}),null);
}
assert.equal(inputOf('gala',{keys:1,x:15}),null);
assert.deepEqual(inputOf('gala',{keys:53}),[53]);
assert.deepEqual(podium([0,3,3,1]),[4,1,1,3]);
assert.throws(()=>game(config(4),-1));assert.throws(()=>game(config(0),1,3));
{
 const g=setup(0,4),[p,q,r,s]=g.seats;
 assert.equal(g.lit.length,3);
 move(p,stars[g.lit[0]]);move(q,stars[g.lit[1]]);move(r,stars[g.lit[2]]);move(s,{x:7200,z:-4000});
 const old=g.lit;g.at=239;tick(g);
 assert.deepEqual(g.seats.map(p=>p.score),[2,2,2,0]);assert(s.hop>0);
 assert(g.lit.every(n=>!old.includes(n)));
 g.at=479;tick(g);assert.equal(g.lit.length,2);
 g.at=959;tick(g);assert.equal(g.lit.length,1);
}
for(const brace of [false,true]){
 const g=setup(0),[p,q]=g.seats;
 move(p,{x:-1000,z:0,ax:1000,az:0});move(q,{x:0,z:0});
 press(g,0,16);if(brace)press(g,1,32);
 tick(g);assert.equal(!!q.stun,!brace);assert.equal(p.bump,+!brace);
 assert(!brace||!q.x);assert(p.cd>0);
 ticks(g,2);press(g,0,16);const cd=p.cd;tick(g);assert.equal(p.cd,cd-1);
 reset(g);assert(g.seats.every(p=>!p.go&&!p.edge));
}
{
 const g=setup(1),[p,q]=g.seats;
 const a=g.docks[0];
 move(p,{x:a.x+2800,z:a.z,ax:-1000,az:0});move(q,{x:6200,z:-3700});
 g.boxes=[{uid:5,x:p.x+2150,z:p.z,v:3,vx:0,vz:0,lock:0,air:0,from:-1}];
 press(g,0,32);ticks(g,10);assert.equal(p.bag,3);
 ticks(g,30);press(g,0,32);ticks(g,14);assert.equal(p.score,3);assert(!p.bag);
 p.bag=1;move(q,{x:p.x+1000,z:p.z,ax:-1000,az:0});press(g,1,16);tick(g);
 assert.equal(p.bag,0);assert(g.boxes.some(b=>b.from===0&&b.lock));
}
{
 const g=setup(2),[p,q]=g.seats;
 g.hot=0;g.noPass=0;move(p,{x:0,z:0});move(q,{x:2010,z:0});
 press(g,1,32);press(g,0,32);tick(g);assert.equal(g.hot,0);
 ticks(g,34);move(q,{x:955});tick(g);assert.equal(g.hot,1);assert.equal(g.sender,0);
 tick(g);assert.equal(g.hot,1);
 g.at=299;tick(g);assert.equal(p.score,3);assert.equal(q.score,0);
 assert.equal(g.sender,-1);assert.equal(q.tool,0);
}
for(const jumping of [true,false]){
 const g=setup(3),[p]=g.seats;
 g.coins=[{x:p.x,z:p.z}];tick(g);assert.equal(p.score,2);
 g.at=799;
 const [x,z]=radial(sweepAt(800,true));move(p,{x:Math.round(.27*x),z:Math.round(.27*z),hop:jumping?22:0});
 tick(g);assert.equal(p.score,jumping?2:1);assert.equal(!!p.stun,!jumping);
}
{
 for(let seed=0;seed<128;seed++){
   const race=game(config(4,4,1,seed%3),seed);
   ticks(race,startTicks+7);
   assert(!race.seats.some(p=>p.stun||p.bump));
   press(race,0,16);tick(race);assert(race.seats[0].dash>0);
 }
 const g=setup(4),[p,q]=g.seats;
 move(p,{distance:4190,lane:-965});move(q,{distance:4190,lane:-965,hop:33});
 tick(g);assert(p.stun&&!q.stun);
 move(q,{distance:6045,lane:965,hop:0});tick(g);assert(q.boost);
 move(p,{distance:goal-1,stun:0});move(q,{distance:2*lap});
 tick(g);assert.equal(p.done,g.at);assert.equal(g.limit,g.at+300);
 assert(scoreOf(g,p)>scoreOf(g,q));ticks(g,300);assert.equal(g.phase,'round');
 assert.deepEqual(g.winners,[0]);assert.equal(q.done,0);
}
{
 const g=setup(5),[p,q]=g.seats;
 move(p,center(38));move(q,center(0));press(g,0,32);tick(g);
 assert.equal(g.tiles.filter(t=>t.owner===0).length,9);assert.equal(p.score,11);
 move(p,center(10));move(q,center(38));press(g,1,32);tick(g);
 assert.equal(q.score,12);assert.equal(p.score,1);
 assert.equal(g.tiles.length,77);
 assert(g.seats.reduce((n,p)=>n+p.score,0)===g.tiles.reduce((v,t)=>v+(t.owner<0?0:t.v),0));
}
{
 const g=setup(0);ticks(g,2000);
 assert(g.over);assert.deepEqual(g.winners,[0,1]);assert.deepEqual(placing(g),[1,1]);
 assert.equal(keep(record(),g),undefined);
 g.localPair=true;const v=record();
 assert.deepEqual(keep(v,g),{local:true});assert.equal(v.pairs,1);assert.equal(v.cups,0);assert.equal(earned(v),0);
 assert(!keep(v,g));assert(!input(g,0,0));
 const solo=game(config(5),7);solo.seats[1].bot=false;ticks(solo,startTicks);press(solo,0,32);ticks(solo,2000);
 assert.equal(keep(v,solo).newMarks,1);assert(!keep(v,solo));assert.equal(v.plays[5],1);assert(v.best[5]>0);
 assert.deepEqual(record(JSON.parse(JSON.stringify(v))),v);
 assert.deepEqual(record({cups:-2,best:[-1,Infinity],prefs:[],wins:[1.2],titles:3,duos:null}),record());
}

assert(!options({...config(0),tricks:true}));
assert(!options({...config(0,4,3),tricks:1}));
for(let kind=0;kind<3;kind++){
 const rules={...config(1,3,3),tricks:true};
 const g=game(rules,211,3);
 ticks(g,startTicks+125);assert(g.part);assert(!g.lastPart);
 const [a,b,c]=g.seats;
 Object.assign(a,{x:0,z:0,cd:32,tool:60});
 Object.assign(b,{x:2880,z:0});
 Object.assign(c,{x:2000,z:0,brace:16});
 g.part={x:0,z:0,at:g.at,expires:g.at+19,kind};parts(g);
 assert(!g.part);assert.equal(a.parts,1);assert.equal(g.lastPart.kind,kind);
 if(!kind){assert(b.stun);assert.equal(a.bump,1);assert(!c.stun)}
 if(kind===1){assert(a.charge);assert(!a.cd&&!a.tool)}
 if(kind===2){assert(!c.gum);assert(b.gum);press(g,1,16);tick(g);assert(!b.gum)}
 const solo=game(rules,211,1);solo.seats[0].bot=true;ticks(solo,8000);
 const scores=record();assert(keep(scores,solo).tricks);
 assert.equal(scores.parts,solo.seats[0].parts);assert.equal(earned(scores),0);
 assert.equal(scores.cups,0);assert(!scores.best.some(Boolean));
}
// Replay the host stream in chunks of varying lengths. Prediction is disposable.
let matches=0,frames=0;
for(const count of [2,3,4])for(let people=2;people<=count;people++)for(const rounds of [1,3,'tricks',6])for(let pick=0;pick<6;pick++){
 const legs=rounds==='tricks'?3:rounds;
 const o={...config(pick,count,legs,pick%3),tricks:rounds==='tricks',humans:people},seed=(0xfee187bd+matches*670003)>>>0;
 const g=newMatch('gala',o,seed),v=newMatch('gala',o,seed),q=g.held.map(()=>[]);
 assert.equal(new Set(g.gala.order).size,legs);
 assert(!applyFrame(v,{start:-1,ticks:1,events:[]}));
 assert(!applyFrame(v,{start:0,ticks:1,events:[[0,people,1]]}));
 let k=0;
 while(!g.over&&g.tick<15500){
   const n=1+k*7%30;
   for(let i=0;i<people;i++){
     const bits=[1,2,4,8,5,6,9,10,0][(i+k)%9]|(k%4===0?16:0)|(k%3===0?32:0);
     q[i].push([bits]);if(k%3===0)q[i].push([0]);
   }
   const packet=advanceMatch(g,q,n);
   assert(applyFrame(v,packet));frames+=packet.ticks;
   if(k%97===0){
     assert.deepEqual(v,g);
     const future=structuredClone(v);predictMatch(future,4);assert(future.over||future.tick===g.tick+4);
     clearMatch(v);clearMatch(g);
   }
   k++;
 }
 assert(g.over);assert.deepEqual(g,v);assert.equal(g.gala.history.length,legs);
 assert.deepEqual(g.gala.history.map(h=>h.id),g.gala.order);
 assert(g.gala.winners.length);
 for(const p of g.gala.seats)assert.equal(p.points,g.gala.history.reduce((a,h)=>a+h.pts[p.id],0));
 matches++;
}
console.log('PASS six stations, actions, ranking and records,',matches,'room matches,',frames,'synchronized ticks');
