import {manifest,itinerary,speeds} from './course.js';

export const charge=18;
const rider=()=>({score:0,hits:0,perfect:0,streak:0,longest:0,stamps:0,wind:0,index:0,grip:0,press:0,
 lock:0,results:[],bonus:0,fold:0,prior:0});
export function routeGame(leg,mode,seed,team=0){
 const mail=manifest(leg,mode,seed);
 const duration=itinerary(leg,mode).duration;
 return {leg,mode,seed,team,mail,t:0,duration,seats:team?[rider(),rider()]:[rider()],
  counted:0,delivered:0,together:0,chain:0,score:0,over:false};
}
export function roomOptions(v){
 return Number.isInteger(v?.leg)&&v.leg>=0&&v.leg<=3&&(v.mode===0||v.mode===1)&&(v.team===1||v.team===2);
}
export const legal=v=>Number.isInteger(v)&&v>=0&&v<=4;
export const windowFor=(g,p)=>speeds[g.mode].window+(p.wind?9:0);
function park(p,t){
 if(!p.grip)return;
 p.prior=p.grip;p.fold=Math.min(charge,Math.max(0,t-p.press));p.grip=0;
}
export function releaseInputs(g){for(const p of g.seats)park(p,g.t)}
export function canCharge(g,p){
 const e=g.mail[p.index];
 return e?.seal&&e.time-g.t<=95&&e.time-g.t+windowFor(g,p)>=charge;
}
function judge(g,p,side,reason){
 const k=p.index++,e=g.mail[k],error=g.t-e.time;
 const hit=!reason&&e.side===side&&Math.abs(error)<=windowFor(g,p);
 const perfect=hit&&(p.wind>0||Math.abs(error)<=speeds[g.mode].perfect);
 if(hit){
   p.hits++;p.longest=Math.max(p.longest,++p.streak);
   if(perfect){
     p.perfect++;
     if(!p.wind)p.stamps=Math.min(3,p.stamps+1);
   }
 }else p.streak=0;
 const points=hit?(perfect?150:100)+(e.seal?50:0)+Math.min(5,p.streak-1)*10:0;
 p.score+=points;
 const why=hit?perfect?'perfect':'good':reason||(e.side!==side?'side':error<0?'early':'late');
 p.results.push({time:g.t,side,why,points,perfect,hit,wind:!!p.wind});
 p.wind=Math.max(0,p.wind-1);
 p.grip=p.fold=p.prior=0;p.lock=10;
 // Cooperating players can cover a missed target. The synchronized bonus
 // needs two valid throws within 0.20 s, not just matching client reports.
 while(g.seats.every(s=>s.index>g.counted)){
   const a=g.seats[0].results[g.counted],b=g.seats[1]?.results[g.counted];
   const saved=a.hit||b?.hit;
   if(saved){g.delivered++;g.chain++}else g.chain=0;
   const together=a.hit&&b?.hit&&Math.abs(a.time-b.time)<=12;
   if(together)g.together++;
   g.score+=Math.max(a.points,b?.points||0)+(together?100:0);
   g.counted++;
 }
}
// A one-shot press sends a plain letter. Signed deliveries need the correct
// button held before release. All inputs are edges, not 60 Hz polling.
export function toss(g,index,key){
 const p=g.seats[index],e=p&&g.mail[p.index];
 if(g.over||!p||!e||!legal(key))return;
 if(key===4){park(p,g.t);return}
 if(key===3){
   if(p.stamps===3&&!p.wind){p.stamps=0;p.wind=2;p.bonus=g.t}
   return;
 }
 if(!key){
   if(!p.grip)return;
   if(g.t-p.press>=charge)judge(g,p,p.grip);
   else if(e.time-g.t<charge+5)judge(g,p,p.grip,'hold');
   else{p.grip=0;p.lock=5}
   return;
 }
 if(p.lock||p.grip)return;
 const gap=e.time-g.t;
 if(e.seal){
   if(gap<=95){p.press=g.t-(p.prior===key?p.fold:0);p.grip=key;p.fold=p.prior=0}
 }else if(gap<=windowFor(g,p)+14)judge(g,p,key);
}
export function postStep(g){
 if(g.over)return;
 g.t++;
 for(const p of g.seats){
   if(p.lock)p.lock--;
   const e=g.mail[p.index];
   if(e&&g.t>e.time+windowFor(g,p))judge(g,p,0,p.grip?'late':'miss');
 }
 if(g.t>=g.duration)g.over=true;
}
export const pct=(score,total)=>Math.round(100*score/total);
export const grade=(hits,n)=>['C','B','A','S','S+'][hits===n?4:hits>=n*.88?3:hits>=n*.72?2:hits>=n*.5?1:0];
