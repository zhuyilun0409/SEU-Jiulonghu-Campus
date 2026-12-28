import assert from 'node:assert/strict';
import {campusPoint,inlay} from '../src/library-plan.js';
import {modes} from '../src/party/match.js';
import {fountainD,rushLength,rushPoint,stages} from '../src/party/rush-route.js';
import {rushSolo,rushTick,stepRush,rushInput,classClock,rushKey,chain,hazard,rushCue} from '../src/party/rush.js';
import {followTrail} from './rush-drive.mjs';

const student={name:'青禾',female:true,id:1};
const next=(g,n=1)=>{for(let i=0;i<n;i++)stepRush(g)};
const make=(options={})=>rushSolo({student,seed:42,...options});
function started(){
  const g=make();
  rushInput(g,['jump','right']);
  next(g,180);assert.equal(g.phase,'live');assert.deepEqual(g.queue,[]);
  assert.equal(g.players[0].d,0);return g;
}
assert(!modes.includes('rush'));
assert.throws(()=>make({course:'other'}));
assert.equal(classClock(make()),'07:58:16');
assert.equal(classClock(make({course:'late'})),'07:58:33');
assert.notEqual(rushKey('normal'),rushKey('late'));
assert.deepEqual(make().lines,make().lines);
assert.notDeepEqual(make().lines,make({seed:23}).lines);
assert(rushLength>1150&&rushLength<1200);
const [cx,,cz]=campusPoint(0,0,inlay.v);
for(const lane of [-1,0,1]){
  let previous=rushPoint(0,lane);
  for(let d=.5;d<=rushLength;d+=.5){
    const pos=rushPoint(d,lane);
    assert(Object.values(pos).every(Number.isFinite));
    assert(Math.hypot(pos.x-previous.x,pos.z-previous.z)<1.1,'discontinuous lane at '+d);
    assert(Math.hypot(pos.x-cx,pos.z-cz)>11.8,'wet lane at '+d);
    previous=pos;
  }
}
const end=rushPoint(rushLength);
assert(Math.hypot(end.x+325.75,end.z-117.06)<6);
assert(!make().objects.some(o=>hazard(o)&&Math.abs(o.d-fountainD)<36));
console.log('PASS Taoyuan, three lanes around the dry perimeter, south entrance, separate course clocks');

for(const delay of [0,1,3,7,9,15,22]){
  const g=started(),p=g.players[0];
  rushInput(g,['jump']);next(g,delay);
  rushInput(g,['jump']);next(g,10);
  assert.equal(p.jumps,2);
  const vy=p.vy;rushInput(g,['jump']);next(g);assert(p.vy<vy,'third jump');
  rushInput(g,['duck']);next(g,18);
  assert(p.slide>0&&!p.jumps&&!p.drop&&!p.y&&!p.repeat);
  rushInput(g,['jump']);next(g);assert(p.y>0&&!p.slide);
}
{
  const g=started(),p=g.players[0];
  rushInput(g,['left','left','left','???']);next(g,30);
  assert.equal(p.lane,-1);rushInput(g,['right','right','right']);next(g,35);assert.equal(p.lane,1);
  rushInput(g,['jump','jump','duck']);next(g,15);
  assert(p.slide&&!p.repeat&&!p.jumps);
}
function encounter(objects){
  const g=started();g.objects=objects.map(([kind,d,lane=0])=>({kind,d,lane,style:0,y:.88}));
  return g;
}
{
  const g=started(),p=g.players[0],row=g.lines[0];
  assert(!rushCue(g,p));
  while(p.d<24)stepRush(g);
  const cue=rushCue(g,p);
  assert(cue.now);
  assert.equal(cue.action,row.lane===-1?'left':'right');
  rushInput(g,[cue.action]);stepRush(g);
  assert(!rushCue(g,p),'already steering clear');
}
for(const delay of [0,3,5,9,13,18]){
  const g=encounter([['stack',20]]),p=g.players[0];
  while(!rushCue(g,p)?.now)stepRush(g);
  assert.equal(rushCue(g,p).action,'stack');
  rushInput(g,['jump']);next(g,delay);
  if(delay)assert.equal(rushCue(g,p).action,'second');
  rushInput(g,['jump']);stepRush(g);
  assert(!rushCue(g,p),'double tap should never request a third jump');
  next(g,60);assert.equal(p.hits,0,'buffered jump missed with delay '+delay);
  assert.equal(p.clears,1);
}
{
  const g=encounter([['student',4],['student',4.02]]);
  next(g,63);const p=g.players[0];
  assert.equal(p.hits,1);assert(p.brake>0);assert.equal(g.penalty,1.5);
  next(g,72);assert.equal(p.hits,1);assert.equal(p.brake,0);
}
{
  const g=encounter([['bike',2],['banner',9],['hurdle',31]]);
  next(g,60);const p=g.players[0];
  assert.equal(p.bikes,1);assert.equal(p.saves,1);assert(!p.boost&&!p.hits&&!g.penalty);
  next(g,165);assert.equal(p.hits,1);assert.equal(g.penalty,1.5);
}
{
  const g=encounter([['coffee',1],['badge',4,-1],['badge',5,1],['badge',90,1]]);
  next(g,55);const p=g.players[0];assert(p.magnet>0);assert.equal(p.badges,2);
  next(g,560);assert.equal(p.badges,2);assert.equal(p.streak,0);assert.equal(p.magnet,0);
}
{
  const g=encounter(Array.from({length:chain},(_,n)=>['badge',2*n+2]));
  next(g,180);const p=g.players[0];assert.equal(p.badges,chain);assert(p.wind>0);
  next(g,85);assert(!p.wind);
}
for(const kind of ['hurdle','stack','banner']){
  const g=encounter([[kind,20]]),p=g.players[0];
  const lead=kind==='banner'?.48:kind==='hurdle'?.38:.58;
  while((20-p.d)/Math.max(1,p.speed)>lead)stepRush(g);
  rushInput(g,kind==='banner'?['duck']:kind==='hurdle'?['jump']:['jump','jump']);
  next(g,63);assert.equal(p.hits,0);assert.equal(p.clears,1);
}
console.log('PASS buffered double taps, no third jump, cancel into slide, lane limits, braking, protection, coffee and wind');
{
  const g=started(),p=g.players[0];
  while(g.phase!=='end'&&g.elapsed<180)stepRush(g);
  assert.equal(g.phase,'end');assert(!g.onTime&&p.hits>0);assert.equal(p.d,rushLength);
  assert.equal(p.finish,g.elapsed+g.penalty);assert.equal(g.left,0);
  assert(classClock(g)>'08:00:00');assert.equal(p.results.length,1);
  const snapshot=structuredClone(g);
  rushInput(g,['left','jump']);next(g,90);assert.deepEqual(g,snapshot);
}
for(const course of ['normal','late']){
  const times=[];
  for(let seed=0;seed<32;seed++)for(const ticks of [1,2,4,6]){
    const g=make({course,seed}),p=g.players[0],stops=new Set();
    let gestures=0;
    while(g.phase!=='end'&&g.elapsed<170){
      const input=followTrail(g);
      gestures+=input.length;rushInput(g,input);next(g,ticks);stops.add(g.stage);
    }
    const label=course+' seed='+seed+' inputs @ '+Math.round(1/rushTick/ticks)+' Hz';
    assert.equal(g.phase,'end',label);assert.equal(stops.size,stages.length,label);
    assert.equal(p.d,rushLength);assert(g.onTime&&g.left>0,label);
    assert.equal(p.hits+p.saves,0,label);assert.equal(p.bikes,4,label);
    assert(p.clears>=5&&p.best>=chain&&p.badges>210&&p.points>2500,label);
    assert(gestures>16&&gestures<130,label);times.push(p.finish);
  }
  assert(Math.max(...times)-Math.min(...times)>.1);
  console.log('PASS',course,times.length,'clean runs, time range',Math.min(...times).toFixed(2),Math.max(...times).toFixed(2));
}
// A second driver cannot see the trail, layout, speed, or the next row.
// It can only react to the yellow prompt currently visible to a player.
for(const course of ['normal','late']){
  let races=0;
  for(const delay of [0,9,15,18])for(let i=1;i<=16;i++){
    const g=make({course,seed:i*813}),p=g.players[0];
    let previous,wait=0;
    while(g.phase!=='end'&&g.elapsed<170){
      const cue=rushCue(g,p),action=cue?.now?cue.action:null;
      if(!action||action!==previous)wait=0;
      if(action&&wait++>=delay){
        const gesture=action==='banner'?'duck':['left','right'].includes(action)?action:'jump';
        rushInput(g,[gesture]);wait=0;
      }
      previous=action;stepRush(g);
    }
    const label=course+' seed='+g.seed+' response='+delay+' ticks';
    assert.equal(p.hits+p.saves,0,label);assert.equal(p.bikes,4,label);
    assert.equal(g.objects.filter(o=>o.kind==='coffee'&&o.done&&!o.missed).length,3,label);
    assert(g.onTime,label);races++;
  }
  console.log('PASS',course,races,'prompt-only runs, 0 to 300 ms response time');
}
