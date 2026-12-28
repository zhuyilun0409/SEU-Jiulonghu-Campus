// Simulation units are metres and seconds, input and clocks use 60 Hz.
export const pitch={x:15.6,z:9.5,goal:2.46,bar:2.19,radius:.143,post:.062};
const {x:X,z:Z,radius:R}=pitch;
const {abs,hypot,sin,cos,min,max,sign}=Math;
export const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const dir=t=>t?-1:1;
export const fields=t=>[t*3,t*3+1];
export const keys={left:1,right:2,up:4,down:8,sprint:16,shoot:32,pass:64,cut:128};
export const validKeys=k=>Number.isInteger(k)&&k>=0&&k<=255;
export const validRules=v=>[0,1,2].includes(v?.mode)&&[0,1,2].includes(v.level);
export const modes=['抢三球','两分钟','同队挑战'],levels=['课间','校队','决赛'];
export const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
export function rand(g){g.seed=(Math.imul(1664525,g.seed)+1013904223)>>>0;return g.seed/4294967296}
const blank=()=>({goals:0,shots:0,passes:0,complete:0,steals:0,saves:0,possession:0,posts:0});
export function fixture({mode=0,players=1,level=1,seed=1,first=0,practice=false}={}){
 const team=players>1&&mode===2;
 const g={mode,level,players,team,practice,localPair:players===2,seed:seed>>>0,first,over:false,winner:-1,
   t:0,live:0,limit:(mode===1?120:90)*60,stage:'play',pause:0,extra:false,lastGoal:null,mark:0,events:[],
   stats:[blank(),blank()],score:[0,0],line:[],ball:null,control:[0,team?1:3],held:[0,0],before:[0,0],lock:[0,0],chain:0};
 setup(g,first);
 return g;
}
export function setup(g,side){
 g.stage='play';g.pause=0;g.line=[];g.lock=[0,0];g.chain=0;
 g.control=[0,g.team?1:3];g.free=36;g.restart=side;
 for(let n=0;n<6;n++){
   const team=n<3?0:1,d=dir(team),job=n%3,k=job===2;
   const x=k? -X+1.08:job?-6.65:team===side?-.51:-4.6;
   const z=k?0:job?d*(team===side?-4.3:4.6):0;
   g.line.push({n,team,k,x:d*x,z,vx:0,vz:0,dx:d,dz:0,stride:0,energy:100,charge:0,aim:0,dink:false,block:0,boot:0,
     guard:0,slide:0,reach:0,cut:0,cd:0,stun:0,drive:0,dive:0,diveZ:0,gloveY:0,gloveZ:0,save:0,
     hold:0,wait:0,wing:job?1:-1,skill:0,call:0,volley:0,run:0,slant:1,wind:0,catchAt:0,
     active:!(g.practice&&team===1&&!k)});
 }
 const owner=side*3;
 g.ball={x:0,y:R,z:0,vx:0,vy:0,vz:0,spin:0,roll:0,swirl:0,last:owner,touch:owner,owner,since:0,loose:0,kind:'kickoff',to:-1,hit:false};
 g.line[owner].guard=23;reset(g);
}
export function reset(g){
 g.held.fill(0);g.before.fill(0);
 for(const p of g.line){p.charge=0;p.dink=false;p.volley=0;p.aim=0}
}
export function input(g,i,bits){
 if(!g.over&&validKeys(bits)&&(i===0||i===1&&g.players>1))g.held[i]=bits;
}
export function event(g,kind,p,v=0){
 g.events.push({id:++g.mark,t:g.t,kind,team:p.team,n:p.n,v,x:g.ball.x,z:g.ball.z});
 if(g.events.length>10)g.events.shift();
}
export function put(g,p,guard=10){
 const b=g.ball,from=g.line[b.last],former=g.line[b.owner];
 if(former&&former!==p){former.charge=former.guard=0;former.dink=false}
 if(!former&&from!==p&&from.team===p.team&&b.kind==='pass'){
   g.stats[p.team].complete++;p.skill=52;g.chain=min(3,g.chain+1);event(g,'link',p);
 }else if(from.team!==p.team||p.k)g.chain=0;
 b.owner=p.n;b.touch=p.n;b.last=p.n;b.to=-1;b.hit=false;
 b.since=0;b.kind='feet';b.vx=b.vz=b.vy=b.spin=0;
 p.guard=guard;p.hold=0;p.charge=0;p.dink=false;p.volley=0;p.catchAt=g.t;
 p.slide=0;
 if(!p.k&&!g.team&&p.team<g.players){g.control[p.team]=p.n;g.lock[p.team]=14}
}
function release(g,p,x,z,speed,up,spin,kind,target=-1){
 const b=g.ball,d=hypot(x,z)||1,dx=x/d,dz=z/d;
 b.owner=-1;b.touch=b.last=p.n;b.loose=b.since=0;b.kind=kind;b.to=target;b.hit=false;
 b.x=clamp(p.x+dx*.54,-X+R+.01,X-R-.01);b.z=clamp(p.z+dz*.54,-Z+R+.01,Z-R-.01);b.y=p.k?.5:R+.022;
 b.vx=dx*speed;b.vz=dz*speed;b.vy=up;b.spin=spin;
 p.dx=dx;p.dz=dz;p.charge=0;p.dink=false;p.guard=p.volley=0;p.boot=18;
 p.vx*=.6;p.vz*=.6;p.block=11;
 event(g,kind,p,speed);
}
export const partner=(g,p)=>g.line[p.n%3===0?p.n+1:p.n-1];
export function pass(g,p){
 const q=p.k?g.line[fields(p.team).sort((a,b)=>g.line[b].x*dir(p.team)-g.line[a].x*dir(p.team))[0]]:partner(g,p);
 const length=dist(p,q),speed=clamp(11+length*.58,12,19),dt=length/speed;
 const ahead=q.run>0||q.call>0?.93:.79;
 const tx=clamp(q.x+q.vx*dt*ahead,-X+1,X-1),tz=clamp(q.z+q.vz*dt*ahead,-Z+.6,Z-.6);
 release(g,p,tx-p.x,tz-p.z,speed,p.k?2.1:max(0,length-8)*.105,0,'pass',q.n);
 g.ball.meetX=tx;g.ball.meetZ=tz;
 p.run=p.k?0:125;q.call=0;g.stats[p.team].passes++;
 if(!g.team&&p.team<g.players){g.control[p.team]=q.n;g.lock[p.team]=43}
}
export function shotLine(g,p,charge=p.charge,aim=p.aim,dink=p.dink){
 const d=dir(p.team),keeper=g.line[5-p.team*3],distance=max(.6,X-p.x*d);
 const side=aim||(abs(keeper.z)>.16?-sign(keeper.z):p.z>0?-1:1);
 const power=clamp(charge/37,.15,1.26),sweet=charge>=23&&charge<=37;
 let target=side*(aim?1.96:1.54);
 if(power>1.05)target+=side*(power-1.05)*5.2;
 const gap=hypot(distance,target-p.z),line=target-p.z;
 const speed=dink?clamp(gap*.97+5.75,8,17):12.1+power*10.75+(sweet?1.65:0)+(p.skill?1.9:0);
 const curve=dink?0:-side*d*(sweet?9:4)*clamp(gap/11,.25,1);
 const up=dink?clamp((gap-.45)/speed*4.85+1.82,4.75,7.1):min(5.4,.97+power*1.36+max(0,gap-5)*.134)+(power>1?(power-1)*5:0);
 return {x:distance*d,z:line-curve*d*.5*(gap/speed)**2,speed,up,curve,target,sweet};
}
export function shoot(g,p){
 const a=shotLine(g,p);
 release(g,p,a.x,a.z,a.speed,a.up,a.curve,p.dink?'chip':'shot');
 p.wind=a.sweet?17:0;g.stats[p.team].shots++;
}
export function carry(g,p){
 const b=g.ball;
 const run=min(hypot(p.vx,p.vz)/5.75,1.18),a=p.stride*3.15;
 const ahead=p.k?.34:.48+run*(.087+.092*sin(a));
 const side=p.k?0:p.charge?.14:.089*cos(a);
 b.x=clamp(p.x+p.dx*ahead-p.dz*side,-X+R+.015,X-R-.015);
 b.z=clamp(p.z+p.dz*ahead+p.dx*side,-Z+R,Z-R);
 if(p.k&&p.save>14){
   const a=(p.save-14)/13;
   b.z+=a*clamp(p.gloveZ-p.z,-1.09,1.09);
 }
 b.y=p.k?.91+(p.gloveY-.91)*clamp((p.save-9)/17,0,1):R+.034*abs(sin(a))*run;
 b.roll+=run*.56;b.swirl+=run*.018;p.hold++;
}
