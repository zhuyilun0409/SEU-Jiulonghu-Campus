// The computer has the same inputs, shot timing, jumps and air dash as a
// player. Its reaction timer and random stream belong to the seat, so a
// decision in the practice room or a missed shot never changes a supply drop.
import {alive,enemy,inside,key,clamp,roll,wall} from './rules.js';
const {abs,sign,min,max}=Math;
const dir=dx=>dx>0?key.right:dx<0?key.left:0;
const chance=(s,n)=>roll(s)%100<n;
const steering=(p,d,bias=0)=>dir(abs(d-p.vx*3-bias)<238?0:d-p.vx*3-bias);
const danger=(g,p,level)=>{
 for(const b of g.shots){
   if(!enemy(g.seats[b.owner],p)||b.vx*(p.x-b.x)<=0)continue;
   const ticks=(p.x-b.x)/b.vx;
   if(ticks<1||ticks>10+level*3)continue;
   const y=b.y+b.vy*ticks-p.y;
   if(y>-135&&y<1820)return ticks;
 }
 for(const c of g.cans){
   if(c.fuse>18||!enemy(p,g.seats[c.owner])||abs(c.y-p.y)>3510)continue;
   if(abs(c.x+c.vx*c.fuse-p.x)<3120)return c.fuse;
 }
 return 0;
};
function choose(g,p,l){
 const s=p.brain;
 let target,score=Infinity;
 for(const q of g.seats){
   if(!alive(q)||!enemy(q,p))continue;
   const d=abs(q.x-p.x)+abs(q.y-p.y)*1.32+(q.safe>35?7200:0)-(q.ink*l*5)+(roll(s)%1270);
   if(d<score){score=d;target=q}
 }
 const dx=(target?.x??0)-p.x;
 const reach=[2740,3750,1350,4400,3130,2830,2710][p.item];
 const want=reach+(roll(s)%1210)-642;
 const tx=target?target.x+target.vx*(l*3):0;
 const ty=target?.y??0;
 s.victim=target?.id??-1;
 s.x=clamp(tx-sign(dx)*want,-4810,4810);
 s.y=ty;
 s.crate=0;
 if(g.crates.length&&chance(s,(p.item===0||g.rule===1?53:23)+l*14)){
   let best=13800;
   for(const b of g.crates){
     const page=g.pages[b.page];
     if((b.item===7&&p.cans===2)||b.life<26||(!b.live&&b.y-page.y>4110))continue;
     const d=abs(b.x-p.x)+abs(page.y-p.y)*1.2+(b.item===7?2185:0);
     if(d<best){s.x=b.x;s.y=page.y;s.crate=b.id;best=d}
   }
 }
 s.wild=chance(s,[33,13,4][l]);
 s.tactic=32+roll(s)%42;
}
function action(g,p,l){
 const s=p.brain;
 if(!(s.tactic>0)||!g.seats[s.victim]||!alive(g.seats[s.victim])||(s.crate&&!g.crates.some(b=>b.id===s.crate)))choose(g,p,l);
 const q=g.seats[s.victim];
 const here=p.on>=0?g.pages[p.on]:null;
 const tx=clamp(s.x,-7600,7600);
 let bits=steering(p,tx-p.x,p.push*3);
 const can=g.cans.find(c=>c.owner===p.id);
 if(q){
   const dx=q.x-p.x,dy=q.y-p.y;
   const lined=abs(dy)<(p.item===5?2550:p.item===2?2150:1240)||abs(dy+q.vy*7-p.vy*7)<1240;
   const face=dir(dx);
   const shoot=!p.spawn&&(!s.wild||chance(s,34))&&(lined||chance(s,14));
   if(!s.crate&&abs(dx)>4880&&abs(dy)<1310)bits=face;
   if(shoot){
     if(!bits||(!s.crate&&bits!==face&&p.cd<7&&!p.charge&&abs(p.x)<5110))bits=face;
     if(bits===face||!bits&&p.face===sign(dx))bits|=key.fire;
   }
   if(can){
     if(can.age>13&&abs(q.x-can.x)<2225&&abs(q.y+757-can.y)<2240&&chance(s,42+l*26))bits|=key.can;
   }else if(p.cans&&!p.spawn&&abs(dx)>2030&&abs(dx)<7700&&dy>-2850&&dy<3860&&chance(s,9+6*l)){
     bits=(bits&~3)|face|key.can;
   }
 }
 const above=s.y>p.y+1330,below=s.y<p.y-1720;
 const hazard=here?.warn>0&&here.warn<67;
 if(here){
   if(above||hazard){
     if(!s.crate&&above&&q&&abs(q.x-p.x)>3100)bits=(bits&~3)|dir(q.x-p.x);
     if(hazard)bits=(bits&~3)|dir(-p.x);
     bits|=key.jump;
   }else if(below&&g.pages.some(a=>a.y<p.y&&inside(a,p.x,0))){
     bits|=key.drop;
   }else if(chance(s,6+l*3)&&(!q||abs(q.x-p.x)>1850))bits|=key.jump;
 }else if(above&&p.vy<82&&p.vy>-142&&p.jumps<(p.wings?3:2)){
   bits|=key.jump;
 }else if(below&&p.vy<0&&abs(p.x)<6000)bits|=key.drop;
 const incoming=!p.stun&&!p.safe&&danger(g,p,l);
 if(incoming&&chance(s,[12,44,81][l])){
   if(incoming<8&&!p.dashCd&&!p.dashAir&&l)bits=key.dash|dir(-p.x||1);
   else if(here)bits=(bits&~key.drop)|key.jump;
 }
 return bits;
}
// Recover toward the nearest reachable page instead of aiming for a page
// above a missing jump. Predict horizontal drift before spending an air dash.
function rescue(g,p,l,bits){
 const s=p.brain;
 const boundary=wall-min(6740,g.overtime*5);
 const x=p.x+p.vx*5+p.push*10;
 const urgent=abs(x)>min(boundary-1230,8780)||p.y<-185;
 if(urgent&&!s.lock)s.lock=g.t+([9,5,2][l])+roll(s)%([10,7,4][l]);
 if(!urgent){s.lock=0;return bits}
 if(p.stun||p.dash||p.spawn||g.t<s.lock)return bits;
 if(p.on>=0){
   if(abs(p.x)>6190||abs(x)>boundary-1240)return dir(-p.x)|(bits&(key.jump|key.fire));
   return bits;
 }
 let best=Infinity,goal=0,up=0;
 for(const a of g.pages){
   if(a.away||a.warn>0&&a.warn<42)continue;
   const dest=clamp(p.x,a.x-a.half+480,a.x+a.half-480);
   const d=abs(dest-p.x)+max(0,a.y-p.y)*1.34+abs(a.y-p.y)*.22;
   if(d<best){best=d;goal=dest;up=a.y-p.y}
 }
 const toward=abs(p.x)>min(boundary-1650,7600)?-sign(p.x):sign(goal-p.x);
 let k=toward?dir(toward):steering(p,goal-p.x,p.push*6);
 if(p.on<0&&p.vy<=51&&p.jumps<(p.wings?3:2)&&(up>-275||p.vy<-72))k|=key.jump;
 else if(!p.dashCd&&!p.dashAir&&toward&&(abs(x)>boundary-605||abs(p.x-goal)>2070&&up<-176)){
   k|=key.dash;
 }else if(p.wings&&p.vy<0&&up<-532)k|=key.jump;
 return k;
}
export function think(g,p){
 const s=p.brain,l=g.level;
 if(g.practice){
   if(abs(p.x)>8530)return 0;
   if(!g.dummy){
     if(p.on<0||abs(p.x-3470)<399)return 0;
     return steering(p,3470-p.x);
   }
   const move=steering(p,(g.t%98<49?1020:4880)-p.x,p.push*4);
   if(g.dummy===2&&p.on>=0){
     if(p.y>0&&g.t%157>83)return move|key.drop;
     if(p.y<=0&&g.t%157===0)return move|key.jump;
   }
   return move;
 }
 if(s.tactic>0)s.tactic--;
 if(--s.plan<=0){
   s.go=action(g,p,l);
   s.plan=[15,10,6][l]+roll(s)%[9,7,5][l];
 }else s.go&=key.left|key.right|key.fire;
 return rescue(g,p,l,s.go);
}
