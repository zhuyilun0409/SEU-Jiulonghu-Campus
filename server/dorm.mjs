import {makeTable,act,observe,decide,delay,seats,tableKinds} from '../src/dorm-games/match.js';

// A room owns a single activity. Only seated clients see a hand. The
// server deals, validates every play and chooses for vacant or timed-out
// seats. No background tick or wall broadcast is necessary between turns.
export function dormRoom(room,send,{now=()=>performance.now(),schedule=setTimeout,unschedule=clearTimeout}={}){
  let t=null,timer,deadline=0,serial=0;
  const emit=(p,op,body={})=>send(p.ws,{t:'dorm',op,id:t?.id??0,...body});
  const error=(p,why)=>emit(p,'error',{why});
  const count=()=>t.team.filter(Boolean).length;
  const over=()=>t?.game?.phase==='over';
  const active=()=>t?.game&&!over();
  function stop(){unschedule(timer);timer=null;deadline=0}
  function arm(ms,fn){
    stop();deadline=now()+ms;
    timer=schedule(fn,ms);timer?.unref?.();
  }
  function clear(why){
    if(!t)return;
    stop();
    for(const p of room.members)if(p.dorm)emit(p,'closed',{why});
    t=null;
  }
  function lobby(p){
    if(!t||!p.dorm)return;
    emit(p,'room',{kind:t.kind,index:t.team.indexOf(p),ids:t.team.map(p=>p?.id||''),
      names:t.team.map(p=>p?.name||''),host:t.host.id,number:t.number,
      state:!t.game?'wait':over()?'over':'play',auto:t.auto,ready:t.ready});
  }
  function announce(){
    for(const p of room.members)lobby(p);
  }
  function publish(target=null){
    for(const [i,p] of t.team.entries())if(p&&(!target||target===p)){
      const g=observe(t.game,i);
      emit(p,'deal',{number:t.number,index:i,g,total:t.total,
        ms:g.turn===i&&active()?Math.max(0,Math.ceil(deadline-now())):0});
    }
  }
  function scheduleTurn(){
    const g=t.game,i=g.turn;
    if(over()){
      t.total=t.total.map((v,j)=>v+g.delta[j]);
      arm(90000,()=>clear('timeout'));announce();publish();return;
    }
    const automatic=!t.team[i]||t.auto[i];
    const ms=automatic?delay(g):g.phase==='claim'?12000:g.phase==='bid'?18000:30000;
    arm(ms,()=>{
      if(!t||t.game!==g||g.turn!==i)return;
      if(!automatic&&++t.missed[i]>=2){
        t.auto[i]=true;announce();
      }
      if(t.game&&act(g,i,decide(g,i)))scheduleTurn();
      else clear('sync');
    });
    publish();
  }
  function begin(){
    t.number++;t.ready=t.team.map(()=>false);
    t.missed=t.team.map(()=>0);
    t.auto=t.team.map(p=>!p);
    t.game=makeTable(t.kind,t.team.map(p=>p?.name),t.number);
    if(t.kind==='mahjong'&&t.number>1&&t.game.handNo===0)t.total.fill(0);
    announce();scheduleTurn();
  }
  function leave(p,dropped=false){
    const i=t?.team.indexOf(p)??-1;
    if(i<0)return;
    if(!dropped)emit(p,'left');
    t.team[i]=null;t.auto[i]=true;t.ready[i]=false;
    if(!count()){clear('empty');return}
    if(p===t.host)t.host=t.team.find(Boolean);
    if(over()&&count()<2){clear('done');return}
    if(over()&&t.team.every((q,j)=>!q||t.ready[j])){begin();return}
    announce();
    if(active()&&t.game.turn===i)scheduleTurn();
  }
  function receive(p,m){
    if(!p.dorm)return;
    if(m.op==='create'){
      if(t){lobby(p);return}
      if(room.relay?.busy)return error(p,p.relay?'relay':'busy');
      if(room.table.busy||room.club?.busy||room.ink?.busy||room.fair?.busy)return error(p,'busy');
      if(!tableKinds.includes(m.kind))return error(p,'invalid');
      room.table.cancelRematch();
      const team=Array(seats(m.kind)).fill(null);team[0]=p;
      t={id:++serial,host:p,team,number:0,kind:m.kind,game:null,
        auto:team.map(()=>false),ready:team.map(()=>false),total:team.map(()=>0)};
      arm(120000,()=>clear('timeout'));announce();return;
    }
    if(!t||m.id!==t.id){error(p,'expired');lobby(p);return}
    const i=t.team.indexOf(p);
    if(m.op==='join'){
      if(i>=0){lobby(p);if(t.game)publish(p);return}
      if(t.game)return error(p,'running');
      const j=t.team.indexOf(null);
      if(j<0)return error(p,'full');
      t.team[j]=p;t.auto[j]=false;announce();return;
    }
    if(i<0)return error(p,'spectator');
    if(m.op==='leave'){leave(p);return}
    if(m.op==='start'){
      if(t.host!==p||t.game)return error(p,'invalid');
      if(count()<2)return error(p,'few');
      begin();return;
    }
    if(!t.game||m.number!==t.number)return error(p,'expired');
    if(m.op==='ready'&&over()){
      if(count()<2){clear('done');return}
      if(t.ready[i]||m.ready!==true)return;
      t.ready[i]=true;
      if(t.team.every((q,k)=>!q||t.ready[k]))begin();
      else announce();
      return;
    }
    if(!active())return;
    if(m.op==='auto'&&typeof m.auto==='boolean'&&m.auto!==t.auto[i]){
      t.auto[i]=m.auto;t.missed[i]=0;announce();
      if(i===t.game.turn)scheduleTurn();
      return;
    }
    if(m.op==='act'){
      const g=t.game;
      if(m.seq!==g.seq||g.turn!==i||t.auto[i]||!act(g,i,m.action)){
        error(p,'illegal');publish(p);return;
      }
      t.missed[i]=0;scheduleTurn();
    }
  }
  return {join:lobby,leave,receive,get busy(){return !!t},dispose(){stop();t=null}};
}
