import assert from 'node:assert/strict';
import {roomService} from '../server/room.mjs';
import {connectRoom} from '../src/online/connection.js';
import {sprintClient} from '../src/party/sprint.js';

const service=roomService({maxRooms:1}),peers=[];
const {port}=await service.listen(),url='ws://127.0.0.1:'+port+'/';
const pause=ms=>new Promise(done=>setTimeout(done,ms));
const wait=async (pred,what,timeout=4800)=>{
  const end=Date.now()+timeout;
  while(!pred()){if(Date.now()>end)throw Error('timeout '+what);await pause(10)}
};
const cmd=(p,op,body={})=>p.send({t:'party',op,id:p.lobby?.id,...body});
const move=(p,...moves)=>cmd(p,'input',{input:{moves}});
let badSync=0;
async function join(j){
  const c=await connectRoom({url,name:'早八'+j,code:peers[0]?.code||''});
  assert(c.sprint);peers.push(c);
  c.listenParty(m=>{
    if(m.op==='room'){
      c.lobby=m;
      if(m.mode==='rush'&&m.underway&&m.index>=0)c.run=sprintClient(m);
    }else if(m.op==='run'){
      if(!c.run||!c.run.receive(m))badSync++;
      c.tick=m.to;
    }else c[m.op]=m;
  });
  c.listenDorm(m=>{if(m.op==='error')c.dormError=m.why});
  return c;
}
try{
  for(let j=0;j<6;j++)await join(j);
  const [a,b,c,d,e,f]=peers;
  cmd(a,'create',{mode:'rush',course:'other'});
  await wait(()=>a.error,'unknown course');assert.equal(a.error.why,'invalid');a.error=null;
  cmd(a,'create',{mode:'rush',course:'normal',seed:999999});
  await wait(()=>peers.every(p=>p.lobby),'invite');
  cmd(a,'start');await wait(()=>a.error,'solo cannot start');assert.equal(a.error.why,'few');
  for(const p of peers.slice(1))cmd(p,'join');
  await wait(()=>peers.every(p=>p.lobby.names.length===6),'six');
  cmd(a,'leave');await wait(()=>peers.every(p=>p.lobby.names.length===5),'host exit');
  const host=peers.find(p=>p.lobby.index===0);
  assert(host&&host!==a);cmd(a,'join');
  await wait(()=>peers.every(p=>p.lobby.names.length===6),'return');
  cmd(a,'start');await wait(()=>a.error.why==='host','no takeover');
  cmd(host,'start');
  await wait(()=>peers.every(p=>p.run&&p.tick>4),'launch');
  assert.equal(new Set(peers.map(p=>p.lobby.seed)).size,1);
  assert(a.lobby.seed>=0&&a.lobby.seed<65536);
  assert.equal(new Set(peers.map(p=>p.lobby.index)).size,6);
  a.send({t:'dorm',op:'create',kind:'mahjong'});
  await wait(()=>a.dormError,'busy table');
  await wait(()=>peers.every(p=>p.run.view.phase==='live'),'countdown');
  cmd(f,'input',{input:{d:1250,points:9999,moves:['teleport']}});
  move(b,'right','jump','jump');move(a,'left');move(e,'duck');
  const idx=p=>p.lobby.index;
  await wait(()=>peers.every(p=>{
    const u=p.run.view.sprint.team;
    return u[idx(a)].target===-1&&u[idx(b)].jumps===2&&u[idx(e)].slide>0;
  }),'independent moves',1500);
  const team=a.run.view.sprint.team;
  assert(team[idx(f)].d<35&&team[idx(f)].points===0);
  assert(team[idx(b)].y>0&&team[idx(a)].y===0);
  const withdraw=[c,d,e,f];
  const dslot=idx(d);
  cmd(d,'leave');await wait(()=>team[dslot].out,'dropout');
  const prior=d.tick;
  move(d,'jump');await pause(110);assert.equal(d.tick,prior);
  f.close();cmd(c,'leave');cmd(e,'leave');
  await wait(()=>team.filter(p=>p.out).length===withdraw.length,'two remain');
  const replacement=await join(6);await wait(()=>replacement.lobby?.underway,'late spectator');
  cmd(replacement,'join');await wait(()=>replacement.error?.why==='running','no late seats');
  assert(!replacement.run&&!replacement.tick);
  cmd(a,'leave');await wait(()=>b.closed?.why==='short','fewer than two');
  cmd(b,'create',{mode:'basket',court:'gym'});await wait(()=>d.lobby?.mode==='basket','seat released');
  cmd(b,'leave');await wait(()=>d.closed?.why==='cancel','cleanup');
  assert.equal(badSync,0);
  console.log('PASS six LAN clients, lobby succession, synchronized double jump, checks on input, departure and room reuse');
}finally{for(const p of peers)p.close();await service.close()}
