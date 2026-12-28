import assert from 'node:assert/strict';
import {cards,groups} from '../src/sketch/cards.js';
import {generator,prompts,soloQuestions,options,applyInk,inkProfile,newPaper,roundScore,restorePaper,maxPts,maxLines} from '../src/sketch/rules.js';
import {inkRoom} from '../server/ink.mjs';
assert.equal(cards.length,48);
assert.equal(new Set(cards.map(c=>c.name)).size,48);
assert(cards.every(c=>c.strokes.length>3&&c.strokes.every(([n,p])=>n>=0&&n<10&&p.startsWith('M'))&&c.hint.length>=7));
for(let n=0;n<1200;n++){
 const rng=generator(n);const pairs=prompts(rng);
 assert.deepEqual(pairs,prompts(generator(n)));assert.equal(new Set(pairs.flat()).size,12);
 assert.equal(new Set(pairs.map(([id])=>cards[id].group)).size,groups.length);
 for(const [a,b] of pairs){
   assert.equal(cards[a].group,cards[b].group);
   const q=options(a,rng);assert.equal(new Set(q).size,6);assert(q.includes(a));
   assert(q.every(k=>cards[k].group===cards[a].group));
 }
}
const collected=[];
for(let day=0;day<8;day++)collected.push(...soloQuestions(generator(day),collected).map(v=>v.id));
assert.equal(new Set(collected).size,48);
assert.equal(roundScore(0),100);assert.equal(roundScore(.5,1,true),43);
assert.deepEqual(inkProfile({best:601,learned:[0,0,49,-2,5,7.2],lines:[[2,4,999,12]]}),{date:'',day:0,best:0,correct:0,learned:[0,5],lines:[]});
const draw=newPaper();
for(const part of [[0,1,0,2],[2],[1,1,1],[3],[4],[0,10,3,0,601],[0,0,-1,2,4],[0,'0',1,2,4]])assert(!applyInk(draw,part));
for(let n=0;n<maxLines;n++)assert(applyInk(draw,[0,n%11,n%4,499,388]));
assert(!applyInk(draw,[0,0,0,0,0]));assert(applyInk(draw,[2]));
const extra=Array((maxPts-maxLines+1)*2).fill(19);assert(applyInk(draw,[1,...extra]));assert(!applyInk(draw,[1,5,6]));
assert.deepEqual(restorePaper(draw.lines),draw);assert(applyInk(draw,[3]));assert.deepEqual(draw,newPaper());

function test(size){
 const users=Array.from({length:6},(_,id)=>({id,ws:id,ink:true}));
 let time=0,task=null;const events=users.map(()=>[]);
 const room={table:{busy:false,cancelRematch(){}},relay:{},dorm:{},club:{},members:users};
 const send=(id,m)=>events[id].push(structuredClone(m));
 const game=inkRoom(room,send,{now:()=>time,random:generator(size),schedule:(call,n)=>task={call,n},unschedule:()=>task=null});
 const step=()=>{let {n,call}=task;time+=n;call()};
 const last=id=>events[id].at(-1);
 const op=(id,op,x={})=>game.receive(users[id],{id:last(id)?.id,round:last(id)?.round,op,...x});
 room.club.busy=true;op(0,'create');assert.equal(last(0).why,'busy');room.club.busy=false;
 op(0,'create');assert(game.busy);
 for(let j=1;j<size;j++)op(j,'join');
 op(1,'start');assert.equal(last(0).state,'wait');op(0,'start');
 for(let i=0;i<size;i++){
   const other=(i+1)%size;
   assert.equal(last(i).state,'choose');assert.equal(last(i).pair.length,2);assert(!last(other).pair);
   const wanted=last(i).pair[i%2];
   op(other,'choose',{n:0});assert.equal(last(i).state,'choose');
   if(!i)step();else op(i,'choose',{n:i%2});
   assert.equal(last(i).answer,wanted);assert(!last(other).answer);assert(!last(other).pair);
   const answer=last(other).choices.indexOf(wanted);assert(answer>=0);
   const parts=[[0,9,0,34,12],[1,25,66,30,75],[2],[0,3,2,0,0]];
   op(other,'paint',{rev:0,parts});assert.equal(last(i).op,'room');
   op(i,'paint',{rev:0,parts});assert.equal(last(other).op,'paint');
   if(size<6){assert(!last(size).choices);assert(!last(size).pair);assert(!last(size).answer);assert.equal(last(size).op,'room')}
   const m=events[other].length;
   op(i,'paint',{rev:0,parts});op(i,'paint',{rev:1,parts,round:0});assert.equal(events[other].length,m);
   op(other,'guess',{n:(answer+1)%6});op(other,'guess',{n:(answer+1)%6});
   assert.equal(last(other).guesses.length,1);assert(!last(i).guesses.length);
   time+=30000;
   for(let j=0;j<size;j++)if(j!==i)op(j,'guess',{n:answer});
   assert.equal(last(other).won[other],57);assert.equal(last(other).won[i],100);
   assert.equal(last(other).state,'show');assert.equal(last(other).answer,wanted);step();
 }
 assert.equal(last(0).state,'end');
 assert(last(0).scores.every(n=>n===100+57+75*(size-2)));
 op(0,'again');assert.equal(last(0).state,'wait');assert.equal(last(0).id,2);
 op(0,'start');if(size>2){
   game.leave(users[0]);assert.equal(last(1).host,1);assert.equal(last(1).round,2);
   step();step();assert.equal(last(1).state,'show');
 }
 for(const u of users)game.leave(u);
 assert(!game.busy);assert(!task);game.dispose();
}
for(let n=2;n<=6;n++)test(n);
console.log('PASS 48 illustrations, 1200 decks, drawing bounds, LAN 2–6, private answers, scored sweeps, timeouts, replay & host changes');
