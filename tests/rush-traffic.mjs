import assert from 'node:assert/strict';
import {rushSolo,stepRush,rushInput,rushCue,rushLane,rushDistance,rushSwatch,hazard,isPower} from '../src/party/rush.js';
import {fountainD,laneWidth} from '../src/party/rush-route.js';

const make=(course,seed)=>rushSolo({course,seed,student:{}});
for(const course of ['normal','late']){
  const late=course==='late';
  let people=0,pairs=0,bikes=0,peak=0;
  for(let seed=0;seed<1024;seed++){
    const g=make(course,seed);
    const rows=g.lines.filter(r=>!isPower(r.action)),students=g.objects.filter(o=>o.kind==='student');
    assert.equal(rows.length,late?60:45);
    assert.deepEqual(rows.map(r=>r.d),[...new Set(g.objects.filter(hazard).map(o=>o.d))]);
    assert.equal(rows[0].d,late?11:32);
    assert.equal(rows.at(-1).d,1104);
    assert(rows.every((r,i)=>!i||r.d-rows[i-1].d>=11.39),'crowded encounters');
    assert(!rows.some(r=>Math.abs(r.d-fountainD)<36||r.d>846&&r.d<890||r.d>230&&r.d<270));
    people+=students.length;pairs+=students.filter(o=>o.offset).length/2;
    bikes+=students.filter(o=>o.style>=8).length;
    for(let i=0,j=0;i<students.length;i++){
      while(students[j]?.d<=students[i].d+98)j++;
      peak=Math.max(peak,j-i);
    }
    for(const [i,r] of g.lines.entries()){
      if(!r.wave)continue;
      const group=students.filter(o=>o.d===r.d);
      assert([2,3].includes(group.length));
      assert.equal(new Set(group.map(o=>o.lane)).size,2);
      assert.equal(new Set(group.map(o=>rushSwatch(o.style,o.outfit))).size,group.length);
      assert(g.objects.some(o=>o.d===r.d&&o.lane===r.lane&&o.kind==='badge'),'broken trail');
      if(i)assert(Math.abs(r.lane-g.lines[i-1].lane)<=1);
      const next=g.lines[i+1];
      if(next)assert(Math.abs(r.lane-next.lane)<=1);
      for(const o of group){
        assert(o.lane!==r.lane&&o.trail===r.lane);
        for(const d of [-1,-.4,0,.4,1]){
          const x=rushLane(o,{d:o.d+d});
          assert(Math.abs(x-r.lane)*laneWidth>1.5,'walked into open lane');
          assert(Math.abs(x-o.lane)*laneWidth<.7,'unmarked gap in blocked lane');
        }
        const before=rushDistance(o,{d:o.d-4}),after=rushDistance(o,{d:o.d+4});
        assert(before>0&&after<0);
        assert(o.same?before-after<8:before-after>8);
      }
    }
  }
  assert(peak+12<=38,'visible traffic exceeds instanced crowd capacity');
  assert(people/1024>=(late?108:64));
  console.log('PASS',course,'1024 layouts, mean students / pairs / riders',
    ...[people,pairs,bikes].map(n=>(n/1024).toFixed(1)),'peak obstacles',peak);
}

// Check actual collisions, including staggered friends and the longer
// contact patch of a bicycle. Only one penalty per missed crossing.
for(const same of [false,true])for(const bike of [false,true])for(const target of [0,1]){
  const g=make('late',1),p=g.players[0];g.phase='live';
  g.objects=(bike?[0]:[-.19,.19]).map(offset=>({kind:'student',offset,same,d:12,
    lane:0,trail:1,style:bike?8:2,wave:true}));
  if(target)rushInput(g,['right']);
  while(p.d<15)stepRush(g);
  assert.equal(p.hits,1-target);assert.equal(g.penalty,target?0:1.5);
}
// The player can be airborne from the stack and already need to line
// up for a group. Follow only the currently lit prompt, with 300 ms lag.
for(const course of ['normal','late'])for(const seed of [813,4065,4878,8943,9260,12195,18699,22268]){
  const g=make(course,seed),p=g.players[0];
  let previous,wait=0;
  for(let i=0;i<9000&&g.phase!=='end';i++){
    const cue=rushCue(g,p),key=cue?.now?cue.action:null;
    if(!key||key!==previous)wait=0;
    if(key&&wait++===18){
      rushInput(g,[key==='banner'?'duck':['left','right'].includes(key)?key:'jump']);wait=0;
    }
    previous=key;stepRush(g);
  }
  assert(g.onTime&&p.hits+p.saves===0&&p.bikes===4,course+' '+seed);
}
console.log('PASS staggered walkers, cyclists, open lanes, single penalties and delayed steering');

// A bicycle at full speed can cross another wave in the time it takes
// the wing to fold. The third sky badge also triggers a gust here.
for(const [seed,d,speed,boost,lane] of [
  [20022,902.91,19.43,6.87,-1],[7973,979.65,19.79,4.75,1],[14122,973.34,19.77,4.63,0],
  [40825,989.04,19.84,5.32,-1],[18242,598.4,17.98,4.52,-1],[17343,921.4,19.51,6.09,-1]
]){
  const g=make('late',seed),p=g.players[0];g.phase='live';
  Object.assign(p,{pocket:'wing',streak:9,d,boost,speed,lane,target:lane});
  rushInput(g,['use']);stepRush(g);
  assert(p.glide>0);
  let gust=false;
  for(let i=0;i<310&&p.glide;i++){stepRush(g);if(p.wind)gust=true}
  assert(gust&&!p.glide&&!p.y&&p.glideTotal<=5.001,'landing time '+seed);
  assert.equal(p.hits+p.saves,0,'landed in the crowd '+seed);
}
// Taking off within touching distance still costs the bicycle. Landing
// assistance must not turn the whole flight into an invincibility window.
{
  const g=make('late',17343),p=g.players[0];g.phase='live';
  Object.assign(p,{pocket:'wing',d:919.42,boost:6.09,speed:19.51,lane:-1,target:-1});
  rushInput(g,['use']);for(let i=0;i<10;i++)stepRush(g);
  assert(p.glide&&p.saves===1&&!p.boost&&g.objects.some(o=>o.hit&&o.d===920));
}
console.log('PASS natural landings in peak traffic with a bicycle and a mid-flight speed change');
