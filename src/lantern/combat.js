import {arena,lit,d2,sq,vectors,vane,origin,toward,border,heal,gain,revive,nearest,fx,strike} from './rules.js';
const {min,max,round,sqrt,abs}=Math;
export const cooldown=p=>p.c[2]?60:108;
export const range=p=>round([6270,7420,5860][p.major]*(p.c[9]?1.3:1));
export function wings(g,p,i){
 const fast=p.c[2]&&p.cd>25;
 return vane((g.t*(fast?2:1)+32*i)&63,fast?2390:1640);
}
function basic(g,p,first){
 const factor=p.c[4]&&lit(p)?1.4:1;
 p.fx=first.x;p.fz=first.z;p.recoil=9;
 gain(p,1);
 if(p.major===0){
   const touched=[];
   let e=first,a=p;
   for(let j=0;j<3&&e;j++){
     touched.push(e);
     fx(g,'arc',a,e,j,p.side,13);
     strike(g,p,e,round((23-j*4)*factor));
     a=e;e=nearest(e,g.foes,3420,touched);
   }
 }else if(p.major===1){
   const k=range(p)+1500,len=max(1,sqrt(d2(p,first)));
   let u=round((first.x-p.x)*1000/len),v=round((first.z-p.z)*1000/len);
   if(!u&&!v){u=p.faceX;v=p.faceZ}
   fx(g,'ray',p,{x:p.x+round(u*k/1000),z:p.z+round(v*k/1000)},0,p.side,16);
   for(const e of g.foes)if(e.hp){
     const x=e.x-p.x,z=e.z-p.z,d=x*u+z*v;
     if(d< -e.r*1000||d>k*1000||abs(x*v-z*u)>(e.r+412)*1000)continue;
     strike(g,p,e,round(32*factor));
   }
 }else{
   fx(g,'seed',p,first,0,p.side,15);
   fx(g,'flower',first,first,2290,p.side,26);
   for(const e of g.foes)if(e.hp&&d2(e,first)<(2110+e.r)**2){
     strike(g,p,e,round((first===e?30:22)*factor));
   }
 }
}
function attack(g,p){
 if(p.deferred){
   if(!--p.deferred){
     const e=nearest(p,g.foes,range(p));
     if(e)basic(g,p,e);
   }
 }
 if(p.fire>0&&--p.fire>0)return;
 const e=nearest(p,g.foes,range(p));
 if(!e)return;
 basic(g,p,e);
 p.fire=round([26,31,32][p.major]*(p.c[0]?.76:1));
 if(p.c[1]&&++p.echo>=(p.c[0]?2:3)){p.echo=0;p.deferred=7}
}
function unleash(g,p){
 const t=80-p.burst;
 if(t===0){
   fx(g,'burst',p,p,p.major,p.side,50);
   if(p.major===2)for(const other of g.seats)heal(other,22);
 }
 if(p.major===0&&t%21===0&&t<=42){
   for(const e of g.foes)if(e.hp){
     fx(g,'bolt',e,e,0,p.side,17);strike(g,p,e,40);
     if(e.kind!==4)e.stun=30;
   }
 }else if(p.major===1&&t%12===0&&t<72){
   const a=4+t/12*5;
   for(let j=0;j<2;j++){
     const f=vane(a+j*16-11,arena),b=vane(a+j*16+11,arena);
     fx(g,'chord',f,b,j,p.side,18);
   }
   for(const e of g.foes)if(e.hp)strike(g,p,e,22);
 }else if(p.major===2&&t%24===0&&t<=48){
   fx(g,'flower',p,p,7000,p.side,38);
   for(const e of g.foes)if(e.hp&&d2(e,p)<(7000+e.r)**2)strike(g,p,e,39);
 }
 p.burst--;
}
function move(g,p){
 const [x,z]=p.held?vectors[(p.held-1)*2]:[0,0];
 p.dx=x;p.dz=z;
 if(x||z){p.faceX=x;p.faceZ=z}
 if((p.action&64)&&p.cd===0){
   p.cd=cooldown(p);p.dash=12;p.knock=0;
   p.ux=p.faceX;p.uz=p.faceZ;p.shield=max(20,p.shield);
   const end={x:p.x+round(p.ux*3.84),z:p.z+round(p.uz*3.84)};
   border(end);
   fx(g,'dash',p,end,0,p.side,21);
   if(p.c[11])g.ink.push({x:p.x,z:p.z,side:p.side,r:2180,age:156});
 }
 if(p.dash>0){
   p.x+=round(p.ux*.32);p.z+=round(p.uz*.32);
   p.dash--;
   for(const e of g.foes)if(e.hp&&g.t>=e.dashed[p.side]&&d2(e,p)<(850+e.r)**2){
     strike(g,p,e,36);e.dashed[p.side]=g.t+13;
   }
 }else{
   const speed=p.c[2]?.112:.097;
   p.x+=round(x*speed);p.z+=round(z*speed);
   if(p.knock>0){
     p.x+=round(p.rx*p.knock/13);p.z+=round(p.rz*p.knock/13);p.knock--;
   }
 }
 border(p);
 if((p.action&128)&&p.charge===100&&!p.burst){
   p.charge=p.c[8]?30:0;p.burst=80;p.shield=max(p.shield,34);p.casts++;
 }
 p.action=0;
}
function elect(g,p){
 if(p.c[3]){
   for(let i=0;i<2;i++){
     const n=wings(g,p,i);n.x+=p.x;n.z+=p.z;
     for(const e of g.foes)if(e.hp&&g.t>=e.cut[p.side]&&d2(n,e)<(500+e.r)**2){
       strike(g,p,e,12);e.cut[p.side]=g.t+12;
       fx(g,'slice',n,e,0,p.side,13);
     }
   }
 }
 if(p.c[5]&&g.age%360===128){
   fx(g,'gravity',p,p,5200,p.side,27);
   if(p.c[4])fx(g,'wave',origin,origin,6900,p.side,32);
   for(const e of g.foes)if(e.hp){
     if(p.c[4]&&sq(e.x,e.z)<6900**2)strike(g,p,e,49);
     if(e.kind!==4&&d2(e,p)<5200**2){
       toward(e,p,1800);e.stun=40;
     }
   }
   for(const l of g.lights)if(d2(l,p)<6000**2)toward(l,p,4200);
 }
}
export function act(g,p){
 for(const name of ['cd','shield','recoil'])if(p[name]>0)p[name]--;
 if(!p.hp)return;
 move(g,p);
 if(p.burst)unleash(g,p);
 elect(g,p);attack(g,p);
 if(g.t%30===0)gain(p,1);
}
export function harvest(g){
 for(const l of g.lights){
   let near=null,best=1e9;
   for(const p of g.seats)if(p.hp){
     const d=d2(l,p);
     if(d<best&&(d<(p.c[5]?3480:1740)**2||l.grab===p.side)){
       near=p;best=d;
     }
   }
   if(!near){l.grab=-1;continue}
   if(best>560**2){
     l.grab=near.side;toward(l,near,265);continue;
   }
   near.bag+=l.value;near.got+=l.value;gain(near,l.value*2);
   fx(g,'pick',l,near,l.value,near.side,18);
   l.value=0;
 }
 if(g.seats.length===2){
   for(const p of g.seats)if(!p.hp){
     const buddy=g.seats[1-p.side];
     p.revive=buddy.hp&&d2(p,buddy)<1970**2?p.revive+1:max(0,p.revive-1);
     if(p.revive>=60){revive(g,p);buddy.saves++}
   }
 }
 for(const p of g.seats)if(p.hp&&lit(p)&&p.bag){
   const count=p.bag;
   p.bag=0;p.sent+=count;g.light+=count;
   heal(p,min(18,count*(p.c[7]?3:1)));
   gain(p,count*2);
   fx(g,'deposit',p,origin,count,p.side,32);
 }
}
