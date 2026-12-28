import {newTandem,snapshot,steer,toss,advanceTandem} from '../src/lawn/tandem.js';

// A 90 Hz fixed-step match with one 20 Hz room timer. Invitations,
// shared pauses and results only need a single expiry timeout.
export function relayRoom(room,send,{now=()=>performance.now(),schedule=setTimeout,unschedule=clearTimeout}={}){
  let t=null,serial=0,clock=null,previous=0;
  function stop(){unschedule(clock);clock=null}
  function delay(fn,ms){
    stop();clock=schedule(fn,ms);clock?.unref?.();
  }
  const emit=(p,op,data={})=>send(p.ws,{t:'relay',op,id:t?.id||0,round:t?.round||0,...data});
  const error=(p,why)=>emit(p,'error',{why});
  function lobby(p){
    if(!p.relay||!t)return;
    emit(p,'room',{state:t.state,skin:t.skin,players:t.pair.map(r=>r.id),ready:t.ready.slice()});
  }
  const publish=()=>{for(const p of room.members)lobby(p)};
  function frame(){
    const game=snapshot(t.game);
    for(const p of t.pair)emit(p,'view',{game});
  }
  function close(why,by){
    if(!t)return;
    stop();
    for(const p of room.members)if(p.relay)emit(p,'closed',{why:p===by?'left':why});
    t=null;
  }
  const expire=()=>close('timeout');
  function leave(p){if(t?.pair.includes(p))close('partner',p)}
  function update(){
    if(t?.state!=='play')return;
    const stamp=now();
    advanceTandem(t.game,(stamp-previous)/1000);previous=stamp;
    if(t.game.phase==='end'){
      frame();t.state='end';t.ready=[false,false];publish();
      delay(expire,90000);
    }else if(!t.game.started&&t.game.elapsed>50)expire();
  }
  function tick(){
    update();if(t?.state!=='play')return;
    frame();delay(tick,50);
  }
  function start(restart=false){
    stop();
    if(restart){
      t.game=newTandem(t.round%2);t.round++;
      t.ready=[false,false];
    }
    t.state='play';previous=now();
    publish();frame();delay(tick,50);
  }
  function receive(p,m){
    if(!p.relay)return;
    if(m.op==='create'){
      if(t){lobby(p);return}
      if(room.table.busy||room.dorm.busy||room.club?.busy||room.ink?.busy||room.fair?.busy)return error(p,'busy');
      if(![0,1,2].includes(m.skin))return error(p,'invalid');
      room.table.cancelRematch();
      t={id:++serial,round:0,state:'wait',pair:[p],ready:[],skin:m.skin};
      publish();delay(expire,90000);return;
    }
    const stream=m.op==='input'||m.op==='toss';
    if(!t||m.id!==t.id){if(!stream)error(p,'expired');return}
    const i=t.pair.indexOf(p);
    if(m.op==='join'){
      if(i>=0){lobby(p);return}
      if(t.state!=='wait'||t.pair.length!==1)return error(p,'full');
      t.pair.push(p);start(true);return;
    }
    if(i<0)return;
    if(m.op==='leave'){leave(p);return}
    if(m.round!==t.round)return;
    if(m.op==='again'&&t.state==='end'){
      t.ready[i]=true;
      if(t.ready.every(Boolean))start(true);else publish();
      return;
    }
    if(m.op==='resume'&&t.state==='pause'){
      t.ready[i]=true;
      if(t.ready.every(Boolean)){t.ready=[false,false];start()}else publish();
      return;
    }
    if(t.state!=='play')return;
    update();if(t?.state!=='play')return;
    if(m.op==='pause'){
      stop();t.state='pause';t.ready=[false,false];t.game.armed=false;
      t.game.controls=[{axis:0},{axis:0}];
      for(const player of t.game.players)player.vx=0;
      frame();publish();delay(expire,90000);return;
    }
    if(m.op==='input'){steer(t.game,i,m);return}
    if(m.op==='toss'&&toss(t.game,i,m))frame();
  }
  return {join:lobby,receive,leave,get busy(){return !!t},dispose(){stop();t=null}};
}
