import {clamp,rand,norm,d2,sq,stars,bonus,games,radial,sweepAt,center,tile,premium,cols,lap,goal,track,phaseOf,raceBarriers,raceBoosts,wide,far} from './rules.js';
const {abs,round,min,max,sign,trunc}=Math;
export function award(g,p,n){
 const delta=max(-p.score,n);
 if(!delta)return;
 p.score+=delta;
 bonus(g,p.x,p.z,p.id,delta);
}
function light(g){
 const n=clamp(g.count-1-floorHalf(g.at),1,g.count-1);
 const options=stars.map((_,i)=>i).filter(i=>!g.lit.includes(i));
 g.lit=[];
 while(g.lit.length<n){
   const j=rand(g,options.length);
   g.lit.push(options.splice(j,1)[0]);
 }
}
const floorHalf=t=>Math.floor(t/480);
function fountain(g){
 if(g.at%240!==0)return;
 const winners=[];
 for(const i of g.lit){
   const a=stars[i],near=g.seats.filter(p=>d2(p,a)<=1260*1260).sort((p,q)=>d2(p,a)-d2(q,a));
   if(!near.length)continue;
   for(const p of near)if(d2(p,a)===d2(near[0],a)){
     award(g,p,2);winners.push(p.id);
   }
 }
 for(const p of g.seats){
   if(winners.includes(p.id))continue;
   p.hop=36;p.stun=17;p.safe=39;p.brace=p.dash=0;
   bonus(g,p.x,p.z,p.id,0,'jet');
 }
 for(const [i,a] of stars.entries())if(!g.lit.includes(i))bonus(g,a.x,a.z,-1,0,'jet');
 bonus(g,0,0,-1,0,'pulse');
 if(g.at<g.limit)light(g);
}
function drop(g,x,z,v,vx=0,vz=0,from=-1){
 g.boxes.push({uid:++g.serial,x,z,v,vx,vz,lock:from<0?0:22,air:from<0?0:15,from});
}
export function spill(g,p,dx,dz){
 if(!p.bag)return;
 const [x,z]=norm(dx,dz,122);
 drop(g,p.x,p.z,p.bag,x,z,p.id);p.bag=0;p.magnet=0;
 bonus(g,p.x,p.z,p.id,0,'drop');
}
function parcel(g){
 const lane=rand(g,3)-1;
 const v=++g.parcel%5===0?3:1;
 const s=g.parcel%2?1:-1;
 drop(g,-s*(615+rand(g,610)),lane*1650,v,s*76,0);
 bonus(g,0,lane*1650,-1,v,'parcel');
}
function boxes(g){
 const total=g.seats.reduce((a,b)=>a+Number(!!b.bag),g.boxes.length);
 if(total<=g.count+1&&g.at>=g.restock){
   parcel(g);g.restock=g.at+36;
 }
 for(let i=g.boxes.length-1;i>=0;i--){
   const b=g.boxes[i];
   if(b.air)b.air--;
   if(b.lock)b.lock--;
   const dest=b.from>=0&&g.docks[b.from];
   if(dest&&d2(b,dest)<1180**2){
     award(g,g.seats[b.from],b.v);bonus(g,dest.x,dest.z,b.from,b.v,'dock');
     g.boxes.splice(i,1);continue;
   }
   let near=null,range=Infinity;
   for(const p of g.seats)if(!p.bag&&p.magnet>0&&!p.stun&&!(b.lock&&p.id===b.from)){
     const r=d2(b,p);
     if(r<range&&r<=2910**2){range=r;near=p}
   }
   if(near){
     const p=near;
     if(range<820**2){
       p.bag=b.v;p.magnet=0;
       bonus(g,b.x,b.z,p.id,b.v,'catch');
       g.boxes.splice(i,1);continue;
     }
     [b.vx,b.vz]=norm(p.x-b.x,p.z-b.z,194);
   }else if(!b.air){
     b.vx=trunc(b.vx*.91);b.vz=trunc(b.vz*.91);
     if(abs(b.z)<580&&abs(b.x)<4380&&abs(b.vx)<24)b.vx=sign(b.x||1)*24;
   }
   b.x+=b.vx;b.z+=b.vz;
   if(abs(b.x)>wide-160){b.x=sign(b.x)*(wide-160);b.vx=-trunc(b.vx*.53)}
   if(abs(b.z)>far-110){b.z=sign(b.z)*(far-110);b.vz=-trunc(b.vz*.53)}
 }
 for(const p of g.seats)if(p.bag){
   const a=g.docks[p.id];
   if(d2(p,a)>1210**2)continue;
   award(g,p,p.bag);bonus(g,a.x,a.z,p.id,p.bag,'dock');
   p.bag=0;
 }
}
function paint(g,p,n){
 const t=g.tiles[n];
 if(!t||t.owner===p.id)return;
 if(t.owner>=0)g.seats[t.owner].score-=t.v;
 p.score+=t.v;
 t.owner=p.id;t.time=g.t;
}
function brush(g,p,area){
 const n=tile(p.x,p.z);
 if(!area){paint(g,p,n);return}
 const x=n%cols,z=Math.floor(n/cols);
 for(let i=max(0,x-1);i<=min(cols-1,x+1);i++)
  for(let j=max(0,z-1);j<=min(6,z+1);j++)paint(g,p,j*cols+i);
 bonus(g,p.x,p.z,p.id,0,'paint');
}
function charged(g){
 const p=g.seats[g.hot];
 if(g.noPass)g.noPass--;
 if(g.at%300===0){
   for(const a of g.seats)if(a.id!==g.hot)award(g,a,a.id===g.sender?3:2);
   bonus(g,p.x,p.z,p.id,0,'blast');
   p.hop=33;p.stun=16;p.dash=0;p.safe=41;
   if(g.at<g.limit){
     const k=g.turns[Math.floor(g.at/300)];
     g.hot=k;g.sender=-1;g.noPass=62;
     for(const a of g.seats){a.tool=0;a.brace=0;a.field=0}
   }
   return;
 }
 if(g.noPass||p.stun)return;
 let target=null,r=Infinity;
 for(const q of g.seats){
   if(q===p||q.brace)continue;
   const n=d2(p,q);
   if(n<r&&n<(p.field?2750:1120)**2){r=n;target=q}
 }
 if(target){
   const q=target;
   g.sender=p.id;g.hot=q.id;g.noPass=49;p.field=0;
   p.safe=max(p.safe,24);q.safe=max(q.safe,26);
   bonus(g,p.x,p.z,p.id,q.id,'pass');
   bonus(g,q.x,q.z,q.id,0,'shock');
 }
}
export function handPosition(p,angle){
 const [x,z]=radial(angle);
 const along=round((p.x*x+p.z*z)/10000),cross=round((p.x*z-p.z*x)/10000);
 return {along,cross};
}
function addCog(g){
 let point;
 for(let j=0;j<14;j++){
   const [x,z]=radial(rand(g,2048)),r=1760+rand(g,2490);
   point={uid:++g.serial,x:round(x*r*.000142),z:round(z*r*.0001)};
   if(g.coins.every(b=>d2(b,point)>1320**2)&&g.seats.every(p=>d2(p,point)>1050**2))break;
 }
 g.coins.push(point);
}
function clock(g){
 if(g.coins.length<g.count+1&&g.at>=g.restock){addCog(g);g.restock=g.at+33}
 for(let i=g.coins.length-1;i>=0;i--){
   const c=g.coins[i];
   const p=g.seats.filter(a=>!a.stun&&d2(a,c)<785**2).sort((a,b)=>d2(a,c)-d2(b,c))[0];
   if(p){g.coins.splice(i,1);award(g,p,2);bonus(g,c.x,c.z,p.id,0,'coin')}
 }
 for(const p of g.seats){
   if(p.beam>0){p.beam--;continue}
   if(p.hop>=5&&p.hop<=37)continue;
   for(let j=0;j<=(g.at>=780?1:0);j++){
     const a=sweepAt(g.at,!!j),{along,cross}=handPosition(p,a);
     if(along<=400||abs(cross)>480)continue;
     const [x,z]=radial(a);
     p.beam=41;p.stun=max(16,p.stun);p.dash=0;
     p.kx=-round(z*.022);p.kz=round(x*.022);
     award(g,p,-1);bonus(g,p.x,p.z,p.id,0,'swipe');break;
   }
 }
}
function hop(g,p){
 if(!p.hop){p.hop=41;bonus(g,p.x,p.z,p.id,0,'jump')}
}
export function special(g,p){
 if(p.tool||p.stun)return;
 p.tool=games[g.id].cd;
 if(g.id===0){
   p.brace=46;p.dash=0;p.vx=p.vz=0;
   bonus(g,p.x,p.z,p.id,0,'brace');
 }else if(g.id===1){
   if(p.bag){
     const [x,z]=norm(p.ax,p.az,237);drop(g,p.x,p.z,p.bag,x,z,p.id);
     bonus(g,p.x,p.z,p.id,p.bag,'throw');p.bag=0;
   }else{
     p.magnet=28;bonus(g,p.x,p.z,p.id,0,'pull');
   }
 }else if(g.id===2){
   if(g.hot===p.id){p.field=15;bonus(g,p.x,p.z,p.id,0,'field')}
   else{p.brace=34;bonus(g,p.x,p.z,p.id,0,'brace')}
 }else if(g.id===3||g.id===4)hop(g,p);
 else brush(g,p,true);
}
const slot=d=>d*965;
function drive(g,p){
 if(p.done)return;
 const s=p.distance,a=phaseOf(s);
 const side=(p.go&1?-1:p.go&2?1:p.go&4?-1:p.go&8?1:0);
 p.lane=clamp(p.lane+side*(p.stun?27:64),-1250,1250);
 const speed=p.stun?23:(p.gum?39:p.charge?85:65)+(p.boost?31:0)+(p.dash?61:0)-(p.lane>840?3:0);
 p.distance=min(goal,p.distance+speed);
 if(p.boost)p.boost--;
 for(const v of raceBarriers)if(a<v.s&&a+speed>=v.s&&abs(p.lane-slot(v.d))<(v.d?805:680)){
   if(p.hop>=5&&p.hop<=37){bonus(g,p.x,p.z,p.id,0,'clear');continue}
   p.stun=43;p.boost=p.dash=0;bonus(g,p.x,p.z,p.id,0,'swipe');
 }
 for(const v of raceBoosts)if(a<v.s&&a+speed>=v.s&&abs(p.lane-slot(v.d))<714&&p.hop<7){
   p.boost=46;bonus(g,p.x,p.z,p.id,0,'boost');
 }
 p.score=p.distance;
 if(p.distance>=goal){
   p.done=g.at;g.limit=min(g.limit,g.at+300);
   bonus(g,p.x,p.z,p.id,0,'finish');
 }
}
function rally(g){
 const list=g.seats;
 for(const p of list)drive(g,p);
 for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
   const p=list[i],q=list[j];
   if(p.done||q.done||p.hop>7||q.hop>7)continue;
   const d=phaseOf(p.distance-q.distance);
   if(min(d,lap-d)>802)continue;
   const k=p.lane-q.lane,side=sign(k)||1;
   if(abs(k)>790)continue;
   const push=Math.ceil((791-abs(k))/2);
   p.lane=clamp(p.lane+side*push,-1250,1250);q.lane=clamp(q.lane-side*push,-1250,1250);
   const f=p.dash&&!q.dash?p:q.dash&&!p.dash?q:null;
   // Four lanes start a bumper's width apart. Engines can rev right away,
   // but nobody can stun a neighbour before they have time to steer.
   if(f&&g.at>48){
     const back=f===q?p:q;
     if(!back.safe){back.safe=58;back.stun=14;f.bump++;bonus(g,back.x,back.z,f.id,0,'bump')}
   }
 }
 for(const p of list){
   const s=p.distance;
   const a=track(s,p.lane),b=track(s+258,p.lane);
   p.x=a.x;p.z=a.z;
   [p.ax,p.az]=norm(b.x-a.x,b.z-a.z);
 }
 if(list.every(p=>p.done))g.limit=g.at;
}
export function setup(g){
 g.serial=0;g.restock=32;g.hot=g.turns[0];g.sender=-1;g.noPass=46;
 g.lit=[];g.boxes=[];g.coins=[];g.tiles=[];g.parcel=0;
 if(g.id===0)light(g);
 if(g.id===1)for(let j=0;j<g.count;j++)drop(g,((j&1)*2-1)*1440,j>1?1260:-1260,1);
 if(g.id===3)for(let j=0;j<g.count+1;j++)addCog(g);
 if(g.id===5)for(let i=0;i<77;i++)g.tiles.push({owner:-1,v:premium.includes(i)?3:1,time:-100});
}
export function station(g){
 if(!g.id)fountain(g);
 else if(g.id===1)boxes(g);
 else if(g.id===2)charged(g);
 else if(g.id===3)clock(g);
 else if(g.id===4)rally(g);
 else for(const p of g.seats)if(!p.stun)brush(g,p,false);
}
