// Deterministic gameplay smoke driver. Only reads visible state and sends
// normal 32-direction walking, dash, skill and course-selection inputs.
import {heading,pickIndex} from '../src/lantern/input.js';
import {danger} from '../src/lantern/swarm.js';
import {range} from '../src/lantern/combat.js';
import {origin,nearest,d2,sq} from '../src/lantern/rules.js';
const fav=[9,3,0,1,7,6,10,2,5,4,8,11];
export function driver(style=1,prefs=fav){
 let at=-6,last=0,home=false,lastStudy=-1;
 const toward=(p,x,z)=>heading(x-p.x,z-p.z);
 return function run(g,side=0){
   const p=g.seats[side];
   if(g.phase==='study'){
     if(g.wave===lastStudy)return;
     lastStudy=g.wave;last=0;home=false;
     let i=0;
     for(const n of prefs)if(p.offers.includes(n)){i=p.offers.indexOf(n);break}
     return [256,pickIndex(g,i)];
   }
   if(g.over||g.t-at<6||!p.hp)return;
   at=g.t;
   const boss=g.phase==='boss',b=g.foes[0],q=g.seats[1-side];
   let h=0,skill=0;
   if(!p.bag)home=false;
   if(p.bag>=6||p.bag+g.light>=g.target)home=true;
   if(boss&&b){
     const u=p.x-b.x,v=p.z-b.z;
     const len=Math.max(1,Math.hypot(u,v)),dist=len>range(p)*.74?-1:len<2200?1:0;
     h=heading(dist*u-.65*v,dist*v+.65*u);
     if(sq(p.x,p.z)>9300**2&&len<3500)h=heading(-p.x,-p.z);
   }else if(home)h=toward(p,0,0);
   else if(g.lights.length){
     let target=null,best=Infinity;
     for(const l of g.lights){
       const n=d2(p,l)*(q&&q.hp&&d2(q,l)<d2(p,l)*.75?6:1)/Math.sqrt(l.value);
       if(n<=best){best=n;target=l}
     }
     h=toward(p,target.x,target.z);
   }else h=p.bag?toward(p,0,0):heading(p.z+3000,-p.x);
   if(q&&!q.hp)h=d2(q,p)<1250**2?0:toward(p,q.x,q.z);
   if(style){
     if(p.charge>=100&&(boss||g.foes.length>=3))skill=128;
     const imminent=g.marks.some(m=>m.left<19&&danger(m,p));
     const e=nearest(p,g.foes,1220);
     if(!p.cd&&(imminent||e&&!p.shield&&(!q||q.hp))){
       if(!h)h=heading(-p.x,-p.z)||1;
       skill|=64;
     }
   }
   if(h!==last||skill){last=h;return [h+skill]}
 };
}
