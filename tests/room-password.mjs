// Disposable rooms only. Confirm admission and isolation without a renderer.
import assert from 'node:assert/strict';
import {randomInt,publicEncrypt} from 'node:crypto';
import {once} from 'node:events';
import {WebSocket} from 'ws';
import {roomService} from '../server/room.mjs';
import {sameSite} from '../server/static.mjs';
import {protocol,publicOrigin,appProtocol,proofText} from '../src/online/protocol.js';
import {answerChallenge,roomPassword} from '../src/online/password.js';
import {targetFor} from '../src/online/targets.js';

const password='Gx'+randomInt(10,100);
for(const s of ['','123','12345','    ','0 13','abcd\n','中文测试','abcd ','A?_1','１２３４','éAb1',1234])assert.throws(()=>roomPassword(s));
for(const s of ['0042','aBCd','x3E8','0123'])assert.equal(roomPassword(s),s);
const official=targetFor({hosted:false,join:true,text:publicOrigin+'/#ABCDF-KLMNP'});
assert.equal(official.code,'ABCDFKLMNP');
assert.equal(official.invite,publicOrigin+'/');
assert.equal(official.subprotocol,appProtocol);
assert.equal(official.url,publicOrigin.replace('https:','wss:')+'/rooms/app');
assert.throws(()=>targetFor({hosted:true,join:true,origin:publicOrigin,text:'https://unrelated.example/#ABCDF-KLMNP'}));
assert.throws(()=>targetFor({hosted:true,join:true,origin:publicOrigin,text:'https://unrelated.example/#garbage#ABCDF-KLMNP'}));
assert.throws(()=>targetFor({hosted:true,join:true,origin:publicOrigin,text:publicOrigin+'/#ABCDF-KLMNP?pin=1234'}));
assert.equal(targetFor({hosted:false,join:true,custom:true,text:'ws://127.0.0.1:8976/#ABCDF-KLMNP'}).code,official.code);
assert.equal(sameSite({url:'/rooms/app',headers:{origin:'null',host:'localhost','sec-websocket-protocol':appProtocol}}),true);
assert.equal(sameSite({url:'/rooms/app',headers:{origin:'https://unrelated.example',host:'localhost','sec-websocket-protocol':appProtocol}}),false);
assert.equal(sameSite({url:'/rooms/app',headers:{origin:'null',host:'localhost'}}),false);
assert.equal(sameSite({url:'/rooms',headers:{origin:'null',host:'localhost'}}),false);
const hub=roomService({maxRooms:3}),addr='ws://127.0.0.1:'+(await hub.listen()).port;
const clients=[];
const wait=ms=>new Promise(done=>setTimeout(done,ms));
async function handshake(name,code='',locked=true,options={}){
  const ws=new WebSocket(addr);
  clients.push(ws);
  const queue=[],pending=[];
  ws.on('message',buf=>{
    const raw=buf.toString();
    assert(!raw.includes(JSON.stringify(password)));
    const msg=JSON.parse(raw);
    assert(!Object.hasOwn(msg,'key')&&!Object.hasOwn(msg,'proof')&&!Object.hasOwn(msg,'password'));
    if(pending.length)pending.shift()(msg);else queue.push(msg);
  });
  const read=()=>new Promise((resolve,reject)=>{
    if(queue.length)return resolve(queue.shift());
    const timer=setTimeout(()=>reject(Error('handshake timeout')),4500);
    pending.push(m=>{clearTimeout(timer);resolve(m)});
  });
  const send=m=>ws.send(JSON.stringify(m));
  await once(ws,'open');
  send({t:'join',name,code,v:protocol,...(locked?{locked:true}:{}),...options});
  return {ws,read,send,queue,first:await read()};
}
const err=(packet,reason)=>assert.deepEqual(packet,{t:'error',reason});
const solution=(peer,room='',pass=password)=>answerChallenge(pass,room,peer.first);
async function submit(peer,reply){peer.send(reply);return peer.read()}
async function close(peer){const end=once(peer.ws,'close');peer.ws.close();await end}
try{
  const alice=await handshake('房主');
  assert.deepEqual(Object.keys(alice.first).sort(),['nonce','publicKey','t']);
  assert.equal(hub.count,0);
  // The server enforces exactly four alphanumerics even for non-UI clients.
  async function invalidCode(input,room=''){
    const peer=await handshake('格式错误',room);
    const proof=publicEncrypt({key:Buffer.from(peer.first.publicKey,'base64'),format:'der',type:'spki',
      oaepHash:'sha256',oaepLabel:Buffer.from(proofText(room,peer.first.nonce))},Buffer.from(input));
    err(await submit(peer,{t:'proof',proof:proof.toString('base64')}),'format');
  }
  for(const s of ['123','A3bc5','12.4',' 汉字 '])await invalidCode(s);
  assert.equal(hub.count,0);
  const hostKey=await solution(alice);
  const welcome=await submit(alice,hostKey);
  const code=welcome.code;
  assert(welcome.locked&&welcome.t==='welcome'&&!JSON.stringify(welcome).includes(hostKey.proof));
  await invalidCode('12_4',code);
  assert.equal(hub.count,1);
  err((await handshake('路过',code,false)).first,'locked');
  err((await handshake('旧版',code,false,{v:1})).first,'version');
  err((await handshake('手误','',false,{password:'1234'})).first,'invalid');
  err((await handshake('手误','',false,{locked:'yes'})).first,'invalid');
  const incomplete=await handshake('未完成',code);
  err(await submit(incomplete,{t:'join',v:protocol,name:'改名',code,locked:false}),'invalid');
  const wrong=await handshake('小林',code);
  err(await submit(wrong,await solution(wrong,code,password.toLowerCase())),'password');
  const forged=await handshake('小林',code);
  err(await submit(forged,hostKey),'invalid');
  assert.deepEqual(alice.queue,[]);
  const bob=await handshake('小林',code);
  const proof=await solution(bob,code);
  const joined=await submit(bob,proof);
  assert(joined.locked&&joined.t==='welcome');
  assert.equal(joined.slot,1);assert.equal(joined.others.length,1);
  assert.equal((await alice.read()).id,joined.id);
  const replay=await handshake('另一人',code);
  assert.notEqual(bob.first.nonce,replay.first.nonce);
  err(await submit(replay,proof),'invalid');
  const other=await handshake('第二间');
  assert.notEqual(other.first.nonce,alice.first.nonce);
  const pending=await handshake('晚到',code);
  await close(alice);
  assert.equal((await bob.read()).t,'leave');
  const carol=await handshake('小李',code);
  const accepted=await submit(carol,await solution(carol,code));
  assert.equal(accepted.others[0].id,joined.id);
  assert.equal((await bob.read()).t,'enter');
  await close(bob);await close(carol);
  err(await submit(pending,await solution(pending,code)),'missing');
  assert.equal(hub.count,0);
  const next=await submit(other,await solution(other));
  for(let i=1;i<=6;i++){
    const peer=await handshake('新同学',next.code);
    err(await submit(peer,await solution(peer,next.code,'0000')),i===6?'cooldown':'password');
  }
  err((await handshake('等一等',next.code)).first,'cooldown');
  const ordinary=await handshake('自由房','',false);
  assert.equal(ordinary.first.locked,false);
  err((await handshake('有密码',ordinary.first.code)).first,'unlocked');
  const old=await handshake('老同学',ordinary.first.code,false,{v:1});
  assert.equal(old.first.v,1);assert.equal(old.first.others.length,1);
  assert.equal((await ordinary.read()).t,'enter');
  await close(other);await close(old);await close(ordinary);
  // Correct answers can arrive concurrently after a room fills up.
  for(const pin of ['0042','TeSt']){
    const owner=await handshake('满房测试');
    const first=await submit(owner,await solution(owner,'',pin));
    const group=await Promise.all(Array.from({length:6},(_,i)=>handshake('组员'+i,first.code)));
    const admitted=await Promise.all(group.map(async p=>submit(p,await solution(p,first.code,pin))));
    assert.equal(admitted.filter(m=>m.reason==='full').length,1);
    assert.deepEqual(admitted.filter(m=>m.t==='welcome').map(m=>m.slot).sort(),[1,2,3,4,5]);
    err((await handshake('仅探问',first.code,false)).first,'locked');
    await Promise.all(group.filter((p,i)=>admitted[i].t==='welcome').map(close));
    await close(owner);
  }
  for(let i=0;i<40&&hub.count;i++)await wait(15);
  assert.equal(hub.count,0);
  console.log('PASS 4 alphanumerics, no roster before proof, old clients, missing/wrong pass, replay rejection, throttling, host departure, concurrent capacity, cleanup, open rooms, local app endpoint');
}finally{
  for(const ws of clients)ws.terminate();
  await hub.close();
}
