import {createServer as http} from 'node:http';
import {createServer as https} from 'node:https';
import {randomInt,randomUUID} from 'node:crypto';
import {WebSocketServer,WebSocket} from 'ws';
import {alphabet,capacity,validCode,validOutfit,nickname,message,pose,protocol} from '../src/online/protocol.js';

const code=()=>Array.from({length:10},()=>alphabet[randomInt(alphabet.length)]).join('');
const send=(socket,packet)=>{
  if(socket.readyState!==WebSocket.OPEN)return;
  if(socket.bufferedAmount>128*1024){socket.terminate();return}
  socket.send(JSON.stringify(packet));
};
const player=p=>({id:p.id,name:p.name,slot:p.slot,outfit:p.outfit,p:p.p});

// An ephemeral relay. Only the latest pose and handshake are retained.
// Clients bring their own geometry. Room codes never appear in HTTP logs.
export function roomService({tls,secret='',maxRooms=48,origin='',heartbeat=18000}={}){
  const rooms=new Map(),peers=new Set();
  const httpHandler=(req,res)=>{
    const ok=req.url==='/health'&&req.method==='GET';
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
    if(req.method!=='GET'||peers.size>=maxPeers||from&&from!=='null'&&from!=='file://'&&from!==origin){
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
    if(!room.members.size)rooms.delete(room.code);
    else broadcast(room,{t:'leave',id:p.id});
  }
  wss.on('connection',ws=>{
    const p={ws,id:randomUUID(),room:null,alive:true,p:null,budget:52,chat:4,time:performance.now()};
    peers.add(p);
    const timeout=setTimeout(()=>{if(!p.room)ws.terminate()},8500);
    const reject=reason=>{
      send(ws,{t:'error',reason});ws.close(1008,reason);
    };
    ws.on('pong',()=>{p.alive=true});
    ws.on('close',()=>{clearTimeout(timeout);depart(p)});
    ws.on('error',()=>ws.terminate());
    ws.on('message',(data,binary)=>{
      if(ws.readyState!==WebSocket.OPEN)return;
      const now=performance.now(),elapsed=Math.max(0,now-p.time)/1000;
      p.time=now;p.budget=Math.min(52,p.budget+elapsed*30)-1;p.chat=Math.min(4,p.chat+elapsed*.85);
      if(binary||p.budget<0)return reject('invalid');
      let m;
      try{m=JSON.parse(data.toString())}catch{return reject('invalid')}
      if(!p.room){
        if(m?.t!=='join'||m.v!==protocol)return reject('version');
        const name=nickname(m.name),outfit=m.outfit??'campus';
        if(!name||!validOutfit(outfit)||m.code!==''&&!validCode(m.code))return reject('invalid');
        let room=rooms.get(m.code);
        if(!m.code){
          if(secret&&(secret!==m.secret||rooms.size))return reject('private');
          if(rooms.size>=maxRooms)return reject('busy');
          let id;do{id=code()}while(rooms.has(id));
          room={code:id,members:new Set()};rooms.set(id,room);
        }
        if(!room)return reject('missing');
        if(room.members.size>=capacity)return reject('full');
        const others=Array.from(room.members,player);
        if(others.some(o=>o.name.toLowerCase()===name.toLowerCase()))return reject('name');
        let slot=0;while(others.some(o=>o.slot===slot))slot++;
        Object.assign(p,{room,name,slot,outfit});clearTimeout(timeout);
        send(ws,{t:'welcome',v:protocol,code:room.code,id:p.id,slot,others});
        broadcast(room,{t:'enter',...player(p)});
        room.members.add(p);return;
      }
      if(m?.t==='pose'&&pose(m.p)){
        p.p=m.p;broadcast(p.room,{t:'pose',id:p.id,p:p.p},p);return;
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
      for(const p of peers)p.ws.terminate();
      wss.close();
      return new Promise(done=>{server.close(done);server.closeAllConnections()});
    }
  };
}
