import {grade,lessons} from './challenge.js';
import {clean,defaults,stages} from './rules.js';
const count=n=>Number.isSafeInteger(n)&&n>=0&&n<=2e6?n:0;
export function scorecard(v){
 const played=count(v?.played);
 return {played,won:Math.min(played,count(v?.won)),local:count(v?.local),coop:count(v?.coop),
   best:count(v?.best),chain:count(v?.chain),saves:count(v?.saves),kos:count(v?.kos),
   marks:lessons.map((_,i)=>Math.min(3,count(v?.marks?.[i]))),
   cups:stages.map((_,i)=>count(v?.cups?.[i])),settings:clean(v?.settings)||defaults()};
}
export function keep(a,g){
 if(!g.over||g.stored||g.practice||g.people<1)return;
 g.stored=true;
 if(g.localPair){
   a.local++;
   if(g.mode===2&&g.winner===0)a.coop++;
   return {local:true,coop:a.coop};
 }
 if(g.people!==1)return;
 const p=g.seats[0];
 a.played++;a.kos+=p.kos;a.saves+=p.escaped;
 const first=!a.cups[g.stage]&&g.winner===0,high=p.kos>a.best;
 if(g.winner===0){a.won++;a.cups[g.stage]++}
 a.best=Math.max(p.kos,a.best);a.chain=Math.max(p.spree,a.chain);
 const marks=grade(g);
 if(marks)a.marks[g.lesson]=Math.max(a.marks[g.lesson],marks.stars);
 return {first,high,marks};
}
// Save a short rolling window of draw data, never a copy of WebGL objects,
// full room snapshots, or a persistent replay file. Events are immutable.
export function highlights(){
 const size=196,frames=Array(size);
 let last=-1,focus=-1,at=0,end=-1;
 function clear(){frames.fill(null);last=focus=-1}
 function remember(g){
   if(!g||!g.brawl||g.practice||g.over||g.finish&&g.finish<50||g.t<=last)return;
   const f=frames[g.t%size]??={};
   for(const key of ['t','lesson','time','finish','overtime','rule','mode','winner','stage','brawl','localPair','people','lives','practice'])f[key]=g[key];
   for(const list of ['seats','shots','pages','crates','cans']){
     const arr=f[list]??=[];arr.length=g[list].length;
     for(let i=0;i<arr.length;i++)Object.assign(arr[i]??={},g[list][i]);
   }
   f.fx=g.fx.slice();f.log=g.log.slice();
   if(g.log.length)focus=g.log.at(-1).t;
   last=g.t;
 }
 function begin(){
   if(!ready())return false;
   end=Math.min(last,focus+26);at=Math.max(0,focus-147,last-size+1);
   return true;
 }
 function read(dt){
   if(at>end+17)return null;
   let f;
   for(let i=Math.min(end,Math.floor(at));i>=Math.max(0,last-size+1)&&!f;i--){
     const a=frames[i%size];if(a?.t===i)f=a;
   }
   at+=dt*(at<focus-45?53:28);
   return f;
 }
 function ready(){return focus>24&&last-focus<69}
 return {clear,remember,begin,read,ready};
}
