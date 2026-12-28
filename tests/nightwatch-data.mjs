import assert from 'node:assert/strict';
import {count,notes,sites} from '../src/nightwatch/sites.js';
import {centers,locate,shot,clearKey,hintKey,pingKey} from '../src/nightwatch/zones.js';
import {watchRound,enquire,stepWatch,todo,spot} from '../src/nightwatch/watch.js';
import {logbook,unread,closeShift,dateSeed,remember} from '../src/nightwatch/ledger.js';
import {newMatch,advanceMatch,applyFrame,inputOf} from '../src/clubs/match.js';
assert.equal(count,32);assert.equal(notes.length,sites.length);
for(const [i,group] of centers.entries())for(const [j,p] of group.entries())assert.equal(locate(i,...p),j);
const book=logbook({seen:['11',32,-1,NaN],runs:-2,perfect:'ok',best:1.4});
assert.deepEqual(book,logbook());
const solve=(g,who=0)=>{
 const left=todo(g);
 const target=left?shot(...centers[spot(g)][Math.log2(left&-left)]):clearKey;
 enquire(g,who,target,g.stage);return target;
};
const settle=g=>{while(g.wait)stepWatch(g)};
for(let seed=0;seed<1500;seed++){
 const mode=seed%3,g=watchRound(mode,seed);
 assert.equal(new Set(g.route).size,mode?8:4);assert.equal(g.route.length,mode?8:4);
 assert.deepEqual(watchRound(mode,seed),g);
 assert.notEqual(g.masks[0],0);assert.equal(g.masks.filter(x=>!x).length,mode?2:0);
 while(!g.over){
   const first=solve(g);enquire(g,0,first,g.stage);
   if(!g.wait)solve(g);
   assert(g.wait);settle(g);
 }
 assert(g.won&&!g.errors&&!g.tips);
 assert.equal(g.reports.length,mode?11:4);
 if(mode)assert.equal(g.points,3130);
}
for(let i=0;i<4;i++)for(let focus=0;focus<8;focus++){
 const g=watchRound(3,1,false,focus,unread(book));solve(g);settle(g);
 assert.equal(remember(book,g),1);assert.equal(remember(book,g),0);
 assert(!closeShift(book,g));assert.equal(book.runs,0);
}
assert.equal(book.seen.length,count);assert.deepEqual(unread(book),[]);
const seed=dateSeed(new Date(2026,11,27));
assert.equal(seed,20261227);
const daily=watchRound(2,seed);
enquire(daily,0,hintKey,daily.stage);enquire(daily,0,hintKey,daily.stage);
assert.equal(daily.time,6840);assert.equal(daily.tips,1);
while(!daily.over){
 if(!todo(daily)){
   enquire(daily,0,hintKey,daily.stage);assert.equal(daily.hint,32);
 }
 solve(daily);settle(daily);
}
assert(closeShift(book,daily));assert.equal(book.daily,seed);assert(!book.perfect);
const expired=watchRound(1,seed);for(let i=0;i<7200;i++)stepWatch(expired);
assert(expired.over&&!expired.won);assert(!closeShift(book,expired));
const kind='nightwatch';
for(const options of [{},null,{mode:0},{mode:2},{mode:'1'}])assert.equal(newMatch(kind,options,0),null);
for(const [keys,x] of [[1,-1],[-1,1],[.5,0],[null,1],[pingKey+1280*800,0],[360,8]])assert.equal(inputOf(kind,{keys,x}),null);
const g=newMatch(kind,{mode:1},42),c=structuredClone(g),q=[[],[]];
const step=n=>{
 while(n>0&&!g.over){
   assert(applyFrame(c,advanceMatch(g,q,Math.min(n,19))));
   n-=19;assert.deepEqual(c,g);
 }
};
step(144);
const a=g.watch;
q[0].push([shot(427,602,true),0]);q[1].push([hintKey,0]);step(5);
assert.equal(a.pins[0].x,427);assert.equal(a.hint>>2,spot(a));
for(let i=0;i<2;i++)q[i].push([clearKey,0]);
step(34);assert.equal(a.errors,1);
let press=0;
while(!g.over){
 const left=todo(a),keys=left?shot(...centers[spot(a)][Math.log2(left&-left)]):clearKey;
 q[press%2].push([keys,a.stage]);step(1);
 q[1-press%2].push([keys,a.stage]);step(3);press++;
 if(a.wait){
   const stage=a.stage;
   step(88);
   if(!g.over){q[0].push([keys,stage]);step(1);assert(!a.wait)}
 }
}
assert.deepEqual(a.contrib,[6,5]);assert(a.won&&a.errors===1);assert.equal(remember(logbook(),a),0);assert(!closeShift(book,a));
console.log('PASS 1500 solo shifts, 32 archives, daily score, timeout, shared pings, duplicate and delayed reports, synchronized result');
