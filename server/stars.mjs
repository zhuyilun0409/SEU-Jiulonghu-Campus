import {inPlace,mark,patterns,reelX,holdMs} from '../src/kite/stars.js';

// Optional, untimed co-op. Use only accepted kite samples. Never accept
// client scores or target coordinates. No timer runs during free flight.
export function starFlight(room,send,{later=setTimeout,clear=clearTimeout}={}){
  const team=[],since=new Map();
  let round=0,lit=0,timer=null;
  const packet=()=>({t:'stars',round,lit,slots:team.map(p=>p.slot)});
  const full=()=>team.length>=2&&lit===(1<<team.length)-1;
  function announce(){
    const state=packet();
    for(const p of room.members)if(p.stars&&p.k)send(p.ws,state);
  }
  function regroup(){
    if(timer!==null)clear(timer);
    timer=null;since.clear();lit=0;
    if(team.length<2)round=0;
    team.sort((a,b)=>reelX(a.slot)-reelX(b.slot));
    announce();
  }
  function leave(p){
    const i=team.indexOf(p);
    if(i<0)return;
    team.splice(i,1);regroup();
  }
  function sample(p,on,first,now){
    if(!p.stars)return;
    const i=team.indexOf(p);
    if(!on||!p.k||!(p.k[10]&4)){
      if(i!==-1)leave(p);
      else if(first&&p.k)send(p.ws,packet());
      return;
    }
    if(i===-1){team.push(p);regroup();return}
    if(team.length<2||full())return;
    const bit=1<<i;
    if(!inPlace(p.k,mark(round,i,team.length))){
      since.delete(p);
      if(lit&bit){lit&=~bit;announce()}
      return;
    }
    if(lit&bit)return;
    const start=since.get(p);
    if(start===undefined){since.set(p,now);return}
    if(now-start<holdMs)return;
    lit|=bit;announce();
    if(full()&&round<patterns.length-1)timer=later(()=>{
      timer=null;round++;lit=0;since.clear();announce();
    },2050);
  }
  function dispose(){
    if(timer!==null)clear(timer);
    timer=null;since.clear();team.length=0;
  }
  return {sample,leave,dispose};
}
