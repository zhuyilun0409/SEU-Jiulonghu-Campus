import {deal,view,act,clean,finish} from '../src/fair/model.js';
import {validDeck,roster} from '../src/fair/cards.js';

// One table per campus room. Only participants get a seat-specific snapshot.
// The server deals and applies commands. Never trust positions sent by a peer.
export function fairRoom(room,send,{now=()=>performance.now(),schedule=setTimeout,unschedule=clearTimeout,seed=()=>Math.floor(Math.random()*4294967296)}={}){
 let t=null,seq=0,timer=null,due=0;
 const emit=(p,op,data={})=>send(p.ws,{t:'fair',op,id:t?.id??0,round:t?.round??0,...data});
 const reject=(p,why)=>emit(p,'error',{why});
 function stop(){if(timer!==null)unschedule(timer);timer=null}
 function lobby(p){
   if(!t||!p.fair)return;
   const seat=t.people.indexOf(p),state=t.g?.phase||'wait';
   const data={state,players:t.people.map(q=>q.id),names:t.people.map(q=>q.name),seat};
   if(seat>=0){
     data.remaining=Math.max(0,Math.round(due-now()));
     data.again=t.again.slice();
     if(t.g)data.g=view(t.g,seat);
   }
   emit(p,'room',data);
 }
 function publish(all=false){if(t)for(const q of all?room.members:t.people)lobby(q)}
 function close(why,by){
   if(!t)return;
   stop();
   for(const p of room.members)if(p.fair)emit(p,'closed',{why:p===by?'left':why});
   t=null;
 }
 function expire(){
   const g=t?.g;
   if(!g||g.phase==='done'){close('timeout');return}
   if(g.phase==='swap'){
     for(const s of [0,1])if(!g.p[s].ready)act(g,s,{type:'swap',mask:0});
   }else if(++t.missed[g.turn]>=2){
     g.fx=[];g.rev++;finish(g,1-g.turn,'连续两次回合超时');
   }else act(g,g.turn,{type:'end'});
   clock();publish(true);
 }
 function clock(){
   stop();
   const ms=({swap:45000,live:90000,done:90000})[t.g?.phase]||150000;
   due=now()+ms;
   timer=schedule(expire,ms);timer?.unref?.();
 }
 function begin(){
   const n=seed()>>>0;
   t.round++;t.again=[false,false];t.missed=[0,0];
   // Alternate first player when both players request a rematch.
   t.g=deal(t.decks[0],t.decks[1],n,t.g?1-t.g.first:undefined);
   clock();publish(true);
 }
 function leave(p){if(t?.people.includes(p))close('away',p)}
 function receive(p,m){
   if(!p.fair||!room.members.has(p)||!m)return;
   if(m.op==='create'||m.op==='join'){
     if(!validDeck(m.deck,m.club))return reject(p,'deck');
     if(m.op==='create'){
       if(t||room.table.busy||room.relay.busy||room.club.busy||room.dorm.busy||room.ink?.busy)return reject(p,'busy');
       room.table.cancelRematch();
       t={id:++seq,round:0,people:[p],decks:[roster(m.club,m.deck)],again:[],g:null};
       clock();publish(true);return;
     }
     if(!t||t.id!==m.id||now()>=due)return reject(p,'expired');
     if(t.people.includes(p)){lobby(p);return}
     if(t.g||t.people.length!==1)return reject(p,'full');
     t.people.push(p);t.decks.push(roster(m.club,m.deck));begin();return;
   }
   if(!t||m.id!==t.id)return;
   const s=t.people.indexOf(p),g=t.g;
   if(s<0)return;
   if(m.op==='leave'){leave(p);return}
   if(!g||m.round!==t.round||now()>=due)return;
   if(m.op==='again'&&g.phase==='done'){
     if(t.again[s])return;
     t.again[s]=true;
     if(t.again.every(Boolean))begin();else publish();
     return;
   }
   if(m.op==='concede'&&g.phase!=='done'){
     g.fx=[];g.rev++;finish(g,1-s,'主动认输');clock();publish(true);return;
   }
   if(m.op!=='act'||g.phase==='done')return;
   const prev=g.phase,turn=g.turn,cmd=clean(m.m);
   // Both players may mulligan simultaneously against revision zero.
   if((prev!=='swap'&&m.rev!==g.rev)||!act(g,s,cmd)){
     reject(p,'move');lobby(p);return;
   }
   t.missed[s]=0;
   if(prev!==g.phase||turn!==g.turn)clock();
   publish(prev!==g.phase);
 }
 return {receive,join:lobby,leave,get busy(){return !!t},dispose(){stop();t=null}};
}
