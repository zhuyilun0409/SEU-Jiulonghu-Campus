import * as T from 'three';
import {limb} from '../rider.js';
import {lakeRide} from '../lake-ride.js';
const {sin,cos,min,max,atan2}=Math;
const {clamp,smoothstep}=T.MathUtils;
export const turn=(a,b)=>atan2(sin(b-a),cos(b-a));
export function direction(m,before=1.4,after=1.4){
 const a=lakeRide.at(m-before),b=lakeRide.at(m+after);
 return atan2(a.x-b.x,a.z-b.z);
}
export function surface(ground){
 // Ground is static while riding. Cache only the current outing's half-
 // metre samples, and bridge small kerbs so the horizon never steps.
 const levels=new Float32Array(Math.ceil(lakeRide.length*2)+1).fill(NaN);
 function level(i){
   i=clamp(i,0,levels.length-1);
   if(!Number.isFinite(levels[i])){
     const {x,z}=lakeRide.at(.5*i);
     levels[i]=clamp(ground(x,z,1.37)??.145,0,.86);
   }
   return levels[i];
 }
 function edge(m){
  const i=Math.floor(m*2);return T.MathUtils.lerp(level(i),level(i+1),m*2-i);
 }
 return m=>.017+.52*edge(m)+.24*(edge(m-.39)+edge(m+.39));
}
export function restore(obj){
 const {parent,visible}=obj,pos=obj.position.clone(),rot=obj.quaternion.clone();
 return ()=>{
   if(obj.parent!==parent){obj.removeFromParent();parent?.add(obj)}
   obj.visible=visible;obj.position.copy(pos);obj.quaternion.copy(rot);
 };
}
function gesture(root,d){
 const name=d<0?'L':'R',joint=s=>root.getObjectByName('J_Bip_'+name+'_'+s);
 const hips=root.getObjectByName('J_Bip_C_Hips'),a=joint('UpperArm'),b=joint('LowerArm'),h=joint('Hand');
 if(!hips||!a||!b||!h)return ()=>{};
 const solve=limb(hips,a,b,h);
 const old=[a,b,h].map(()=>new T.Quaternion());
 const point=new T.Vector3(),pole=new T.Vector3(.54*d,-.69,.28),q=new T.Quaternion().setFromEuler(new T.Euler(.17,d*1.30,-d*.28,'YXZ'));
 return (reach,mix)=>{
   for(const [i,j] of [a,b,h].entries())old[i].copy(j.quaternion);
   // Draw the paper up beside the shoulder, extend the arm and put the
   // hand back on the exact moving handlebar pose computed by the bike IK.
   point.set((.41+.27*reach)*d,1.56+.11*sin(reach*Math.PI),-.035-.46*reach);
   solve(point,pole,q);
   for(const [i,j] of [a,b,h].entries())j.quaternion.slerp(old[i],1-mix);
 };
}
export function courier(actor,lateral){
 const root=actor.root,arms=[gesture(root,-1),gesture(root,1)];
 let last=NaN,bank=0;
 function ride(m,y,slope,dt,speed,p,t){
   const base=lakeRide.at(m),angle=direction(m,.92,1.16);
   const v=Number.isFinite(last)&&dt>0?clamp(turn(last,angle)/dt,-2,2):0;
   bank=T.MathUtils.damp(bank,clamp(-v*.48,-.82,.82),10,dt);
   last=angle;
   root.position.set(base.x+lateral*cos(angle),y,base.z-lateral*sin(angle));
   root.rotation.set(slope,angle,0,'YXZ');
   root.visible=true;actor.animate(dt,speed,true,false,bank,0,false,false,false,0,false,v);
   const recent=p.results.at(-1);
   if(p.grip)arms[p.grip-1](0,smoothstep(t-p.press,0,10));
   else if(recent?.side){
     const age=t-recent.time;
     if(age>=0&&age<28)arms[recent.side-1](smoothstep(age,0,11),1-smoothstep(age,13,28));
   }
 }
 return {root,ride};
}
