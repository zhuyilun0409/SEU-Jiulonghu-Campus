import assert from 'node:assert/strict';
import {starFlight} from '../server/stars.mjs';
import {createFlight,stepFlight,field,defaultKite} from '../src/kite/model.js';
import {broadcastStyle} from '../src/kite/link.js';
import {validFormation,mark,reelX,holdMs,patterns,inPlace,gap,settleFlight} from '../src/kite/stars.js';
import {roomService} from '../server/room.mjs';
import {connectRoom} from '../src/online/connection.js';

const encode=broadcastStyle(defaultKite('swallow'));
const sample=(goal,vx=0)=>encode({...createFlight(true),...goal,vx},{});
const make=(slot)=>({slot,ws:{},stars:true,k:sample({x:.5,y:.5})});
const base={t:'stars',slots:[0,1],round:0,lit:0};
assert(validFormation(base));
for(const bad of [{slots:[1,0]},{slots:[0,0]},{slots:[20,3]},{slots:[-2,0]},{round:-1},{round:5},{round:.5},{lit:4},{lit:1.5},{lit:-1},{slots:1},{t:'dorm'}]){
  assert(!validFormation({...base,...bad}),JSON.stringify(bad));
}
let rosters=0;
for(let bits=1;bits<64;bits++){
  const slots=[0,1,2,3,4,5].filter(i=>bits&1<<i);
  if(slots.length<2)continue;
  rosters++;
  const team=slots.map(make),members=new Set(team);
  let time=0,waiting=null,current=null;
  const scheduler={
    later(fn){assert.equal(waiting,null);waiting=fn;return fn},
    clear(id){if(id===waiting)waiting=null}
  };
  const stars=starFlight({members},(_,d)=>{assert(validFormation(d));current=d},scheduler);
  for(const p of team.toReversed())stars.sample(p,true,true,time);
  assert.deepEqual(current.slots,slots.toSorted((a,b)=>reelX(a)-reelX(b)));
  for(let i=0;i<patterns.length;i++){
    assert.equal(current.round,i);
    let end=-Infinity;
    const targets=current.slots.map((seat,j)=>{
      const target=mark(i,j,team.length);
      const x=reelX(seat)+(target.x-.5)*field.width;
      assert(x-end>=5.5);end=x;
      assert(target.x>.125&&target.x<.89&&target.y>.14&&target.y<.8);
      assert(inPlace(sample(target),target));
      assert(!inPlace(sample(target,.44),target));
      return target;
    });
    time+=2000;
    for(const p of team){
      const t=targets[current.slots.indexOf(p.slot)];
      p.k=sample(t,.31);stars.sample(p,true,false,time);
      p.k=sample(t);stars.sample(p,true,false,time+1);
      stars.sample(p,true,false,time+holdMs);
    }
    assert.equal(current.lit,0);
    for(const p of team)stars.sample(p,true,false,time+holdMs+1);
    assert.equal(current.lit,(1<<team.length)-1);
    if(i<patterns.length-1){
      const task=waiting;assert(task);waiting=null;task();
    }else assert(!waiting);
  }
  stars.leave(team[0]);assert(!current.lit);
  for(const p of team.slice(1))stars.leave(p);
  assert.deepEqual(current.slots,[]);assert.equal(current.round,0);
  stars.dispose();assert(!waiting);
}
assert.equal(rosters,57);
let held=0;
for(const rate of [15,24,30,60,90,120]){
  for(let i=0;i<5;i++){
    for(let j=0;j<6;j++){
      const t=mark(i,j,6),f=Object.assign(createFlight(true),t);
      const no={x:0,y:0};
      for(let frame=0;frame<rate*18;frame++){
        stepFlight(f,no,1/rate);
        assert(settleFlight(f,no,t,frame>rate,1/rate));
        assert(gap(f.x,f.y,t)<.4);
        assert(inPlace(encode(f,no),t),'hold at '+rate+' Hz');
        held++;
      }
    }
  }
}
console.log('PASS',rosters,'rosters through five stages, high-speed pass excluded and',held,'steady frames');

const delay=ms=>new Promise(r=>setTimeout(r,ms));
const wait=async pred=>{
  const end=performance.now()+4000;
  while(!pred()){
    if(performance.now()>end)throw Error('stars broadcast timeout');
    await delay(10);
  }
};
const service=roomService({maxRooms:1}),peers=[];
const url='ws://127.0.0.1:'+(await service.listen()).port+'/';
try{
  const p=[14,0,274,.04,0,0,0,0,0,0,0];
  for(let i=0;i<6;i++){
    const c=await connectRoom({url,name:'飞行员'+i,code:peers[0]?.code||''});
    assert(c.stars);peers.push(c);
    c.send({t:'pose',p,k:sample({x:.5,y:.5}),f:i===3?0:1});
  }
  const all=fn=>peers.every(c=>fn(c.starMap));
  await wait(()=>all(s=>s?.slots.length===5));
  assert(!peers[3].starMap.slots.includes(3));
  peers[3].send({t:'pose',p,k:sample({x:.5,y:.5}),f:1,lit:63,round:4});
  await wait(()=>all(s=>s.slots.length===6));assert(all(s=>s.round===0&&!s.lit));
  const go=()=>{for(const c of peers)c.send({t:'pose',p,k:sample(mark(0,c.starMap.slots.indexOf(c.slot),6)),f:1})};
  go();await delay(holdMs+120);go();await wait(()=>all(s=>s.lit===63));
  peers.pop().close();await wait(()=>all(s=>s.slots.length===5&&s.lit===0));
  await delay(2200);assert(all(s=>!s.lit&&s.round===0));
  peers[1].send({t:'pose',p,k:encode(createFlight(),{}),f:1});
  await wait(()=>all(s=>s.slots.length===4));
  console.log('PASS six connected peers, opt-in, no client scores, leave cancels advancement, free flight only');
}finally{
  for(const c of peers)c.close();
  await service.close();
}
