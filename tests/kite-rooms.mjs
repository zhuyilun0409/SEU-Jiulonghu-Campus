import assert from 'node:assert/strict';
import {WebSocket} from 'ws';
import {once} from 'node:events';
import {roomService} from '../server/room.mjs';
import {connectRoom} from '../src/online/connection.js';
import {protocol,capacity} from '../src/online/protocol.js';
import {kiteSample,broadcastStyle,sameKite,kiteStyle,interpolateKite} from '../src/kite/link.js';
import {createFlight,stepFlight,defaultKite} from '../src/kite/model.js';

const style=defaultKite('ginkgo'),flight=createFlight(true),encode=broadcastStyle(style),input={},target={};
let k=encode(flight,input);
assert.deepEqual(kiteStyle(k),{motif:style.motif,shape:style.shape,base:style.base,tail:style.tail,tailLength:style.tailLength});
for(let i=0;i<6000;i++){
  const move={x:i%60<30?-1:1,y:i%72<36?-1:1,boost:i%72>=36,reel:i%72<36};
  stepFlight(flight,move,1/24);
  const next=encode(flight,move);
  assert(kiteSample(next)&&sameKite(k,next));
  interpolateKite(k,next,.5,target,input);
  assert(Math.abs(target.x-(k[5]+next[5])/2000)<.00001);
  k=next;
}
assert(!sameKite(k,[...k.slice(0,1),0,...k.slice(2)]));
for(const invalid of [null,'',[],{},[...k,0],k.slice(1),k.with(3,-1),k.with(5,.4),k.with(6,830),k.with(9,Infinity),k.with(10,8)])assert(!kiteSample(invalid));
const service=roomService({maxRooms:1}),peers=[];
const {port}=await service.listen();
const url='ws://127.0.0.1:'+port+'/';
const wait=async pred=>{
  const end=Date.now()+4500;
  while(!pred()){if(Date.now()>end)throw Error('room timeout');await new Promise(r=>setTimeout(r,10))}
};
let legacy;
try{
  const p=[14,0,274,.04,0,0,0,0,0,0,0],pose={t:'pose',p,k};
  for(let j=0;j<capacity;j++){
    const c=await connectRoom({url,name:'试飞员'+j,code:peers[0]?.code||''});
    assert(c.kites);assert.equal(c.slot,j);
    peers.push(c);c.send(pose);
    if(j>0)assert.deepEqual(c.players.get(peers[0].self).k,k);
    if(j>0)await wait(()=>!!peers[0].players.get(c.self)?.k);
  }
  assert(peers.every(c=>c.players.size===capacity-1&&[...c.players.values()].every(p=>kiteSample(p.k))));
  peers.at(-1).close();
  await wait(()=>peers[0].players.size===capacity-2);
  legacy=new WebSocket(url);
  await once(legacy,'open');
  function receive(){return once(legacy,'message').then(([s])=>JSON.parse(String(s)))}
  const welcome=receive();
  legacy.send(JSON.stringify({t:'join',v:protocol,name:'同学',code:peers[0].code,party:1}));
  const info=await welcome;
  assert.equal(info.t,'welcome');assert(!info.kites);assert(info.others.every(p=>!p.k));
  const first=receive();peers[0].send(pose);
  const legacyPose=await first;assert.equal(legacyPose.t,'pose');assert(!legacyPose.k);
  peers[0].send({t:'pose',p});
  await wait(()=>!peers[1].players.get(peers[0].self).k);
  assert(peers[1].players.get(peers[0].self).p);
  const wrong=peers[2];wrong.send({...pose,p:p.with(4,20)});
  await wait(()=>!wrong.connected);
  const invalid=peers[3];invalid.send({...pose,k:[...k,'additional data']});
  await wait(()=>!invalid.connected);
  console.log('PASS six reels, 6000 flight samples, late joins, legacy spectator, pose reset and rejected bad kites');
}finally{
  for(const c of peers)c.close();legacy?.close();await service.close();
}
