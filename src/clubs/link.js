import {newMatch,optionsFor,applyFrame,predictMatch,clearMatch} from './match.js';
const notices={busy:'房间里有其他活动，请先结束后再邀请',full:'这场挑战的席位已满',expired:'邀请已失效',
 invalid:'邀请信息有误',partner:'搭档已离开，本场结束',timeout:'邀请超时，可以重新发起',disconnect:'已离开好友房',
 stale:'计时未能同步，请重新邀请',unavailable:'搭档暂时无法进入，请重新邀请'};
export function validClub(m){
 const opts=m&&optionsFor(m.kind,m.options),capacity=opts?.humans??2;
 return !!opts&&['wait','load','play','pause','end'].includes(m.state)&&
  Number.isSafeInteger(m.id)&&Number.isSafeInteger(m.round)&&Array.isArray(m.ready)&&m.ready.length===capacity&&
  m.ready.every(v=>typeof v==='boolean')&&Array.isArray(m.players)&&m.players.length>0&&
  (m.state==='wait'?m.players.length<capacity:m.players.length===capacity)&&
  m.players.every(id=>typeof id==='string')&&new Set(m.players).size===m.players.length&&
  (m.state==='wait'||Number.isInteger(m.seed)&&m.seed>=0&&m.seed<=4294967295);
}
// A reliable, ordered stream is replayed from a shared seed. If the render
// loop sleeps, the next draw only clones the latest verified state once.
export function clubLink(ctx,kind,title,id,ui){
 const {$,network:net,online,notify}=ctx;
 const link=document.createElement('button'),invite=document.createElement('button');
 link.id='room'+id;link.textContent=title;$('roomLeisure').append(link);
 invite.id=id+'Invite';invite.className='club-invite';invite.hidden=true;
 $('roomButton').after(invite);link.onclick=invite.onclick=ui.open;
 let room=null,seated=false,pending=false,session=0,round=-1,error='',auth=null,view=null,dirty=true,part=0,ahead=0;
 const seat=()=>room?.players.indexOf(net.self)??-1;
 const send=(op,data={})=>net.send({...data,t:'club',kind,op,id:room?.id,round:room?.round});
 const status=()=>{
   const side=seat(),name=room&&net.players.get(room.players[side===0?1:0])?.name;
   const roster=room&&(room.options.brawl||room.kind==='gala')?room.players.map(pid=>pid===net.self?'你':net.players.get(pid)?.name||'同学'):null;
   return {room,side,name:name||'同学',roster,seated,pending,error,yes:room?.ready[side],requested:room?.ready.some(Boolean)};
 };
 function refresh(){
   const join=room?.state==='wait'&&seat()<0;
   invite.hidden=!join;
   if(join)invite.textContent=title+' · 加入';
   link.classList.toggle('can-join',!!join);link.hidden=!net.connected;link.disabled=!!room&&!join;
   link.textContent=join?'加入'+title:title;
   if(ui.dialog.open)ui.update(status());
 }
 function enter(options){
   if(pending||seated||room&&room.state!=='wait')return;
   pending=send(room?'join':'create',{options});
   error=pending?'':notices.disconnect;refresh();
 }
 function leave(){
   session++;
   if(room&&seat()>=0&&seated)send('leave');
   seated=pending=false;auth=view=null;error='';round=-1;
 }
 function fail(reason){
   leave();ui.finish();notify(notices[reason]||notices.stale);
 }
 function sync(fresh=false){
   if(!auth)return null;
   if(dirty||fresh){view=structuredClone(auth);dirty=false;ahead=0;part=0}
   return view;
 }
 async function load(m){
   const identity=++session,index=seat();
   round=m.round;auth=newMatch(kind,m.options,m.seed);sync(true);
   const tracks=ui.usePawns===false?[]:m.players.map((pid,i)=>i===index?null:online.tracks.get(pid));
   try{
     await Promise.all(tracks.map(t=>t?.actor.ready));
     if(session!==identity||!seated||round!==m.round)return;
     if(tracks.some((t,i)=>i!==index&&(!t||online.tracks.get(m.players[i])!==t)))return fail('unavailable');
     for(const friend of online.tracks.values())friend.hide();
     const guests=ui.usePawns===false?null:tracks.length>2?tracks.map(t=>t?.lend()):tracks[1-index].lend();
     const ok=await ui.launch(view,index,guests,m.options);
     if(session!==identity||!seated||round!==m.round)return;
     if(!ok||!send('ready'))return fail('unavailable');
   }catch(e){
     if(session===identity){console.error(e);fail('unavailable')}
   }
 }
 net.listenClub(kind,m=>{
   if(m.op==='disconnect'||m.op==='closed'){
     const active=seated||pending||!!auth;
     room=null;leave();
     if(active){
       ui.finish();
       if(m.why!=='left')notify(notices[m.why||m.op]||'活动已结束');
     }
     refresh();return;
   }
   if(m.op==='error'){
     error=notices[m.why]||notices.invalid;pending=false;
     if(ui.dialog.open)refresh();else notify(error);
     return;
   }
   if(m.op==='room'&&validClub(m)){
     const prev=room;room=m;error='';
     if(seat()<0){
       if(pending&&m.state!=='wait'){pending=false;error=notices.full}
       refresh();return;
     }
     if(!seated&&(!pending||!ui.dialog.open)){send('leave');return}
     pending=false;seated=true;
     if(m.state==='load'&&m.round!==round)load(m);
     else if(auth&&m.round===round&&m.state!==prev?.state){
       if(m.state==='pause'||m.state==='end'){
         if(m.state==='pause')clearMatch(auth);
         ui.pause(sync(true),m.state==='end');
       }else if(m.state==='play'){ui.resume(sync(true));ctx.redraw()}
     }
     refresh();return;
   }
   if(m.op!=='frame'||!seated||!auth||m.id!==room?.id||m.round!==round)return;
   if(!applyFrame(auth,m))return fail('stale');
   dirty=true;
   // A turn-based board renders only when a packet alters its visible state.
   // No persistent animation loop or campus rendering during deliberation.
   ui.packet?.(auth,m);
 });
 return {status,enter,leave,
   fill:()=>{if(room?.state==='wait'&&(room.options.brawl||room.kind==='gala')&&seat()===0&&room.players.length>=2)send('fill')},
   pause:()=>{if(room?.state==='play')send('pause')},
   vote:()=>{if(!room?.ready[seat()])send(room?.state==='end'?'again':'resume')},
   input:m=>room?.state==='play'&&auth?.countdown===0&&send('input',m),
   draw(dt){
     sync();
     if(!view||room?.state!=='play')return view;
     // At most 4 ticks, capped for slow clients. All scores, round ends,
     // pauses and future frames derive from authoritative inputs only.
     part+=dt*60;
     const steps=Math.min(4-ahead,Math.floor(part));
     if(steps>0){predictMatch(view,steps);ahead+=steps;part-=steps}
     return view;
   },
   get live(){return !!auth&&room?.state==='play'&&!auth.countdown},
   get auth(){return auth},get active(){return !!auth}
 };
}
