import assert from 'node:assert/strict';
import {dormRoom} from '../server/dorm.mjs';
import {partyTable} from '../server/party.mjs';
import {seats} from '../src/dorm-games/match.js';
import {connectRoom} from '../src/online/connection.js';
import {roomService} from '../server/room.mjs';

let largest=0,packets=0;
function simulate(kind,n,rounds,leave){
  const people=Array.from({length:5},(_,i)=>({dorm:i!==4,party:true,id:String(i),ws:i,name:'夏'.repeat(11)+i}));
  const room={members:new Set(people)};
  const inbox=people.map(()=>({}));
  function send(i,m){
    if(m.t==='dorm'){
      assert.notEqual(i,4);
      if(m.op==='deal'){
        packets++;
        assert(i<n);
        const {g,index}=m;
        assert.equal(index,i);
        assert(!('stock' in g)&&!('queue' in g)&&!('spent' in g));
        if(g.phase!=='over'){
          for(const [j,p] of g.players.entries()){
            assert.equal(p.hand.length,i===j?p.count:0);
            if(p.melds&&i!==j)for(const x of p.melds)if(x.type==='hidden')assert.equal(x.cards.length,0);
          }
          if(g.kind==='mahjong'&&g.turn!==i){assert(!g.drawn);assert(!g.choices.length);assert(!g.bid)}
          if(g.phase==='bid')assert(!g.kitty.length);
        }
      }
    }
    const s=JSON.stringify(m);
    largest=Math.max(largest,s.length);assert(s.length<8192);
    inbox[i][m.op]=JSON.parse(s);
  }
  let task=null;
  const fake={schedule:(call,ms)=>task={call,ms},unschedule:h=>{if(h===task)task=null}};
  const party=room.table=partyTable(room,send);
  const table=room.dorm=dormRoom(room,send,fake);
  const doIt=(i,op,extra={})=>table.receive(people[i],{id:inbox[i].room?.id,number:inbox[i].room?.number,op,...extra});
  doIt(0,'create',{kind});assert(table.busy);
  assert.equal(inbox[3].room.index,-1);
  party.receive(people[0],{op:'create',mode:'basket'},0);
  assert.equal(inbox[0].error.why,'dorm');assert(!party.busy);
  doIt(0,'start');assert.equal(inbox[0].error.why,'few');
  for(let i=1;i<n;i++)doIt(i,'join');
  doIt(1,'start');assert.equal(inbox[1].error.why,'invalid');
  if(n===3&&kind==='landlord'){doIt(3,'join');assert.equal(inbox[3].error.why,'full')}
  doIt(0,'start');
  assert.equal(inbox[0].room.state,'play');
  doIt(0,'act',{seq:-1,action:{type:'pass'}});assert.equal(inbox[0].error.why,'illegal');
  doIt(0,'act',{seq:0,action:{type:'discard',id:-1}});assert.equal(inbox[0].error.why,'illegal');
  doIt(1,'act',{seq:0,action:{type:'bid',n:3}});assert.equal(inbox[1].error.why,'illegal');
  if(n<4){doIt(3,'join');assert.equal(inbox[3].error.why,'running');assert(!inbox[3].deal)}
  let first=0;
  if(leave){table.leave(people[0],true);first=1;assert.equal(inbox[1].room.host,'1')}
  for(let r=1;r<=rounds;r++){
    assert.equal(inbox[first].room.number,r);
    if(r>1)for(let i=first;i<n;i++)doIt(i,'auto',{auto:true});
    for(let step=0;inbox[first].room.state==='play';step++){
      assert(step<330);
      const before=inbox[first].deal;
      assert(task);
      task.call();
      assert(inbox[first].deal.g.seq>before.g.seq);
    }
    assert.equal(inbox[first].room.state,'over');
    const view=inbox[first].deal;
    assert.equal(view.total.reduce((a,b)=>a+b,0),0);
    assert.equal(view.g.phase,'over');
    if(kind==='mahjong'){
      assert(view.g.winner<0||view.g.scored.core>=8);
      assert.equal(view.g.handNo,(r-1)%16);
    }
    if(r<rounds)for(let i=first;i<n;i++)doIt(i,'ready',{ready:true});
  }
  task.call();assert(!table.busy);assert(!task);
  party.receive(people[0],{op:'create',mode:'basket'},0);
  assert(party.busy);doIt(1,'create',{kind});assert.equal(inbox[1].error.why,'busy');
  party.dispose();table.dispose();
}
for(const kind of ['mahjong','landlord']){
  for(let i=2;i<=seats(kind);i++)simulate(kind,i,17,false);
  simulate(kind,seats(kind),4,true);
}
console.log('PASS dorm host turn validation, timeouts, bot takeover, seat privacy, room exclusion, rematches',packets,'private views. Largest packet:',largest);

const service=roomService({maxRooms:1}),peers=[];
const {port}=await service.listen();
const url='ws://127.0.0.1:'+port+'/';
const wait=async pred=>{
  const end=Date.now()+4500;
  while(!pred()){if(Date.now()>end)throw Error('room timeout');await new Promise(r=>setTimeout(r,15))}
};
try{
  for(let j=0;j<5;j++){
    const c=await connectRoom({url,name:'室友'+j,code:peers[0]?.code||''});
    assert(c.dorm);c.listenDorm(m=>{c[m.op==='room'?'lobby':m.op]=m});
    peers.push(c);
  }
  const cmd=(i,op,o={})=>peers[i].send({t:'dorm',id:peers[i].lobby?.id,op,number:peers[i].lobby?.number,...o});
  cmd(0,'create',{kind:'mahjong'});
  await wait(()=>peers.every(x=>x.lobby));
  for(let i=1;i<4;i++){cmd(i,'join');await wait(()=>peers[i].lobby.index===i)}
  cmd(0,'start');
  await wait(()=>peers.slice(0,4).every(x=>x.deal));
  assert(!peers[4].deal);
  const id=peers[0].deal.g.players[0].hand[0];
  cmd(0,'act',{seq:0,action:{type:'discard',id}});
  await wait(()=>peers[3].deal.g.seq===1);
  for(let i=0;i<4;i++){
    const {g}=peers[i].deal;
    assert.equal(g.players[0].river[0],id);
    assert(g.players.every((p,j)=>p.hand.length===(j===i?p.count:0)));
  }
  peers[0].close();await wait(()=>peers[1].lobby.auto[0]);
  assert.equal(peers[1].lobby.host,peers[1].self);
  for(let i=1;i<=3;i++)cmd(i,'leave');
  await wait(()=>peers[4].closed);assert(!peers[4].deal);
  console.log('PASS four seats and a bystander on real loopback sockets, shared discard, new host, clean exit');
}finally{
  for(const c of peers)c.close();await service.close();
}
