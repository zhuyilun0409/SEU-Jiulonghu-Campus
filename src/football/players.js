import {pitch,dir,clamp,dist,rand,partner,pass,shoot,event,put,keys} from './field.js';
const {x:X,z:Z,goal:G}=pitch;
const {hypot,sign,abs,min,max,round}=Math;
function face(p,x,z){
 const d=hypot(x,z);
 if(d>.001){p.dx=x/d;p.dz=z/d}
}
function cut(g,p,x,z){
 if(p.cd||p.energy<18||p.stun||p.boot)return;
 p.slant=sign(p.dx*z-p.dz*x)||p.slant*-1;
 const u=p.dx*.47-p.dz*p.slant*.78,v=p.dz*.47+p.dx*p.slant*.78;
 face(p,u,v);p.cut=14;p.cd=68;p.energy-=18;
 if(g.ball.owner===p.n){p.guard=max(p.guard,15);p.charge=0}
 p.vx=p.dx*6.8;p.vz=p.dz*6.8;event(g,'cut',p);
}
function lunge(g,p){
 if(p.reach||p.stun||p.boot||p.cut||p.energy<8)return;
 const b=g.ball;face(p,b.x-p.x+.06*b.vx,b.z-p.z+.06*b.vz);
 p.slide=15;p.reach=57;p.energy-=8;event(g,'lunge',p);
}
function drive(g,p,x,z,sprint,ai=false){
 const has=g.ball.owner===p.n;
 let pace=p.k?5.45:has?5.1:5.75;
 if(ai&&!p.k)pace*=p.team===0&&!g.team&&g.players===1?.95:[.79,.923,1][g.level];
 if(p.charge)pace*=.69;
 const active=sprint&&p.energy>1&&x*x+z*z>.1&&!p.charge&&!p.stun&&!p.slide&&!p.cut;
 if(active){pace+=p.k?0:1.79;p.energy=max(0,p.energy-.53)}
 else p.energy=min(100,p.energy+(p.stun?.11:.235));
 p.drive=active?1:0;
 const len=max(1,hypot(x,z));
 let vx=pace*x/len,vz=pace*z/len;
 if(p.boot>=12||p.stun||p.save){vx=vz=0}
 else if(p.slide){vx=p.dx*6.7*p.slide/15;vz=p.dz*6.7*p.slide/15}
 else if(p.cut){vx=p.dx*6.91;vz=p.dz*6.91}
 else if(p.dive){vx=0;vz=p.diveZ*min(7.6,p.dive*.69)}
 else if(!p.k&&!p.charge&&hypot(x,z)>.1)face(p,x,z);
 else if(!has&&!p.k&&!p.charge)face(p,g.ball.x-p.x,g.ball.z-p.z);
 if(p.charge)face(p,dir(p.team)*X-p.x,p.aim*1.99-p.z);
 const a=p.k?.23:p.cut||p.slide?.59:p.stun?.38:.215;
 p.vx+=(vx-p.vx)*a;p.vz+=(vz-p.vz)*a;
 p.x+=p.vx/60;p.z+=p.vz/60;p.stride+=hypot(p.vx,p.vz)/60;
}
export function command(g,i){
 const p=g.line[g.control[i]],bits=g.held[i],edge=bits&~g.before[i];
 const x=+!!(bits&keys.right)-!!(bits&keys.left),z=+!!(bits&keys.down)-!!(bits&keys.up);
 const b=g.ball,has=b.owner===p.n,friend=g.line[b.owner]?.team===p.team;
 if(!p.stun&&!p.slide&&!p.cut&&!p.boot){
   if(has){
     if((bits&keys.shoot)||p.charge){
       p.charge++;if(z)p.aim=z;else if(p.charge<=1)p.aim=0;
       if(bits&keys.pass)p.dink=true;
       if(!(bits&keys.shoot)||p.charge>=53)shoot(g,p);
     }else if(edge&keys.pass)pass(g,p);
     else if(edge&keys.cut)cut(g,p,x,z);
   }else{
     if(edge&keys.shoot){
       if(b.owner===-1||friend){p.volley=31;p.aim=z}
       else lunge(g,p);
     }
     if(edge&keys.pass){
       if(g.team){p.call=70;event(g,'call',p)}
       else{g.control[i]=partner(g,p).n;g.lock[i]=59}
     }
     if(edge&keys.cut)cut(g,p,x,z);
   }
 }
 // The receiving runner follows the lead pass until a player steers.
 // Don't bend the ball towards a missed target or eliminate interceptions.
 if(!x&&!z&&b.owner===-1&&b.to===p.n&&!b.hit&&!p.stun){
   const dx=b.meetX-p.x,dz=b.meetZ-p.z;
   const forward=(b.meetX-b.x)*b.vx+(b.meetZ-b.z)*b.vz;
   if(forward>=0&&hypot(dx,dz)>.08){
     drive(g,p,dx*2.3,dz*2.3,!!(bits&keys.sprint));return;
   }
 }
 drive(g,p,x,z,!!(bits&keys.sprint));
}
function nearest(g,p){
 const n=(1-p.team)*3,a=g.line[n],b=g.line[n+1];
 if(!a.active)return g.line[n+2];
 return dist(p,a)<dist(p,b)?a:b;
}
function rush(g,p,q,tx,tz,run=false){
 const avoid=dist(p,q)<1.32?1.5:0;
 drive(g,p,(tx-p.x)*1.7+avoid*(p.x-q.x),(tz-p.z)*1.7+avoid*(p.z-q.z),run,true);
}
export function outfield(g,p){
 const b=g.ball,d=dir(p.team),mate=partner(g,p),carrier=g.line[b.owner],pressure=nearest(g,p);
 const close=dist(p,b),other=dist(mate,b);
 if(p===carrier){
   const gap=X-p.x*d,near=dist(p,pressure),help=dist(mate,nearest(g,mate));
   const aim=(g.line[(1-p.team)*3+2].z||p.z||.1)>0?-1:1;
   if(p.charge){
     if(++p.charge>=p.wait)shoot(g,p);
     drive(g,p,.35*d,-.089*p.z,false,true);return;
   }
   if(p.hold>14&&mate.active&&!p.cut&&near<2.13&&help>2.3&&dist(mate,p)>3.3&&
     (mate.x-p.x)*d> -5&&rand(g)<.056+g.level*.045){
     pass(g,p);drive(g,p,d,0,false,true);return;
   }
   if(!p.cut&&gap<9.6&&abs(p.z)<G+gap*.55&&p.hold>14){
     p.charge=1;p.wait=round(22+20*rand(g)-g.level*2);
     p.aim=rand(g)<.16+.29*g.level?aim:0;p.dink=gap>6&&rand(g)<.13;
   }
   if(!p.cut&&!p.charge&&near<1.7&&p.hold>13&&rand(g)<.024*g.level)cut(g,p,d,sign(p.z-pressure.z)||p.wing);
   const lane=abs(p.z)>4||gap<7?-p.z:1.84*p.wing-p.z;
   const shift=near<3&&pressure.active?.65*(p.z>pressure.z?1:-1):0;
   drive(g,p,d*(gap<1.3?.19:1),lane*(gap<2.6?.8:.26)+shift,near<4&&gap>5,true);
 }else if(carrier?.team===p.team){
   const tx=clamp(carrier.x+(p.run?7:4.76)*d,-X+2.65,X-2.65);
   const tz=(carrier.z>.45?-1:carrier.z<-.45?1:p.wing)*(abs(tx)>10?3.4:4.69);
   rush(g,p,mate,tx,tz,p.run>0||dist(p,mate)>10);
 }else{
   const marked=b.to===p.n||b.owner<0&&close<=other+.1;
   const chase=marked||b.owner>=0&&(close<other||g.control.includes(mate.n)&&other>4.65);
   if(chase){
     const speed=hypot(b.vx,b.vz);
     const lead=speed>0?clamp(close/(5.3+speed),0,.56):0;
     rush(g,p,mate,b.x+(b.vx||carrier?.vx||0)*lead-(carrier?d*.37:0),b.z+(b.vz||carrier?.vz||0)*lead,close>3&&close<11);
     if(close<1.48&&carrier&&!carrier.guard&&!carrier.k&&!g.free&&rand(g)<[.022,.059,.125][g.level])lunge(g,p);
   }else{
     const other=carrier&&!carrier.k?partner(g,carrier):null;
     rush(g,p,mate,b.x*.59-d*5.9,clamp((other?.z??0)*.48+b.z*.15,-4.4,4.4));
   }
 }
}
export function goalkeeping(g,p){
 const b=g.ball,d=dir(p.team),difficulty=g.players>1&&!g.team||p.team===1?g.level:1;
 const distance=max(0,d*b.x+X);
 let target=clamp(b.z*min(.84,4.7/(distance+1.6)),-G+.37,G-.37);
 const advance=clamp(2.15-distance*.15,.47,2.05);
 if(b.owner===p.n){
   if(p.hold>35&&!p.save)pass(g,p);
   drive(g,p,0,0,false,true);return;
 }
 if(b.owner<0&&b.vx*d<-.08&&distance<12){
   const time=(distance-advance)/max(1,-d*b.vx);
   const impact=b.z+b.vz*time-d*b.spin*time*time*.5;
   if(time>0&&abs(impact)<G+.75&&b.loose>[12,8,6][difficulty]){
     target=clamp(impact,-G+.13,G-.13);
     if(time<.225&&abs(impact-p.z)>.61&&!p.dive&&!p.wait&&abs(impact-p.z)<2.58&&b.y+b.vy*time-4.91*time*time<2.58){
       p.dive=16;p.wait=55;p.diveZ=sign(impact-p.z);
       p.gloveY=clamp(b.y+b.vy*time-4.9*time*time,.23,1.9);p.gloveZ=impact;
     }
   }
 }
 face(p,d,.18*(b.z-p.z));
 drive(g,p,(d*(-X+advance)-p.x)*2.9,(target-p.z)*[1.25,1.58,1.9][difficulty],false,true);
}
function keepInside(p){
 if(p.k){
   p.x=dir(p.team)*clamp(dir(p.team)*p.x,-X+.38,-X+2.85);p.z=clamp(p.z,-G-.13,G+.13);return;
 }
 p.x=clamp(p.x,-X+.53,X-.53);p.z=clamp(p.z,-Z+.44,Z-.44);
}
export function collisions(g){
 const b=g.ball;
 for(const p of g.line){
   if(!p.active)continue;
   for(let j=p.n+1;j<6;j++){
     const q=g.line[j];if(!q.active)continue;
     const dx=p.x-q.x,dz=p.z-q.z;
     const sep=p.slide||q.slide?.64:.76;
     const length=hypot(dx,dz);
     if(length>=sep)continue;
     const a=(sep-length)/(length||1);
     const k=p.k?.12:q.k?.88:.5;
     p.x+=(dx||.0001)*a*k;p.z+=dz*a*k;q.x-=(dx||.0001)*a*(1-k);q.z-=dz*a*(1-k);
   }
   keepInside(p);
 }
 const carrier=g.line[b.owner];
 if(!carrier||carrier.k||carrier.guard||g.free)return;
 for(const p of g.line){
   if(p.team===carrier.team||p.k||p.stun||p.block||!p.active||p.slide===15)continue;
   const faceOn=(p.x-carrier.x)*carrier.dx+(p.z-carrier.z)*carrier.dz;
   const steal=p.slide?dist(p,b)<1.08&&dist(p,carrier)<1.72:dist(p,b)<.41&&faceOn>.16;
   if(!steal)continue;
   carrier.stun=p.slide?21:10;carrier.hold=0;
   p.slide=0;put(g,p,17);g.stats[p.team].steals++;event(g,'tackle',p);return;
 }
}
