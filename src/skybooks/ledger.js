import {scorecard} from './arena/record.js';
import {today,volumes,pages,roof} from './course.js';
import {ascent,steer,advance,allowed} from './model.js';
const uint=(n,max=2e6)=>Number.isInteger(n)&&n>=0&&n<=max;
const num=(v,max)=>uint(v,max)?v:0;
const slots=fn=>volumes.map((_,i)=>fn(i));
function validCheck(v){
 if(!v||!uint(v.mode,3)||!uint(v.seed,99991231)||!uint(v.t)||!v.t||
    !uint(v.camp,20)||!v.camp||!roof(v.camp)||!uint(v.falls,100000)||
    !Array.isArray(v.pages)||v.pages.length>5)return false;
 if(v.mode===3?v.seed!==today():v.seed!==1)return false;
 const route=pages(v.mode,v.seed);
 return v.camp<route.length-1&&v.pages.every(n=>uint(n,v.camp)&&route[n].stamp);
}
export function ledger(v){
 const check=v?.check;
 const day=num(v?.day,99991231),past=day!==today();
 const item=(k,i)=>i===3&&past?0:num(v?.[k]?.[i]);
 return {arena:scorecard(v?.arena),mode:num(v?.mode,3),day,played:num(v?.played),flight:v?.flight!==false,
   best:slots(i=>item('best',i)),fast:slots(i=>item('fast',i)),found:slots(i=>item('found',i)),
   clear:slots(i=>item('clear',i)),perfect:slots(i=>item('perfect',i)),
   ghost:slots(i=>item('fast',i)&&validTape(v?.ghost?.[i])?v.ghost[i]:null),
   check:validCheck(check)?{mode:check.mode,seed:check.seed,camp:check.camp,t:check.t,falls:check.falls,pages:check.pages.slice()}:null};
}
export function bookmark(book,g){
 if(g.team||g.over||!g.camp||g.camp===g.last)return;
 book.check={mode:g.mode,seed:g.seed,camp:g.camp,t:g.t,falls:g.seats[0].falls,
   pages:g.pages.filter(a=>a.taken&&a.i<g.camp).map(a=>a.i)};
}
const maxLength=3200;
export function validTape(tape){
 if(!Array.isArray(tape)||tape.length>maxLength||!tape.length||Math.floor(tape[0]/32)!==0)return false;
 let last=0;
 for(const word of tape){
   const t=Math.floor(word/32);
   if(!uint(word,64000031)||!allowed(word%32)||t<last)return false;
   last=t;
 }
 return true;
}
export function replay(mode,seed,tape){
 if(!validTape(tape))return null;
 const g=ascent(mode,seed);
 let p=0;
 return (n)=>{
   if(!uint(n)||n-g.t>180||g.over)return null;
   while(g.t<n&&!g.over){
     while(p<tape.length&&Math.floor(tape[p]/32)<=g.t)steer(g,0,tape[p++]%32);
     if(!g.live)return null;
     advance(g);
   }
   return g.seats[0];
 };
}
export function record(book,g,tape){
 if(!g.over||g.team||g.stored||g.reason!=='top')return null;
 g.stored=true;const k=g.mode,p=g.seats[0];
 if(k===3&&book.day!==g.seed){
    book.day=g.seed;book.best[k]=book.fast[k]=book.found[k]=book.clear[k]=book.perfect[k]=0;book.ghost[k]=null;
 }
 const first=!book.clear[k],better=!book.fast[k]||book.fast[k]>g.t+g.penalty;
 book.played++;book.clear[k]++;book.found[k]=Math.max(book.found[k],g.stamps);
 if(!p.falls&&g.stamps===g.last/4)book.perfect[k]++;
 const high=g.score>book.best[k];
 if(better){
   book.fast[k]=g.t+g.penalty;
   book.ghost[k]=validTape(tape)?tape:null;
 }
 book.best[k]=Math.max(book.best[k],g.score);
 if(book.check?.mode===k)book.check=null;
 return {first,better,high};
}
export const flightTape=(book,mode,seed)=>book.flight&&(mode!==3||book.day===seed)?book.ghost[mode]:null;
export function track(tape,t,code){
 if(tape&&tape.length<=maxLength)tape.push(32*t+code);
}
export const medals=book=>Math.max(book?.clear?.slice(0,3).filter(v=>v>0).length||0,
 book?.arena?.cups?.slice(0,3).filter(v=>v>0).length||0);
