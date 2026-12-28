import {validFormation} from '../kite/stars.js';
import {kiteSample} from '../kite/link.js';
import {capacity,validCode,validOutfit,protocol,pose,nickname,message,reasons,pretty} from './protocol.js';
import {answerChallenge} from './password.js';
const validId=id=>typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id);
const validSlot=n=>Number.isInteger(n)&&n>=0&&n<capacity;
const member=m=>validId(m?.id)&&validSlot(m.slot)&&validOutfit(m.outfit??'campus')&&nickname(m.name)&&(!m.p||pose(m.p));
const unavailable='连接失败，请确认房间服务已启动、地址正确，并检查网络。';

// Created only by a deliberate lobby action. There is no connection, retry
// loop or room discovery in the single-player path.
export function connectRoom({url,code,name,outfit='campus',invite=url,secret='',embedded=false,password='',subprotocol,phones=[],seal},signal){
  return new Promise((resolve,reject)=>{
    const players=new Map(),history=[];
    let fair=false,fairTable=null,fairListener=null;
    let ink=false,inkTable=null,inkListener=null;
    let club=false,clubTable=null;const clubListeners=new Map();
    let relay=false,relayTable=null,relayListener=null;
    let stars=false,starMap=null,kites=false,party=false,table=null,listener=null;
    let dorm=false,dormTable=null,dormListener=null;
    const locked=!!password;
    let self='',slot=0,room='',live=null,closed=false,failure='',reason='',socket,challenged=false,answered=false;
    const event=packet=>{
      if(live)live(packet);
      else if(packet.t!=='pose'){history.push(packet);if(history.length>50)history.shift()}
    };
    function stop(){
      if(closed)return;
      closed=true;clearTimeout(timer);password='';secret='';
      signal?.removeEventListener('abort',cancel);
      if(socket?.readyState<2)socket.close();
      if(embedded)window.webkit?.messageHandlers?.roomHost?.postMessage('stop').catch(()=>{});
      if(!self)reject(Object.assign(Error(failure||unavailable),{reason}));
      else{
        fairListener?.({op:'disconnect'});inkListener?.({op:'disconnect'});listener?.({op:'disconnect'});dormListener?.({op:'disconnect'});relayListener?.({op:'disconnect'});
        for(const fn of clubListeners.values())fn({op:'disconnect'});
        event({t:'disconnect',text:failure||'与房间的连接已断开'});
      }
    }
    function cancel(){failure='已取消连接';stop()}
    const timer=setTimeout(()=>{failure='等待房间超时，请检查地址和网络。';stop()},18000);
    if(signal?.aborted){cancel();return}
    signal?.addEventListener('abort',cancel,{once:true});
    function send(packet){
      if(!socket||socket.readyState!==WebSocket.OPEN||socket.bufferedAmount>64000)return false;
      socket.send(JSON.stringify(packet));return true;
    }
    function peer(m){return {id:m.id,slot:m.slot,outfit:m.outfit??'campus',name:nickname(m.name),p:m.p??null,k:kiteSample(m.k)?m.k:null}}
    function receive(m){
      if(!m||typeof m!=='object')return;
      if(m.t==='error'){reason=typeof m.reason==='string'?m.reason:'';failure=Object.hasOwn(reasons,reason)?reasons[reason]:unavailable;stop();return}
      if(!self){
        if(m.t==='challenge'&&locked&&!challenged){
          challenged=true;
          answerChallenge(password,code,m,seal).then(packet=>{
            if(closed)return;
            answered=send(packet);
            if(!answered)stop();
          }).catch(e=>{failure=e?.message||'无法验证房间密码。';stop()});
          password='';return;
        }
        if(m.t!=='welcome'||m.v!==protocol||!validId(m.id)||!validSlot(m.slot)||!validCode(m.code)||code&&m.code!==code||
          m.locked!==locked||locked&&!answered||!Array.isArray(m.others)||m.others.length>=capacity||!m.others.every(member)){
          failure='服务器与当前版本不兼容';stop();return;
        }
        for(const x of m.others)if(x.id!==m.id)players.set(x.id,peer(x));
        self=m.id;slot=m.slot;room=m.code;clearTimeout(timer);
        signal?.removeEventListener('abort',cancel);
        party=m.party===1;dorm=party&&m.dorm===1;kites=m.kites===1;stars=kites&&m.stars===1;relay=party&&m.relay===1;club=party&&m.club===1;ink=party&&m.ink===1;fair=party&&m.fair===1;
        resolve({self,slot,code:room,name,players,embedded,locked,url,phones:embedded?phones:[],invite:invite+'#'+pretty(room),send,party,duel:party&&m.duel===1,sprint:party&&m.sprint===1,dorm,kites,relay,club,ink,fair,football:club&&m.football===1,putt:club&&m.putt===1,watch:club&&m.watch===1,lantern:club&&m.lantern===1,post:club&&m.post===1,gala:club&&m.gala===1,ascent:club&&m.ascent===1,bookfight:club&&m.ascent===1&&m.bookfight===1,shuttle:club&&m.shuttle===1,dispatch:club&&m.dispatch===1,stars,
          get starMap(){return starMap},
          listenFair(fn){fairListener=fn;if(fairTable)fn(fairTable)},
          listenInk(fn){inkListener=fn;if(inkTable)fn(inkTable)},
          listenClub(kind,fn){clubListeners.set(kind,fn);if(clubTable?.kind===kind)fn(clubTable)},
          listenRelay(fn){relayListener=fn;if(relayTable)fn(relayTable)},
          listenDorm(fn){dormListener=fn;if(dormTable)fn(dormTable)},
          listenParty(fn){listener=fn;if(table)fn(table)},
          get connected(){return !closed},
          listen(fn){live=fn;history.splice(0).forEach(fn)},
          close(){live=null;stop()}
        });
        return;
      }
      if(m.t==='stars'&&stars){if(validFormation(m))starMap=m;return}
      if(m.t==='fair'&&fair){
        if(m.op==='room')fairTable=m;
        if(m.op==='closed')fairTable=null;
        fairListener?.(m);return;
      }
      if(m.t==='ink'&&ink){
        if(m.op==='room')inkTable=m;
        if(m.op==='closed')inkTable=null;
        inkListener?.(m);return;
      }
      if(m.t==='club'&&club){
        if(m.op==='room')clubTable=m;
        if(m.op==='closed')clubTable=null;
        clubListeners.get(m.kind)?.(m);return;
      }
      if(m.t==='relay'&&relay){
        if(m.op==='room')relayTable=m;
        if(m.op==='closed')relayTable=null;
        relayListener?.(m);return;
      }
      if(m.t==='dorm'&&dorm){
        if(m.op==='room')dormTable=m;
        if(m.op==='closed'||m.op==='left')dormTable=null;
        dormListener?.(m);return;
      }
      if(m.t==='party'&&party){
        if(m.op==='room')table=m;
        if(m.op==='closed')table=null;
        listener?.(m);return;
      }
      if(m.t==='hint'){
        if(m.reason==='slow')event({t:'hint',text:reasons.slow});
        return;
      }
      if(!validId(m.id))return;
      if(m.t==='enter'&&m.id!==self&&!players.has(m.id)&&member(m)&&players.size<capacity-1){
        const p=peer(m);players.set(p.id,p);event({t:'enter',...p});return;
      }
      const p=players.get(m.id);
      if(m.t==='pose'&&p&&pose(m.p)){
        p.p=m.p;p.k=kites&&kiteSample(m.k)?m.k:null;
        event({t:'pose',id:p.id,p:m.p,...(p.k?{k:p.k}:{})});return;
      }
      if(m.t==='leave'&&p){players.delete(p.id);event({t:'leave',...p});return}
      if(!(p||m.id===self)||!['wave','say'].includes(m.t))return;
      const text=m.t==='wave'?'向大家挥了挥手':message(m.text);
      if(text)event({t:m.t,text,id:m.id,name:p?.name||name});
    }
    try{socket=subprotocol?new WebSocket(url,subprotocol):new WebSocket(url)}catch{stop();return}
    socket.onopen=()=>{
      send({t:'join',v:protocol,name,outfit,code,locked,party:1,duel:1,dorm:1,kites:1,stars:1,relay:1,club:1,putt:1,watch:1,lantern:1,post:1,ascent:1,bookfight:1,gala:1,shuttle:1,dispatch:1,ink:1,fair:1,football:1,sprint:1,...(secret?{secret}:{})});
      secret='';
    };
    socket.onmessage=e=>{
      if(closed)return;
      if(typeof e.data!=='string'||e.data.length>8192){stop();return}
      let m;
      try{m=JSON.parse(e.data)}catch{stop();return}
      receive(m);
    };
    socket.onerror=socket.onclose=stop;
  });
}
