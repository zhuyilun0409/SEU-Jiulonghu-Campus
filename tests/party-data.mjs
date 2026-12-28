import assert from 'node:assert/strict';
import {createMatch,stepMatch,tick,solo,setInput,freshInput,skipCover,skipSpectating,snapshot,withdraw,stamp,standings} from '../src/party/match.js';
import {pick,field} from '../src/party/square.js';
import {gates,lap,roadPoint,strips} from '../src/party/circuit.js';
import {routes} from '../src/routes.js';

const roster=Array.from({length:6},(_,i)=>({id:'p'+i,name:'同学'+i}));
const match=(mode,count=2,seeker=0)=>createMatch({mode,seeker,players:roster.slice(0,count),seed:21});
const run=(g,seconds)=>{for(let i=0;i<Math.round(seconds/tick);i++)stepMatch(g)};
const command=(g,index,action)=>assert(setInput(g,index,{...freshInput(),...action}));
const count=(g,steps)=>{for(let i=0;i<steps;i++)stepMatch(g)};
const finish=g=>{
  let remaining=15000;
  while(g.phase!=='end'&&remaining--)stepMatch(g);
  assert.equal(g.phase,'end');
};
assert.throws(()=>match('magic'));assert.throws(()=>match('hide',1));assert.throws(()=>match('race',4,5));
assert.equal(stamp(59.999),'01:00.00');
assert(Math.abs(lap-768)<1);
for(const [i,g] of gates.slice(0,-1).entries()){
  assert(g.d>0&&g.d<gates[i+1].d);
  const {x,z}=roadPoint(g.d),stop=routes[0].stops.find(s=>g.label.startsWith(s.label));
  assert(Math.hypot(stop.x-x,stop.z-z)<2);
}
for(const key of ['x','z','yaw'])assert(Math.abs(roadPoint(0)[key]-roadPoint(lap)[key])<1e-10);
for(let i=0;i<lap;i++){
  const a=roadPoint(i),b=roadPoint(i+1);
  assert(Math.hypot(a.x-b.x,a.z-b.z)<1.01);
}
assert.deepEqual(field(27),field(27));
assert.notDeepEqual(field(27),field(28));
{
  const costumes=new Set();
  for(let seed=0;seed<64;seed++){
    const g=solo({mode:'hide',seed},roster[0]);
    run(g,3);skipCover(g);
    const hidden=g.players.slice(1);
    for(const p of hidden){
      const q=p.ai.goal;
      assert(q&&Math.hypot(q.x-p.x,q.z-p.z)<.05,'bot reaches its hiding place '+seed);
      assert.equal(p.speed,0);costumes.add(p.form);
      assert(!g.field.props.some(t=>Math.hypot(t.x-p.x,t.z-p.z)<.5));
    }
  }
  assert.equal(costumes.size,4);
}
{
  const g=match('hide',6,1);
  for(const bad of [{x:3},{y:NaN},{yaw:-Infinity},{fast:[]},{brake:'false'},{act:9}]){
    assert(!setInput(g,0,{...freshInput(),...bad}));
  }
  assert.equal(g.inputs[0].x,0);
  const p=g.players[0],seek=g.players[1];
  command(g,0,{x:1});
  const start=p.x;
  run(g,3);assert.equal(g.phase,'cover');assert.equal(p.x,start);
  const hidden=snapshot(g,1);
  for(const v of hidden.players)if(v.index!==1)for(const key of ['x','yaw','z','form','turn'])assert(!(key in v));
  assert.equal(snapshot(g,0).players[0].x,p.x);
  const pos=[seek.x,seek.z];
  command(g,1,{x:1,act:1});run(g,.3);
  assert.deepEqual([seek.x,seek.z],pos);
  assert.notEqual(p.x,start);
  command(g,0,{act:1});stepMatch(g);assert.equal(p.form,1);
  command(g,0,{act:3});stepMatch(g);assert.equal(p.locked,true);
  const frozen=p.x;
  command(g,0,{x:1});run(g,.5);assert.equal(p.x,frozen);
  command(g,0,{act:2});stepMatch(g);assert.equal(p.turn,1);
  command(g,0,{act:3});stepMatch(g);assert.equal(p.locked,false);
  skipCover(g);assert.equal(g.phase,'cover');
  run(g,12);assert.equal(g.phase,'live');
  command(g,1,{act:2});stepMatch(g);assert(seek.scan>12&&Math.abs(seek.echo)<=1);
  assert(!('echo' in snapshot(g,2).players[1]));
  assert(JSON.stringify(snapshot(g,3)).length<6500);
  command(g,1,{y:1,fast:true});run(g,4);assert(Math.abs(seek.z)<8);
  withdraw(g,3);assert.equal(g.phase,'live');withdraw(g,1);assert(g.cancelled&&g.phase==='end');
}
{
  const g=match('hide',3);
  run(g,20);
  g.players[1].found=4;
  const view=snapshot(g,1);
  assert.equal(view.players[2].concealed,true);
  for(const name of ['x','z','yaw','form','turn','speed'])assert(!(name in view.players[2]));
  assert.equal(snapshot(g,1,false).players[2].form,2);
  assert.equal(snapshot(g,0).players[2].form,2);
  assert.equal(snapshot(g,2).players[2].form,2);
  g.players[2].found=9.4;
  assert.equal(snapshot(g,1).players[2].form,2);
}
{
  const g=match('hide'),[s,h]=g.players;
  run(g,15);assert.equal(g.phase,'live');
  Object.assign(s,{x:4,z:-1.5});Object.assign(h,{x:4,z:-4.51});
  assert.equal(pick(g,s,0),null,'never catch through an exhibition board');
  const prop=g.field.props.find(p=>p.form===2&&p.x>0&&p.x<3);
  Object.assign(s,{x:prop.x,z:prop.z+2});
  assert.equal(pick(g,s,0),prop);
  command(g,0,{act:1});stepMatch(g);
  assert.equal(s.misses,1);assert(s.wait>2);
  Object.assign(s,{x:0,z:2});Object.assign(h,{x:0,z:0});
  command(g,0,{act:1});stepMatch(g);assert(!h.found);
  run(g,2.6);command(g,0,{act:1});stepMatch(g);
  assert.equal(g.phase,'end');assert.equal(s.points,100);
  assert(h.found&&h.points<100);
}
{
  const g=match('cup');
  run(g,100);assert.equal(g.phase,'break');assert.equal(g.players[1].points,100);
  run(g,8);assert.equal(g.kind,'race');assert.equal(g.phase,'ready');
  for(let i=0;i<2;i++)command(g,i,{y:1,fast:i===0});
  finish(g);
  assert(g.players.every(p=>p.results.length===2&&p.points===p.results[0].pts+p.results[1].pts&&p.gate===gates.length));
  assert.equal(standings(g)[0].index,1);
}
{
  const g=match('race');
  run(g,3);const car=g.players[0];
  const {d,lane}=strips[0];
  Object.assign(car,{d:d-.05,speed:10,lane,energy:25});stepMatch(g);
  assert.equal(car.energy,63);assert.equal(car.strip,1);
  car.d=d-.05;stepMatch(g);assert.equal(car.energy,63);
  car.d=gates[0].d-.03;stepMatch(g);assert.equal(car.gate,1);
  car.d=gates[0].d-.03;stepMatch(g);assert.equal(car.gate,1);
  command(g,0,{brake:true});run(g,1);assert.equal(car.speed,0);
  command(g,0,{x:1,y:1,fast:true});run(g,2);assert(car.bump>0&&car.lane<=3.08);
  withdraw(g,1);assert(g.cancelled);
}
for(const laps of [1,2]){
  const stuck=solo({mode:'race',laps},roster[0]);finish(stuck);
  assert.equal(stuck.players[0].finish,0);
  assert(stuck.players.slice(1).every(p=>p.finish>0),'AI must pass a stationary human on the grid');
  const g=solo({mode:'race',laps},roster[0]);
  command(g,0,{y:1,fast:true});finish(g);
  assert(g.players.every(p=>p.gate===laps*gates.length&&p.finish>28*laps&&p.finish<70*laps));
  const max=g.players[0].points;run(g,1);assert.equal(g.players[0].points,max);
}
{
  const g=createMatch({mode:'race',laps:2,players:roster.slice(0,2)});
  run(g,3);const [a,b]=g.players;
  Object.assign(a,{d:lap+20,gate:6,speed:13});Object.assign(b,{d:24,lane:a.lane});
  stepMatch(g);
  assert(a.d>lap&&a.d<lap+20&&a.speed===0&&b.d===24);
  b.lane=1.72;command(g,1,{y:-1});run(g,11);assert.equal(b.d,-19);assert.equal(b.speed,0);
}
{
  const g=solo({mode:'hide',seed:42},roster[0]),copy=solo({mode:'hide',seed:42},roster[0]);
  run(g,3);skipCover(g);count(copy,15*60);
  assert.deepEqual(snapshot(g,0),snapshot(copy,0));
  skipSpectating(g);assert.equal(g.phase,'live');
  const a=solo({mode:'cup',seeker:1},roster[0]);run(a,15);
  a.players[0].found=1;skipSpectating(a);assert.equal(a.phase,'break');
}
console.log('PASS hide, blind roster, cover, locks, scan, CPU search, overtaking, checkpoints, energy, scoring and withdrawal');
