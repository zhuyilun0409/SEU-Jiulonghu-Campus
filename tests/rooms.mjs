import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {WebSocket} from 'ws';
import {roomService} from '../server/room.mjs';
import {message,validCode,nickname,endpoint,invitation,pretty,capacity,protocol} from '../src/online/protocol.js';
import {once} from 'node:events';
import {outfits,roomOutfit} from '../src/online/outfits.js';
for(const id in outfits)assert(roomOutfit(id).female.outfit);
const lan=endpoint('192.168.1.3:8787');
assert.equal(lan,'ws://192.168.1.3:8787/');
assert.equal(endpoint('wss://game.example.edu/room'),'wss://game.example.edu/room');
for(const u of ['http://localhost','ws://203.0.113.1','ws://localhost.example.org','wss://evil@host','wss://localhost/?name=me','file:///etc/hosts'])assert.throws(()=>endpoint(u));
assert(!nickname('<bad>'));assert(!nickname('一'.repeat(13)));
assert.equal(message(' 同学\n你好！ '),'同学 你好！');assert(!message('a'.repeat(101)));
const tls=process.env.ROOM_KEY&&{key:readFileSync(process.env.ROOM_KEY),cert:readFileSync(process.env.ROOM_CERT)};
const service=roomService({tls,maxRooms:2});
const {port}=await service.listen(),address=(tls?'wss':'ws')+'://127.0.0.1:'+port+'/';
const p=[370,.6,-647,1.3,3.1,2,0,0,0,0,0xffffff];
const clients=[];
const send=(ws,m)=>ws.send(JSON.stringify(m));
async function join(name,code='',error,version=protocol,outfit){
 const ws=new WebSocket(address,tls?{ca:tls.cert}:{});
 clients.push(ws);
 const q=[],wait=[];
 ws.on('message',raw=>{
   const packet=JSON.parse(raw);
   if(wait.length)wait.shift()(packet);
   else q.push(packet);
 });
 const read=()=>new Promise((ok,bad)=>{
   if(q.length)return ok(q.shift());
   const timeout=setTimeout(()=>bad(Error('Room timeout')),4000);
   wait.push(m=>{clearTimeout(timeout);ok(m)});
 });
 await once(ws,'open');send(ws,{t:'join',code,name,v:version,outfit});
 const m=await read();
 if(error){assert.deepEqual(m,{t:'error',reason:error});return}
 assert(m.others?.every(p=>Object.hasOwn(outfits,p.outfit)));
 assert.equal(m.t,'welcome');assert(validCode(m.code));assert.equal(m.v,protocol);
 return {...m,ws,read,send:o=>send(ws,o),async next(t){
    for(let i=0;i<20;i++){const packet=await read();if(packet.t===t)return packet}
    throw Error('No packet of type '+t);
 }};
}
try{
 const a=await join('桂花鸭'),{code}=a;
 assert.deepEqual(invitation(address+'#'+pretty(code)),{url:address,code});
 await join('张三','1111111111','invalid');
 await join('张三','', 'version',99);
 await join('桂花鸭',code,'name');
 await join('无效造型',code,'invalid',protocol,'other');
 await join('缺少造型',code,'invalid',protocol,{outfit:'club'});
 const b=await join('今雨',code);
 assert.equal((await a.next('enter')).id,b.id);
 assert.deepEqual(b.others.map(x=>x.id),[a.id]);
 a.send({t:'pose',p});
 assert.deepEqual(await b.read(),{t:'pose',id:a.id,p});
 const c=await join('无关房间');
 b.send({t:'say',text:'九曲桥见！'});
 for(const dest of [a,b])assert.deepEqual(await dest.read(),{t:'say',id:b.id,text:'九曲桥见！'});
 c.send({t:'wave'});
 assert.equal((await c.read()).id,c.id);
 await join('第三间','','busy');
 const members=[];
 for(let i=2;i<capacity;i++){
   const other=await join('同学'+i,code);
   assert.deepEqual(other.others[0].p,p);
   assert.equal(other.others.length,i);
   members.push(other);
 }
 await join('第七人',code,'full');
 b.send({t:'pose',p:[null,...p.slice(1)]});
 assert.equal((await b.next('error')).reason,'invalid');
 assert.equal((await a.next('leave')).id,b.id);
 const back=await join('今雨',code);assert.equal(back.slot,b.slot);
 for(let i=0;i<6;i++)back.send({t:'say',text:'测一测'});
 assert.equal((await back.next('hint')).reason,'slow');
 for(const x of [back,a,...members])x.ws.close();
 for(let i=0;i<100&&service.count!==1;i++)await new Promise(ok=>setTimeout(ok,10));
 assert.equal(service.count,1);await join('重进',code,'missing');
 console.log('PASS',tls?'WSS':'WS','two private rooms, capacity, pose, Unicode chat, wave, replay isolation, leave, invalid packets, throttling and cleanup');
}finally{
 for(const ws of clients)ws.terminate();
 await service.close();
}
