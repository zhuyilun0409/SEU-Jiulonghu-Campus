import {pitch,dist,dir,put,carry,event,reset,setup,shoot} from './field.js';
import {outfield,goalkeeping,command,collisions} from './players.js';
export * from './field.js';
const {x:X,z:Z,goal:G,bar:H,radius:R,post:P}=pitch;
const {abs,hypot,min,max,sign}=Math;
function collisionWithFrame(g,b,side){
 const dx=b.x-side*X,dz=b.z-(b.z<0?-G:G),dy=b.y-H,r=R+P;
 if(abs(dx)>r)return;
 const bar=abs(b.z)<G&&abs(dy)<r;
 if(!bar&&(b.y>H+R||abs(dz)>r))return;
 const dv=bar?dy:dz;
 const len=hypot(dx,dv);if(len>r||len<1e-5)return;
 const u=dx/len,v=dv/len,dot=b.vx*u+(bar?b.vy:b.vz)*v;
 if(dot>=0)return;
 b.vx-=1.71*dot*u;b.x+=u*(r-len);
 if(bar){b.vy-=1.71*dot*v;b.y+=v*(r-len)}
 else{b.vz-=1.71*dot*v;b.z+=v*(r-len)}
 b.spin*=.17;const p=g.line[b.last];if(side===dir(p.team))g.stats[p.team].posts++;
 event(g,'post',p);
}
function goal(g,team){
 const b=g.ball,p=g.line[b.last];g.stats[team].goals++;g.score[team]++;
 g.lastGoal={t:g.t,x:b.x,z:b.z,y:b.y,team,n:p.n,own:p.team!==team,kind:b.kind,chain:g.chain,seconds:g.live/60};
 g.stage='goal';g.pause=135;
 event(g,'goal',p,team);
}
function coast(b){
 const d=sign(b.x);b.x+=b.vx/60;b.y+=b.vy/60;b.z+=b.vz/60;
 b.vy-=9.8/60;
 if(b.y<R){b.vy=abs(b.vy)*.32;b.y=R}
 if(b.x*d>X+1.13){b.x=d*(X+1.13);b.vx=-d*abs(b.vx)*.078}
 if(abs(b.z)>G-R){b.z=sign(b.z)*(G-R);b.vz*=-.18}
 b.x=d*max(X+R,abs(b.x));b.y=min(H-R,b.y);
 b.vx*=.956;b.vz*=.959;b.roll+=hypot(b.vx,b.vz)/60/R;
}
function receive(g,p){
 const b=g.ball,speed=hypot(b.vx,b.vz);
 if(!p.active||p.block||p.stun||b.touch===p.n&&b.loose<10)return false;
 const distance=dist(p,b);
 if(p.k){
   if(p.wait>8&&!p.dive&&p.save===0&&abs(p.z-b.z)>.56)return false;
   const dive=p.dive>0;
   const extent=dive?1.12:.61;
   if(distance>1.43||abs(p.x-b.x)>.53||abs(p.z-b.z)>extent||b.y>(dive?2.01:1.62))return false;
   if(b.y>1.33&&dive&&p.gloveY<.69)return false;
   p.gloveY=b.y;p.gloveZ=b.z;
   const shot=g.line[b.last].team!==p.team;
   if(shot){g.stats[p.team].saves++;event(g,'save',p)}
   p.save=dive?27:14;
   if(shot&&speed>18.9&&(abs(b.z-p.z)>.37||b.y>1.31)){
     b.vx=dir(p.team)*speed*.31;b.vz=(sign(b.z)||1)*(speed*.47);b.vy=2.8;b.spin=0;
     b.touch=p.n;b.loose=0;b.hit=true;b.to=-1;p.block=19;return true;
   }
   put(g,p,36);carry(g,p);return true;
 }
 if(b.y>1.55||distance>(b.to===p.n?.93:p.volley?.87:p.slide?.87:b.kind==='pass'?.48:.45))return false;
 const enemy=p.team!==g.line[b.last].team;
 if((enemy&&speed>12.5&&b.kind!=='pass')||b.y>1.1){
   if(b.y>1.3&&distance>.34)return false;
   const dx=(b.x-p.x)/(distance||1),dz=(b.z-p.z)/(distance||1);
   const dot=dx*b.vx+dz*b.vz;
   if(dot>=0)return false;
   b.vx=(b.vx-1.59*dot*dx)*.64;b.vz=(b.vz-1.59*dot*dz)*.64;
   b.vy=abs(b.vy)*.32;b.spin=0;b.touch=p.n;b.loose=0;b.hit=true;b.to=-1;p.block=9;
   event(g,'block',p);return true;
 }
 const volley=p.volley&&!enemy,aim=p.aim;
 if(enemy&&b.kind==='pass'&&!b.hit){g.stats[p.team].steals++;event(g,'tackle',p)}
 put(g,p,9);carry(g,p);
 if(volley){p.charge=29;p.aim=aim;shoot(g,p)}
 return true;
}
function fly(g){
 const b=g.ball;
 b.loose++;b.since++;
 const speed=hypot(b.vx,b.vz);
 if(speed>0){
   const a=b.spin/60/speed,dx=b.vx,dz=b.vz;
   b.vx=dx-dz*a;b.vz=dz+dx*a;
 }
 b.spin*=.977;b.swirl+=b.spin*.025;b.roll+=speed/60/R;
 const steps=speed>12?4:2,h=1/(steps*60);
 for(let sub=0;sub<steps;sub++){
   b.vy-=9.81*h;b.x+=b.vx*h;b.z+=b.vz*h;b.y+=b.vy*h;
   if(b.y<R){
     b.y=R;b.vy=b.vy<-.98?-b.vy*.52:0;
     const f=max(0,1-h*(.27+1.43/max(.019,speed)));
     b.vx*=f;b.vz*=f;
   }
   if(abs(b.z)>=Z-R){
     b.z=sign(b.z)*(Z-R);b.vz*=-.81;b.spin*=-.52;
     b.hit=true;b.to=-1;event(g,'wall',g.line[b.last]);
   }
   if(abs(b.x)>X-.38){
     const side=sign(b.x);collisionWithFrame(g,b,side);
     const inside=abs(b.z)<G-P-R+.002&&b.y<H-P-R+.002;
     if(inside&&b.x*side>X+R){goal(g,side>0?0:1);return}
     if(!inside&&b.x*side>X-R&&b.vx*side>0&&
       (abs(b.z)>G+P||b.y>H+P||b.x*side>=X-.001)){
       b.x=side*(X-R);b.vx*=-.765;b.spin*=.3;b.hit=true;b.to=-1;
       event(g,'wall',g.line[b.last]);
     }
   }
   for(const p of g.line)if(receive(g,p))return;
 }
}
function end(g){
 g.stage='end';g.over=true;g.winner=sign(g.score[1]-g.score[0])<0?0:g.score[0]===g.score[1]?-1:1;
 reset(g);event(g,'end',g.line[0]);
}
function ending(g){
 return g.score[0]!==g.score[1]&&(g.extra||g.live>=g.limit||g.mode!==1&&max(...g.score)>=3);
}
const clocks=['boot','guard','block','slide','reach','cut','cd','stun','dive','save','skill','call','volley','run','wind'];
export function tick(g,automate=false){
 if(g.over)return;
 g.t++;
 if(g.stage==='goal'){
   coast(g.ball);
   for(const p of g.line){
     for(const name of clocks)if(p[name]>0)p[name]--;
     p.vx*=.84;p.vz*=.84;p.charge=0;p.dink=false;
   }
   if(--g.pause<=0){
     if(g.practice)setup(g,0);
     else if(ending(g))end(g);
     else setup(g,1-g.lastGoal.team);
   }
   return;
 }
 if(g.stage==='extra'){
   if(--g.pause<=0)setup(g,1-g.first);
   return;
 }
 g.live++;if(g.free)g.free--;
 const b=g.ball;
 for(const p of g.line){
   for(const name of clocks)if(p[name]>0)p[name]--;
   if(p.k&&p.wait>0)p.wait--;
 }
 if(b.owner>=0)g.stats[g.line[b.owner].team].possession++;
 const linked=g.players===1?1:2;
 // Resolve ownership changes for the next frame, not half way through this one.
 const users=automate?[]:g.control.slice(0,linked);
 for(let i=0;i<linked;i++){
   if(g.lock[i])g.lock[i]--;
   if(!automate)command(g,i);
   g.before[i]=g.held[i];
 }
 for(const p of g.line){
   if(!p.active||users.includes(p.n))continue;
   if(p.k)goalkeeping(g,p);else outfield(g,p);
 }
 collisions(g);
 if(b.owner>=0)carry(g,g.line[b.owner]);else fly(g);
 if(g.stage==='goal')return;
 if(!g.practice&&g.live>=g.limit&&!g.extra){
   if(ending(g)){end(g);return}
   g.stage='extra';g.extra=true;g.pause=79;reset(g);event(g,'extra',g.line[0]);return;
 }
 if(!g.practice&&g.live>=g.limit+45*60)end(g);
}
