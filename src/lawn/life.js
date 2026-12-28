import * as T from 'three';
import {guestStudent} from '../people/crowd.js';
import {discPin} from '../library-plan.js';
import {flyingDisc,pitch} from './props.js';

const {sin,cos,PI}=Math;
const yaw=discPin[3],x0=discPin[1],z0=discPin[2],groundY=.078;
const world=(point,x,y,z)=>point.set(x0+x*cos(yaw)+z*sin(yaw),groundY+y,z0+z*cos(yaw)-x*sin(yaw));

function windKite(parent,colors,x,y,z,k){
  // A folded four-panel sail and a tapered ribbon, both visible against
  // the sky. Only the small tail and line position buffers change.
  const fabric=new T.BufferGeometry(),pos=[],rgb=[];
  const corners=[[0,1.4,0],[1.24,.27,-.12],[0,-1.68,0],[-1.24,.27,-.12]];
  for(let i=0;i<4;i++){
    pos.push(...corners[i],...corners[(i+1)%4],0,.14,.29);
    const c=new T.Color(colors[i]);for(let j=0;j<3;j++)rgb.push(c.r,c.g,c.b);
  }
  fabric.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  fabric.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
  const sail=new T.Mesh(fabric,mat);sail.name='草坪 · 远处的纸鸢';parent.add(sail);
  const ribbon=new T.BufferGeometry(),r=new Float32Array(17*6),rc=new Float32Array(r.length),idx=[];
  for(let j=0;j<17;j++){
    new T.Color(colors[j%6===0?0:3]).toArray(rc,j*6);rc.copyWithin(j*6+3,j*6,j*6+3);
    const i=j*2;
    if(j<16)idx.push(i,i+2,i+1,i+1,i+2,i+3);
  }
  ribbon.setAttribute('position',new T.BufferAttribute(r,3).setUsage(T.DynamicDrawUsage));
  ribbon.setAttribute('color',new T.BufferAttribute(rc,3));ribbon.setIndex(idx);
  const stream=new T.Mesh(ribbon,mat);stream.frustumCulled=false;sail.add(stream);
  const cordGeometry=new T.BufferGeometry(),v=new Float32Array(27);
  cordGeometry.setAttribute('position',new T.BufferAttribute(v,3).setUsage(T.DynamicDrawUsage));
  const line=new T.Line(cordGeometry,new T.LineBasicMaterial({color:0xfef1d7,transparent:true,opacity:.54,depthWrite:false}));
  line.frustumCulled=false;parent.add(line);
  return (t,visible)=>{
    sail.visible=line.visible=visible;
    if(!visible)return;
    const phase=t*.83+k;
    const ax=x+1.42*sin(.64*phase)+.6*sin(phase),ay=y+1.06*cos(.67*phase),az=z+1.2*cos(.95*phase);
    sail.position.set(ax,ay,az);sail.rotation.set(.27+.071*sin(phase),.15+.17*sin(phase*.63),-.29+.19*cos(phase));
    for(let j=0;j<17;j++){
      const d=j/16,n=j*6,dx=d*(1.3+.73*cos(phase*2-6.5*d));
      r[n]=dx-.13+.068*d;r[n+3]=dx+.13-.068*d;
      r[n+1]=r[n+4]=-1.58-d*4.87;
      r[n+2]=r[n+5]=d*(.48*sin(phase*2.7-d*5)+.53);
    }
    for(let n=0;n<9;n++){
      const d=n/8;
      v[n*3]=T.MathUtils.lerp(-24.52,ax,d);v[n*3+1]=T.MathUtils.lerp(1.64,ay,d)-1.7*sin(d*PI);
      v[n*3+2]=T.MathUtils.lerp(-4.6,az,d);
    }
    ribbon.attributes.position.needsUpdate=cordGeometry.attributes.position.needsUpdate=true;
  };
}

export function lawnLife(scene){
  let root,flags,kite,disc,flier,pair,wasNear=false,paused=false,flyKite=false;
  function create(){
    root=new T.Group();root.position.set(x0,groundY,z0);root.rotation.y=yaw;
    root.name='中央大草坪 · 户外活动';scene.add(root);
    flags=pitch(root);
    disc=flyingDisc(root,0,true);
    flier=guestStudent(151,1,1,'kite');flier.activityPose='kite';
    world(flier.root.position,-24.72,0,-4.16);flier.root.rotation.y=yaw-.3;
    kite=windKite(root,[0xffd164,0xd45336,0xf59943,0x1d8c9a],-17.04,10.2,-28,2.08);
    pair=[guestStudent(152,4,8,'disc'),guestStudent(153,5,7,'disc')];
    pair.forEach((a,i)=>{a.activityPose='disc';a.root.rotation.y=yaw+PI*i});
  }
  function activity(foot,t,hour,dt,add){
    const a=foot.x-x0,b=foot.z-z0;
    if(paused||a*a+b*b>136*136||foot.y>56){
      if(wasNear){root.visible=false;wasNear=false}
      return;
    }
    if(!root)create();root.visible=wasNear=true;
    const social=hour>=6&&hour<21.6;
    flags(t,1,hour);kite(t,social&&!flyKite);
    disc.visible=social;
    if(!social)return;
    if(!flyKite){flier.gaze=.19*sin(t*.57);add(flier,2,t)}
    const phase=t%4.8,which=phase>=2.4?1:0;
    const u=T.MathUtils.clamp((phase-which*2.4-.55)/1.85,0,1);
    const x1=.61*sin(t*1.36),x2=.82*cos(.8*t);
    const f=which?1-u:u;
    for(const [i,person] of pair.entries()){
      person.reach=i===which?.5+.44*sin(u*PI):.47+.51*u;
      world(person.root.position,i?x2:x1,0,i?-13.4:-1.78);
      person.lean=.054*sin(2.47*t+i);add(person,i,t);
    }
    disc.position.set(T.MathUtils.lerp(x1+.22,x2-.23,f)+.42*sin(f*PI),1.15+sin(u*PI)*.98,T.MathUtils.lerp(-2.24,-12.92,f));
    disc.rotation.set(.12*sin(t*3),t*12,.13*cos(t*4));disc.scale.setScalar(1.15);
  }
  activity.field=(t,w,hour)=>{
    if(!root)create();
    root.visible=wasNear=true;disc.visible=false;paused=true;flags(t,w,hour);kite(t,false);
  };
  activity.kite=on=>{flyKite=on};
  activity.resume=()=>{paused=false};
  return activity;
}
