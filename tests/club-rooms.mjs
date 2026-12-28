import assert from 'node:assert/strict';
import {clubRoom} from '../server/club.mjs';
import {optionsFor,newMatch,applyFrame,clearMatch,inputOf} from '../src/clubs/match.js';
import {validClub} from '../src/clubs/link.js';

let t=0,task;
const clock={now:()=>t,schedule(fn,ms){assert(!task);return task={at:t+ms,fn}},unschedule(q){if(task===q)task=null}};
function advance(ms){
 const end=t+ms;
 while(task&&task.at<=end){
   const {at,fn}=task;task=null;t=at;fn();
 }
 t=end;
}
const list=['A','B','C','legacy'].map(id=>({id,club:id!=='legacy',ws:[]}));
const [a,b,c,legacy]=list;
const room={members:new Set(list),relay:{busy:false},table:{busy:false,cancelRematch(){}},dorm:{busy:false}};
const referee=clubRoom(room,(ws,m)=>ws.push(structuredClone(m)),clock);
const options={bank:0,bait:0,slot:1};
let id=1,kind='angling',round=1;
const op=(p,verb,more={})=>referee.receive(p,{op:verb,id,round,kind,...more});
const last=(p=a,k)=>p.ws.findLast(m=>!k||m.op===k);
assert(!optionsFor(kind,{bank:'carp',slot:1,bait:2}));
assert(!optionsFor('unknown',options));assert(!inputOf(kind,{keys:9,x:521}));
assert(!inputOf(kind,{keys:NaN}));assert(!inputOf(kind,{keys:4.3,x:0}));
op(legacy,'create',{options});assert(!referee.busy);
op(a,'create',{options:{...options,bank:88}});assert.equal(last().why,'invalid');
for(const key of ['dorm','relay','table']){
 room[key].busy=true;op(a,'create',{options});assert.equal(last().why,'busy');room[key].busy=false;
}
op(a,'create',{options});assert.equal(last().state,'wait');assert(validClub(last()));
assert(!last(legacy));assert.equal(last(c).state,'wait');
op(c,'join',{id:0});assert.equal(last(c).why,'expired');
op(b,'join');assert.equal(last(a).state,'load');assert.equal(last(a).round,1);
assert(validClub(last(a)));assert(!validClub({...last(a),players:['A','A']}));
op(a,'ready');advance(3100);assert.equal(last(b).state,'load');
op(b,'ready');assert.equal(last(a).state,'play');
op(c,'join');assert.equal(last(c).why,'full');
let index=0;
const view=newMatch(kind,options,last(a).seed),sub=newMatch(kind,options,last(b).seed);
function settle(ms){
 advance(ms);
 for(;index<a.ws.length;index++){
   const m=a.ws[index];
   if(m.op==='frame'){
     assert(applyFrame(view,m));assert(applyFrame(sub,structuredClone(m)));
   }
 }
}
op(a,'input',{keys:4,score:1e8});settle(2600);
assert(view.seats.every(g=>g.live&&g.phase==='ready'));
op(c,'input',{keys:4,x:0,score:12345});op(a,'input',{keys:844});op(b,'input',{keys:4,round:0});
settle(100);assert(view.seats.every(g=>g.phase==='ready'));
op(a,'input',{keys:4,x:0,score:100000000});settle(420);
assert.equal(view.seats[0].phase,'load');
op(a,'pause');settle(0);assert.equal(last().state,'pause');clearMatch(view);clearMatch(sub);
assert.equal(view.seats[0].phase,'ready');
op(b,'resume');settle(4300);assert.equal(last().state,'pause');
op(a,'resume');assert.equal(last().state,'play');
let previous=[0,0];
for(let j=0;j<1900&&!view.over;j++){
 for(const [i,g] of view.seats.entries()){
   let keys=0;
   if(g.phase==='ready')keys=g.button?0:4;
   if(g.phase==='load')keys=g.distance<g.shoals[i].r-.48?4:0;
   if(g.phase==='bite')keys=g.age>.18?4:0;
   if(g.phase==='fight')keys=(g.direct>0?1:2)+(g.tension<.36||g.button&&g.tension<.67?4:0);
   if(g.phase==='catch')keys=g.age>.24?4:0;
   if(keys!==previous[i]){
     op(list[i],'input',{keys,x:g.phase==='ready'?Math.round(g.shoals[i].a*1000):undefined,score:9999999999});
     previous[i]=keys;
   }
 }
 settle(67);
}
assert(view.over&&view.seats.every(g=>g.score>0&&g.score<5000&&g.count>=4));assert.deepEqual(view,sub);
assert.equal(last(a).state,'end');assert.equal(last(c).state,'end');
assert(!last(c,'frame'));assert(!last(legacy));
assert.deepEqual(a.ws.filter(m=>m.op==='frame'),b.ws.filter(m=>m.op==='frame'));
const bytes=JSON.stringify(a.ws).length;assert(bytes<240000,bytes);
const bad={start:0,ticks:31,events:[]};
assert(!applyFrame(newMatch(kind,options,2),bad));
op(a,'again');op(b,'again');assert.equal(last().state,'load');assert.equal(last().round,2);
op(b,'ready');assert(!last().ready[1]);round=2;op(a,'ready');op(b,'ready');assert.equal(last().state,'play');
referee.leave(a);assert.equal(last(b).why,'partner');assert(!task&&!referee.busy);
op(c,'create',{options});advance(90100);assert.equal(last(c).why,'timeout');assert(!task);
id=3;op(b,'create',{options});op(c,'join');advance(45100);assert(!task&&!referee.busy);
referee.dispose();console.log('PASS authoritative same-seed angling, two clients, spectators, old clients, rematch, limits, timeout, pause, stale input',{bytes,scores:view.seats.map(g=>g.score)});
