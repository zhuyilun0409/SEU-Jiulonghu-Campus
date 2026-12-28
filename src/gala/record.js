import {games,options,defaults,lap} from './rules.js';
const count=n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000?n:0;
export function record(v){
 const cups=count(v?.cups);
 return {cups,parts:count(v?.parts),scraps:count(v?.scraps),titles:Math.min(cups,count(v?.titles)),podiums:Math.min(cups,count(v?.podiums)),
  wins:games.map((_,i)=>count(v?.wins?.[i])),plays:games.map((_,i)=>count(v?.plays?.[i])),
  best:games.map((_,i)=>count(v?.best?.[i])),bumps:count(v?.bumps),pairs:count(v?.pairs),
  duos:[0,1].map(i=>count(v?.duos?.[i])),prefs:options(v?.prefs)||defaults()};
}
export const earned=v=>games.reduce((total,_,i)=>total+Number(!!v?.wins?.[i]),0);
export const timer=t=>(t/60).toFixed(2)+' 秒';
export const result=(id,v,done)=>id===4?(done?timer(done):Math.min(99,Math.floor(v/(3*lap)*100))+'%'):v+' 分';
export function keep(v,g){
 if(g.stored||!g.over||g.people!==1&&!g.localPair)return;
 g.stored=true;
 if(g.localPair){
   v.pairs++;
   if(g.winners.length===1&&g.winners[0]<2)v.duos[g.winners[0]]++;
   return {local:true};
 }
 if(g.tricks){
   v.parts+=g.seats[0].parts;
   if(g.winners.length===1&&!g.winners[0])v.scraps++;
   return {tricks:true};
 }
 const before=earned(v),highs=[],wins=g.winners.includes(0),win=wins&&g.winners.length===1;
 for(const h of g.history){
   const i=h.id;v.plays[i]++;
   if(h.ranks[0]===1&&h.ranks.some(n=>n>1))v.wins[i]++;
   const score=i===4?h.times[0]:h.scores[0],previous=v.best[i];
   if(score&&(!previous||(i===4?score<previous:score>previous))){
     v.best[i]=score;highs.push(i);
   }
 }
 v.bumps+=g.seats[0].bump;
 if(g.rounds>1){v.cups++;if(win)v.titles++;if(wins)v.podiums++}
 return {newMarks:earned(v)-before,highs};
}
