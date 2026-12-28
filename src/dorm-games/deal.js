// The host owns the shuffled stock. A replay can use a deterministic source
// in tests, but no seed or unrevealed tile leaves the host in a room.
export function shuffled(n,random=Math.random){
  const stock=Array.from({length:n},(_,i)=>i);
  for(let i=n-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [stock[i],stock[j]]=[stock[j],stock[i]];
  }
  return stock;
}
export function ordered(hand){
  return hand.sort((a,b)=>a-b);
}
export function contains(hand,cards){
  return new Set(cards).size===cards.length&&cards.every(id=>hand.includes(id));
}
export function remove(hand,cards){
  for(const id of cards)hand.splice(hand.indexOf(id),1);
}
export function logMove(g,seat,verb,cards=[],extra={}){
  const row={seat,verb,cards:cards.slice(),...extra};
  g.last=row;g.log.push(row);
  if(g.log.length>28)g.log.shift();
  return row;
}
export function outcome(g,winner,reason,delta){
  g.phase='over';g.turn=-1;g.winner=winner;g.reason=reason;g.delta=delta;
}
export const rank=id=>id<136?Math.floor(id/4):id-102;
export function bins(cards,n=34,key=rank){
  const out=new Uint8Array(n);
  for(const card of cards)out[key(card)]++;
  return out;
}
