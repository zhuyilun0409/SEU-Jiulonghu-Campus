import {routes} from './curriculum.js';
const {floor,round,min,max,sqrt,PI}=Math;
// Fixed 60 Hz. The entire arena is in integer millimetres. No trigonometric
// result is fed back into a replay except these rounded direction constants.
export const arena=10500,altar=1880;
export const vectors=Array.from({length:64},(_,i)=>[round(1000*Math.sin(i*PI/32)),round(-1000*Math.cos(i*PI/32))]);
export const sq=(x,z)=>x*x+z*z;
export function d2(a,b){return sq(a.x-b.x,a.z-b.z)}
export function toward(a,b,step){
 const x=b.x-a.x,z=b.z-a.z,n=sq(x,z);
 if(n<=step*step){a.x=b.x;a.z=b.z;return}
 const k=step/sqrt(n);
 a.x+=round(x*k);a.z+=round(z*k);
}
export function border(a,r=arena){
 if(sq(a.x,a.z)>r*r){
   const u=r/sqrt(sq(a.x,a.z));
   a.x=round(a.x*u);a.z=round(a.z*u);
 }
}
export function vane(i,r){
 const [x,z]=vectors[i&63];return {x:round(x*r/1000),z:round(z*r/1000)};
}
export const ring=p=>p.c[4]?altar+1270:altar;
export const lit=p=>sq(p.x,p.z)<=ring(p)**2;
export const origin={x:0,z:0};
export function choice(g,n){
 g.rand=(Math.imul(g.rand,1664525)+1013904223)>>>0;
 return floor(g.rand/4294967296*n);
}
export function nearest(a,list,maxRange,except=null){
 let best=null,d=maxRange*maxRange;
 for(const b of list){
   if(!b.hp||b===except||except&&Array.isArray(except)&&except.includes(b))continue;
   const k=d2(a,b);
   if(k<=d){best=b;d=k}
 }
 return best;
}
export function fx(g,type,p,b=p,size=0,side=0,ttl=23){
 const e={id:++g.id,start:g.t,ttl,type,side,x:p.x,z:p.z,tx:b.x,tz:b.z,size};
 if(g.fx.length>=64)g.fx.shift();
 g.fx.push(e);
}
export function compact(list,alive){
 let n=0;
 for(let i=0;i<list.length;i++){
   const a=list[i];if(alive(a))list[n++]=a;
 }
 list.length=n;
}
export function heal(p,n){
 if(p.hp)p.hp=min(p.max,p.hp+n);
}
export function gain(p,n){
 p.charge=min(100,p.charge+round(n*(p.c[7]?1.35:1)));
}
export function revive(g,p){
 p.hp=round(p.max*.5);p.shield=105;p.revive=0;p.dash=0;p.cd=0;p.down=0;p.knock=0;
 fx(g,'rise',p,p,1740,p.side,35);
}
export function wound(g,p,e,n){
 if(!p.hp||p.shield>0||p.dash>0)return;
 const hit=max(1,round(n*routes[g.mode].damage/100));
 p.hp=max(0,p.hp-hit);p.shield=44;p.knock=13;p.loss+=hit;
 const len=max(1,sqrt(d2(e,p)));
 p.rx=round((p.x-e.x)*92/len);p.rz=round((p.z-e.z)*92/len);
 fx(g,'hurt',p,p,hit,p.side);
 if(p.hp)return;
 if(p.c[6]&&p.c[7]&&!p.reborn){
   p.reborn=true;p.x=p.z=0;revive(g,p);return;
 }
 p.down=g.t;p.burst=0;p.held=p.action=p.dx=p.dz=0;
 fx(g,'down',p,p,1100,p.side,36);
}
export const glyphs=['折翼','墨甲','鸣鸢','疾燕','玄纸鳐'];
export function strike(g,p,e,n){
 if(!e.hp)return;
 if(e.kind===4){
   if(p.c[9])n=round(n*1.3);
   if(p.c[8]&&p.c[9]&&p.burst)n=round(n*1.5);
 }
 e.hp=max(0,e.hp-n);
 e.flash=7;
 if(e.hp)return;
 p.kills++;g.kills++;gain(p,e.kind===1?6:4);
 if(e.kind===4)return;
 const count=e.kind===1?3:e.kind===2?2:1;
 const found=nearestLight(g,e);
 if(found)found.value+=count;
 else g.lights.push({x:e.x,z:e.z,value:count,id:++g.id});
 fx(g,'fold',e,e,e.kind,p.side,22);
 if(p.c[10]){
   const radius=p.c[11]&&g.ink.some(pool=>pool.side===p.side&&d2(e,pool)<=pool.r**2)?3440:1720;
   fx(g,'boom',e,e,radius,p.side);
   // Every chain reaction removes a live enemy, bounding the recursion
   // by the physical swarm cap even for a perfectly stacked group.
   for(const o of g.foes)if(o.hp&&d2(o,e)<radius**2)strike(g,p,o,19);
 }
}
function nearestLight(g,e){
 let best=null,d=g.lights.length>=56?1e10:460**2;
 for(const l of g.lights)if(d2(l,e)<d){best=l;d=d2(l,e)}
 return best;
}
