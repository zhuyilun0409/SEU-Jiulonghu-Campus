import assert from 'node:assert/strict';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {WebSocket} from 'ws';
import {roomService} from '../server/room.mjs';
import {protocol} from '../src/online/protocol.js';
import {freshInput} from '../src/party/match.js';

const service=roomService(),{port}=await service.listen();
const sockets=[];
async function member(name,code='',extension=true,duel=true){
  const ws=new WebSocket('ws://127.0.0.1:'+port+'/');
  const messages=[];
  ws.on('message',m=>messages.push(JSON.parse(m.toString())));
  sockets.push(ws);
  const take=async test=>{
    for(let i=0;i<400;i++){
      const idx=messages.findIndex(test);
      if(idx>=0)return messages.splice(idx,1)[0];
      await delay(10);
    }
    throw Error('Timeout '+name+' '+test+' '+JSON.stringify(messages.slice(-1)));
  };
  await once(ws,'open');
  ws.send(JSON.stringify({t:'join',v:protocol,code,name,...(extension?{party:1,duel:duel?1:undefined}:{})}));
  const welcome=await take(p=>p.t==='welcome');
  assert.equal(!!welcome.duel,extension&&duel);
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

  const classic=await member('旧版大乱斗',guest.code,true,false);
  classic.send('create',{mode:'duel',power:'volt'});
  assert.equal((await classic.party('error')).why,'invalid');
  guest.send('create',{mode:'duel',power:'bad'});
  assert.equal((await guest.party('error')).why,'invalid');
  guest.send('create',{mode:'duel',power:'flare'});
  const duel=await guest.party('room',m=>m.mode==='duel');
  const match={id:duel.id};
  guest.send('start',match);assert.equal((await guest.party('error')).why,'few');
  third.send('join',match);assert.equal((await third.party('error')).why,'invalid');
  third.send('join',{...match,power:'volt'});
  await third.party('room',m=>m.id===match.id&&m.index===1);
  third.send('leave',match);
  await third.party('room',m=>m.id===match.id&&m.index===-1&&m.powers.length===1);
  third.send('join',{...match,power:'frost'});
  await third.party('room',m=>m.id===match.id&&m.index===1);
  peers[3].send('join',{...match,power:'veil'});
  assert.equal((await peers[3].party('error')).why,'full');
  guest.send('choose',{...match,player:third.id});
  assert.equal((await guest.party('error')).why,'invalid');
  third.send('start',match);assert.equal((await third.party('error')).why,'host');
  guest.send('start',match);
  const started=await third.party('room',m=>m.id===match.id&&m.underway);
  assert.equal(started.index,1);assert.deepEqual(started.powers,['flare','frost']);
  const fight=await guest.party('duel',m=>m.stage==='live');
  assert.deepEqual(fight.hp,[100,100]);
  guest.send('cast',{...match,round:2,slot:3});
  third.send('cast',{...match,round:1,slot:4,side:2});
  third.send('input',{...match,hp:[0,100],input:freshInput()});
  peers[3].send('cast',{...match,round:1,slot:1});
  guest.send('cast',{...match,round:1,slot:1,hp:[100,0],winner:0});
  const cast=await third.party('duel',m=>m.actions.length);
  assert.deepEqual(cast.actions.map(a=>a.slice(1)),[[0,1,0]]);
  const hit=await guest.party('duel',m=>m.hp[1]<100);
  assert.deepEqual(hit.hp,[100,93]);assert.equal(hit.winner,-1);
  assert(!classic.messages.some(m=>m.t==='party'));
  assert(!peers[3].messages.some(m=>m.op==='duel'));
  third.ws.close();assert.equal((await guest.party('closed',m=>m.id===match.id)).why,'short');
  guest.send('create',{mode:'duel',power:'volt'});
  const retry=await guest.party('room',m=>m.id>match.id);
  guest.send('leave',{id:retry.id});
  assert.equal((await guest.party('closed',m=>m.id===retry.id)).why,'cancel');
  console.log('PASS duel eligibility, seat limits, picks, round validation, relay damage, cancellation and re-invite');
}finally{
  for(const ws of sockets)ws.close();
  await service.close();
}
