import {validJob,dispatch,service,command,stampDate} from './model.js';
import {pairRecord} from '../together.js';

export const address=(mode,team)=>mode+(team?4:0);
const clean=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e6?n:0;
export function readDesk(raw){
 const score=[0,1,2,3].map(k=>clean(raw?.score?.[k]));
 const saved=Array.from({length:8},(_,i)=>{
   const v=raw?.saved?.[i];
   return v&&i===address(v.mode,v.team)&&restore(v)?v:null;
 });
 return {saved,score,completed:clean(raw?.completed),carried:clean(raw?.carried),
   stars:Math.min(clean(raw?.stars),3),today:clean(raw?.today),daily:clean(raw?.daily)};
}
// A checkpoint stores only the deal seed and receipts. Reconstruct the
// passenger manifests and validate every assignment when loading.
export function restore(v){
 if(!v||!validJob(v.mode)||typeof v.team!=='boolean'||!Number.isInteger(v.seed)||!Array.isArray(v.log)||!Array.isArray(v.picks))return null;
 const g=dispatch(v.mode,v.seed,v.team);
 if(!g||v.log.length>=g.length||v.mode===3&&v.seed!==stampDate())return null;
 function apply(row,depart){
   if(!Array.isArray(row)||row.length!==g.buses.length)return false;
   for(const [i,picks] of row.entries()){
     if(!Array.isArray(picks)||picks.length>3||new Set(picks).size!==picks.length)return false;
     for(const k of picks)if(!Number.isInteger(k)||k<0||k>=g.slots.length||!command(g,i,k+1))return false;
     if(depart&&!command(g,i,9))return false;
   }
   return true;
 }
 for(const row of v.log){
   if(!apply(row,true))return null;
   service(g);
 }
 if(!apply(v.picks,false))return null;
 g.localPair=g.team;
 return g;
}
export function receipt(g){
 return {mode:g.mode,seed:g.seed,team:g.team,log:g.log.map(s=>s.picks),picks:g.buses.map(b=>b.picks.slice())};
}
export function recordDesk(state,g){
 if(!g||g.saved)return;
 const book=state.dispatch,i=address(g.mode,g.team);
 if(!g.over){
   book.saved[i]=receipt(g);return;
 }
 g.saved=true;book.saved[i]=null;
 if(g.team){pairRecord(state,'dispatch',g,g.score);return}
 book.completed++;book.carried+=g.people;
 book.score[i]=Math.max(book.score[i],g.score);book.stars=Math.max(book.stars,g.stars);
 if(g.mode===3){
   if(book.today!==g.seed){book.today=g.seed;book.daily=0}
   book.daily=Math.max(book.daily,g.score);
 }
}
