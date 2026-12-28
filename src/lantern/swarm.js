import {arena,border,d2,choice,nearest,sq,vane,origin,toward,wound,fx,strike,compact} from './rules.js';
import {routes} from './curriculum.js';
const {round,min,max,abs,sqrt}=Math;
function create(g,kind,x,z){
 const mode=routes[g.mode],big=kind===4;
 const hp=big?round(mode.boss*(g.team?1.81:1)):
   round(([19,60,36,22][kind]+g.wave*4)*mode.health/100);
 const e={x,z,kind,id:++g.id,hp,max:hp,r:[368,610,430,360,1230][kind],
   age:0,flash:0,stun:0,wind:0,run:0,ux:0,uz:0,next:0,cut:[0,0],dashed:[0,0]};
 if(big){e.ux=0;e.uz=-4210}
 g.foes.push(e);return e;
}
export function startWave(g){
 const boss=g.wave===routes[g.mode].lamps.length;
 g.phase=boss?'boss':'wave';g.age=g.light=0;
 g.foes=[];g.ink=[];g.lights=[];g.marks=[];g.fx=[];g.next=0;g.rings=0;
 g.remaining=60*(boss?routes[g.mode].duel:routes[g.mode].seconds);
 g.target=boss?0:round(routes[g.mode].lamps[g.wave]*(g.team?1.72:1));
 if(boss)create(g,4,0,-5200);
 else{
   const n=g.team?7:4,a=choice(g,64);
   for(let i=0;i<n;i++){
     const v=vane(a+round(64*i/n),4770+choice(g,1370));create(g,0,v.x,v.z);
   }
 }
 for(const p of g.seats){
   p.x=g.team?(p.side?1150:-1150):0;p.z=510;
   p.shield=48;p.held=p.action=p.deferred=p.burst=p.dash=p.knock=p.recoil=p.bag=p.dx=p.dz=p.cd=0;
   p.fire=16;p.faceX=0;p.faceZ=-1000;
 }
}
function birth(g){
 const boss=g.phase==='boss',a=g.wave,mode=routes[g.mode];
 if(g.age<g.next)return;
 const i=choice(g,64),v=vane(i,arena);
 const lane=g.rings++%9;
 let k=0;
 if(lane===3||lane===8)k=1;
 if(lane===5&&(a>0||g.mode!==0))k=2;
 if(lane===7&&(a>0||g.mode===2))k=3;
 const count=(g.team||a>0)&&(lane===0||lane===6)&&!boss?2:1;
 const gap=boss?158:(mode.rate-a*3)*(count>1?1.17:1);
 g.next=g.age+round(max(12,gap*(g.team?.65:1)));
 if(g.foes.length>=34||boss&&g.age<135)return;
 create(g,k,v.x,v.z);
 if(count===2){
   const b=vane(i+4,arena);
   create(g,0,b.x,b.z);
 }
}
function mark(g,p,r,warning,hit,source,line=null){
 const m={x:p.x,z:p.z,r,id:++g.id,left:warning,time:warning,hit,source,dx:line?.x||0,dz:line?.z||0};
 g.marks.push(m);
}
function line(g,a,w,hit,r=896){
 mark(g,origin,r,w,hit,4,vane(a,1000));
}
function aim(g,e,p){
 const len=max(1,sqrt(d2(e,p)));
 e.ux=round((p.x-e.x)*1000/len);e.uz=round((p.z-e.z)*1000/len);
 e.wind=39;
 fx(g,'warn',e,p,0,0,39);
}
function bird(g,e,p){
 const kind=e.kind;
 if(kind===3){
   if(e.wind){
     if(!--e.wind)e.run=33;
     return;
   }
   if(e.run){
     e.x+=round(e.ux*.237);e.z+=round(e.uz*.237);e.run--;border(e);
     if(!e.run)e.next=e.age+102;
     return;
   }
   if(e.age>45&&e.age>e.next&&d2(e,p)<8550**2){aim(g,e,p);return}
 }
 if(kind===2&&d2(e,p)<6800**2){
   if(e.age>e.next){
     mark(g,p,1440,61,16,2);
     e.next=e.age+164;
   }
   if(d2(e,p)>3720**2)return;
 }
 const speed=round(([36,26,33,48][kind]+g.wave*3)*(g.mode===0?.8:g.mode===2?1.16:1));
 toward(e,p,speed);
}
function manta(g,e,p){
 const fury=e.hp*2<e.max;
 if(e.age>e.next){
   const a=choice(g,64);
   const target=vane(a,3300+choice(g,3020));
   e.ux=target.x;e.uz=target.z;e.next=e.age+(fury?94:150);
 }
 toward(e,{x:e.ux,z:e.uz},fury?58:40);
 if(e.wind>0)e.wind--;
 if(e.age<52||e.run>e.age)return;
 const n=g.mode===0?72:g.mode===2?49:60;
 const a=choice(g,64);
 e.wind=n;e.run=e.age+(fury?n+23:n+68);
 const pattern=g.pattern++%4;
 if(pattern===0||pattern===2){
   for(const q of g.seats)if(q.hp)mark(g,q,pattern===0?2210:1920,n,23,4);
   if(fury||pattern===2){
     for(let j=0;j<4;j++)mark(g,vane(a+j*16,5600),2060,n+18,21,4);
   }
 }else if(pattern===1){
   line(g,a,n,22);line(g,a+16,n,22);
   if(fury)line(g,a+8,n+39,22);
 }else{
   mark(g,origin,3880,n,25,4);
   const n2=fury?7:5;
   for(let j=0;j<n2;j++)mark(g,vane(a+round(64*j/n2),7770),2190,n+14,21,4);
 }
}
export function danger(m,p){
 return m.dx||m.dz?abs((p.x-m.x)*m.dz-(p.z-m.z)*m.dx)<m.r*1000:d2(m,p)<m.r*m.r;
}
function volley(g){
 for(const m of g.marks)if(!--m.left){
   for(const p of g.seats)if(p.hp&&danger(m,p))wound(g,p,m,m.hit);
   if(m.dx||m.dz){
     fx(g,'beam',{x:-m.dx*11,z:-m.dz*11},{x:m.dx*11,z:m.dz*11},m.r,0,18);
   }else fx(g,'impact',m,m,m.r,0,23);
 }
 compact(g.marks,m=>m.left>0);
}
export function swarm(g){
 birth(g);
 for(const pool of g.ink)pool.age--;
 compact(g.ink,p=>p.age>0);
 for(const e of g.foes)if(e.hp){
   e.age++;if(e.flash>0)e.flash--;
   if(e.stun>0){e.stun--;continue}
   const target=nearest(e,g.seats,30000);
   if(!target)break;
   let slow=false;
   for(const pool of g.ink)if(d2(pool,e)<(pool.r+e.r)**2){
     slow=true;if(pool.age%21===0)strike(g,g.seats[pool.side],e,11);
   }
   if(!e.hp)continue;
   if(e.kind===4)manta(g,e,target);
   else if(!slow||g.t%2===0)bird(g,e,target);
   if(e.age>12)for(const p of g.seats){
     if(p.hp&&d2(e,p)<(e.r+320)**2)wound(g,p,e,[12,17,12,16,21][e.kind]);
   }
 }
 volley(g);
}
