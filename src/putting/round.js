import {circuit,holes,width,length,outer,radius,rail,cup,floor,endpoints} from './course.js';

export const raceTime=60*55,limit=9,finishTicks=107;
const {min,max,sqrt,hypot,sin,cos,atan2,PI,round,abs}=Math;
const gravity=12.45,drag=3.2,impactDelay=11,speedLimit=14;
const clamp=(v,a,b)=>max(a,min(b,v));
const fixed=v=>round(v*1e6)*1e-6;
export const angle=(x,z)=>((round(atan2(x,-z)*1800/PI)%3600)+3600)%3600;
export const vector=n=>[sin(n*PI/1800),-cos(n*PI/1800)];
export const gap=(s,h)=>hypot(s.x-h.goal[0],s.z-h.goal[1]);
export const aimTo=(s,h)=>angle(h.goal[0]-s.x,h.goal[1]-s.z);
export const forceTo=(s,h)=>clamp(round(100*sqrt(gap(s,h)*2*drag)/12.15),6,100);
const uint=(n,cap)=>Number.isInteger(n)&&n>=0&&n<=cap;
// Network command carries the expected hole and stroke. An input arriving
// after a slow frame, reset, or timeout can never strike a fresh ball.
export function packet(g,side,yaw,power){
 return {keys:g.index*10+g.seats[side].shots,x:power*4096+yaw};
}
export function decode(keys,x){
 if(!uint(keys,89)||!uint(x,100*4096+3599)||x%4096>=3600||x<6*4096)return null;
 return [x%4096,Math.floor(x/4096)];
}
export function firePacket(g,side,keys,x){
 const cmd=decode(keys,x);
 return !!cmd&&g.index*10+g.seats[side]?.shots===keys&&hit(g,side,...cmd);
}
function ball(h){
 const [x,z]=h.tee;
 return {x,z,y:0,vx:0,vz:0,vy:0,rollX:0,rollZ:0,shots:0,phase:'aim',age:0,leaf:false,
   warp:-1,launch:false,last:null,seq:0,events:[],trace:[],log:[],result:null};
}
function load(g){
 g.id=g.order[g.index];const h=holes[g.id];
 g.seats=g.report.map(()=>ball(h));g.age=g.done=0;
}
export function roundOf(course=0,pair=false){
 if(!uint(course,12))return null;
 const report=pair?[[],[]]:[[]];
 const g={course,pair,order:circuit(course),index:0,report,time:0,over:false};
 load(g);
 return g;
}
function emit(s,key){
 s.events.push({key,x:s.x,z:s.z,t:s.age,seq:++s.seq});
 if(s.events.length>5)s.events.shift();
}
export function hit(g,i,yaw,power){
 const s=g.seats[i];
 if(g.over||g.done||!s||s.phase!=='aim'||!uint(yaw,3599)||!uint(power,100)||power<6||s.shots>=limit)return false;
 s.last={x:s.x,z:s.z,leaf:s.leaf,warp:s.warp,yaw,power};
 s.shots++;s.log.push([g.age,yaw,power]);s.phase='swing';s.age=0;s.events.length=s.trace.length=0;
 return true;
}
function launch(s,h){
 const [dx,dz]=vector(s.last.yaw);
 const initial=s.last.power*.1215*(floor(h,s.x,s.z)==='sand'?.84:1);
 s.vx=initial*dx;s.vz=initial*dz;s.vy=0;
 s.phase='roll';s.launch=false;emit(s,'putt');
}
function wall(s,ax,az,bx,bz,r,vx=0,vz=0,spin=0){
 const ux=bx-ax,uz=bz-az;
 const t=clamp(((s.x-ax)*ux+(s.z-az)*uz)/(ux*ux+uz*uz||1),0,1);
 const dx=s.x-ax-t*ux,dz=s.z-az-t*uz,d2=dx*dx+dz*dz;
 const near=radius+r;
 if(d2>=near*near)return;
 const d=sqrt(d2),nx=d>1e-6?dx/d:1,nz=d>1e-6?dz/d:0;
 s.x+=nx*(near-d+.00001);s.z+=nz*(near-d+.00001);
 const approach=(s.vx-vx+spin*(t-.5)*uz)*nx+(s.vz-vz-spin*(t-.5)*ux)*nz;
 if(approach>=0)return;
 const k=vx||vz||spin?1.54:r>.22?1.01+(r>.3?.93:.79):1.78;
 s.vx-=k*approach*nx;s.vz-=k*approach*nz;
 if(approach<-.85)emit(s,'bank');
}
function sink(s,h,velocity){
 const x=h.goal[0]-s.x,z=h.goal[1]-s.z;
 const d=x*x+z*z;
 if(d>cup*cup||s.y>.09)return false;
 if(velocity>5.12){
   if(!s.lip){s.lip=true;emit(s,'rim');s.vx*=.945;s.vz*=.945}
   return false;
 }
 if(d>(cup-.08)**2&&velocity>1.88&&(x*s.vx+z*s.vz<0))return false;
 s.phase='cup';s.rest=[s.x,s.z];s.vx=s.vz=s.vy=0;s.age=0;emit(s,'cup');
 return true;
}
function motion(s,h,time,dt){
 let velocity=hypot(s.vx,s.vz);
 const terrain=floor(h,s.x,s.z),high=s.y>0||s.vy>0;
 const decel=high?.16:terrain==='sand'?12.2:terrain==='deck'?2.64:drag;
 const speed=clamp(velocity-decel*dt,0,speedLimit);
 const k=velocity>0?(velocity+speed)*.5*dt/velocity:0;
 s.x+=s.vx*k;s.z+=s.vz*k;
 s.rollX+=s.vz*k/radius;s.rollZ-=s.vx*k/radius;
 const mult=velocity>0?speed/velocity:0;
 s.vx*=mult;s.vz*=mult;
 if(high){
   s.y+=s.vy*dt-.5*gravity*dt*dt;s.vy-=gravity*dt;
   if(s.y<=0){
     s.y=0;
     if(s.vy< -2.1&&floor(h,s.x,s.z)!=='lake'){s.vy*=-.21;emit(s,'land')}
     else s.vy=0;
   }
 }
 for(const line of outer)wall(s,...line,0);
 if(s.y<.34){
   for(const line of h.rails||[])wall(s,...line,rail);
   for(const [x,z,r] of h.posts||[])wall(s,x,z,x,z,r);
   if(h.slides||h.fans)endpoints(h,time,(...p)=>wall(s,...p));
   // Resolve moving obstacles against the outer fence as well.
   s.x=clamp(s.x,-width+radius,width-radius);s.z=clamp(s.z,-length+radius,length-radius);
 }
 if(!s.leaf&&hypot(s.x-h.leaf[0],s.z-h.leaf[1])<.5){
   s.leaf=true;emit(s,'leaf');
 }
 if(h.pads&&!s.launch&&s.vz< -1.44&&!high){
   for(const [x,z,w,d] of h.pads)if(abs(s.x-x)<w/2&&abs(s.z-z)<d/2){
     s.launch=true;s.vy=4.84;emit(s,'jump');break;
   }
 }
 if(h.portals){
   let idx=-1;
   for(let j=0;j<h.portals.length;j++){
     const [x,z]=h.portals[j];
     if(hypot(x-s.x,z-s.z)<.71){idx=j;break}
   }
   if(idx<0)s.warp=-1;
   else if(s.warp<0){
     s.warp=1-idx;emit(s,'out');
     [s.x,s.z]=h.portals[s.warp];s.trace.length=0;emit(s,'in');
   }
 }
 if(s.y<=0&&s.vy<=0&&floor(h,s.x,s.z)==='lake'){
   s.phase='water';s.age=0;s.vx=s.vy=s.vz=0;emit(s,'water');return;
 }
 if(sink(s,h,speed))return;
 if(speed<.027&&s.y<=0&&s.vy<=0||s.age>450){
   if(floor(h,s.x,s.z)==='lake'){s.phase='water';s.age=0;emit(s,'water');return}
   s.vx=s.vy=s.vz=s.y=0;s.phase='stop';s.age=0;return;
 }
 // Round at the same place in every integration step. Trig/FP differences
 // between browsers and the headless server don't accumulate over bounces.
 for(const k of ['x','z','y','vx','vy','vz'])s[k]=fixed(s[k]);
}
function advance(s,h,tick){
 s.age++;
 if(s.phase==='swing'&&s.age>=impactDelay)launch(s,h);
 if(s.phase==='roll'){
   motion(s,h,tick,.5/60);
   if(s.phase==='roll')motion(s,h,tick+.5,.5/60);
   if(s.phase==='roll'){
     s.trace.push([s.x,s.y,s.z]);
     if(s.trace.length>19)s.trace.shift();
   }
 }else if(s.phase==='cup'){
   const t=min(1,s.age/13);
   s.x=s.rest[0]+(h.goal[0]-s.rest[0])*t;s.z=s.rest[1]+(h.goal[1]-s.rest[1])*t;
   s.y=-.48*t*t;
 }else if(s.phase==='water'&&s.age<32)s.y=-min(.55,s.age/19);
 else if(s.phase==='water'||s.phase==='stop'&&s.age>=8){
   if(s.phase==='water'){
     const {x,z,leaf,warp}=s.last;Object.assign(s,{x,z,leaf,warp,y:0});
   }
   s.phase='aim';s.trace.length=s.events.length=0;s.age=0;s.lip=false;
 }
}

function finish(g,side,s,made){
 const h=holes[g.id];
 const r=s.result={id:g.id,made,shots:made?s.shots:limit+1,time:g.age,leaf:made&&s.leaf,par:h.par};
 g.report[side].push(r);
 if(!made){s.phase='out';s.age=0;emit(s,'outOfTime')}
}
export function stepRound(g){
 if(g.over)return;
 g.time++;
 if(g.done){
   if(++g.done>=finishTicks){
     if(g.index+1===g.order.length)g.over=true;
     else{g.index++;load(g)}
   }else for(const s of g.seats)advance(s,holes[g.id],g.age);
   return;
 }
 ++g.age;
 for(let side=0;side<g.seats.length;side++){
   const s=g.seats[side];
   if(s.result){advance(s,holes[g.id],g.age);continue}
   if(s.phase!=='aim')advance(s,holes[g.id],g.age);
   if(s.phase==='cup')finish(g,side,s,true);
   else if(s.phase==='aim'&&(s.shots===limit||g.pair&&g.age>=raceTime))finish(g,side,s,false);
   // A shot that left the putter in time is allowed to roll to rest.
 }
 if(g.seats.every(s=>s.result))g.done=1;
}
export function score(list){
 return list.reduce((a,b)=>{
   a.holes+=+b.made;a.shots+=b.shots;a.par+=b.par;a.leaves+=+b.leaf;a.time+=b.time;
   return a;
 },{holes:0,shots:0,par:0,leaves:0,time:0});
}
export function standing(g){
 const a=score(g.report[0]),b=score(g.report[1]);
 const d=a.holes-b.holes||b.shots-a.shots||b.time-a.time;
 return d===0?-1:d>0?0:1;
}
// Prediction runs exactly the same rolling model and never touches the
// active ball, score or simulation clock. The UI draws only the first part.
export function projection(g,side,yaw,power,frames=460,stride=3){
 const h=holes[g.id],seat=g.seats[side];
 if(seat.phase!=='aim')return null;
 const s=ball(h);
 for(const k of ['x','z','leaf','warp'])s[k]=seat[k];
 if(!hit({seats:[s],age:g.age},0,yaw,power))return null;
 const points=[[s.x,s.y,s.z]];
 let bank=false,jump=false,warp=false;
 for(let i=1;i<=frames;i++){
   advance(s,h,g.age+i);
   for(const e of s.events){
     if(e.key==='bank')bank=true;
     if(e.key==='jump')jump=true;
     if(e.key==='in')warp=true;
   }
   s.events.length=s.trace.length=0;
   if(s.phase==='swing')continue;
   if(stride&&(s.phase!=='roll'||i%stride===0))points.push([s.x,s.y,s.z]);
   if(s.phase!=='roll')break;
 }
 return {points,bank,jump,warp,made:s.phase==='cup',wet:s.phase==='water',leaf:s.leaf,x:s.x,z:s.z,phase:s.phase};
}
