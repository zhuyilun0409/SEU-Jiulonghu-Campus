import {capacity,validCode,validOutfit,protocol,pose,nickname,message,reasons,pretty} from './protocol.js';
import {answerChallenge} from './password.js';
const validId=id=>typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id);
const validSlot=n=>Number.isInteger(n)&&n>=0&&n<capacity;
const member=m=>validId(m?.id)&&validSlot(m.slot)&&validOutfit(m.outfit??'campus')&&nickname(m.name)&&(!m.p||pose(m.p));
const unavailable='连接失败，请确认房间服务已启动、地址正确，并检查网络。';

// Created only by a deliberate lobby action. There is no connection, retry
// loop or room discovery in the single-player path.
export function connectRoom({url,code,name,outfit='campus',invite=url,secret='',embedded=false,password='',subprotocol},signal){
  return new Promise((resolve,reject)=>{
    const players=new Map(),history=[];
    let party=false,table=null,listener=null;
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
        listener?.({op:'disconnect'});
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
    function peer(m){return {id:m.id,slot:m.slot,outfit:m.outfit??'campus',name:nickname(m.name),p:m.p??null}}
    function receive(m){
      if(!m||typeof m!=='object')return;
      if(m.t==='error'){reason=typeof m.reason==='string'?m.reason:'';failure=Object.hasOwn(reasons,reason)?reasons[reason]:unavailable;stop();return}
      if(!self){
        if(m.t==='challenge'&&locked&&!challenged){
          challenged=true;
          answerChallenge(password,code,m).then(packet=>{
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
        party=m.party===1;
        resolve({self,slot,code:room,name,players,embedded,locked,url,invite:invite+'#'+pretty(room),send,party,duel:party&&m.duel===1,
          listenParty(fn){listener=fn;if(table)fn(table)},
          get connected(){return !closed},
          listen(fn){live=fn;history.splice(0).forEach(fn)},
          close(){live=null;stop()}
        });
        return;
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
      if(m.t==='pose'&&p&&pose(m.p)){p.p=m.p;event({t:'pose',id:p.id,p:m.p});return}
      if(m.t==='leave'&&p){players.delete(p.id);event({t:'leave',...p});return}
      if(!(p||m.id===self)||!['wave','say'].includes(m.t))return;
      const text=m.t==='wave'?'向大家挥了挥手':message(m.text);
      if(text)event({t:m.t,text,id:m.id,name:p?.name||name});
    }
    try{socket=subprotocol?new WebSocket(url,subprotocol):new WebSocket(url)}catch{stop();return}
    socket.onopen=()=>{
      send({t:'join',v:protocol,name,outfit,code,locked,party:1,duel:1,...(secret?{secret}:{})});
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
