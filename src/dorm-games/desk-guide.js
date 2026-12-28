import {rank,bins} from './deal.js';
import {improvingTiles,visibleTiles} from './tile-shapes.js';
import {orderedDiscards} from './advice.js';
import {waitsFor} from './mahjong.js';
import {value} from './landlord.js';

// Everything here works on the redacted seat view. No peeking at the
// wall or other seats, even when a game is running entirely on this Mac.
export function discardGuide(g,i){
  if(g?.kind!=='mahjong'||g.phase!=='play'||g.turn!==i)return [];
  const p=g.players[i],seen=visibleTiles(g.players,i);
  const rows=orderedDiscards(g,i,waitsFor);
  return rows.map(a=>{
    const draws=a.steps>0?improvingTiles(p.hand,p.melds.length,seen,a.id,a.steps):a.outs;
    let available=0,canClaim=0,canDraw=0;
    for(const d of draws){
      if(a.steps>0||d.claim>=8||d.draw>=8)available+=d.left;
      if(d.claim>=8)canClaim+=d.left;
      if(d.draw>=8)canDraw+=d.left;
    }
    return {id:a.id,r:rank(a.id),steps:a.steps,draws,available,canClaim,canDraw};
  });
}

// Total unplayed cards in the two other hands, including public bottom
// cards still held by the landlord. Never identify either player's hand.
export function cardLedger(hand,spent){
  const own=bins(hand,15,value),out=bins(spent,15,value);
  return Array.from(own,(n,r)=>({r,n,played:out[r],left:(r>=13?1:4)-out[r]-n})).reverse();
}
