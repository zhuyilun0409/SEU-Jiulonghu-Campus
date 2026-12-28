import assert from 'node:assert/strict';
import {fairRoom} from '../server/fair.mjs';
import {roster} from '../src/fair/cards.js';
import {choose} from '../src/fair/bot.js';
let now=0,queue=null,seq=0,cancel=0;
const packets=new Map(),peer=(id,fair=true)=>({name:'同学'+id,id,ws:id,fair});
const people=[peer('a'),peer('b'),peer('c'),peer('old',false)];
const [a,b,c]=people;
const room={table:{cancelRematch(){cancel++}},club:{},dorm:{},relay:{},ink:{},members:new Set(people)};
const clock={now:()=>now,schedule:(fn,ms)=>queue={fn,ms},unschedule:q=>{if(q===queue)queue=null},seed:()=>1324+seq++};
const desk=room.fair=fairRoom(room,(id,m)=>{
 assert.notEqual(id,'old');
 const list=packets.get(id)||[];
 list.push(structuredClone(m));packets.set(id,list);
 assert(Buffer.byteLength(JSON.stringify(m))<48000);
},clock);
const latest=p=>packets.get(p.id)?.at(-1);
const read=p=>packets.get(p.id)?.findLast(m=>m.op==='room');
const fire=(p,op,rest={})=>{
 const t=read(p);
 const m={op,id:t?.id,round:t?.round,rev:t?.g?.rev,...rest};
 assert(Buffer.byteLength(JSON.stringify(m))<2048);desk.receive(p,m);
};
const command=(p,m,over={})=>fire(p,'act',{m,...over});
const advance=()=>{
 assert(queue);const old=queue;now+=old.ms;old.fn();assert.notEqual(queue,old);
};
for(const type of ['table','club','dorm','relay','ink']){
 room[type].busy=true;
 fire(a,'create',roster(0));assert.equal(latest(a).why,'busy');assert(!desk.busy);
 room[type].busy=false;
}
fire(a,'create',{club:3,deck:Array(30).fill(36)});assert.equal(latest(a).why,'deck');
fire(a,'create',roster(2));assert.equal(cancel,1);assert(desk.busy);
assert.equal(read(b).state,'wait');assert.equal(read(c).seat,-1);
assert.equal(queue.ms,150000);advance();assert(!desk.busy);assert.equal(latest(a).why,'timeout');
fire(a,'create',roster(0));fire(b,'join',{id:1,...roster(1)});assert.equal(latest(b).why,'expired');
fire(b,'join',roster(1));assert.equal(queue.ms,45000);
fire(c,'join',roster(3));assert.equal(latest(c).why,'full');assert(!read(c).g);
assert.deepEqual(read(a).g.p.map(p=>p.club),[0,1]);
for(const [seat,person] of [a,b].entries()){
 const g=read(person).g;
 assert(g.p[seat].hand.every(n=>n>=0));assert(g.p[1-seat].hand.every(n=>n===-1));
 assert(g.p.every(p=>!('rng' in p)&&p.deck.every(n=>n===-1)));
}
command(a,{type:'swap',mask:1});command(b,{type:'swap',mask:0},{rev:0});
assert.equal(read(a).state,'live');assert.equal(queue.ms,90000);
const one=read(a).g.turn?b:a,two=one===b?a:b;
command(two,{type:'end'});assert.equal(read(a).g.rev,2);
command(one,{type:'end'},{rev:0});assert.equal(read(a).g.rev,2);
for(const bad of [null,{type:'overwrite'},{type:'skill',to:5},{type:'move',from:'0',to:7},{type:'play',i:9,to:2}]){
 command(one,bad);assert.equal(read(a).g.rev,2);
}
command(c,{type:'end'});fire(c,'concede');assert.equal(read(a).state,'live');
command(one,{type:'end',unknown:'untrusted'});assert.equal(read(a).g.rev,3);
assert(!JSON.stringify(read(one)).includes('untrusted'));assert(!read(c).g);
advance();advance();advance();
assert.equal(read(a).g.phase,'done');assert.equal(read(a).g.winner,one===a?0:1);
fire(one,'again');assert.equal(read(a).g.phase,'done');fire(two,'again');assert.equal(read(a).state,'swap');
const turn=read(a).g.turn;
assert.equal(turn,one===a?1:0);
fire(one,'concede',{round:1});assert.equal(read(a).state,'swap');
advance();assert.equal(read(b).state,'live');
while(read(a).g.phase==='live'){
 const g=read(a).g,s=g.turn,p=s?b:a;
 const m=choose(read(p).g,s,1);
 const y=read(a).g.rev;
 command(p,m);assert.equal(read(a).g.rev,y+1);assert(y<600);
 assert(!('g' in read(c)));assert.deepEqual(read(a).g.board,read(b).g.board);
 assert(read(a).g.p[1].hand.every(n=>n===-1)&&read(b).g.p[0].hand.every(n=>n===-1));
}
fire(a,'leave');assert(!desk.busy);assert(!queue);
assert.equal(latest(a).why,'left');assert.equal(latest(b).why,'away');
fire(a,'create',roster(3));fire(b,'join',roster(2));fire(a,'concede');assert.equal(read(a).g.winner,1);
desk.leave(b);assert(!desk.busy);assert(!queue);
desk.receive(people[3],{op:'create',...roster(1)});assert(!desk.busy);
fire(c,'create',roster(1));desk.dispose();assert(!desk.busy);assert(!queue);
console.log('PASS fair room seat privacy, legacy guests, mutual exclusion, deadlines, rematch, stale actions and disconnects');
