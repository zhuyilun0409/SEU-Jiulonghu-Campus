import {starFlight} from './stars.mjs';
import {kiteSample,sameKite} from '../src/kite/link.js';
import {createServer as http} from 'node:http';
import {createServer as https} from 'node:https';
import {randomInt,randomUUID,randomBytes,createHmac,timingSafeEqual,generateKeyPairSync,privateDecrypt} from 'node:crypto';
import {WebSocketServer,WebSocket} from 'ws';
import {partyTable} from './party.mjs';
import {fairRoom} from './fair.mjs';
import {inkRoom} from './ink.mjs';
import {clubRoom} from './club.mjs';
import {relayRoom} from './relay.mjs';
import {dormRoom} from './dorm.mjs';
import {alphabet,capacity,validCode,validOutfit,nickname,message,pose,protocol,validPassword,proofText} from '../src/online/protocol.js';

const code=()=>Array.from({length:10},()=>alphabet[randomInt(alphabet.length)]).join('');
const send=(socket,packet)=>{
  if(socket.readyState!==WebSocket.OPEN)return;
  if(socket.bufferedAmount>128*1024){socket.terminate();return}
  socket.send(JSON.stringify(packet));
};
const player=p=>({id:p.id,name:p.name,slot:p.slot,outfit:p.outfit,p:p.p,...(p.k?{k:p.k}:{})});

// Chat and credentials never go to disk. The optional per-room verifier
// and failed-attempt window live only until the last member leaves.
function throttled(room,now){
  if(!room.lock)return false;
  const attempts=room.lock.attempts;
  while(attempts.length&&now-attempts[0]>=30000)attempts.shift();
  return attempts.length>=6;
}

export function roomService({tls,secret='',maxRooms=48,origin='',heartbeat=18000,serve,acceptUpgrade}={}){
  const rooms=new Map(),peers=new Set();
  // No database. Discard the transport key and verifier secret with the server.
  const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048,
    publicKeyEncoding:{type:'spki',format:'der'}});
  const transportKey=publicKey.toString('base64'),pepper=randomBytes(32);
  const httpHandler=(req,res)=>{
    const ok=req.url==='/health'&&req.method==='GET';
    if(!ok&&serve)return serve(req,res);
    res.writeHead(ok?200:404,{'Content-Type':'text/plain;charset=utf-8','Cache-Control':'no-store'});
    res.end(ok?'OK\n':'');
  };
  const server=tls?https(tls,httpHandler):http(httpHandler);
  const wss=new WebSocketServer({noServer:true,perMessageDeflate:false,maxPayload:2048,clientTracking:true});
  const maxPeers=maxRooms*capacity+12;
  server.maxConnections=maxPeers+24;
  server.headersTimeout=8000;
  server.on('upgrade',(req,socket,head)=>{
    const from=req.headers.origin;
    const allowed=acceptUpgrade?acceptUpgrade(req):!from||from==='null'||from==='file://'||from===origin;
    if(req.method!=='GET'||peers.size>=maxPeers||!allowed){
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return;
    }
    wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws));
  });
  function broadcast(room,packet,skip){
    for(const peer of room.members)if(peer!==skip)send(peer.ws,packet);
  }
  function depart(p){
    if(!peers.delete(p))return;
    const room=p.room;
    if(!room)return;
    room.members.delete(p);
    if(!room.members.size){room.table.dispose();room.dorm.dispose();room.relay.dispose();room.club.dispose();room.ink.dispose();room.fair.dispose();room.formation.dispose();room.lock?.key.fill(0);rooms.delete(room.code)}
    else{room.table.leave(p,true);room.dorm.leave(p,true);room.relay.leave(p);room.club.leave(p);room.ink.leave(p);room.fair.leave(p);room.formation.leave(p);broadcast(room,{t:'leave',id:p.id})}
  }
  wss.on('connection',ws=>{
    const p={ws,id:randomUUID(),room:null,alive:true,p:null,budget:52,chat:4,time:performance.now()};
    peers.add(p);
    let pending=null;
    const timeout=setTimeout(()=>{if(!p.room)ws.terminate()},15000);
    const reject=reason=>{
      send(ws,{t:'error',reason});ws.close(1008,reason);
    };
    function canCreate(token){
      if(secret&&(token!==secret||rooms.size)){reject('private');return false}
      if(rooms.size>=maxRooms){reject('busy');return false}
      return true;
    }
    function admit({name,outfit,v,party,duel,dorm,kites,relay,club,putt,watch,lantern,post,ascent,bookfight,gala,shuttle,dispatch,ink,fair,football,stars,sprint},room,lock=null){
      if(!room){
        let id;do{id=code()}while(rooms.has(id));
        room={code:id,members:new Set(),lock};
        room.table=partyTable(room,send);
        room.dorm=dormRoom(room,send);
        room.relay=relayRoom(room,send);
        room.club=clubRoom(room,send);
        room.ink=inkRoom(room,send);
        room.fair=fairRoom(room,send);
        room.formation=starFlight(room,send);
        rooms.set(id,room);
      }
      if(room.members.size>=capacity)return reject('full');
      const others=Array.from(room.members,q=>{
        const record=player(q);if(!kites)delete record.k;return record;
      });
      if(others.some(o=>o.name.toLowerCase()===name.toLowerCase()))return reject('name');
      let slot=0;while(others.some(o=>o.slot===slot))slot++;
      Object.assign(p,{room,name,slot,outfit,party,duel,dorm,kites,relay,club,putt,watch,lantern,post,ascent,bookfight,gala,shuttle,dispatch,ink,fair,football,stars,sprint});clearTimeout(timeout);
      send(ws,{t:'welcome',v,code:room.code,id:p.id,slot,others,locked:!!room.lock,...(party?{party:1}:{}),...(duel?{duel:1}:{}),...(dorm?{dorm:1}:{}),...(kites?{kites:1}:{}),...(stars?{stars:1}:{}),...(relay?{relay:1}:{}),...(club?{club:1}:{}),...(putt?{putt:1}:{}),...(watch?{watch:1}:{}),...(lantern?{lantern:1}:{}),...(post?{post:1}:{}),...(ascent?{ascent:1}:{}),...(bookfight?{bookfight:1}:{}),...(gala?{gala:1}:{}),...(shuttle?{shuttle:1}:{}),...(dispatch?{dispatch:1}:{}),...(ink?{ink:1}:{}),...(fair?{fair:1}:{}),...(football?{football:1}:{}),...(sprint?{sprint:1}:{})});
      broadcast(room,{t:'enter',...player(p)});
      room.members.add(p);
      room.table.join(p);room.dorm.join(p);room.relay.join(p);room.club.join(p);room.ink.join(p);room.fair.join(p);
    }
    function handshake(m,now){
      if(pending){
        // Consume the challenge before validating it. Do not reserve a
        // player slot or disclose the roster before successful admission.
        const {guest,room,nonce,token}=pending;
        pending=null;
        if(!room&&!canCreate(token))return;
        if(room&&rooms.get(room.code)!==room)return reject('missing');
        if(room&&throttled(room,now))return reject('cooldown');
        if(m?.t!=='proof'||typeof m.proof!=='string'||!/^[A-Za-z0-9+/]{342}==$/.test(m.proof))return reject('invalid');
        let input;
        try{
          input=privateDecrypt({key:privateKey,oaepHash:'sha256',
            oaepLabel:Buffer.from(proofText(room?.code,nonce))},Buffer.from(m.proof,'base64'));
        }catch{return reject('invalid')}
        const salt=room?.lock.salt??randomBytes(16);
        let key;
        try{
          if(!validPassword(input.toString('latin1')))return reject('format');
          key=createHmac('sha256',pepper).update(salt).update(input).digest();
        }finally{input.fill(0)}
        if(!room)return admit(guest,null,{salt,key,attempts:[]});
        const match=timingSafeEqual(room.lock.key,key);
        key.fill(0);
        if(!match){
          room.lock.attempts.push(now);
          return reject(throttled(room,now)?'cooldown':'password');
        }
        return admit(guest,room);
      }
      if(m?.t!=='join'||m.v!==protocol&&m.v!==1)return reject('version');
      if(m.v===1&&m.locked!=null)return reject('version');
      if(m.locked!==undefined&&typeof m.locked!=='boolean'||Object.hasOwn(m,'password'))return reject('invalid');
      const name=nickname(m.name),outfit=m.outfit??'campus';
      if(!name||!validOutfit(outfit)||m.code!==''&&!validCode(m.code))return reject('invalid');
      const party=m.v===protocol&&m.party===1;
      const guest={name,outfit,v:m.v,party,duel:party&&m.duel===1,dorm:party&&m.dorm===1,kites:party&&m.kites===1,stars:party&&m.kites===1&&m.stars===1,relay:party&&m.relay===1,club:party&&m.club===1,putt:party&&m.club===1&&m.putt===1,watch:party&&m.club===1&&m.watch===1,lantern:party&&m.club===1&&m.lantern===1,post:party&&m.club===1&&m.post===1,ascent:party&&m.club===1&&m.ascent===1,gala:party&&m.club===1&&m.gala===1,bookfight:party&&m.club===1&&m.ascent===1&&m.bookfight===1,shuttle:party&&m.club===1&&m.shuttle===1,dispatch:party&&m.club===1&&m.dispatch===1,ink:party&&m.ink===1,fair:party&&m.fair===1,football:party&&m.club===1&&m.football===1,sprint:party&&m.sprint===1};
      if(!m.code){
        if(!canCreate(m.secret))return;
        if(!m.locked)return admit(guest,null);
        const nonce=randomBytes(32).toString('hex');
        pending={guest,nonce,token:m.secret};
        return send(ws,{t:'challenge',publicKey:transportKey,nonce});
      }
      const room=rooms.get(m.code);
      if(!room)return reject('missing');
      if(!room.lock)return m.locked?reject('unlocked'):admit(guest,room);
      if(m.v!==protocol)return reject('version');
      if(!m.locked)return reject('locked');
      if(throttled(room,now))return reject('cooldown');
      const nonce=randomBytes(32).toString('hex');
      pending={guest,room,nonce};
      send(ws,{t:'challenge',publicKey:transportKey,nonce});
    }
    ws.on('pong',()=>{p.alive=true});
    ws.on('close',()=>{clearTimeout(timeout);pending=null;depart(p)});
    ws.on('error',()=>ws.terminate());
    ws.on('message',(data,binary)=>{
      if(ws.readyState!==WebSocket.OPEN)return;
      const now=performance.now(),elapsed=Math.max(0,now-p.time)/1000;
      p.time=now;p.budget=Math.min(52,p.budget+elapsed*30)-1;p.chat=Math.min(4,p.chat+elapsed*.85);
      if(binary||p.budget<0)return reject('invalid');
      let m;
      try{m=JSON.parse(data.toString())}catch{return reject('invalid')}
      if(!p.room)return handshake(m,now);
      if(p.fair&&m?.t==='fair'){p.room.fair.receive(p,m);return}
      if(p.ink&&m?.t==='ink'){p.room.ink.receive(p,m);return}
      if(p.club&&m?.t==='club'){p.room.club.receive(p,m);return}
      if(p.relay&&m?.t==='relay'){p.room.relay.receive(p,m);return}
      if(p.dorm&&m?.t==='dorm'){p.room.dorm.receive(p,m);return}
      if(p.party&&m?.t==='party'){p.room.table.receive(p,m,now);return}
      if(m?.t==='pose'&&pose(m.p)){
        let k=null;
        if(m.k!=null){
          if(!p.kites||!kiteSample(m.k)||m.p[5]>1||m.p[4]!==0)return reject('invalid');
          // A style determines a texture. Bound rebuilds on other clients
          // independently of the much faster position stream.
          if(!sameKite(p.kStyle,m.k)){
            if(p.kChanged!=null&&now-p.kChanged<900)return;
            p.kStyle=m.k;p.kChanged=now;
          }
          k=m.k;
        }
        const wasFlying=!!p.k;
        p.p=m.p;p.k=k;
        if(p.stars&&(k||wasFlying))p.room.formation.sample(p,m.f===1,!wasFlying,now);
        const packet={t:'pose',id:p.id,p:p.p};
        for(const peer of p.room.members)if(peer!==p)send(peer.ws,k&&peer.kites?{...packet,k}:packet);
        return;
      }
      if(m?.t==='say'||m?.t==='wave'){
        if(p.chat<1){send(ws,{t:'hint',reason:'slow'});return}
        const text=m.t==='wave'?'':message(m.text);
        if(!text&&m.t==='say')return reject('invalid');
        p.chat--;broadcast(p.room,{t:m.t,id:p.id,text});return;
      }
      reject('invalid');
    });
  });
  const timer=setInterval(()=>{
    for(const p of peers){
      if(!p.alive){p.ws.terminate();continue}
      if(p.ws.readyState===WebSocket.OPEN){p.alive=false;p.ws.ping()}
    }
  },heartbeat);
  timer.unref();
  return {
    get count(){return rooms.size},
    listen(port=0,host='127.0.0.1'){
      return new Promise((ok,bad)=>{
        const error=e=>{clearInterval(timer);bad(e)};
        server.once('error',error);
        server.listen(port,host,()=>{server.off('error',error);ok(server.address())});
      });
    },
    close(){
      clearInterval(timer);
      pepper.fill(0);
      for(const p of peers)p.ws.terminate();
      wss.close();
      return new Promise(done=>{server.close(done);server.closeAllConnections()});
    }
  };
}
