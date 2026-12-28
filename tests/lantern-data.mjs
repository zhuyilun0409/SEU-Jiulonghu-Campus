import assert from 'node:assert/strict';
import {vigil,advance,steer,packet,resetHeld} from '../src/lantern/model.js';
import {act,harvest} from '../src/lantern/combat.js';
import {wound,strike,sq} from '../src/lantern/rules.js';
import {ledger,record} from '../src/lantern/ledger.js';
import {inputOf,newMatch,advanceMatch,clearMatch,applyFrame,predictMatch} from '../src/clubs/match.js';
import {driver} from './lantern-driver.mjs';
const name='lantern';
for(const invalid of [-1,33,53,290,-0.1,257,257+2**32,true,'1',NaN,Infinity,null,undefined])assert(!packet(invalid));
for(const invalid of [-1,12,13.2,'2',[],null])assert(!packet(256,invalid));
assert(!packet(0,1));assert(!packet(256));
assert.deepEqual(inputOf(name,{keys:160}),[160]);assert.deepEqual(inputOf(name,{keys:256,x:9}),[256,9]);
assert.equal(newMatch(name,{mode:3,major:1},20),null);
assert.equal(newMatch(name,{mode:1,major:1,friend:3},20),null);
const book=ledger({played:-7,won:[NaN,null,1000000000],day:1e9,mode:9,major:-1});
assert.deepEqual(book,ledger(null));
let rounds=0,won=0,total=0,groups=new Set(),peak=0;
for(const mode of [0,1,2,3])for(const major of [0,1,2]){
 for(let i=0;i<12;i++){
   const a=vigil(mode,15248540+i,[major]),ai=driver(1,[i,i^1,9,3]);rounds++;
   while(!a.over){
     const p=a.seats[0],prior=a.wave;
     if(a.phase==='study'){
       const opts=p.offers;
       assert.equal(new Set(opts).size,3);
       for(const id of opts)assert(!p.c[id]);
       steer(a,0,256,3*(a.wave%4));assert.equal(p.picked,-1);
     }
     const v=ai(a);if(v)steer(a,0,...v);
     advance(a);
     assert(a.wave===prior||a.wave===prior+1);
     assert(p.hp>=0&&p.hp<=p.max&&sq(p.x,p.z)<=10501**2&&p.charge>=0&&p.charge<=100);
     assert(a.t<14000&&a.foes.length<=35&&a.lights.length<=56&&a.fx.length<=64);
     peak=Math.max(peak,a.foes.length);
     if(++total>3e6)throw Error('hung');
   }
   const p=a.seats[0];
   p.c.forEach((q,i)=>{if(q)groups.add(i)});
   if(a.reason==='clear'){
     assert.equal(a.phase,'boss');assert.equal(a.foes[0].hp,0);won++;
   }else assert.notEqual(mode,0);
   assert(record(book,a));assert.equal(record(book,a),null);assert.equal(book.played,rounds);
 }
}
assert.equal(groups.size,12);assert.equal(won,book.wins);assert.deepEqual(ledger(book),book);
console.log('solo',rounds,'victories',won,'steps',total,'peak paper enemies',peak);
// No animation or network packet is permitted to change a solo record.
const fresh=ledger(book),b=vigil(1,88,[2,0]);b.over=true;
assert.equal(record(book,b),null);assert.deepEqual(book,fresh);
for(const mode of [0,1,2])for(let i=0;i<4;i++){
 const a=newMatch(name,{mode,major:0,friend:1},40+i),b=structuredClone(a),team=[driver(),driver()];
 const queues=[[],[]];
 let batches=0;
 while(!a.over){
   if(!a.countdown)for(const side of [0,1]){
     const k=team[side](a.vigil,side);if(k)queues[side].push(k);
   }
   const frame=advanceMatch(a,queues,3);
   assert(applyFrame(b,frame));
   if(++batches%127===5){
     const test=structuredClone(b);predictMatch(test,4);
     assert.deepEqual(a,b);
     clearMatch(a);clearMatch(b);assert(a.vigil.seats.every(p=>!p.held&&!p.action));
   }
   assert(batches<6000);
 }
 assert.deepEqual(a,b);
 if(!mode)assert.equal(a.vigil.reason,'clear');
}
const g=vigil(0,74,[1,2]);
const [p,q]=g.seats;
p.shield=0;
wound(g,p,q,400);assert.equal(p.hp,0);
q.x=p.x;q.z=p.z;
for(let i=0;i<59;i++)harvest(g);
assert.equal(p.hp,0);harvest(g);assert(p.hp>0&&q.saves===1);
p.c[6]=p.c[7]=1;p.shield=0;
wound(g,p,q,400);assert(p.reborn&&p.hp&&p.x===0);
p.shield=0;wound(g,p,q,400);assert.equal(p.hp,0);
q.shield=0;wound(g,q,p,400);advance(g);assert.equal(g.reason,'down');
const stall=vigil(0,55);
for(let i=0;i<4200;i++)advance(stall);
assert.equal(stall.reason,'time');assert.equal(stall.wave,0);
const tea=vigil(0,55,[1,2]);tea.light=tea.target;advance(tea);
assert.equal(tea.phase,'study');
steer(tea,1,256,2);steer(tea,1,256,1);
const card=tea.seats[1].offers[2];
for(let i=0;i<1200;i++)advance(tea);
assert(tea.seats[1].c[card]);assert.equal(tea.age,0);assert.equal(tea.phase,'wave');
console.log('PASS fixed-step replays, room predictions, offers, timeout, player revival, double major, no idle farming');
