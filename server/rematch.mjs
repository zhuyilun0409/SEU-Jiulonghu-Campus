import {validPower} from '../src/duel/versus.js';

// The old game is released immediately. This short-lived invitation does
// not occupy the room and cannot be used to join another pair's match.
export function rematches(send){
  const supported=new WeakSet();
  let offer=null,timer;
  const seconds=45;
  const tell=(player,stage)=>send(player.ws,{t:'party',op:'rematch',id:offer.id,stage});
  function reset(reason){
    if(!offer)return;
    clearTimeout(timer);
    if(reason)for(const player of offer.team)tell(player,reason);
    offer=null;
  }
  function finish(t){
    if(!['basket','duel'].includes(t.mode)||t.team.length!==2||!t.team.every(p=>supported.has(p))||
       t.game.cancelled||t.game.players?.some(p=>p.out))return 0;
    offer={id:t.id,mode:t.mode,team:t.team.slice(),court:t.court,ready:[false,false],powers:[]};
    timer=setTimeout(()=>reset('timeout'),seconds*1000);timer.unref();
    return seconds;
  }
  function answer(p,m){
    if(!offer||offer.id!==m.id)return;
    const i=offer.team.indexOf(p);
    if(i<0)return;
    if(m.ready===false){reset('declined');return}
    if(m.ready!==true||offer.ready[i])return;
    if(offer.mode==='duel'){
      if(!validPower(m.power))return;
      offer.powers[i]=m.power;
    }
    offer.ready[i]=true;
    if(!offer.ready[1-i]){
      tell(p,'waiting');tell(offer.team[1-i],'invited');return;
    }
    const {mode,team,court,powers,id}=offer;
    reset();
    // Player zero has the first possession. Swap seats only for basketball.
    if(mode==='basket')team.reverse();
    return {mode,team,host:team[0],court,powers,rematchOf:id};
  }
  return {finish,answer,reset,enable(p){supported.add(p)},
    leave(p){if(offer?.team.includes(p))reset('left')}};
}
