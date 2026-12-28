// Matrices are relative to the common bind pose. A compact per-instance
// palette also works in the depth pass, so shadows follow knees and wheels.
import * as T from 'three';
import {bikeDims} from '../city-cycle.js';
const {sin,cos,acos,atan2,hypot,PI}=Math,tau=2*PI;
const {clamp}=T.MathUtils;
const euler=new T.Euler(),p=new T.Vector3(),scale=new T.Vector3(),q=new T.Quaternion();
const bones=Array.from({length:23},()=>new T.Matrix4());
function pivot(i,parent,x,y,z,rx=0,ry=0,rz=0,dx=0,dy=0,dz=0,sy=1){
  const m=bones[i];
  m.compose(p.set(x+dx,y+dy,z+dz),q.setFromEuler(euler.set(rx,ry,rz,'YXZ')),scale.set(1,sy,1));
  const e=m.elements;
  e[12]-=e[0]*x+e[4]*y+e[8]*z;
  e[13]-=e[1]*x+e[5]*y+e[9]*z;
  e[14]-=e[2]*x+e[6]*y+e[10]*z;
  if(parent)m.premultiply(bones[parent]);
}
export function studentPose(person,t,out,offset){
  const r=person.lane,look=r.look,run=r.role==='run',cycle=r.role==='bike';
  const idle=person.speed<.08,walk=!cycle&&!idle,books=look===8||look===9;
  const mood=t+r.id*.923,breath=sin(mood*2.28),arc=person.stride%1,phase=arc*tau;
  const a=person.speed/runPace(run,r.cruise/person.size),stance=run?.345:.566;
  const reach=Math.min(run?.36:.315,a*stance*.5/person.size);
  const power=person.motion;
  const lean=cycle?-.413:run?-.185:walk?-.069:-.023;
  const dip=cos(phase*2-.32),swing=cos(phase+.18),roll=sin(phase);
  const dy=cycle?.066:run?-.031+.038*dip:walk?-.044-.019*dip:-.027+.0025*breath;
  const dx=cycle?0:walk?.018*roll:.011*sin(mood*1.23),dz=cycle?.139:0;
  const rollHip=cycle?.01:walk?.025*roll:.024*breath;
  const hipYaw=walk?.081*swing:0;
  pivot(1,0,0,.926,0,0,hipYaw,rollHip,dx,dy,dz);
  pivot(2,1,0,1.002,0,lean+.009*breath,walk?-.17*swing:.039*sin(mood),
    -.74*rollHip+person.lean);
  const surprise=Math.sin(Math.min(1,(person.gumTime||0)/1.13)*PI);
  const glance=person.gaze+.096*sin(mood*.982)+(person.speaking?.07*sin(6.35*mood):0);
  pivot(3,2,0,1.489,-.027,-lean*.87-.17*surprise+.034*cos(mood*1.437),glance+.042*swing,-.02*breath+.165*surprise);
  pivot(18,3,0,1.67,.126,-.13-.06*dip*power,.095*roll,.14*roll*power);
  const fraction=(mood*.2935)%1;
  pivot(22,3,0,1.589,-.143,0,0,0,0,0,0,1-.91*Math.max(0,1-Math.abs(fraction-.37)*53));
  const {radius,hub,axle,crank,chainZ,gripY,gripZ}=bikeDims;
  if(cycle){
    const spin=-person.odometer/(radius*person.size);
    pivot(16,0,0,radius,-hub,spin);pivot(17,0,0,radius,hub,spin);
    pivot(19,0,0,axle,chainZ,-phase);
  }
  for(let i=0;i<2;i++){
    const b=4+6*i,sign=i?1:-1,x=sign*.096,sx=sign*.225;
    const u=(arc+i*.5)%1;
    let ankle=.098,z=0,pitch=0;
    if(cycle){
      const y=crank*sign*cos(phase),s=-crank*sign*sin(phase);
      pivot(20+i,0,sign*.131,axle+sign*crank,chainZ,0,0,0,0,y-sign*crank,s);
      pitch=.119*sin(phase)*sign-.038;
      ankle=axle+y+.105-.069*pitch;z=chainZ+s+.072;
    }else if(walk){
      const swingTime=clamp((u-stance)/(1-stance),0,1),f=sin(PI*swingTime);
      if(u<=stance){
        z=(u/stance*2-1)*reach;
        pitch=.123*Math.max(0,1-u*18)-.254*Math.max(0,(u/stance-.82)/.18);
        ankle+=pitch>0?.081*pitch:-.179*pitch;
      }else{
        // Roll through the toe, lift the heel and ease back to contact.
        z=reach*cos(PI*swingTime)+(run?.164:.041)*sin(2*PI*swingTime);
        pitch=-.252*(1-swingTime)+.119*swingTime-(run?.741:.36)*f;
        ankle+=(1-swingTime)*.046+.01*swingTime+(run?.32:.087)*f*(1+.31*cos(PI*swingTime));
      }
    }else z=.065*sign;
    // Two-link leg IK, solved in the sagittal plane for both gait and crank.
    const knee=.515,ay=.098,thigh=.411,shin=knee-ay;
    const h=p.set(x,.926,0).applyMatrix4(bones[1]),vy=h.y-ankle,vz=h.z-z;
    const dist=clamp(hypot(vy,vz),.04,thigh+shin-.0001),aim=atan2(vz,vy);
    const hipAngle=aim+acos(clamp((dist*dist+thigh*thigh-shin*shin)/(2*thigh*dist),-1,1));
    const bend=-acos(clamp((dist*dist-thigh*thigh-shin*shin)/(2*thigh*shin),-1,1));
    const lateral=cycle?sign*.033:0;
    pivot(b,0,x,.926,0,hipAngle,0,lateral,h.x-x,h.y-.926,h.z);
    pivot(b+1,b,x,knee,0,bend);
    pivot(b+2,b+1,x,ay,0,pitch-hipAngle-bend,.045*sign,-lateral);
    // Elbow hinges bend forward. Hands reach a fixed grip when cycling.
    const upper=b+3,elbow=b+4,hand=b+5;
    let shoulder=.385*power*sign*swing-.106,fore=.273+.13*power,wrist=-.073,spread=sign*.11;
    if(cycle){
      const a=p.set(sx,1.373,0).applyMatrix4(bones[2]);
      const dy=a.y-gripY,dz=a.z-gripZ,r=hypot(dy,dz);
      const upperLen=.294,lowerLen=.298;
      fore=acos(clamp((r*r-upperLen*upperLen-lowerLen*lowerLen)/(2*upperLen*lowerLen),-1,.9999));
      shoulder=atan2(dz,dy)-fore*.5-lean;spread=sign*.054;wrist=-.12;
    }else if(run){
      shoulder=.72*sign*swing-.447;fore=1.353+.194*swing*sign;spread=.099*sign;
    }else if(i&&books){shoulder=-.212;fore=1.348;wrist=.204;spread=.089}
    else if(person.speaking&&i){shoulder=.182;fore=1.158+.17*breath;spread=.258}
    else if(!walk){shoulder=.018*breath-.081;fore=.194+.05*breath;spread=sign*.138}
    if(person.activityPose==='kite'){
      shoulder=i?1.79+.1*breath:.89;fore=i?.47:1.075;
      spread=sign*.105;wrist=-.14;
    }else if(person.activityPose==='disc'){
      const ext=person.reach;
      shoulder=i?.57+.83*ext:.22+.87*ext;fore=i?1.29-.98*ext:.6-.17*ext;
      spread=sign*(.27-.3*ext);wrist=-.16;
    }else if(person.activityPose==='shoot'){
      const h=person.atChest,lift=person.release||0,push=person.pass||0;
      const dribble=i?(person.bounce||0)*(1-h):0;
      shoulder=.042+.23*dribble+.681*h+(i?1.51:1.35)*lift+.615*push;
      fore=.39+.61*dribble+.761*h-.94*lift-.89*push;
      wrist=-.14-.44*lift;spread=sign*(.17-.33*h+.188*lift);
    }else if(person.activityPose==='basket'&&i){
      shoulder=.044+.199*person.bounce;fore=.52+.535*person.bounce;
      wrist=-.13-.28*person.bounce;spread=.225;
    }
    if(surprise){
      shoulder+=(.58-shoulder)*surprise;fore+=(1.54-fore)*surprise;
      spread+=sign*.52*surprise;
    }
    pivot(upper,2,sx,1.373,0,shoulder,0,spread);
    pivot(elbow,upper,sx,1.079,0,fore,-sign*(cycle?.064:run?.169:.087),0);
    pivot(hand,elbow,sx,.828,0,wrist,.08*sign);
  }
  for(let j=0;j<bones.length;j++)bones[j].toArray(out,offset+j*16);
}
export const runPace=(run,v)=>run?clamp(v/2.27,1.229,1.81):clamp(v/1.404,.791,1.38);
