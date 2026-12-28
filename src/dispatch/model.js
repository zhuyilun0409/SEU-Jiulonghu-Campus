import {maps,plan,limit,extra,batch} from './graph.js';
export const jobs=[
 ['跟班实习','固定车单 · 5 班','先接北门站的同学去教八，再沿途接人。'],
 ['早八高峰','常规调度 · 8 班','同路的同学拼一班车，照顾等候最久的人。'],
 ['东门绕行','限行挑战 · 8 班','教学区两站暂停，所有车走东门。候车时间也更短。'],
 ['每日值班','同日同单 · 8 班','同一天的调度员面对同一份候车名单。']
];
const integer=(v,n)=>Number.isInteger(v)&&v>=0&&v<n;
export const validJob=mode=>integer(mode,jobs.length);
export const legal=opts=>validJob(opts?.mode);
export const validMove=(key,turn)=>integer(key,12)&&key>0&&integer(turn,8);
export const travelFrames=144;
export const lines=['青禾','蜜橙'];
const promote=[5,6.625,8];
const rand=g=>((g.rng=Math.imul(g.rng,1664525)+1013904223>>>0)/4294967296);
const roll=(g,n)=>Math.floor(rand(g)*n);
export function stampDate(day=new Date()){
 return day.getFullYear()*10000+(day.getMonth()+1)*100+day.getDate();
}
export function dispatch(mode=0,seed=42,team=false){
 if(!validJob(mode)||!integer(seed,4294967296)||typeof team!=='boolean')return null;
 if(!mode)seed=19020606;
 const g={mode,seed,rng:seed,team,turn:0,stops:mode===2?1:0,length:mode===0?5:8,
   stage:'plan',over:false,age:0,version:0,slots:Array(team?8:5).fill(null),log:[],
   buses:[],people:0,lost:0,shared:0,road:0,score:0,stars:0,earned:0,closed:0};
 for(let i=0;i<(team?2:1);i++){
   const at=i?0:6;
   g.buses.push({at,ready:false,picks:[],trip:plan(maps[g.stops],at,[]),boost:2,sent:0,carried:0});
 }
 refill(g);return g;
}
// The first two trips introduce both spare seats and the eastern branch.
const lesson=[[6,5,3],[6,4,2],[5,4,4],[9,3,4],[0,1,2],[0,2,3],[1,2,2],[8,9,3]];
function deal(g,i){
 const net=maps[g.stops];
 if(!g.turn&&!g.mode){
   const [a,b,size]=lesson[i];return {slot:i,a,b,size,life:i<3?1:3};
 }
 const available=net.requests.filter(([a,b])=>!g.slots.some(c=>c&&c.a===a&&c.b===b));
 const busy=g.turn%3===1?new Set([0,3,4,8]):new Set([1,5,6,9]);
 const preferred=available.filter(([,b])=>busy.has(b));
 const pool=preferred.length&&rand(g)<.54?preferred:available;
 const [a,b]=pool[roll(g,pool.length)];
 const size=[1,2,2,3,3,4,4][roll(g,7)],life=g.mode===2?2:2+roll(g,2);
 return {slot:i,a,b,size,life:g.mode?life:3};
}
function refill(g){
 for(let i=0;i<g.slots.length;i++)if(!g.slots[i])g.slots[i]=deal(g,i);
 for(const b of g.buses){b.ready=false;b.picks=[];b.trip=plan(maps[g.stops],b.at,[])}
}
export function estimate(g,i,picks){
 const bus=g.buses[i];
 return plan(maps[g.stops],bus.at,picks.map(j=>g.slots[j]));
}
export const owner=(g,j)=>g.buses.findIndex(b=>b.picks.includes(j));
export function possible(b){
 return b.trip.people>0&&b.trip.cost<=limit+(b.boost?extra:0);
}
export const goal=(g,n=1)=>Math.ceil(g.buses.length*g.length*promote[n-1]);
export const remaining=g=>g.slots.filter(c=>c.life===1).length;
export function command(g,i,k,turn=g.turn){
 if(g.stage!=='plan'||!validMove(k,turn)||turn!==g.turn||!integer(i,g.buses.length))return false;
 const bus=g.buses[i];
 if(k===9){
   if(!possible(bus))return false;
   bus.ready=!bus.ready;
   if(g.buses.every(b=>b.ready)){g.stage='ride';g.age=0}
 }else{
   if(bus.ready)return false;
   if(k===10){if(!bus.picks.length)return false;bus.picks.pop()}
   else if(k===11){if(!bus.picks.length)return false;bus.picks=[]}
   else{
     const slot=k-1,c=g.slots[slot],own=owner(g,slot);
     if(!c||own>=0&&own!==i)return false;
     if(own===i)bus.picks.splice(bus.picks.indexOf(slot),1);
     else if(bus.picks.length<batch)bus.picks.push(slot);
     else return false;
   }
   bus.trip=estimate(g,i,bus.picks);
 }
 g.version++;
 return true;
}
export function service(g){
 if(g.stage!=='ride')return;
 const picks=g.buses.map(b=>b.picks.slice());
 let carried=0,miss=0,bonus=0;
 for(const b of g.buses){
   const t=b.trip;
   carried+=t.people;
   bonus+=t.pool*3+Math.max(0,limit-t.cost)*2;
   b.at=t.last;b.sent++;b.carried+=t.people;
   if(t.rush)b.boost--;
   g.shared+=t.pool;g.road+=t.cost;
   for(const slot of b.picks)g.slots[slot]=null;
 }
 for(const c of g.slots){
   if(c&&--c.life<=0){miss+=c.size;g.slots[c.slot]=null}
 }
 g.earned=carried;g.closed=miss;
 g.people+=carried;g.lost+=miss;g.score=Math.max(0,g.score+carried*10+bonus-miss*5);
 g.log.push({picks,carried,miss,score:g.score});
 g.turn++;g.age=0;g.version++;
 if(g.turn>=g.length){
   g.over=true;g.stage='end';
   const credited=Math.max(0,g.people-Math.floor(g.lost/2));
   g.stars=[1,2,3].filter(i=>credited>=goal(g,i)).length;
 }else{
   g.stage='plan';refill(g);
 }
}
export function tick(g){
 if(g.stage==='ride'&&++g.age>=travelFrames)service(g);
}
