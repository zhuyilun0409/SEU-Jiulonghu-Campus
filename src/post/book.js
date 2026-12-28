import {legs} from './course.js';
import {grade} from './model.js';

const whole=(n,hi=1e7)=>Number.isInteger(n)&&n>=0&&n<=hi?n:0;
const entries=(raw,n,limit)=>Array.from({length:n},(_,i)=>whole(raw?.[i],limit));
export function restorePost(raw){
 const done=entries(raw?.done,3,3);
 return {done,played:whole(raw?.played),leg:whole(raw?.leg,3),mode:whole(raw?.mode,2),
  best:entries(raw?.best,8,20000),sent:whole(raw?.sent),day:whole(raw?.day,99991231),bestToday:whole(raw?.bestToday,20000)};
}
export function savePost(b,g){
 if(!g.over||g.team||g.recorded)return null;
 const p=g.seats[0],day=g.mode===2,id=g.leg+4*g.mode;
 g.recorded=true;b.played++;b.sent+=p.hits;b.leg=g.leg;b.mode=g.mode;
 const previous=day?(b.day===g.seed?b.bestToday:0):b.best[id];
 if(day){b.day=g.seed;b.bestToday=Math.max(previous,p.score)}
 else b.best[id]=Math.max(previous,p.score);
 let index=0,unlocked=[];
 for(let i=0;i<3;i++){
   if(g.leg<3&&g.leg!==i)continue;
   const length=legs[i].stops.length;
   const hits=p.results.slice(index,index+length).filter(r=>r.hit).length;
   const n=hits===length?3:hits>=length*.9?2:hits>=length*.7?1:0;
   if(n>b.done[i]){b.done[i]=n;unlocked.push(i)}
   index+=length;
 }
 return {unlocked,previous,grade:grade(p.hits,g.mail.length),best:p.score>previous};
}
export const stampCount=b=>b?.done?.reduce((s,v)=>s+v,0)||0;
