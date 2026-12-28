const count=(n,max=1e6)=>Number.isInteger(n)&&n>0&&n<=max?n:0;
const four=a=>Array.from({length:4},(_,i)=>count(a?.[i]));
export function ledger(v){
 return {played:count(v?.played),wins:count(v?.wins),won:[0,1,2].map(i=>count(v?.won?.[i])),
    best:four(v?.best),fast:four(v?.fast),day:count(v?.day,99991231),last:count(v?.last),
    mode:count(v?.mode,3),major:count(v?.major,2)};
}
export function record(book,g){
 if(!g.over||g.team||g.stored)return null;
 g.stored=true;
 const mode=book.mode=g.mode,major=book.major=g.seats[0].major;
 const fresh=mode===3&&book.day!==g.seed,prior=mode===3?(fresh?0:book.last):book.best[mode];
 const old=book.fast[mode],won=g.reason==='clear',first=won&&!book.won[major];
 book.played++;book.best[mode]=Math.max(g.score,book.best[mode]);
 if(mode===3){
   book.last=Math.max(prior,g.score);book.day=g.seed;
 }
 if(won){
   book.wins++;book.won[major]++;
   if(!old||g.t<old)book.fast[mode]=g.t;
 }
 return {best:g.score>prior,fast:won&&(!old||g.t<old),first};
}
