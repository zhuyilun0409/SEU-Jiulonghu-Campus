import {routes} from '../routes.js';

// Selected stops, kept in the order of the two in-game through services.
// One link is one fictional dispatch unit, not a distance or timetable.
export const names=['图书馆北','纪忠楼','橘园','梅园','体育馆西','教八站','北门站','东北门','东门转盘','桃北食堂'];
const labels=names.map((name,i)=>i===1?'西门（纪忠楼）':i===9?'桃园北食堂':name);
const services=routes.slice(1).map(r=>r.stops.map(s=>labels.indexOf(s.label)).filter(i=>i>=0));
export const edges=[];
for(const service of services)for(let i=1;i<service.length;i++){
 const a=service[i-1],b=service[i];
 if(!edges.some(e=>e[0]===a&&e[1]===b))edges.push([a,b]);
}
const range=names.map((_,i)=>i);
function network(bypass){
 const open=bypass?range.filter(i=>i!==4&&i!==5):range;
 const paths=range.map(()=>Array(names.length).fill(null));
 for(const start of open){
   const row=paths[start],queue=[start];row[start]=[];
   for(let i=0;i<queue.length;i++){
     const at=queue[i];
     for(const [a,b] of edges){
       const j=a===at?b:b===at?a:-1;
       if(!open.includes(j)||row[j])continue;
       row[j]=[...row[at],j];queue.push(j);
     }
   }
 }
 // Every request must be runnable by itself from *any* allowed bus stop,
 // even when both spare-time passes have been used up.
 const requests=[];
 for(const a of open)for(const b of open){
   if(a===b||!paths[a][b])continue;
   const len=paths[a][b].length;
   if(len>4||open.some(v=>paths[v][a].length+len>8))continue;
   requests.push([a,b]);
 }
 return {open,paths,requests};
}
export const maps=[network(false),network(true)];
export const capacity=6;
export const limit=8;
export const extra=3;
export const batch=3;

// At most three groups: fewer than 90 precedence-respecting orderings.
// A trip can reuse a seat after its occupant alights. Minimise road use,
// then total passenger time, then empty movement. No greedy route choice.
export function plan(map,at,cards){
 const n=cards.length,mask=(1<<n)-1;
 const tasks=[],route=[at];
 let best=null;
 function visit(stop,on,done,riders,time,cost,dead,pool,peak){
   if(best&&(cost>best.cost||cost===best.cost&&time>best.time))return;
   if(done===mask){
     if(best&&best.cost===cost&&best.time===time&&best.dead<=dead)return;
     best={last:stop,cost,time,dead,pool,peak,path:route.slice(),tasks:tasks.slice()};
     return;
   }
   for(let phase=0;phase<2;phase++)for(let i=0;i<n;i++){
     const bit=1<<i,group=cards[i],board=!(on&bit);
     if(done&bit||Number(board)!==phase||board&&riders+group.size>capacity)continue;
     const next=board?group.a:group.b,path=map.paths[stop][next],len=path.length;
     const load=riders+(board?1:-1)*group.size;
     tasks.push({node:next,at:cost+len,slot:group.slot,on:board,load});
     route.push(...path);
     visit(next,on^bit,board?done:done|bit,load,time+len*riders,cost+len,
       dead+(riders?0:len),pool+((on&(on-1))?len:0),Math.max(peak,load));
     tasks.pop();route.length-=len;
   }
 }
 visit(at,0,0,0,0,0,0,0,0);
 best.people=cards.reduce((s,v)=>s+v.size,0);
 best.rush=best.cost>limit;
 return best;
}
