// Optional mischievous three-event cup. These parts never appear in the
// standard cup or time trials. Positions and effects run on the room clock.
import {d2,rand,norm,shuffle,track,raceBarriers,phaseOf,bonus} from './rules.js';
import {spill} from './stations.js';
const {max,min}=Math;
const locations=[[-3670,-1960],[0,-2480],[3670,-1960],[3670,1960],[0,2480],[-3670,1960],[-3270,0],[3270,0]];
export function partsSetup(g){
 g.part=null;g.supply=null;g.lastPart=null;
 if(!g.tricks)return;
 g.supply={order:shuffle(g,[0,1,2]),index:0,at:123};
}
const roadGap=(d,e)=>min(phaseOf(d-e),phaseOf(e-d));
function where(g){
 if(g.id===4){
   let s=phaseOf(max(...g.seats.map(p=>p.distance))+8080);
   const lane=(rand(g,3)-1)*870;
   // Nobody should have to go through a barricade to reach the item.
   const v=raceBarriers.find(q=>roadGap(q.s,s)<1480);
   if(v)s=phaseOf(v.s+1530);
   return {...track(s,lane),lane,s};
 }
 const first=rand(g,locations.length);let chosen=first,best=-1;
 for(let j=0;j<4;j++){
   const k=(first+j)%locations.length,[x,z]=locations[k];
   const rank=min(...g.seats.map(p=>d2(p,{x,z})));
   if(rank>best){best=rank;chosen=k}
 }
 const [x,z]=locations[chosen];return {x,z};
}
function ring(g,p,targets){
 let count=0;
 for(const q of targets){
   if(d2(p,q)>4930**2)continue;
   const [x,z]=norm(q.x-p.x||1,q.z-p.z,196);
   q.kx=x;q.kz=z;q.dash=q.boost=q.magnet=q.field=0;
   q.stun=max(q.stun,g.id===4?25:13);q.safe=max(q.safe,53);
   if(q.bag)spill(g,q,x,z);
   bonus(g,q.x,q.z,p.id,0,'bump',q.id);count++;
 }
 p.safe=max(p.safe,48);p.bump+=count;
 return count;
}
function pickup(g,p,kind){
 const rivals=g.seats.filter(q=>p!==q&&!q.done&&!q.brace&&q.hop<6);
 const event={kind,user:p.id,t:g.t,target:-1,count:0};
 g.lastPart=event;g.part=null;p.parts++;
 if(kind===0){
   event.count=ring(g,p,rivals);
 }else if(kind===1){
   p.cd=p.tool=p.gum=0;
   p.charge=157;
 }else{
   const q=rivals.sort((a,b)=>d2(a,p)-d2(b,p))[0];
   if(q){q.gum=141;event.target=q.id}
   else p.cd=0;
 }
 bonus(g,p.x,p.z,p.id,kind,'part',event.target);
}
export function parts(g){
 const b=g.supply;if(!b)return;
 if(b.index<b.order.length&&g.at>=b.at&&g.limit-g.at>108){
   const kind=b.order[b.index++];
   g.part={kind,...where(g),at:g.at+46,expires:g.at+338};
   b.at+=g.id===4?348:424;
   bonus(g,g.part.x,g.part.z,-1,kind,'offer');
 }
 const a=g.part;
 if(!a||g.at<a.at)return;
 if(g.at>a.expires){g.part=null;return}
 let near,low=Infinity;
 for(const p of g.seats){
   if(p.done||p.stun||(p.hop>6&&p.hop<35))continue;
   const d=d2(p,a);
   if(d<low&&d<1040**2){low=d;near=p}
 }
 if(near)pickup(g,near,a.kind);
}
