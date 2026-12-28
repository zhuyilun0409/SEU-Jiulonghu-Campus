import assert from 'node:assert/strict';
import {advance,begin,canThrow,cancel,initializeStats,launch,limits,newRelay,pointOf,receiving,recordGame,release,setAim} from '../src/lawn/model.js';

const near=(a,b)=>assert(Math.abs(a-b)<.0001,a+' vs '+b);
for(const v of [0,.1,.4,.8,1]){
  const k=launch(14.6,v,2);k.start=1;k.target=-.8;k.arc=.1;
  const a=pointOf(k,0),b=pointOf(k,k.time);
  near(a.x,k.start);near(a.y,1.12);near(a.z,-limits.reach);
  assert(b.x>k.target);near(b.z,-k.dist-limits.reach);
}
function until(g,pred,input={},max=600){
  for(let n=0;n<max&&!pred();n++)advance(g,input,1/60);
  assert(pred(),g.phase);
}
function toss(g,bias=0,power=g.ideal){
  assert(begin(g));assert(!begin(g));
  until(g,()=>g.power>=power);
  setAim(g,g.targetX-g.bias+bias);
  assert(release(g));assert(!release(g));assert(!begin(g));
}
{
  const g=newRelay('practice');
  until(g,()=>g.elapsed>=4);
  assert(!g.started);assert.equal(g.playTime,0);
  begin(g);advance(g,{},.113);cancel(g);assert(!release(g));
  toss(g,3);until(g,()=>g.phase==='miss');assert.match(g.last.text,/偏右/);
  until(g,()=>canThrow(g));toss(g,0,.08);
  until(g,()=>g.phase==='miss');assert.match(g.last.text,/飞低/);
  until(g,()=>canThrow(g));toss(g,0,.94);
  until(g,()=>g.phase==='miss');assert.match(g.last.text,/飞高/);
  until(g,()=>canThrow(g));toss(g);until(g,()=>g.phase==='turn');
  until(g,()=>g.phase==='miss',{axis:-g.sign});assert.match(g.last.text,/没接住/);
  assert.equal(g.playTime,0);assert(!recordGame(g,initializeStats({})));
}
const results=[];
for(const hz of [15,24,30,45,60,90,120]){
  const g=newRelay();
  for(let k=0;k<180*hz&&g.phase!=='end';k++){
    if(canThrow(g)){
      begin(g);setAim(g,g.targetX-g.bias);if(g.power>=g.ideal)release(g);
    }
    advance(g,{move:g.receiveX},1/hz);
    assert(Math.abs(g.x)<=limits.lane);
    if(receiving(g))assert(!canThrow(g));
    assert([g.x,g.aim,g.runner,g.disc.x,g.disc.y,g.disc.z].every(Number.isFinite));
  }
  assert.equal(g.phase,'end');assert.equal(g.missed,0);assert.equal(g.thrown,g.caught);
  assert(g.elapsed<66);assert(g.caught>=10);assert.equal(g.playTime,60);
  const stats=initializeStats({passes:-1});
  assert(recordGame(g,stats));assert(!recordGame(g,stats));
  assert.equal(stats.chain,g.caught);assert.equal(stats.games,1);assert.equal(stats.score,g.score);
  results.push([hz,g.score,g.caught]);
}
assert.equal(new Set(results.filter(r=>r[0]>=24).map(r=>r[1])).size,1);
{
  const g=newRelay();
  begin(g);g.playTime=59.5;until(g,()=>g.power>=g.ideal);
  setAim(g,g.targetX-g.bias);release(g);
  until(g,()=>g.phase==='turn');assert.equal(g.playTime,60);
  until(g,()=>g.phase==='end',{move:g.receiveX});
  assert.equal(g.caught,1);
  const copy={...g};advance(g,{axis:1},.1);assert.deepEqual(g,copy);
}
console.log('PASS disc launch, wind, three misses, missed return, charge cancellation, last throw, local records',JSON.stringify(results));
