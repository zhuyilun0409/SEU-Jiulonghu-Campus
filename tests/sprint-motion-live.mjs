// Single renderer, three real WebSocket connections, no second renderer
// competing for the same graphics queue. Compare the authority's positions
// with those submitted to the actual campus renderer on the very same frames.
import assert from 'node:assert/strict';
import {pair} from './party-pair.mjs';
import {connectRoom} from '../src/online/connection.js';
import {sprintClient} from '../src/party/sprint.js';
import {useGifts,followTrail} from './rush-drive.mjs';

const {client,shot,errors,close}=await pair('.tmp/motion-live');
const peers=[];
try{
  const p=await client('夏禾');
  const addr=await p.evaluate(()=>({code:qa.online.room.code,url:qa.online.room.url}));
  await p.evaluate(()=>{
    Object.assign(qa.state,{cycle:false,weather:0,frameLimit:60});
    const fr=qa.party.frame;
    window.steps=[];
    qa.party.frame=(t,dt)=>{
      fr(t,dt);
      const g=qa.party.game,position=qa.actor.root.position;
      if(g?.phase==='live'&&g.elapsed>.46)steps.push([t,g.players[0].d,position.x,position.z,g.players[0].badges,g.players[0].hits]);
    };
  });
  for(const [i,name] of ['南枝','小雨'].entries()){
    const c=await connectRoom({...addr,name});peers.push(c);let race;
    c.listenParty(m=>{
      if(m.op==='room'){
        if(m.underway&&m.index>=0)race=sprintClient(m);
        else if(m.index<0&&!m.underway)c.send({t:'party',op:'join',id:m.id});
      }
      if(m.op==='run'){
        if(!race?.receive(m)){errors.push('sync');return}
        const moves=i?followTrail(race.view):useGifts(race.view);
        if(moves.length)c.send({t:'party',op:'input',id:m.id,input:{moves}});
      }
    });
  }
  await p.keyboard.press('o');await p.click('[data-mode="rush"]');await p.click('#cupGo');
  await p.waitForFunction(()=>qa.party.table?.names.length===3);
  await p.click('#cupGo');await p.waitForFunction(()=>qa.party.game?.phase==='live');
  await p.waitForTimeout(1800);await p.keyboard.press('a');await p.keyboard.press('Space');
  await p.waitForTimeout(1100);await p.keyboard.press('d');
  await p.waitForTimeout(360);await shot(p,'run');
  await p.waitForFunction(()=>qa.party.game.elapsed>10.2);
  const data=await p.evaluate(()=>window.steps);
  let raw=0,visible=0;
  for(let i=1;i<data.length;i++){
    const [,d,x,z]=data[i],[,prev,a,b]=data[i-1];
    if(Math.abs(d-prev)<.00001)raw++;
    if(Math.hypot(x-a,z-b)<.00001)visible++;
  }
  const hz=+(1000*(data.length-1)/(data.at(-1)[0]-data[0][0])).toFixed(2);
  console.log({frames:data.length,hz,raw,visible});
  assert(data.length>100);
  if(hz>43)assert(visible<raw*.5);
  assert.deepEqual(errors,[]);
  console.log('PASS real motion, no peer divergence');
}finally{for(const c of peers)c.close();await close()}
