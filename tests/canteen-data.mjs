import assert from 'node:assert/strict';
import {newShift,stepShift,cook,status,ticket,period,action} from '../src/canteen/shift.js';
import {restoreKitchen,recipes,recordShift,clockSeconds} from '../src/canteen/menu-data.js';
import {newMatch,applyFrame,advanceMatch,clearMatch,inputOf} from '../src/clubs/match.js';
function step(g,n){for(let i=0;i<n;i++)stepShift(g)}
function until(g,fn){
 for(let j=0;j<11000&&!fn();j++)stepShift(g);
 assert(fn(),'stalled '+g.tick);
}
function prepare(g,i=0){
 const p=g.pans[i];
 for(const k of recipes[p.recipe].food)if(!p.food.includes(k))assert(cook(g,0,k,i,p.ticket));
 return p;
}
const stats=restoreKitchen({tool:4,shifts:-4,dishes:{constructor:1,abc:'3',12:1}});
assert.deepEqual(stats,restoreKitchen());
{
 const g=newShift({tool:0,seed:17});
 assert(!cook(g,0,3,0,1));assert(!cook(g,1,1,0,1));
 step(g,300);assert.equal(g.tick,0);
 assert(cook(g,0,0,0,1));assert(!cook(g,0,0,0,1));assert(!cook(g,0,4,0,1));assert.equal(g.wrong,1);
 const p=prepare(g);
 assert.equal(status(g,p),'sizzle');assert(!cook(g,0,6,0,1));
 until(g,()=>status(g,p)==='flip');assert(cook(g,0,action.toss,0,1));assert(!cook(g,0,6,0,1));
 until(g,()=>status(g,p)==='gold');assert(cook(g,0,6,0,1));assert.equal(g.perfect,1);
 assert.equal(p.phase,'plate');assert.equal(g.served,1);assert(!cook(g,0,6,0,1));assert.equal(g.flip,1);
 step(g,63);assert.equal(g.orders.length,1);
 prepare(g,1);until(g,()=>g.burnt>0);assert.equal(g.chain,0);assert(!ticket(g,2));
 until(g,()=>g.missed>0);assert(g.next>=0);
 until(g,()=>g.over);assert(!cook(g,0,0,0,1));
 assert(recordShift(stats,g));assert.equal(stats.served,1);assert.equal(stats.perfect,1);
 assert.deepEqual(stats,restoreKitchen(JSON.parse(JSON.stringify(stats))));
}
{
 const g=newShift({study:true});const p=prepare(g);
 step(g,11111);assert(!g.over&&!g.missed&&!g.burnt&&g.orders.length===3);
 assert(cook(g,0,6,0,1));assert.equal(g.score>0,true);
 assert(!recordShift(stats,g));assert.equal(g.served,1);
 assert(!g.orders.some(o=>recipes[o.recipe].fish));assert(p.score>0);
}
{
 const g=newShift({team:true});const p=g.pans[0];
 assert(cook(g,1,1,0,1));assert(!cook(g,0,1,0,1));assert(cook(g,0,0,0,1));assert.equal(p.food.length,2);
 until(g,()=>status(g,p)==='gold');assert(cook(g,1,6,0,1));assert(!cook(g,0,6,0,1));
 assert.equal(g.hands[1],1);assert.equal(g.hands[0],0);
 until(g,()=>g.orders.length===3&&!g.pans[0].lock&&!g.pans[1].lock);
 const target=g.orders.find(o=>!g.pans.some(p=>p.ticket===o.id));
 assert(cook(g,0,8,1,target.id));assert.equal(g.pans[1].ticket,target.id);
 assert(!cook(g,1,3,1,2));
}
const sets=Array.from({length:6},()=>({low:1e6,high:0,mean:0,total:0}));
const known=new Set();
function drive(g,i,slow){
 const p=g.pans[i],s=status(g,p);
 if(g.energy===4&&g.rush===0&&g.orders.length>=2)return [7,0];
 if(p.phase==='prep'){
   const next=recipes[p.recipe].food.find(n=>!p.food.includes(n));return [next,p.ticket*2+i];
 }
 if(s==='flip'||s==='gold'||slow&&p.elapsed>=period(g,p).perfectEnd&&s==='serve')return [6,p.ticket*2+i];
}
for(let seed=0;seed<216;seed++){
 const team=!!(seed%2),tool=seed%3,feast=seed%4>1,slow=seed%7===0;
 const g=newShift({tool,team,feast,seed});
 const actionTime=slow?33:16;
 for(let k=0;!g.over&&k<=clockSeconds*60+10;k++){
   if(k%actionTime===0){
     for(let j=0;j<2;j++){
       const i=(j+floor(k/actionTime))%2;
       const pair=drive(g,i,slow);
       if(pair){
         const [code,x]=pair;cook(g,team?i:0,code,x&1,x>>1);
         if(!team)break;
       }
     }
   }
   stepShift(g);
   assert(g.energy>=0&&g.energy<=4&&g.orders.length<=3);
   assert(g.pans[0].ticket===0||g.pans[0].ticket!==g.pans[1].ticket);
   if(k%24===0)for(const o of g.orders){
     known.add(o.recipe);assert(o.patience>0&&o.patience<=o.limit);
     if(!feast&&!team)assert(!recipes[o.recipe].fish);
   }
 }
 assert(g.over&&g.tick===6300&&g.served>=13);
 const info=sets[tool+(team?3:0)];info.low=Math.min(info.low,g.score);info.high=Math.max(info.high,g.score);
 info.mean+=g.score;info.total++;
 if(!team)recordShift(stats,g);
 else assert(!recordShift(stats,g));
}
assert.equal(stats.shifts,109);
assert.equal(known.size,recipes.length);
assert.deepEqual(stats,restoreKitchen(stats));
assert(!inputOf('canteen',{keys:7,x:17492}));
for(const tool of [0,1,2]){
 const a=newMatch('canteen',{tool},14562),b=structuredClone(a),q=[[],[]];let bytes=0;
 for(let i=0;i<2400&&!a.over;i++){
   if(!a.countdown&&i%5===0){
    for(const j of [0,1]){
      const e=drive(a.kitchen,j,false);if(e)q[j].push(e);
    }
   }
   if(i===160){clearMatch(a);clearMatch(b)}
   const frame=advanceMatch(a,q,i%2?3:5);
   const copy=JSON.stringify(frame);bytes+=copy.length;
   assert(applyFrame(b,JSON.parse(copy)));
 }
 assert(a.over&&a.kitchen.hands.every(n=>n>=11));assert.deepEqual(a,b);assert(bytes<100000);
}
console.log('PASS 216 kitchen rushes, 12 dishes, green/gold timing, study, mixed tickets, replays and team relay',sets.map(o=>[o.low,Math.round(o.mean/o.total),o.high]));
function floor(n){return Math.floor(n)}
