import assert from 'node:assert/strict';
import {match,tick,reset,input,practiceGun,standings} from '../src/skybooks/arena/match.js';
import {defaults,ladder,lifeCounts,key,legal,clean,wall,floor,validKeys,library,movePages} from '../src/skybooks/arena/rules.js';
import {equip,nextBox,projectiles,trigger} from '../src/skybooks/arena/arsenal.js';
import {newMatch,inputOf,advanceMatch,applyFrame,clearMatch,predictMatch,optionsFor} from '../src/clubs/match.js';
import {lessons,challenge,grade,progress} from '../src/skybooks/arena/challenge.js';
import {think} from '../src/skybooks/arena/opponent.js';
import {keep,scorecard} from '../src/skybooks/arena/record.js';
import {arenaSample} from '../src/skybooks/arena/audio.js';
import {clubRoom} from '../server/club.mjs';
import {validClub} from '../src/clubs/link.js';
const options=defaults();
const make=(o={},people=2)=>match({...options,...o},825,people);
const step=(g,n=1)=>{for(let i=0;i<n;i++)tick(g)};
const tap=(g,n,i=0)=>{input(g,i,n);input(g,i,0);step(g)};
for(const args of [null,{},1,{stage:-1},{brawl:null},{mode:3},{lives:6},{lives:'5'},{rule:5},{level:2.5},{level:NaN}]){
 const v=typeof args==='object'&&args&&Object.keys(args).length?{...options,...args}:args;
 assert(!legal(v));assert.equal(clean(v),null);assert(!newMatch('ascent',v,123));
}
assert.deepEqual(optionsFor('ascent',{...options,bonus:23,score:50}),options);
assert.throws(()=>match(options,7,3));
assert.throws(()=>match({...options,mode:1},7,4,true));
assert(!newMatch('ascent',{...options,humans:3},3));
for(const humans of [0,1,2.1,5,'4',null,{},NaN])assert(!newMatch('ascent',{...options,mode:1,humans},3));
for(const humans of [3,4])for(const mode of [1,2]){
 const opts={...options,mode,humans};
 const wait={kind:'ascent',id:1,round:0,state:'wait',options:opts,players:['host','peer'],ready:Array(humans).fill(false)};
 assert(validClub(wait));assert(!validClub({...wait,players:[]}));
 assert(!validClub({...wait,ready:[false,false]}));assert(!validClub({...wait,state:'play',seed:0}));
 const a=newMatch('ascent',opts,77),b=structuredClone(a);
 assert.equal(a.ascent.seats.filter(p=>p.bot).length,4-humans);
 assert(!applyFrame(b,{start:0,ticks:1,events:[[0,humans,4]]}));
 for(let i=0;i<420&&!a.over;i++){
   const queues=Array.from({length:humans},(_,j)=>[
     [(i+j)%20===5?key.dash:key.fire|(i+j)%3],[key.jump],[0],[i%113===48?key.can:0]
   ]);
   const m=advanceMatch(a,queues,4);
   if(i===48)assert.equal(m.events.length,humans*4);
   assert(applyFrame(b,m));if(i===93){clearMatch(a);clearMatch(b)}
 }
 assert.deepEqual(a,b);
}
assert.equal(inputOf('ascent',{keys:32}),null);
assert.deepEqual(inputOf('ascent',{keys:64},newMatch('ascent',options,4321)),[64]);
for(const bad of [1.2,-1,3,127,128,'18',Infinity,null,undefined])assert(!validKeys(bad));
{
 const g=make(),p=g.seats[0];
 assert(!input(g,2,0));assert(!input(g,0,3));
 tap(g,key.jump);assert.equal(p.jumps,1);step(g,23);tap(g,key.jump);
 assert.equal(p.jumps,2);const vy=p.vy;tap(g,key.jump);assert(p.vy<vy);
 step(g,68);assert.equal(p.on,1);tap(g,key.drop);step(g,28);assert.equal(p.on,0);
 tap(g,key.dash);assert(p.dash>0);const cd=p.dashCd;step(g,13);tap(g,key.dash);assert(!p.dash&&p.dashCd<cd);
 reset(g);assert(!p.go&&!p.edge&&!p.buffer);
}
{
 const g=make({stage:2}),p=g.seats[0],a=g.pages[1];
 Object.assign(p,{on:1,x:a.x,y:a.y});g.t=291;step(g);
 assert(a.warn&&!a.away);step(g,95);assert(a.away&&!a.warn);assert.equal(p.on,-1);tap(g,key.jump);
 assert(p.vy>0);g.t=492;movePages(g);assert(!a.away);
}
{
 const g=make();const items=[];
 for(let i=0;i<9;i++){
   items.push(g.crates[0].item);g.crates.length=0;nextBox(g);
 }
 assert.deepEqual(items.filter(v=>v<7).sort(),[1,2,3,4,5,6]);
}
{
 const g=make(),[p,q]=g.seats;
 q.x=p.x+1369;equip(p,2);
 tap(g,key.fire);step(g,3);assert.equal(p.hits,1);assert(q.ink>14&&q.ink<29);assert(q.push>158);
 q.shield=200;q.stun=q.ink=q.safe=0;q.y=0;q.x=p.x+1369;
 p.cd=0;tap(g,key.fire);assert(!q.shield&&q.safe&&!q.ink);
}
{
 const g=make({mode:1}),p=g.seats[0];
 equip(p,3);p.x=-4350;
 for(const [i,q] of g.seats.entries())if(i)Object.assign(q,{bot:false,on:0,x:i*1760,y:0});
 tap(g,key.fire);assert(p.charge&&!g.shots.length);step(g,23);
 assert(g.seats.slice(1).every(q=>q.ink>0));assert.equal(p.ammo,3);
 p.cd=0;tap(g,key.fire);assert(p.charge);
 trigger(g,p,false,false);
 const q=g.seats[1];q.x=p.x+1140;q.y=0;q.face=-1;
 equip(q,0);trigger(g,q,true,false);projectiles(g);
 if(q.stun===0)assert(!p.charge);
}
{
 const g=make({mode:2}),[p,mate]=g.seats;
 for(const bot of g.seats)bot.bot=false;
 mate.x=p.x+1220;mate.y=0;mate.on=0;
 tap(g,key.fire);step(g,4);assert.equal(mate.ink,0);
 p.cans=2;tap(g,key.can);assert.equal(p.cans,1);assert.equal(g.cans.length,1);
 tap(g,key.can);assert.equal(g.cans.length,1);step(g,11);tap(g,key.can);
 assert.equal(g.cans.length,0);assert.equal(p.tossed,1);
 assert(g.fx.some(e=>e.type==='pop'));assert(p.ink>0);assert.equal(mate.ink,0);
}
{
 const g=make({mode:2,rule:1}),[p,mate,q]=g.seats;
 for(let i=1;i<=ladder.length;i++){
   const by=i%2?mate:p;
   Object.assign(q,{bot:false,wait:0,source:by.id,hitAt:g.t,y:floor-140,vy:0,on:-1});
   tick(g);
   assert.equal(p.item,ladder[Math.min(i,5)]);assert.equal(p.item,mate.item);
   assert.equal(standings(g)[0].kos,i);
 }
 assert.equal(g.winner,0);step(g,77);assert(g.over);
}
{
 const g=make();
 for(const p of g.seats)Object.assign(p,{x:wall+1220,lives:1});
 tick(g);assert.equal(g.winner,-1);assert.equal(g.why,'out');
 assert(!input(g,0,key.fire));step(g,77);assert(g.over&&!g.live);
}
{
 const g=match(options,321,1,true),p=g.seats[0],q=g.seats[1];
 for(let i=0;i<library.length;i++){
   assert(practiceGun(g,i));assert.equal(p.item,i);
   assert.equal(p.ammo,-1);
 }
 assert(!practiceGun(g,7));q.y=2*floor;q.on=-1;step(g,48);assert(!q.wait&&!q.out&&q.losses===1);
 assert(!practiceGun(make(),2));
}
// A real 15 Hz room and its predicted presentation copy never diverge on
// returning to an authoritative frame. Include missed render frames & pauses.
for(const mode of [0,1,2])for(const stage of [0,1,2]){
 const opts={...options,mode,stage,rule:stage};
 const a=newMatch('ascent',opts,131232),b=structuredClone(a);
 for(let t=0;t<540&&!a.over;t++){
   const q=[[[(t%23===4?64:0)|16|(t%6===0?2:0)]],[[t%19===0?32:t%8===0?4:17]]];
   const frame=advanceMatch(a,q,t%31===0?27:4);
   assert(applyFrame(b,frame));
   if(t%60===0){
     const v=structuredClone(b);predictMatch(v,4);assert.deepEqual(a,b);
   }
   if(t===160){clearMatch(a);clearMatch(b)}
 }
 assert.deepEqual(a,b);
}
{
 const host={id:'a',ws:[],club:true,ascent:true,bookfight:true};
 const old={id:'b',ws:[],club:true,ascent:true};
 const mate={id:'c',ws:[],club:true,ascent:true,bookfight:true};
 const room={members:[host,old,mate],table:{cancelRematch(){}},relay:{},dorm:{}};
 const table=clubRoom(room,(ws,m)=>ws.push(m));
 table.receive(old,{kind:'ascent',op:'create',options});assert(!table.busy);old.ws.length=0;
 table.receive(host,{kind:'ascent',op:'create',options});
 assert(!old.ws.length);assert.equal(mate.ws[0].options.brawl,1);
 table.receive(old,{kind:'ascent',id:1,op:'join'});assert.equal(old.ws.at(-1).op,'error');
 table.receive(mate,{kind:'ascent',id:1,op:'join'});assert.equal(mate.ws.at(-1).state,'load');
 table.dispose();
}
{
 const a=scorecard(),v=scorecard({marks:['3',-1,NaN,9,Infinity]});
 assert.deepEqual(v.marks,[0,0,0,3,0,0]);
 assert.throws(()=>match(options,13,2,false,0));
 assert.throws(()=>match(options,13,1,true,3));
 for(const [i,lesson] of lessons.entries()){
   assert.equal(progress(a.marks),i);
   const g=match(options,101,1,false,i);
   assert.equal(g.mode,challenge(i).mode);assert(g.seats.every(p=>p.item===(lesson.gun??1)));
   assert(g.crates.every(b=>b.item>=7));
   assert.equal(grade(g),null);assert.equal(keep(a,g),undefined);
   const p=g.seats[0];
   if(lesson.fizz){
     assert.equal(p.cans,2);tap(g,key.can);assert.equal(p.fizz,120);
   }
   if(lesson.wings)assert(p.wings>g.time);
   if(lesson.skates)assert(p.skates>g.time);
   assert.equal(newMatch('ascent',{...options,lesson:i},4).ascent.lesson,-1);
   Object.assign(p,{kos:6,picked:3,spree:3,tossed:4});
   Object.assign(g,{over:true,winner:0,t:420});
   assert.equal(grade(g).stars,3);
   assert.equal(keep(a,g).marks.stars,3);keep(a,g);
 }
 assert.equal(a.played,6);assert.equal(a.won,6);assert(a.marks.every(n=>n===3));
 assert.deepEqual(scorecard(a),a);
}
// Solve each gold challenge with input buttons, then play those inputs back
// on a clean instance. This catches impossible medals and unseeded state.
{
 const seeds=[7191646,4155945,10491321,17882593,1516205,11679204];
 assert.equal(seeds.length,lessons.length);
 const file=scorecard();
 for(const [i,seed] of seeds.entries()){
   const run=match(null,seed,1,false,i),p=run.seats[0],tape=[];
   while(!run.over&&run.t<=run.time+1600){
     if(!run.finish&&!p.wait&&!p.out){
       const k=think({...run,level:2},p);
       if(k!==p.go){tape.push([run.t,k]);assert(input(run,0,k))}
     }
     tick(run);
   }
   const check=match(null,seed,1,false,i);
   let next=0;
   while(check.t<run.t&&!check.over){
     if(tape[next]?.[0]===check.t)assert(input(check,0,tape[next++][1]));
     tick(check);
   }
   assert.equal(check.t,run.t);
   assert.equal(keep(file,check)?.marks?.stars,3,lessons[i].title);
 }
 assert.equal(file.marks.reduce((n,v)=>n+v,0),18);
}
{
 // In the one-hit drill both beams complete from a simultaneous start.
 // A delayed charge gets interrupted on impact and recovers on respawn.
 const together=match(null,268628,1,false,4),late=match(null,268628,1,false,4);
 input(together,0,key.fire);step(together,17);
 assert(together.seats.every(s=>s.shots===1));
 step(late,12);input(late,0,key.fire);step(late,7);
 assert(late.seats[0].charge>0);step(late);
 assert(!late.seats[0].charge&&late.seats[0].stun&&!late.seats[0].shots);
 step(late,106);
 assert(late.seats[0].shots>0&&late.seats[0].losses===1);
}
for(const key of ['g0','g1','g2','g3','g4','g5','g6','dash','pop','ko','pick','block','burst','throw','hit','skip','double']){
 const small=arenaSample('ba-'+key,48000);
 assert(small.length>999&&small.every(n=>Number.isFinite(n)&&Math.abs(n)<=1));
 assert(small.some(n=>Math.abs(n)>.04)&&small.at(-1)===0);
}
let frames=0,kos=0;
for(let i=0;i<54;i++){
 const mode=i%3,stage=Math.floor(i/3)%3,rule=Math.floor(i/9)%3,level=(i+Math.floor(i/27))%3;
 const a=match({...options,mode,stage,rule,level,lives:lifeCounts[(i+stage)%3]},i*902224,0);
 while(!a.over){
   tick(a);frames++;
   assert(a.t<a.time+1600&&a.shots.length<90&&a.crates.length<=3&&a.fx.length<=64);
   if(!(a.t%131))for(const p of a.seats)assert(p.lives>=0&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&validKeys(p.go));
 }
 for(const p of a.seats)kos+=p.kos;
}
assert(kos>200);
console.log('文具枪战 · 基础规则、武器、平台、组队、房间、六关三星与 54 局人机通过',{frames,kos});
