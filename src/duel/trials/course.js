import {duel} from '../battle.js';
import {schools,campusSchools,allSchools,hz,ranks,roundSeconds} from '../powers.js';
import {relics,equip} from './relics.js';
import {pack,unpack} from '../playback.js';

export const length=4;
const validHero=id=>allSchools.some(s=>s.id===id);
const uint=(v,cap=99999999)=>Number.isSafeInteger(v)&&v>=0&&v<=cap;
const amount=(v,cap)=>uint(v,cap)?v:0;
const isCode=n=>typeof n==='string'&&/^[0-9]{6}$/.test(n);
export const rollCode=()=>String(Math.floor(Math.random()*1000000)).padStart(6,'0');
export function todayCode(day=new Date()){
 return [day.getFullYear()%100,day.getMonth()+1,day.getDate()].map(v=>String(v).padStart(2,'0')).join('');
}
// The same six digits always deal the same course. The draw does not consume
// the combat RNG and depends on neither a player's loadout nor their stats.
function draw(seed){
 let state=(Number(seed)*17401+691)>>>0;
 function next(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state}
 function shuffle(array){
   for(let j=array.length-1;j>0;j--){
     const k=Math.floor(next()/4294967296*(j+1));
     [array[j],array[k]]=[array[k],array[j]];
   }
   return array;
 }
 return {shuffle,next};
}
export function course(code){
 const {shuffle,next}=draw(code);
 const pool=[0,1,2].map(n=>shuffle(relics.filter(r=>r.path===n).map(r=>r.id)));
 const basic=shuffle(schools.map(s=>s.id)),major=shuffle(campusSchools.map(s=>s.id));
 const mixed=shuffle([basic.pop(),major.pop(),basic.pop()]);mixed.push(major.pop());
 const order=shuffle([0,1,2]);
 const opponents=mixed.map((id,i)=>({id,seed:next(),loadout:
  [[],[pool[order[0]][0]],[pool[order[1]][1]],[pool[order[0]][2],pool[order[2]][3]]][i]}));
 return {opponents,deals:Array.from({length:5},(_,i)=>pool.map(p=>p[i]))};
}
export function newRun({hero,rank},code=todayCode()){
 if(!validHero(hero)||!uint(rank,2)||!isCode(code))return null;
 return {v:1,hero,rank,code,redraw:-1,picks:[],history:[]};
}
export const completed=r=>r.history.reduce((v,h)=>v+Number(h.won),0);
export const losses=r=>r.history.length-completed(r);
export const finished=r=>losses(r)===2||completed(r)===length;
export const resumeReady=r=>!finished(r)&&r.picks.length>completed(r);
export function offers(r,plan=course(r.code)){
 const n=completed(r);
 return finished(r)||resumeReady(r)?[]:plan.deals[r.redraw===n?4:n];
}
export function replace(r){
 if(!r||r.redraw!==-1||!offers(r).length)return false;
 r.redraw=completed(r);return true;
}
export function accept(r,id){
 if(!offers(r).includes(id))return false;
 r.picks.push(id);return true;
}
export function startLeg(r){
 if(!resumeReady(r))return null;
 const index=completed(r),{id,seed,loadout}=course(r.code).opponents[index];
 const g=duel({hero:r.hero,rank:r.rank,rival:id},seed);
 g.trial={index,code:r.code,attempt:r.history.length};
 equip(g.fighters[0],r.picks);equip(g.fighters[1],loadout);
 return g;
}
export function legScore(report){
 if(!report.won)return 0;
 const speed=Math.max(0,roundSeconds-report.seconds);
 const craft=Math.min(120,10*report.dodges+20*report.cuts+12*report.links);
 return 300+report.hp*2+speed*2+craft;
}
export const total=r=>r.history.reduce((v,a)=>v+legScore(a),0)+(completed(r)===length&&!losses(r)?100:0);
function summary(g){
 const [f,b]=g.fighters,s=g.stats[0];
 return {won:g.winner===0,hp:f.hp,enemy:b.hp,seconds:Math.min(9999,Math.ceil(g.tick/hz)),cuts:s.interrupts,dodges:s.dodges,
   links:s.followUps,triggers:Object.values(f.traits.triggered).reduce((v,x)=>v+x,0),healing:f.traits.recovery};
}
// Save after committing a pick and after a leg. Loading during a match
// restarts that same leg with its original enemy, choices, and seed.
export function finishLeg(book,r,g){
 if(!g?.trial||g.stored||!resumeReady(r)||book.pending!==r||g.trial.code!==r.code||
   g.trial.attempt!==r.history.length||g.trial.index!==completed(r)||g.hero!==r.hero||
   g.rank!==r.rank||g.rival!==course(r.code).opponents[completed(r)].id||
   !['break','done'].includes(g.stage)||![0,1].includes(g.winner))return false;
 const report=summary(g),film=pack(g);
 if(film)report.film=film;
 g.stored=true;r.history.push(report);
 book.depth=Math.max(book.depth,completed(r));
 if(finished(r)){
   book.runs++;
   if(completed(r)===length){
     book.clears++;
     if(!book.heroes.includes(r.hero))book.heroes.push(r.hero);
   }
   const pts=total(r);
   g.trial.record=pts>book.best[r.rank];
   book.best[r.rank]=Math.max(book.best[r.rank],pts);
   book.last=r;book.pending=null;
 }
 return true;
}
function restoreRun(snapshot,done){
 if(snapshot?.v!==1||!isCode(snapshot.code)||!Array.isArray(snapshot.picks)||snapshot.picks.length>4||
   !Array.isArray(snapshot.history)||snapshot.history.length>5||!(snapshot.redraw===-1||uint(snapshot.redraw,3)))return null;
 const r=newRun(snapshot,snapshot.code);if(!r)return null;
 r.redraw=snapshot.redraw;
 for(const x of snapshot.history){
   if(finished(r)||(!resumeReady(r)&&!accept(r,snapshot.picks[completed(r)]))||typeof x?.won!=='boolean'||
    !uint(x.hp,100)||!uint(x.enemy,100)||x.won!==(x.hp>x.enemy)||x.hp===x.enemy||!uint(x.seconds,9999)||
    ![x.cuts,x.dodges,x.links,x.triggers,x.healing].every(v=>uint(v,99999)))return null;
   const {won,hp,enemy,seconds,cuts,dodges,links,triggers,healing}=x;
   const report={won,hp,enemy,seconds,cuts,dodges,links,triggers,healing};
   const film=unpack(x.film,true);
   if(film&&film.hero===r.hero&&film.rank===r.rank&&film.leg===completed(r)&&
     film.build[0].join()===r.picks.join()&&film.hp[0]===hp&&film.hp[1]===enemy){
     const {id,seed,loadout}=course(r.code).opponents[film.leg];
     if(film.seed===seed&&film.rival===id&&loadout.join()===film.build[1].join())report.film=film;
   }
   r.history.push(report);
 }
 if(!finished(r)&&r.picks.length<snapshot.picks.length&&!accept(r,snapshot.picks[r.picks.length]))return null;
 if(r.redraw>completed(r)||r.picks.length!==snapshot.picks.length||finished(r)!==done)return null;
 return r;
}
export function restoreTrials(raw){
 const runs=amount(raw?.runs);
 return {pending:restoreRun(raw?.pending,false),last:restoreRun(raw?.last,true),
  runs,clears:Math.min(runs,amount(raw?.clears)),depth:amount(raw?.depth,4),
  heroes:allSchools.map(s=>s.id).filter(id=>Array.isArray(raw?.heroes)&&raw.heroes.includes(id)),
  best:ranks.map((_,i)=>amount(raw?.best?.[i],3060))};
}
