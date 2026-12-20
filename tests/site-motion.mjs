// Reproduce the 15 Hz desktop pose cadence in one disposable, unlisted room.
// The two clients share one monotonic clock so there is no clock skew.
import {once} from 'node:events';
import {strict as assert} from 'node:assert';
import {setTimeout as wait} from 'node:timers/promises';
import {WebSocket} from 'ws';
import {protocol,validCode} from '../src/online/protocol.js';

const origin=new URL(process.env.CAMPUS_SITE).origin, sockets=[];
const start=performance.now(),now=()=>performance.now()-start;
const count=150, sent=new Map(), delays=[],received=[];
async function open(name,code=''){
  const ws=new WebSocket(origin.replace(/^http/,'ws')+'/rooms',{origin,handshakeTimeout:16000});
  sockets.push(ws);ws.on('error',e=>console.log('WS',e.message));
  const connected=now();
  await once(ws,'open');
  const opened=now();
  ws.send(JSON.stringify({t:'join',name,v:protocol,code}));
  const [body]=await once(ws,'message',{signal:AbortSignal.timeout(12000)});
  const hello=JSON.parse(body.toString());
  assert.equal(hello.t,'welcome');assert(validCode(hello.code));
  console.log('Open / join ms',Math.round(opened-connected),Math.round(now()-opened));
  return {ws,code:hello.code};
}
function stats(values){
  if(!values.length)return null;
  const order=values.slice().sort((a,b)=>a-b);
  return [0,.5,.95,1].map(n=>Math.round(order[Math.round((order.length-1)*n)]));
}
try{
  const a=await open('北门');
  const b=await open('湖畔',a.code);
  b.ws.on('message',s=>{
    const {t,p}=JSON.parse(s.toString());
    if(t!=='pose')return;
    const i=Math.round((p[0]-370)*10),arrival=now();
    assert(sent.has(i));delays.push(arrival-sent.get(i));received.push(arrival);
  });
  for(let i=0;i<count;i++){
    sent.set(i,now());
    a.ws.send(JSON.stringify({t:'pose',p:[370+i/10,.6,-647,1.3,1.5,0,0,0,0,0,0xffffff]}));
    await wait(67);
  }
  const end=now();
  while(delays.length<count&&now()-end<10500)await wait(75);
  console.log('Received',delays.length,'/',count,'min/median/p95/max milliseconds');
  console.log('Overall',stats(delays),'start',stats(delays.slice(0,35)),'end',stats(delays.slice(-35)));
  console.log('Update interval',stats(received.slice(1).map((n,i)=>n-received[i])));
  assert.equal(delays.length,count);
}finally{for(const ws of sockets)ws.terminate()}
