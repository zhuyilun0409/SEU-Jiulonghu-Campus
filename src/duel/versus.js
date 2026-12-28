import {duel,stepDuel} from './battle.js';
import {allSchools} from './powers.js';

export const validPower=id=>allSchools.some(s=>s.id===id);

// Always render behind the local student. Room seats remain fixed, so even
// simultaneous interrupts, reflected shots and knockouts have one ordering.
export function versus(powers,seat=0,names=[],female=[]){
  const g=duel({hero:powers[seat],rival:powers[1-seat]});
  g.peer={seat,rival:names[1-seat],female:[female[seat],female[1-seat]]};
  return g;
}

// The relay alone accepts inputs. Ordered WebSocket batches contain only
// casts that really started, not buffered keys, stats supplied by players,
// or full per-frame copies of the two rigs and their projectiles.
export function advanceFight(g,ticks){
  const from=g.clock,actions=[];
  for(let i=0;i<ticks&&g.stage!=='done';i++){
    stepDuel(g);
    for(let j=g.events.length-1;j>=0&&g.events[j].t===g.clock;j--){
      const e=g.events[j];
      if(e.tag==='cast')actions.push([g.clock,e.n,e.slot,0]);
      if(e.tag==='step')actions.push([g.clock,e.n,4,e.n?-e.dx:e.dx]);
    }
  }
  return {from,clock:g.clock,actions,hp:g.fighters.map(f=>f.hp),wins:g.wins.slice(),
    stage:g.stage,round:g.round,winner:g.winner};
}

export function replayFight(g,m){
  if(g.clock!==m.from||!Number.isInteger(m.clock)||m.clock<=m.from||m.clock-m.from>16||
      !Array.isArray(m.actions)||m.actions.length>32||!Array.isArray(m.hp)||!Array.isArray(m.wins))return false;
  const {seat}=g.peer;
  let next=0;
  for(let t=m.from+1;t<=m.clock;t++){
    while(next<m.actions.length&&m.actions[next]?.[0]===t){
      const a=m.actions[next++];
      if(!Array.isArray(a))return false;
      const [,n,slot,side]=a;
      if(n!==0&&n!==1||!Number.isInteger(slot)||slot<0||slot>4||slot===4&&side!==-1&&side!==1)return false;
      g.fighters[n^seat].queue={slot,side,until:g.tick+1};
    }
    stepDuel(g);
  }
  // Stop a mismatched client rather than display an independent outcome.
  return next===m.actions.length&&g.clock===m.clock&&g.stage===m.stage&&g.round===m.round&&
    g.winner===(m.winner===-1?-1:m.winner^seat)&&
    g.fighters.every((f,i)=>f.hp===m.hp[i^seat]&&g.wins[i]===m.wins[i^seat]);
}
