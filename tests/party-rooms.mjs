import assert from 'node:assert/strict';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {WebSocket} from 'ws';
import {roomService} from '../server/room.mjs';
import {protocol} from '../src/online/protocol.js';
import {freshInput} from '../src/party/match.js';

const service=roomService(),{port}=await service.listen();
const sockets=[];
async function member(name,code='',extension=true){
  const ws=new WebSocket('ws://127.0.0.1:'+port+'/');
  const messages=[];
  ws.on('message',m=>messages.push(JSON.parse(m.toString())));
  sockets.push(ws);
  const take=async test=>{
    for(let i=0;i<200;i++){
      const idx=messages.findIndex(test);
      if(idx>=0)return messages.splice(idx,1)[0];
      await delay(10);
    }
    throw Error('Timeout '+name+' '+test+' '+JSON.stringify(messages.slice(-1)));
  };
  await once(ws,'open');
  ws.send(JSON.stringify({t:'join',v:protocol,code,name,...(extension?{party:1}:{})}));
  const welcome=await take(p=>p.t==='welcome');
  return {ws,code:welcome.code,id:welcome.id,messages,take,
    send:(op,fields={})=>ws.send(JSON.stringify({t:'party',op,...fields})),
    party:(op,test=()=>true)=>take(m=>m.t==='party'&&m.op===op&&test(m))};
}
try{
  const a=await member('子衿'),old=await member('旧客户端',a.code,false),peers=[a];
  for(let i=1;i<=4;i++)peers.push(await member('成员'+i,a.code));
  const [host,guest,third]=peers;
  host.send('create',{mode:'race',laps:2,seeker:0});
  const table=await host.party('room');
  const id=table.id;
  host.send('start',{id});assert.equal((await host.party('error')).why,'few');
  guest.send('join',{id});await guest.party('room',m=>m.index===1);
  guest.send('start',{id});assert.equal((await guest.party('error')).why,'host');
  third.send('join',{id});await third.party('room',m=>m.index===2);
  host.send('leave',{id});
  await guest.party('room',m=>m.host===guest.id&&m.index===0&&m.names.length===2);
  assert(!old.messages.some(m=>m.t==='party'));
  old.ws.close();await once(old.ws,'close');
  const sixth=await member('新玩家',a.code);
  const late=await sixth.party('room');assert.equal(late.id,id);assert.equal(late.index,-1);
  for(const p of [host,peers[3],peers[4],sixth])p.send('join',{id});
  await guest.party('room',m=>m.names.length===6);
  guest.send('start',{id});
  for(const p of [...peers,sixth]){
    const m=await p.party('round');
    assert.equal(m.state.players.length,6);assert.equal(m.state.laps,2);assert.equal(m.state.phase,'ready');
  }
  host.send('input',{id,input:{...freshInput(),y:100000,d:5000,finish:1}});
  host.send('join',{id});assert.equal((await host.party('error')).why,'running');
  const stamp=await host.party('round',m=>m.state.left<2.5);
  assert(stamp.state.players.every(v=>!v.finish&&v.d<0&&!v.points));
  sixth.ws.close();await guest.party('round',m=>m.state.players.some(v=>v.out));
  for(const p of [host,peers[3],peers[4],third])p.send('leave',{id});
  assert.equal((await guest.party('closed')).why,'short');
  host.send('create',{mode:'hide',seeker:0,laps:1});
  const next=await host.party('room',m=>m.id!==id);
  guest.send('join',{id});assert.equal((await guest.party('error')).why,'expired');
  guest.send('join',{id:next.id});await host.party('room',m=>m.id===next.id&&m.names.length===2);
  const invite=next.id;
  third.send('join',{id:invite});await host.party('room',m=>m.id===invite&&m.names.length===3);
  guest.send('choose',{id:invite,player:guest.id});
  assert.equal((await guest.party('error')).why,'host');
  host.send('choose',{id:invite,player:'absent'});
  assert.equal((await host.party('error')).why,'invalid');
  host.send('choose',{id:invite,player:third.id});
  await third.party('room',m=>m.id===invite&&m.seeker===2&&m.ids[2]===third.id);
  guest.send('leave',{id:invite});
  await host.party('room',m=>m.id===invite&&m.seeker===1&&m.ids[1]===third.id);
  guest.send('join',{id:invite});
  await guest.party('room',m=>m.id===invite&&m.index===2&&m.seeker===1);
  third.send('leave',{id:invite});
  await guest.party('room',m=>m.id===invite&&m.index===1&&m.seeker===0&&m.ids[0]===host.id);
  host.send('start',{id:next.id});
  const blind=await host.party('round',m=>m.id===next.id);
  assert(!('x' in blind.state.players[1]));
  const shown=await guest.party('round',m=>m.id===next.id);
  assert(Number.isFinite(shown.state.players[1].x));
  host.ws.close();assert.equal((await guest.party('closed',m=>m.id===next.id)).why,'short');
  guest.ws.send(JSON.stringify({t:'say',text:'比赛结束'}));
  await peers[3].take(m=>m.t==='say'&&m.text==='比赛结束');
  console.log('PASS opt-in relay, six participants, seeker assignment, host transfer, old clients, stale input, disconnect and room reuse');
}finally{
  for(const ws of sockets)ws.close();
  await service.close();
}
