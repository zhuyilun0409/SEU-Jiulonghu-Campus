import assert from 'node:assert/strict';
import {relayRoom} from '../server/relay.mjs';
import {roomService} from '../server/room.mjs';
import {connectRoom} from '../src/online/connection.js';
import {laneLength,validSnapshot} from '../src/lawn/tandem.js';
import {atDistance} from '../src/lawn/model.js';

const time={now:0,task:null};
const clock={
  now(){return time.now},
  schedule(fn,ms){assert(!time.task);return time.task={at:time.now+ms,fn}},
  unschedule(t){if(time.task===t)time.task=null}
};
function advance(dt){
  const end=time.now+dt;
  while(time.task&&time.task.at<=end){
    const {at,fn}=time.task;time.now=at;time.task=null;
    fn();
  }
  time.now=end;
}
const users=['a','b','c','legacy'].map(id=>({id,relay:id!=='legacy',ws:[]}));
const [a,b,c,legacy]=users;
const room={members:new Set(users),dorm:{busy:true},table:{busy:false,cancelRematch(){}}};
const game=relayRoom(room,(ws,m)=>ws.push(m),clock);
const on=(p,op,options={})=>game.receive(p,{op,id:1,round:1,...options});
const last=(p=a,op)=>p.ws.findLast(m=>!op||m.op===op);
const state=(p=a)=>last(p,'view').game;
const power=atDistance(laneLength,1.17);
on(a,'create',{skin:1});assert.equal(last().why,'busy');assert(!game.busy&&!time.task);
room.dorm.busy=false;room.table.busy=true;
on(a,'create',{skin:1});assert.equal(last().why,'busy');
room.table.busy=false;on(a,'create',{skin:-1});assert.equal(last().why,'invalid');
on(legacy,'create',{skin:0});assert(!game.busy);
on(a,'create',{skin:1});assert(game.busy&&last(b).state==='wait');
on(b,'join',{id:0});assert.equal(last(b).why,'expired');
on(b,'join');assert.equal(state().phase,'ready');assert.equal(state().turn,0);
on(c,'join');assert.equal(last(c).why,'full');
for(const p of [b,c])on(p,'toss',{leg:0,aim:0,power});
on(a,'toss',{round:0,leg:0,aim:0,power});
on(a,'toss',{leg:0,aim:0,power:1.1});
on(b,'input',{leg:0,axis:1,move:99});
advance(200);assert(!state().started);assert.equal(state().xy[2],0);
on(a,'input',{leg:0,armed:true});advance(120);
assert(state().started&&state().armed);
on(a,'toss',{leg:0,aim:0,power,score:9000,caught:42});advance(360);
assert.equal(state().phase,'out');assert.equal(state().score,0);
on(b,'pause');assert.equal(last().state,'pause');
const paused=state();
on(b,'resume');advance(85000);assert.deepEqual(state(),paused);
on(a,'resume');advance(2030);
assert.equal(state().caught,1);assert.equal(state().turn,1);
assert.equal(state().score,170);assert.deepEqual(state(),state(b));
advance(62000);assert.equal(last().state,'end');
assert.equal(state().playTime,60);assert.equal(state().score,170);
on(a,'again');on(a,'again');assert.deepEqual(last().ready,[true,false]);
on(b,'again');assert.equal(state().turn,1);assert.equal(last().round,2);
assert.equal(state().score,0);
on(b,'toss',{leg:0,aim:0,power});advance(500);
assert(!state().started);
game.leave(c);assert(game.busy);
game.leave(b);assert(!game.busy&&!time.task);assert.equal(last().why,'partner');
on(a,'create',{skin:2});advance(90001);
assert(!game.busy&&!time.task);assert.equal(last().why,'timeout');
on(c,'create',{skin:0});on(a,'join',{id:3});advance(51500);
assert(!game.busy&&!time.task);assert.equal(last().why,'timeout');
assert(!legacy.ws.length);
assert(!c.ws.some(m=>m.op==='view'&&m.id===1));
for(const p of [a,b,c])for(const m of p.ws)if(m.op==='view')assert(validSnapshot(m.game));
game.dispose();


const service=roomService({maxRooms:1}),peers=[];
const {port}=await service.listen();
const url='ws://127.0.0.1:'+port+'/';
const wait=async pred=>{
  const end=Date.now()+4500;
  while(!pred()){if(Date.now()>end)throw Error('room timeout');await new Promise(r=>setTimeout(r,10))}
};
try{
  for(let j=0;j<3;j++){
    const c=await connectRoom({url,name:'传盘'+j,code:peers[0]?.code||''});
    assert(c.relay);
    c.listenRelay(m=>{c[m.op==='room'?'lobby':m.op]=m});
    c.listenDorm(m=>{c['dorm'+m.op]=m});
    c.listenParty(m=>{c['party'+m.op]=m});
    peers.push(c);
  }
  const [x,y,z]=peers;
  const send=(p,op,opts={})=>p.send({t:'relay',op,id:p.lobby?.id,round:p.lobby?.round,...opts});
  send(x,'create',{skin:2});await wait(()=>y.lobby?.state==='wait'&&z.lobby);
  z.send({t:'dorm',op:'create',kind:'mahjong'});
  z.send({t:'party',op:'create',kind:'basket'});
  await wait(()=>z.dormerror&&z.partyerror);
  assert.equal(z.dormerror.why,'relay');assert.equal(z.partyerror.why,'relay');
  send(y,'join');await wait(()=>x.view&&y.view);
  assert.equal(x.view.game.turn,0);assert.equal(x.lobby.skin,2);
  const sub=await connectRoom({url,name:'刚下课',code:x.code});peers.push(sub);
  await new Promise(r=>setTimeout(r,70));
  sub.listenRelay(m=>{if(m.op==='room')sub.lobby=m;else if(m.op==='view')sub.view=m});
  await wait(()=>sub.lobby);
  assert.equal(sub.lobby.state,'play');
  send(x,'toss',{leg:0,aim:0,power,points:777});
  await wait(()=>x.view.game.caught&&y.view.game.caught);
  assert.equal(x.view.game.score,170);assert.equal(y.view.game.score,170);
  assert(!z.view&&!sub.view);
  send(y,'pause');await wait(()=>x.lobby.state==='pause');
  y.close();await wait(()=>x.closed&&z.closed&&sub.lobby);
  assert.equal(x.closed.why,'partner');
  x.send({t:'dorm',op:'create',kind:'mahjong'});await wait(()=>x.dormroom);
  send(z,'create',{skin:1});await wait(()=>z.error);
  assert.equal(z.error.why,'busy');
  console.log('PASS relay room, two clocks, pause, score, legacy, no spectator frames, rematch, inactivity, busy tables, late join, departure');
}finally{
  for(const c of peers)c.close();await service.close();
}
