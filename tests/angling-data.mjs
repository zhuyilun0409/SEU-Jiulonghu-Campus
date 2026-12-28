import assert from 'node:assert/strict';
import {stepCast,newCast,targetPower,targetIndex,setBearing,retackle,duration,control} from '../src/angling/model.js';
import {enterCatch,finishContest,restoreAngling,banks,timeSlot,species,byId,rank,weight,nearBank} from '../src/angling/guide.js';
const {left,right,action}=control;
const shoot=(g,i=0)=>{
 const zone=g.shoals[i];
 setBearing(g,zone.a);stepCast(g,action);
 assert.equal(g.phase,'load');
 while(g.power<targetPower(zone)-.011)stepCast(g,action);
 stepCast(g,0);assert.equal(g.phase,'cast');assert(g.bull);assert.equal(g.hit,i);
};
const until=(g,p,mask=0)=>{
 for(let i=0;i<3300;i++){
  if(g.phase===p)return;
  stepCast(g,mask);
 }
 assert.fail('Never entered '+p+' at '+g.phase);
};
for(const v of [null,'',{},[{x:0}],{catches:{brocade:{length:47,n:-1}},total:12,bait:1.7}]){
 const j=restoreAngling(v);assert.equal(j.total,0);assert.equal(j.bait,0);
}
for(const [i,b]of banks.entries()){
 const [,x,z]=b.pin;assert.equal(nearBank({x,y:0,z}),i);
 assert.equal(nearBank({x,y:8,z}),-1);
}
assert.deepEqual([6,13,17.4,20,3].map(timeSlot),[0,1,2,3,3]);
{
 const g=newCast({seed:123});
 assert(retackle(g,2));setBearing(g,10);assert(g.aim<.53);
 assert.equal(targetIndex(g,.5,6.5),-1);
 stepCast(g,action);stepCast(g,control.reset);assert.equal(g.phase,'ready');
 shoot(g,0);assert(!retackle(g,0));until(g,'wait');stepCast(g,action);assert.equal(g.phase,'lost');
 until(g,'ready');shoot(g);until(g,'lost');assert(g.escape.includes('错过'));
 until(g,'ready');shoot(g,1);until(g,'bite');until(g,'lost',action);assert(g.escape.includes('紧'));
 until(g,'ready');shoot(g);until(g,'bite');stepCast(g,action);until(g,'lost');assert(g.escape.includes('松'));assert.equal(g.miss,4);
}
const journal=restoreAngling(),history=[];
const driver=(g,p)=>{
 switch(g.phase){
 case 'ready':
   setBearing(g,g.shoals[p.zone].a);return g.button?0:action;
 case 'load': return g.power>=targetPower(g.shoals[p.zone])-.012?0:action;
 case 'bite':return g.age>.22?action:0;
 case 'fight':{
  const dir=p.steer?g.direct>0?left:right:0;
  const hold=g.tension<.31||g.button&&g.tension<.72;
  return dir+(hold?action:0);
 }
 case 'catch':return g.age>.27?action:0;
 default:return 0;
 }
};
let fights=0,totalSteps=0;
for(const f of species){
 for(let seed=0;seed<24;seed++){
  const g=newCast({...f,focus:f.id,seed:seed*5137,assist:seed%3===0});
  assert.equal(byId[f.id].bank,f.bank);
  const stick={zone:f.power===3?1:0,steer:seed%4!==1};
  for(let j=0;j<2500&&g.phase!=='catch';j++){
   stepCast(g,driver(g,stick));totalSteps++;
   assert(g.tension>=0&&g.tension<=1&&Number.isFinite(g.x+g.d));
   assert(!g.miss,'unexpected escape '+f.id+' '+g.escape);
  }
  assert.equal(g.phase,'catch');assert.equal(g.lastCatch.id,f.id);
  assert.equal(g.lastCatch.mass,weight(f,g.lastCatch.length));
  assert.equal(g.lastCatch.grade,rank(f,g.lastCatch.length));
  assert.equal(g.lastCatch.bonus,Math.min(4,g.lastCatch.blocks)*12);
  if(g.assist||!stick.steer)assert.equal(g.lastCatch.blocks,0);
  else assert(g.lastCatch.blocks>0||g.fish.power===1);
  const saved=enterCatch(journal,g.lastCatch);assert.equal(saved.first,seed===0);
  history.push([f.id,Math.round(g.elapsed*100)/100,g.lastCatch.length]);fights++;
 }
}
assert.equal(Object.keys(journal.catches).length,species.length);
assert.equal(journal.total,fights);
assert.deepEqual(restoreAngling(JSON.parse(JSON.stringify(journal))),journal);
let min=Infinity,max=0;
for(let seed=0;seed<140;seed++){
 const a=newCast({race:true,bank:seed%4,slot:seed%4,bait:seed%3,seed}),b=structuredClone(a);
 assert.equal(a.race,true);assert(!retackle(a,1));
 for(let i=0;i<(duration+5)*60&&!a.over;i++){
   const plan={zone:seed%2,steer:!!(seed%3)};
   const mask=driver(a,plan);
   if(a.phase==='ready')setBearing(b,a.aim);
   stepCast(a,mask);stepCast(b,mask);totalSteps+=2;
 }
 // Distant, heavier fish take up to 23s without lateral steering.
 assert(a.over&&a.score&&a.elapsed>=duration&&a.count>=(seed%3===0&&seed%2?4:5));
 assert.equal(a.phase,'done');assert.deepEqual(a,b);
 min=Math.min(min,a.count);max=Math.max(max,a.count);
 finishContest(journal,a);
}
assert.equal(journal.tournaments,140);
console.log('PASS 12 species and habitats, attractive casts, weak bites, tension, burst escapes, medals, 140 repeatable tournaments',
 {fights,totalSteps,min,max,seconds:[Math.min(...history.map(v=>v[1])),Math.max(...history.map(v=>v[1]))]});
