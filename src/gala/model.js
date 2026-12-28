import {games,options,validKeys,defaults,rand,shuffle,clamp,d2,norm,body,wide,far,docks,track,podium,bonus,dashCost,startTicks,breakTicks} from './rules.js';
import {special,station,setup,spill} from './stations.js';
import {parts,partsSetup} from './parts.js';
import {think} from './bots.js';
const {abs,round,min,max,sign,trunc}=Math;
export const scoreOf=(g,p)=>g.id===4&&p.done?99000+2200-p.done:p.score;
const inc=(v,a,step)=>v+clamp(a-v,-step,step);
const start=(g,p,i)=>{
 const k=g.positions[i],d=g.docks[k];
 let x=d.x,z=d.z;
 const lane=round((k-(g.count-1)*.5)*790);
 if(g.id===1){x=g.docks[i].x;z=g.docks[i].z}
 if(g.id===3){
   x=round(x*.68);z=round(z*.81);
 }
 if(g.id===4)({x,z}=track(0,lane));
 const [ax,az]=g.id===4?[-1000,0]:norm(-x,-z);
 Object.assign(p,{x,z,ax,az,lane,distance:0,done:0,boost:0,beam:0,vx:0,vz:0,kx:0,kz:0,hits:0,score:0,
   gum:0,charge:0,dash:0,cd:0,tool:0,magnet:0,field:0,brace:0,stun:0,safe:0,hop:0,bag:0,step:0,plan:0,target:-1,edge:0,go:0});
};
function next(g){
 g.index++;g.id=g.order[g.index];g.at=0;g.limit=games[g.id].seconds*60;
 g.phase='brief';g.left=startTicks;g.fx=[];g.positions=shuffle(g,g.seats.map(p=>p.id));
 g.turns=[...g.positions,...shuffle(g,g.positions.slice())];
 if(g.count===2)g.turns.push(g.positions[0]);
 g.docks=docks(g.count);
 g.seats.forEach((p,i)=>start(g,p,i));
 setup(g);partsSetup(g);
}
export function game(v=defaults(),seed=1,people=1){
 const o=options(v);
 if(!o||!Number.isInteger(seed)||seed<0||seed>4294967295||!Number.isInteger(people)||people<0||people>o.count)throw Error('无效的机巧派对场次');
 const g={...o,people,seed,rng:seed,t:0,index:-1,over:false,fxNo:0,history:[],seats:[],winners:[]};
 g.order=o.rounds===1?[o.pick]:shuffle(g,games.map((_,i)=>i)).slice(0,o.rounds);
 for(let i=0;i<g.count;i++)g.seats.push({id:i,bot:i>=people,bump:0,parts:0,points:0,wins:0,rng:rand(g,4294967296)});
 next(g);return g;
}
function hold(p,bits){
 p.edge|=bits&~p.go;p.go=bits;
}
export function input(g,i,bits){
 if(!Number.isInteger(i)||i<0||i>=g.people||!validKeys(bits)||g.over)return false;
 hold(g.seats[i],bits);return true;
}
export function reset(g){
 for(const p of g.seats){p.go=p.edge=p.plan=0}
}
export function canHit(p){return !p.safe&&!p.brace&&!p.stun&&!(p.hop>7&&p.hop<35)}
function block(g,p,q){
 if(!p.dash||p.hits&(1<<q.id)||!canHit(q)||p.hop>5&&p.hop<37)return;
 const x=q.x-p.x,z=q.z-p.z;
 if(x*p.ax+z*p.az<0)return;
 p.hits|=1<<q.id;p.bump++;
 const [nx,nz]=norm(x*2+p.ax,z*2+p.az,232);
 q.kx=nx;q.kz=nz;q.vx=q.vz=q.dash=q.field=q.magnet=0;
 q.safe=61;q.stun=12;
 if(q.bag)spill(g,q,nx,nz);
 bonus(g,q.x,q.z,p.id,0,'bump',q.id);
}
function border(g,p){
 p.x=clamp(p.x,-wide,wide);p.z=clamp(p.z,-far,far);
 if(g.id===3&&p.x*p.x+p.z*p.z<1210**2)[p.x,p.z]=norm(p.x||1,p.z,1212);
}
function separate(g,p,q){
 const d=d2(p,q),r=body*2;
 if(d>=r*r||abs(height(p)-height(q))>887)return;
 if(p.dash&&q.dash&&!p.safe&&!q.safe){
   p.dash=q.dash=0;p.safe=q.safe=36;p.stun=q.stun=8;
   const [kx,kz]=norm(q.x-p.x||1,q.z-p.z,169);
   p.kx=-kx;p.kz=-kz;q.kx=kx;q.kz=kz;
   bonus(g,round((p.x+q.x)*.5),round((p.z+q.z)*.5),-1,0,'bump');
 }else{
   block(g,p,q);block(g,q,p);
 }
 const [x,z]=norm(q.x-p.x||1,q.z-p.z,r-round(Math.sqrt(d))+1);
 const a=p.brace&&!q.brace?0:q.brace&&!p.brace?1:.5;
 p.x-=round(x*a);p.z-=round(z*a);q.x+=round(x*(1-a));q.z+=round(z*(1-a));
 border(g,p);border(g,q);
}
export function height(p){
 if(!p.hop)return 0;
 return round(3.38*p.hop*(41-p.hop));
}
function move(g,p){
 if(p.done)return;
 if(p.gum)p.gum--;
 if(p.charge)p.charge--;
 if(p.cd)p.cd--;
 if(p.tool)p.tool--;
 if(p.dash)p.dash--;
 if(p.brace)p.brace--;
 if(p.field)p.field--;
 if(p.magnet)p.magnet--;
 if(p.safe)p.safe--;
 if(p.stun)p.stun--;
 if(p.hop)p.hop--;
 const b=p.go,edge=p.edge;p.edge=0;
 const m=(b&2?1:0)-(b&1?1:0),n=(b&8?1:0)-(b&4?1:0);
 if((m||n)&&!p.stun&&!p.dash&&g.id!==4)[p.ax,p.az]=norm(m,n);
 if(edge&32)special(g,p);
 if(edge&16&&!p.cd&&!p.stun&&!(g.id===0&&p.brace)){
   if(p.gum)bonus(g,p.x,p.z,p.id,0,'popGum');
   p.gum=0;
   p.dash=g.id===4?26:12;p.hits=0;p.cd=dashCost(g.id);
   bonus(g,p.x,p.z,p.id,0,g.id===4?'boost':'dash');
 }
 if(g.id===4)return;
 const pace=p.stun?0:g.id===0&&p.brace?6:p.bag?83:g.id===2&&p.id===g.hot?120:103;
 const speed=p.gum?round(pace*.52):p.charge?round(pace*1.23):pace;
 if(p.dash){
   const s=164+p.dash*8;p.vx=round(p.ax*s/1000);p.vz=round(p.az*s/1000);
   if(p.dash===1){p.vx=trunc(p.vx*.56);p.vz=trunc(p.vz*.56)}
 }else{
   const mag=m&&n?round(speed*.7071):speed;
   p.vx=inc(p.vx,m*mag,27);p.vz=inc(p.vz,n*mag,27);
 }
 p.x+=p.vx+p.kx;p.z+=p.vz+p.kz;p.kx=trunc(p.kx*.881);p.kz=trunc(p.kz*.881);
 p.step+=max(abs(p.vx),abs(p.vz));
 border(g,p);
}
// Only completed rounds get points. Equal finishes share a place. The cup
// never resolves a tie by array order, including a perfect two-player draw.
function settle(g){
 const raw=g.seats.map(p=>scoreOf(g,p)),ranks=podium(raw),all=ranks.every(r=>r===1);
 const pts=ranks.map(r=>[0,5,3,2,1][r]);
 for(const p of g.seats){
   p.points+=pts[p.id];
   if(!all&&ranks[p.id]===1)p.wins++;
 }
 g.history.push({id:g.id,ranks,pts,scores:g.seats.map(p=>p.score),times:g.seats.map(p=>p.done)});
 const total=g.seats.map(p=>p.points*10+p.wins),r=podium(total);
 g.winners=g.seats.filter(p=>r[p.id]===1).map(p=>p.id);
 g.phase='round';g.left=g.index+1===g.order.length?114:breakTicks;
 bonus(g,0,0,-1,0,'round');
}
export function tick(g){
 if(g.over)return;
 g.t++;
 if(g.phase==='round'){
   if(g.left===(g.index+1===g.order.length?114:breakTicks)-41&&g.history.at(-1).ranks.some(k=>k!==1))
     bonus(g,0,0,-1,0,'grab');
   if(--g.left>0)return;
   if(g.index+1===g.order.length){g.phase='end';g.over=true}
   else next(g);
   return;
 }
 if(g.phase==='brief'){
   if(g.left>32)for(const p of g.seats)p.edge=0;
   if(!--g.left){g.phase='run';bonus(g,0,0,-1,0,'go')}
   return;
 }
 g.at++;
 for(const p of g.seats)if(p.bot&&!p.done)hold(p,think(g,p));
 for(const p of g.seats)move(g,p);
 if(g.id!==4)for(let i=0;i<g.count;i++)for(let j=i+1;j<g.count;j++)separate(g,g.seats[i],g.seats[j]);
 station(g);
 if(g.supply)parts(g);
 if(g.at>=g.limit)settle(g);
}
export const placing=g=>podium(g.seats.map(p=>p.points*10+p.wins));
