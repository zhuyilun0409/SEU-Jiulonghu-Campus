import {advanceMatch,newMatch,optionsFor,clearMatch,inputOf} from '../src/clubs/match.js';

export function clubRoom(room,send,{now=()=>performance.now(),schedule=setTimeout,unschedule=clearTimeout}={}){
 let table=null,serial=0,timer=null,previous=0,part=0;
 const emit=(p,op,data={})=>send(p.ws,{t:'club',op,id:table?.id??0,round:table?.round??0,kind:table?.kind,...data});
 const error=(p,why,kind=table?.kind)=>emit(p,'error',{why,kind});
 function stop(){unschedule(timer);timer=null}
 function delay(fn,ms){
   stop();timer=schedule(fn,ms);timer?.unref?.();
 }
 const compatible=(p,kind,opts)=>p.club&&(kind!=='gala'||p.gala)&&(!opts?.brawl||p.bookfight)&&(kind!=='putting'||p.putt)&&(kind!=='nightwatch'||p.watch)&&(kind!=='lantern'||p.lantern)&&(kind!=='post'||p.post)&&(kind!=='ascent'||p.ascent)&&(kind!=='football'||p.football)&&(kind!=='shuttle'||p.shuttle)&&(kind!=='dispatch'||p.dispatch);
 function lobby(p){
   if(!table||!compatible(p,table.kind,table.options))return;
   const {options,state,players,ready,seed}=table;
   emit(p,'room',{options,state,players:players.map(r=>r.id),ready:ready.slice(),seed});
 }
 function publish(){for(const p of room.members)lobby(p)}
 function close(why,by){
   if(!table)return;
   stop();
   for(const p of room.members)if(compatible(p,table.kind,table.options))emit(p,'closed',{why:p===by?'left':why});
   table=null;
 }
 const expire=()=>close('timeout');
 function leave(p){
   const slot=table?.players.indexOf(p)??-1;
   if(slot<0)return;
   if(slot>0&&table.state==='wait'){
     table.players.splice(slot,1);
     emit(p,'closed',{why:'left'});publish();return;
   }
   close('partner',p);
 }
 function change(state){
   table.state=state;table.ready=Array(table.options.humans??2).fill(false);publish();
 }
 function load(){
   table.round++;table.seed=Math.floor(Math.random()*4294967296);
   table.game=newMatch(table.kind,table.options,table.seed);
   part=0;change('load');delay(expire,45000);
 }
 function update(){
   if(table?.state!=='play')return;
   const time=now();
   part+=Math.min(30,Math.max(0,time-previous)*.06);previous=time;
   const ticks=Math.min(30,Math.floor(part+1e-7));
   if(!ticks)return;
   part=Math.max(0,part-ticks);
   const frame=advanceMatch(table.game,table.queues,ticks);
   for(const p of table.players)emit(p,'frame',frame);
   if(table.game.over){
     change('end');delay(expire,90000);
   }
 }
 function step(){
   update();
   if(table?.state==='play')delay(step,1000/15);
 }
 function start(){
   previous=now();table.queues=table.players.map(()=>[]);change('play');delay(step,1000/15);
 }
 function receive(p,m){
   if(!compatible(p,m.kind))return;
   if(m.op==='create'){
     const options=optionsFor(m.kind,m.options);
     if(!options||!compatible(p,m.kind,options))return error(p,'invalid',m.kind);
     if(table){
       if(table.kind===m.kind)lobby(p);
       return error(p,'busy',m.kind);
     }
     if(room.table.busy||room.relay.busy||room.dorm.busy||room.ink?.busy||room.fair?.busy)return error(p,'busy',m.kind);
     room.table.cancelRematch();
     table={id:++serial,round:0,players:[p],kind:m.kind,options};
     change('wait');delay(expire,90000);return;
   }
   if(!table||m.kind!==table.kind||m.id!==table.id){
     if(m.op!=='input'&&m.op!=='leave')error(p,'expired',m.kind);
     return;
   }
   if(!compatible(p,table.kind,table.options))return error(p,'invalid',m.kind);
   const j=table.players.indexOf(p);
   if(m.op==='join'){
     if(j>=0){lobby(p);return}
     if(table.state!=='wait')return error(p,'full');
     if(table.kind==='lantern'){
       const option=optionsFor('lantern',m.options);
       if(!option)return error(p,'invalid');
       // Joining students choose only their own major, never the host's
       // loadout, the challenge setting, or the initial seed.
       table.options.friend=option.major;
     }
     table.players.push(p);
     if(table.players.length===table.ready.length)load();
     else{publish();delay(expire,90000)}
     return;
   }
   if(j<0)return;
   if(m.op==='leave'){leave(p);return}
   if(m.round!==table.round)return;
   // Only the host can fill empty seats with bots. Reissue the final
   // human count to all clients before they instantiate their simulation.
   if(m.op==='fill'&&j===0&&table.state==='wait'&&(table.options.brawl||table.kind==='gala')&&table.players.length>=2){
     table.options={...table.options,humans:table.players.length};
     load();return;
   }
   const expected={load:'ready',pause:'resume',end:'again'}[table.state];
   if(expected&&m.op===expected){
     table.ready[j]=true;
     if(table.ready.every(Boolean)){
       if(table.state==='end')load();else start();
     }else publish();
     return;
   }
   if(table.state!=='play')return;
   if(m.op==='pause'){
     update();if(table?.state!=='play')return;
     clearMatch(table.game);change('pause');delay(expire,90000);return;
   }
   if(m.op==='input'){
     const e=inputOf(table.kind,m,table.game);
     if(!e||table.queues[j].length>=12)return;
     // Settle time before applying an input so it cannot affect past ticks.
     update();if(table?.state!=='play')return;
     if(table.game.countdown>0)return;
     table.queues[j].push(e);
   }
 }
 return {join:lobby,leave,receive,get busy(){return !!table},dispose(){stop();table=null}};
}
