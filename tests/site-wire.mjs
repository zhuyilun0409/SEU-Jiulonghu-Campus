// Test the public contract through the actual application URL. No login
// cookies, project credentials or saved profiles are sent to the game.
import {once} from 'node:events';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {WebSocket} from 'ws';
import {roomService} from '../server/room.mjs';
import {staticFiles,sameSite} from '../server/static.mjs';
import {protocol,validCode} from '../src/online/protocol.js';

const clients=[];
let hub,cert,base=process.env.CAMPUS_SITE;
if(!base){
  const tls=process.env.ROOM_KEY&&{key:readFileSync(process.env.ROOM_KEY),cert:readFileSync(process.env.ROOM_CERT)};
  cert=tls?.cert;
  hub=roomService({tls,serve:staticFiles('output/site-rooms/public'),acceptUpgrade:sameSite});
  base=(tls?'https':'http')+'://127.0.0.1:'+(await hub.listen()).port+'/';
}
const origin=new URL(process.env.CAMPUS_ORIGIN||base).origin;
const endpoint=new URL(base).origin.replace(/^http/,'ws')+'/rooms';
const options={origin,handshakeTimeout:14000,...(cert?{ca:cert}:{})};
const packet=async socket=>{
  const [data]=await once(socket,'message',{signal:AbortSignal.timeout(12000)});
  return JSON.parse(data.toString());
};
const send=(socket,payload)=>socket.send(JSON.stringify(payload));
async function join(name,code=''){
  const ws=new WebSocket(endpoint,options);
  clients.push(ws);
  ws.on('error',e=>console.error(e.message));
  await once(ws,'open');
  send(ws,{t:'join',code,name,v:protocol});
  const hello=await packet(ws);
  assert.equal(hello.t,'welcome');assert(validCode(hello.code));
  if(code)assert.equal(code,hello.code);
  return {ws,...hello};
}

try{
  if(hub){
    const alias='https://seu-jiulonghu.poteto.best';
    const accepts=(origin,url='/rooms')=>sameSite({url,headers:{host:'app-example.poteto.best',origin}},alias);
    assert(accepts(alias));
    assert(!accepts(alias,'/'));
    assert(!accepts(alias+'.example.org'));
    assert(!accepts('https://somebody.poteto.best'));
    assert(!accepts('null'));
    assert(!accepts(undefined));
    assert(!sameSite({url:'/rooms',headers:{host:'localhost',origin:'null'}}));
    assert(!sameSite({url:'/',headers:{host:'localhost',origin:'http://localhost'}}));
    assert(!sameSite({url:'/rooms',headers:{host:'localhost',origin:'https://example.org'}}));
  }
  const a=await join('松风'),enter=packet(a.ws);
  const b=await join('银杏',a.code);
  assert.equal((await enter).id,b.id);assert.equal(b.others[0].id,a.id);
  const samples=[];
  for(let i=0;i<12;i++){
    const p=[370+i,.6,-647,1.3,3.1,2,0,0,0,0,0xffffff];
    const start=performance.now();
    const got=packet(b.ws);send(a.ws,{t:'pose',p});
    assert.deepEqual((await got).p,p);samples.push(performance.now()-start);
    await new Promise(done=>setTimeout(done,90));
  }
  samples.sort((a,b)=>a-b);
  console.log('PASS',endpoint.startsWith('wss:')?'WSS':'WS','join and movement, relay ms median/max',
    samples[6].toFixed(1),samples[11].toFixed(1));
  // Cross two 18-second heartbeat intervals and confirm both sockets still work.
  await new Promise(done=>setTimeout(done,39000));
  const recipients=Promise.all([packet(a.ws),packet(b.ws)]);
  send(b.ws,{t:'say',text:'湖边见'});
  for(const msg of await recipients)assert.deepEqual(msg,{t:'say',id:b.id,text:'湖边见'});
  const left=packet(a.ws);b.ws.close();assert.equal((await left).t,'leave');
  console.log('PASS idle heartbeats, chat and leave');
}finally{
  for(const ws of clients)ws.terminate();
  await hub?.close();
}
