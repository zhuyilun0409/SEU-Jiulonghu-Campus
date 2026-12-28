import {rand,d2,sq,stars,beatLeft,tile,center,phaseOf,raceBarriers,raceBoosts,lap,clamp,games,radial,sweepAt} from './rules.js';
import {handPosition} from './stations.js';
const {abs,min,max,round,sign}=Math;
function approach(p,o,brake=115){
 const x=o.x-p.x,z=o.z-p.z,l=max(abs(x),abs(z));
 if(l<brake)return 0;
 return (abs(x)>l*.33?x>0?2:1:0)|(abs(z)>l*.33?z>0?8:4:0);
}
function closest(g,p,items,value=d2){
 let best=null,low=Infinity;
 for(const v of items){
   if(v===p)continue;
   const n=value(p,v);
   if(n<low){best=v;low=n}
 }
 return best;
}
function clearLane(g,p){
 let target=g.seats[g.hot];
 if(target===p){
   target=closest(g,p,g.seats,(a,b)=>d2(a,b)+(b.brace?14400000:0));
   const r=d2(p,target);
   let b=approach(p,{x:target.x+target.vx*4,z:target.z+target.vz*4});
   if(!g.noPass&&r<2530**2&&!p.tool&&!target.brace)b|=32;
   if(!p.cd&&r>1700**2&&r<4940**2)b|=16;
   return b;
 }
 const r=d2(p,target);
 let next=0,score=-Infinity;
 for(let i=0;i<8;i++){
   const [x,z]=radial(i*256);
   const pt={x:clamp(p.x+round(x*.286),-7050,7050),z:clamp(p.z+round(z*.286),-4100,4100)};
   const v=d2(pt,target)+d2(p,pt)*.3+rand(p,8500000);
   if(v>score){score=v;next=approach(p,pt)}
 }
 if(!p.tool&&r<(g.level===2?2640:1720)**2&&g.noPass<20)next|=32;
 if(!p.cd&&r<2470**2)next|=16;
 return next;
}
function steer(g,p){
 let lane=0;
 const a=phaseOf(p.distance),gap=s=>(s-a+lap)%lap;
 const next=closest(g,p,raceBarriers,(_,v)=>gap(v.s));
 const b=closest(g,p,raceBoosts,(_,v)=>gap(v.s));
 const barrier=gap(next.s),boost=gap(b.s);
 if(boost<4040&&boost<barrier)lane=b.d*925;
 else if(barrier<3540)lane=next.d===-1?261:-990;
 else lane=p.lane*.7;
 let bits=abs(p.lane-lane)>190?lane>p.lane?2:1:0;
 if(!p.cd&&barrier>938)bits|=16;
 if(abs(p.lane-next.d*965)<939&&barrier<(p.dash?2280:1450)&&!p.tool)bits|=32;
 if(g.level===0&&rand(p,100)<45)return 0;
 if(g.level===1&&rand(p,100)<22)return rand(p,3);
 return bits;
}
function brush(g,p){
 const idx=tile(p.x,p.z);
 let score=-Infinity,best=null;
 const mind=p.target;
 const avoid=g.seats.filter(q=>q!==p);
 for(let i=0;i<g.tiles.length;i++){
   const t=g.tiles[i];if(t.owner===p.id)continue;
   const pos=center(i),r=d2(p,pos);
   const crowded=avoid.some(q=>d2(q,pos)<1490**2);
   const n=(t.owner>=0?15:0)+(t.v===3?72:0)+rand(p,37)-r/203000-(crowded?127:0)+(mind===i?46:0);
   if(n>score){score=n;best=pos;p.target=i}
 }
 let count=0;
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const q=g.tiles[idx+i+j*11];
   if(q&&abs((idx+i)%11-idx%11)<=1&&q.owner!==p.id)count++;
 }
 let b=best?approach(p,best):0;
 if(!p.tool&&count>=3)b|=32;
 if(!p.cd&&best&&d2(p,best)>2410**2)b|=16;
 return b;
}
function grab(g,p){
 const dest=g.docks[p.id];
 if(p.bag){
   if(!g.level&&rand(p,100)<23)return 0;
   const d=d2(p,dest);
   let b=approach(p,dest);
   if(d>2380**2&&!p.cd)b|=16;
   const x=abs(dest.x-p.x),z=abs(dest.z-p.z);
   if(g.level>0&&d>1430**2&&d<3540**2&&(min(x,z)<524||abs(x-z)<545)&&!p.tool)b|=32;
   return b;
 }
 const best=closest(g,p,g.boxes,(a,b)=>d2(a,b)/(b.v===3?2.8:1));
 if(!best){
   const target=closest(g,p,g.seats.filter(q=>q.bag));
   return target?approach(p,target)|(!p.cd?16:0):approach(p,{x:0,z:0});
 }
 const d=d2(p,best);
 let b=approach(p,best);
 if(!p.tool&&d<2750**2)b|=32;
 if(!p.cd&&g.level>0&&d>3450**2)b|=16;
 return b;
}
function jets(g,p){
 const own=closest(g,p,g.lit.map(k=>stars[k]),(a,b)=>{
   const busy=g.seats.some(q=>q!==p&&d2(q,b)<940**2);
   return d2(a,b)+(busy&&d2(a,b)>1560**2?25400000:0);
 });
 const gap=d2(p,own),left=beatLeft(g);
 let b=approach(p,own,215);
 if(!p.tool&&gap<893**2&&left>2&&left<40)b|=32;
 if(!p.cd&&gap>2210**2&&gap<3900**2)b|=16;
 if(g.level&&gap<980**2&&left>88){
   const q=closest(g,p,g.seats);
   if(!p.cd&&d2(p,q)<1330**2)b=approach(p,q)|16;
 }
 return b;
}
function hand(g,p){
 const a=closest(g,p,g.coins);
 let b=0;
 if(a){
   let dest=a;
   const cross=abs(a.x*p.z-p.x*a.z),r=d2(p,a);
   if(r>10700000&&a.x*p.x+a.z*p.z<0&&cross*cross<r*1330**2){
     dest={x:-round(p.z*.51),z:round(p.x*.51)};
   }
   b=approach(p,dest);
   if(!p.cd&&r>2480**2&&r<4520**2)b|=16;
 }
 if(!p.tool)for(let i=0;i<=(g.at>755?1:0);i++){
   for(let dt=4;dt<26;dt+=4){
     const v=handPosition({x:p.x+dt*p.vx,z:p.z+dt*p.vz},sweepAt(g.at+dt,!!i));
     if(v.along>0&&abs(v.cross)<570){b|=32;break}
   }
 }
 return b;
}
const plans=[jets,grab,clearLane,hand,steer,brush];
export function think(g,p){
 const level=g.level;
 if(p.stun||p.done)return 0;
 if(p.plan>0){p.plan--;return p.go&15}
 p.plan=[15,8,4][level]+rand(p,[14,6,4][level]);
 if(rand(p,100)<[23,11,3][level])return rand(p,2)?p.go&15:0;
 if(p.gum>110)return p.go&15;
 if(p.gum&&!p.cd)return 16|(p.go&15);
 const a=g.part;
 if(a&&g.at>=a.at-25&&rand(p,100)<[46,72,89][level]){
   if(g.id===4){
     const gap=phaseOf(a.s-p.distance);
     if(gap>73&&gap<3190)return abs(a.lane-p.lane)<283?0:a.lane>p.lane?2:1;
   }else if(d2(p,a)<(p.bag?1750:3690)**2&&(!beatLeft(g)||beatLeft(g)>65)){
     return approach(p,a);
   }
 }
 const b=plans[g.id](g,p);
 if(g.id===4)return b;
 if(g.level===0&&rand(p,100)<35)return b&15;
 return b;
}
