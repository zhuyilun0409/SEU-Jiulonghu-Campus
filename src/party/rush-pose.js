import * as T from 'three';
import {limb} from '../rider.js';
import {onBike,slideAmount} from './rush-contact.js';
import {spread} from './rush-wing.js';

const {clamp,lerp,smoothstep}=T.MathUtils;
const {sin,PI}=Math;
// Layer the slide over the student's existing gait and bicycle IK. Ankles
// and palms are targeted in model space, independent of turns in the road.
export function rushPose(model){
  const point=new T.Vector3(),pole=new T.Vector3(),q=new T.Quaternion(),euler=new T.Euler();
  let hips,spine,chest,neck,head,limbs;
  const part=id=>model.root.getObjectByName('J_Bip_'+id);
  model.ready.then(()=>{
    [hips,spine,chest,neck,head]=['Hips','Spine','Chest','Neck','Head'].map(s=>part('C_'+s));
    limbs=[-1,1].map(d=>{
      const bone=id=>part((d===1?'R_':'L_')+id);
      const chain=names=>{
        const joints=names.map(bone),ik=limb(hips,...joints),original=joints.map(()=>new T.Quaternion());
        return (weight,x,y,z,bend,pitch,angle)=>{
          joints.forEach((j,i)=>original[i].copy(j.quaternion));
          ik(point.set(x,y,z),bend,q.setFromEuler(euler.set(pitch,angle,0)));
          joints.forEach((j,i)=>j.quaternion.slerp(original[i],1-weight));
        };
      };
      return {d,arm:chain(['UpperArm','LowerArm','Hand']),leg:chain(['UpperLeg','LowerLeg','Foot'])};
    });
  });
  return (p,dt)=>{
    const bike=onBike(p),air=p.y>0,side=clamp(p.side/5,-1,1);
    const duck=slideAmount(p);
    const landing=sin(PI*p.land/.19);
    model.animate(dt,bike?p.speed:Math.min(p.speed,8.4),bike,air&&!bike,.24*side,0,false,false,false,0,true,-side*2.24,p.vy,.55*landing);
    if(!limbs)return;
    if(duck>0){
      const into=(joint,v)=>joint.rotation.x=lerp(joint.rotation.x,v,duck);
      if(bike){
        into(spine,-1.09);into(chest,-.54);into(neck,.55);into(head,.33);
        for(const {arm,d} of limbs)arm(duck,.257*d,1.057,-.35,pole.set(.89*d,-1,.173),-.17,1.48*d);
      }else{
        hips.position.y=lerp(hips.position.y,.337,duck);
        hips.position.z=lerp(hips.position.z,.073,duck);
        hips.rotation.y=lerp(hips.rotation.y,.20,duck);
        into(spine,.42);into(chest,.174);into(neck,-.406);into(head,-.241);
        for(const {arm,leg,d} of limbs){
          const lead=d>0;
          leg(duck,d*.178,lead?.154:.122,lead?-.779:-.254,pole.set(.23*d,.91,-1),lead?.58:0,-d*.112);
          arm(duck,.383*d,lead?.407:.185,lead?.124:.517,pole.set(.7*d,-.75,.84),-.82,1.48*d);
        }
      }
    }else if(p.glide){
      const open=spread(p);
      spine.rotation.x=lerp(spine.rotation.x,-.29,open);
      chest.rotation.z-=.13*side*open;neck.rotation.x+=.134*open;
      for(const {arm,leg,d} of limbs){
        const wave=sin(4*p.air+d)*.049;
        arm(open,d*.78,1.173+wave-.16*side*d,-.142,pole.set(d,-.76,.3),-.4,d*1.36);
        leg(open,d*.204,.25-wave,.411+wave,pole.set(d*.34,.051,-.8),-.72,-d*.14);
      }
    }else if(!bike&&air){
      const tuck=smoothstep(p.y,.035,.63),second=p.jumps===2;
      const phase=clamp((p.vy+7.8)/15.72,0,1);
      const twist=(second?-.31:.18)*tuck*sin(phase*PI);
      hips.rotation.y+=twist;chest.rotation.y-=twist*.63;head.rotation.y-=twist*.38;
      for(const {d,leg,arm} of limbs){
        const front=d===(second?-1:1);
        leg(tuck,d*.164,front?.379+.154*phase:.421,front?-.337:.438,pole.set(d*.24,.23,-1),front?-.14:-.94,0);
        arm(tuck,d*(second?.502:.36),front?1.087:1.387,front?.199:-.38,pole.set(.72*d,-.83,.46),front?-.74:.42,d*1.5);
      }
    }else if(p.brake>0){
      spine.rotation.x+=.276*sin(p.brake/.72*PI);
      chest.rotation.z+=.087*sin(p.brake*15);
    }
    model.settle();model.finishHair();
  };
}
