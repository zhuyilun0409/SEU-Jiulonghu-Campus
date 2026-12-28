const good=v=>Number.isSafeInteger(v)&&v>=0&&v<=1e6?v:0;
export function record(raw){
 return {
   played:good(raw?.played),won:good(raw?.won),best:good(raw?.best),chain:good(raw?.chain),
   ranks:[0,1,2].map(i=>!!(raw?.ranks?.[i]===true)),relay:good(raw?.relay),duo:good(raw?.duo),
   duobest:good(raw?.duobest),perfect:good(raw?.perfect)
 };
}
export function saveRound(book,g){
 if(g.saved||!g.over||(!g.localPair&&!g.cpu))return false;
 g.saved=true;
 if(g.localPair){
   if(g.relay){
     book.duo++;book.duobest=Math.max(book.duobest,g.total);
   }
   return true;
 }
 book.played++;
 book.best=Math.max(g.longest,book.best);book.chain=Math.max(g.link,book.chain);
 book.perfect+=g.seats[0].stats.perfect;
 if(g.relay){if(g.winner===2)book.relay++}
 else if(g.winner===0){book.won++;book.ranks[g.rank]=true}
 return true;
}
export function awards(book){return book?.ranks?.filter(Boolean).length||0}
