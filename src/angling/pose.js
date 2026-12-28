import * as T from 'three';
import {limb} from '../rider.js';
import {bellyAt} from './specimen.js';
const {min,max,sin,cos,PI}=Math,{lerp,smoothstep,damp,clamp}=T.MathUtils;
const pulse=(t,a,b,c)=>smoothstep(t,a,b)*(1-smoothstep(t,b,c));

export function anglerPose(actor){
 const bone=name=>actor.root.getObjectByName('J_Bip_'+name);
 const hips=bone('C_Hips'),spine=bone('C_Spine'),chest=bone('C_Chest');
 const neck=bone('C_Neck'),head=bone('C_Head');
 const arms=[-1,1].map(d=>{
   const get=part=>bone((d<0?'L_':'R_')+part);
   return {d,shoulder:get('Shoulder'),
    arm:limb(hips,get('UpperArm'),get('LowerArm'),get('Hand')),
    leg:limb(hips,get('UpperLeg'),get('LowerLeg'),get('Foot')),
    fingers:['Index','Middle','Ring','Little'].map(name=>[1,2,3].map(n=>get(name+n)))};
 });
 const rot=new T.Quaternion(),turn=new T.Quaternion(),a=new T.Euler(),target=new T.Vector3(),pole=new T.Vector3();
 let wheel=0,rear=0,drag=0,aim=0,lean=0,reach=0;
 const gear={hand:new T.Vector3(),q:new T.Quaternion(),prize:new T.Vector3(),wheel:0,bend:0,hold:0};
 return function pose(g,dt){
   actor.animate(dt,0,false,false,0,0,false,false,false,0,true);
   const {age,phase,elapsed:t}=g,throwing=phase==='cast',fighting=phase==='fight',landing=phase==='land';
   const pull=fighting?g.pull:0,force=fighting?g.tension:0;
   const snap=throwing?smoothstep(age,0,.22):0,release=throwing?pulse(age,.01,.21,.7):0;
   const strike=fighting?pulse(age,0,.22,.68):0,heave=landing?pulse(age,0,.28,.82):0;
   const hold=gear.hold=phase==='catch'?1:landing?smoothstep(age,.37,.94):0;
   const breath=.011*sin(t*2.29)+.003*cos(t*3.67);
   const drive=pull*(.71+.29*sin(t*7.5));
   drag=damp(drag,fighting?g.rush:0,10,dt);lean=damp(lean,fighting?g.lean:0,15,dt);
   aim=damp(aim,g.aim*(1-hold),14,dt);
   reach=damp(reach,phase==='load'?1:0,throwing?15:9,dt);
   rear=throwing?rear*(1-snap):reach;
   const stretch=rear*.97+.35*heave;
   const twist=.32*stretch-.355*release-.28*aim-.28*lean;
   const crouch=.075+.037*rear+.036*release+.071*force-.045*heave-.052*hold;
   const tilt=-.085-.075*release+.171*drive+.19*strike-.17*drag+.167*heave+.073*hold;
   hips.position.set(.087*lean,.998-crouch+breath,.01+.091*rear-.089*release+.047*force);
   hips.rotation.set(0,twist*.27,-.04*lean);
   spine.rotation.set(tilt*.56,twist*.43,-.087*lean);
   chest.rotation.set(tilt*.44,twist*.3,-.112*lean);
   const look=(fighting?-.34:-.16)+.2*hold-.6*tilt+.071*stretch;
   neck.rotation.set(look*.43,(-aim-twist)*.42,.063*lean);
   head.rotation.set(look*.57+.012*sin(2*t),(-aim-twist)*.58+.089*hold,.09*lean);
   const y=1.125+breath+.407*rear+.21*release+.143*drive+.209*strike+.31*heave-.061*drag;
   const x=.112+.132*rear+.388*aim+.35*lean;
   const z=-.409+.239*rear-.158*release+.048*force+.014*sin(t*2.77);
   const pitch=.322+1.73*rear-.246*release+.42*force+.326*drive+.374*strike+.94*heave-.205*drag+.023*sin(2.2*t);
   const yaw=-aim*.94-.52*lean-.071+.099*release;
   gear.hand.set(x,y,z);gear.q.setFromEuler(a.set(pitch,yaw,.085*lean,'YXZ'));
   wheel+=dt*(drive*18.2+.75*drag);
   gear.wheel=wheel;
   gear.bend=.058+.59*force+.38*drag+.28*strike+.68*heave-.48*release+.216*rear;
   const size=g.fish?.length/100||.37;
   gear.prize.set(-.02,1.177+.323*breath-.052*size+.035*hold,-.368);
   for(const {d,arm,leg,shoulder,fingers} of arms){
    rot.setFromEuler(a.set(0,-.197*d-.041*aim,-.015*lean));
    leg(target.set(d*.196,.096,d*.115),pole.set(.359*d,-.21,-1),rot);
    const right=d>0;
    if(right)target.copy(gear.hand);
    else target.set(-.123,-.108+.051*cos(wheel),.083+.051*sin(wheel)).applyQuaternion(gear.q).add(gear.hand);
    const span=clamp(size*.255,.057,.235);
    target.x=lerp(target.x,gear.prize.x+d*span,hold);
    const contact=hold?size*bellyAt(g.fish.id,.5-d*span/size)+d*span*(.063-.043*cos(4*t)):0;
    target.y=lerp(target.y,gear.prize.y-.009+contact,hold);
    target.z=lerp(target.z,gear.prize.z-.021*size,hold);
    shoulder.rotation.z=d*(-.056+.32*max(0,target.y-1.3));
    rot.setFromEuler(a.set(.26*pitch,1.41*d-.28*aim,-1.1*d-.11,'YXZ'));
    turn.setFromEuler(a.set(.02,-1.37*d,-d*2.93,'YXZ'));
    rot.slerp(turn,hold);
    pole.set(.067*d,-.024,.001).applyQuaternion(rot);target.sub(pole);
    arm(target,pole.set(.66*d,-.81,.26),rot);
    const curl=lerp(right?.88:.73,.7,hold);
    for(const [u,v,w] of fingers){u.rotation.z=-.84*d*curl;v.rotation.z=-d*curl;w.rotation.z=-.84*d*curl}
   }
   actor.settle();actor.finishHair();return gear;
 };
}
