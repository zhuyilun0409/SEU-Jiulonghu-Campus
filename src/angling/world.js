import * as T from 'three';
import {waterLevel} from '../lake.js';
import {disposeTree} from '../lawn/props.js';
import {banks,moments} from './guide.js';
import {arc} from './model.js';
import {anglerPose} from './pose.js';
import {tackle} from './tackle.js';
import {specimen} from './specimen.js';
import {rippleField} from './ripples.js';
import {keyLight,lightAngler} from './fill.js';

const {sin,cos,PI,min,max,tan}=Math,{lerp,damp,smoothstep,clamp}=T.MathUtils;
export function lakeWorld(ctx,g,partner=null,seat=0){
 const {scene,camera,actor,update,sky,render,daylight,state}=ctx;
 const root=new T.Group(),bank=banks[g.bank],hour=moments[g.slot].hour;
 const [,x0,z0,yaw]=ctx.point||bank.pin,c=cos(yaw),s=sin(yaw),side=seat?-1:1;
 const base=ctx.foot.y,level=waterLevel-base;
 const original={p:actor.root.position.clone(),q:actor.root.quaternion.clone(),v:actor.root.visible,f:camera.fov,near:camera.near};
 const others=scene.getObjectByName('同学 · 日常'),showPeople=others?.visible;
 if(others)others.visible=false;
 root.name='湖畔垂钓 · '+bank.name;root.rotation.y=yaw;
 root.position.set(x0,base,z0);scene.add(root);root.updateMatrixWorld(true);
 const local=(v,x,y,z)=>v.set(x0+x*c+z*s,base+y,z0+z*c-x*s);
 const play=anglerPose(actor),move=tackle(root);
 const buddy=partner&&new T.Group();
 let partnerPose,partnerRod,partnerFish,otherPattern=-1;
 const otherPoint=new T.Vector3();
 if(buddy){
   root.add(buddy);buddy.position.set(side*1.83,0,.09);
   partner.root.rotation.set(0,yaw,0);local(partner.root.position,side*1.83,0,.09);
   partnerPose=anglerPose(partner);partnerRod=tackle(buddy);
 }
 const ripples=rippleField(root,level,ctx.waterMotion,state.quality===0);
 const spot=new T.Vector3(),focus=new T.Vector3(),tmp=new T.Vector3(),mouth=new T.Vector3();
 let time=ctx.time(),fish=null,pattern=-1,zoom=0,pan=0,chase=0,previous=-1,dipped=false,prevPhase='';
 const lit=keyLight(root,hour);
 lightAngler(actor.root);if(partner)lightAngler(partner.root);
 actor.root.rotation.set(0,yaw,0);actor.root.position.copy(root.position);actor.root.visible=true;
 function frame(g,dt,other){
   time+=dt;
   const {phase,age,elapsed:t}=g;
   const gear=play(g,dt),show=phase==='catch',land=phase==='land',fight=phase==='fight';
   const wait=phase==='wait'||phase==='bite';
   if(other&&buddy){
     partner.root.visible=buddy.visible=!show&&!wait&&!land;
     if(buddy.visible){
       const p=partnerPose(other,dt);
       otherPoint.set(other.x,level+.02,-other.d);
       partnerRod(other,p,otherPoint,level);
       if(p.hold>.5&&other.fish){
         if(otherPattern!==other.fish.pattern){
           partnerFish?.dispose();otherPattern=other.fish.pattern;
           partnerFish=specimen(other.fish);buddy.add(partnerFish.mesh);lightAngler(partnerFish.mesh);
         }
         partnerFish.mesh.visible=true;partnerFish.mesh.position.copy(p.prize);
         partnerFish.mesh.scale.setScalar(other.fish.length/100);
         partnerFish.mesh.rotation.y=PI;partnerFish.bend(t*5,.23);
       }else if(partnerFish)partnerFish.mesh.visible=false;
     }
   }
   const event=previous!==g.event?g.tip:'';previous=g.event;
   const showFish=fight||land||show;
   if(fish&&(!showFish||g.fish.pattern!==pattern)){fish.dispose();fish=null}
   if(showFish&&!fish){fish=specimen(g.fish);pattern=g.fish.pattern;root.add(fish.mesh);lightAngler(fish.mesh)}
   spot.set(g.x,level+.012,-g.d);
   let splash=event==='splash'?.39:event==='strike'?.58:event==='burst'?.55:event==='land'?1.19:0;
   if(fish){
     const length=g.fish.length/100,mesh=fish.mesh;
     const surf=g.kick>0?sin(PI*g.kick):0;
     mesh.scale.setScalar(length);mesh.visible=land||show||surf>.17||age<.53;
     if(fight){
       const up=max(surf,sin(PI*min(1,age/.58))*.47);
       const h=(.35+.57*length)*up*(g.leaper?1.58:g.heavy?.79:1)-.13;
       mesh.position.copy(spot);mesh.position.y+=h;
       mesh.rotation.set(.269*sin(age*18),g.direct>0?PI+.24:-.19,lerp(-.78,.86,1-g.kick),'YXZ');
       if(dipped&&h<.03)splash=.71;
       dipped=h>=.03;fish.bend(t*20,.85);
       if(h>0){
         mouth.set(-length*.48,0,0).applyQuaternion(mesh.quaternion);spot.copy(mesh.position).add(mouth);
       }
     }else{
       const a=show?1:smoothstep(age,0,.94);
       mesh.position.lerpVectors(spot,gear.prize,a);
       mesh.position.y+=sin(PI*a)*1.25;
       mesh.rotation.set(.16*sin(5*t),PI-1.53*(1-a),-.063-.98*(1-a)+.043*cos(4*t),'YXZ');
       fish.bend(t*(show?5.1:12.5),show?.174:.59);
       spot.copy(mesh.position);
     }
   }else dipped=false;
   move(g,gear,spot,level);ripples.frame(g,dt,spot,splash);
   const ar=camera.aspect,narrow=smoothstep(1.25-ar,0,.83);
   const close=show||land&&age>.57;
   zoom=damp(zoom,wait?1:0,7,dt);
   pan=damp(pan,g.aim,9,dt);
   const ease=fight?smoothstep(age,0,.57):phase==='lost'&&prevPhase==='wait'?0:1;
   chase=damp(chase,fight?g.x:0,6,dt);
   const eye=camera.position;
   let fov=46+19*narrow;
   if(close){
     // A cut on the catch, away from the shoreline. Keep the face and tail
     // above the result card even on a very tall phone.
     const size=g.fish.length/100;
     const pull=show?min(1,age*.65):0;
     fov=34+11*narrow;
     const distance=max(2.32-.104*pull,(size+.27)/(2*max(.42,ar)*tan(fov*PI/360))+.61);
     local(eye,.39,1.4+.081*narrow,-distance);
     local(focus,.19*(1-narrow),1.238-.268*narrow,-.25);
   }else{
     const ax=partner?side*(1.43-.23*narrow):1.65-.84*narrow,az=3.63+.54*narrow+(partner?.22+1.29*narrow:0);
     const center=partner?side*(.28+.24*narrow):.27;
     const x=lerp(sin(pan)*(partner?3.3:4.8)+center,.75*chase+center*.42,fight?.82:0);
     const y=1.98+.52*narrow+.51*(fight?1:0);
     const targetY=.48-.21*narrow-.79*(fight?1:0);
     const z=fight?min(-2.74,-g.d): -7;
     local(eye,ax+chase*.17,y,az);
     local(focus,x,targetY,z);
     if(wait||fight&&ease<1){
       // Level water insert. The bob dips twice before the edge turns gold.
       const mix=wait?1:1-ease;
       const sx=g.x-.29*sin(g.aim),sz=-g.d+.29*cos(g.aim);
       local(tmp,sx+.91,level+1.055+.093*(1-zoom),sz+2.46+.38*(1-zoom));
       eye.lerp(tmp,mix);
       local(tmp,sx+.07,level+.097,sz-.36);
       focus.lerp(tmp,mix);
       fov=lerp(fov,32+10*narrow,mix);
     }
   }
   // Keep the close canopy and shrubs behind the near plane only in the
   // wide view. Fish, held rod and both hands remain inside the frustum.
   const clip=wait||close||fight&&ease<1?.115:1.21+.52*narrow;
   if(Math.abs(camera.fov-fov)>.01||camera.near!==clip){
     camera.fov=fov;camera.near=clip;camera.updateProjectionMatrix();
   }
   camera.lookAt(focus);
   sky(camera,root.position,hour,state.weather,time,state.quality,state.frameLimit,state.season,clip);
   update(root.position,time,hour,[280,510,815][state.quality],state.quality);
   lit(render,scene,camera,state.quality,daylight(hour),state.weather===2&&state.season!==4);
   prevPhase=phase;
 }
 function screen(x,y,z){
   local(tmp,x,y,z).project(camera);
   return [innerWidth*.5*(1+tmp.x),innerHeight*.5*(1-tmp.y)];
 }
 const shoal=({a,r})=>screen(sin(a)*r,level,-cos(a)*r);
 function bearing(x,y){
   const o=camera.position;
   tmp.set(x*2/innerWidth-1,1-y*2/innerHeight,.22).unproject(camera).sub(o);
   const f=(waterLevel-o.y)/min(-.04,tmp.y);
   const dx=o.x+f*tmp.x-x0,dz=o.z+f*tmp.z-z0;
   return clamp(Math.atan2(dx*c-dz*s,-dx*s-dz*c),-arc,arc);
 }
 function dispose(){
   if(partner)partner.root.visible=false;
   ripples.clear();fish?.dispose();partnerFish?.dispose();disposeTree(root);
   actor.root.position.copy(original.p);actor.root.quaternion.copy(original.q);actor.root.visible=original.v;
   if(others)others.visible=showPeople;
   camera.fov=original.f;camera.near=original.near;camera.updateProjectionMatrix();ctx.resize();
 }
 return {frame,dispose,shoal,bearing,point:()=>screen(spot.x,max(level,spot.y),spot.z)};
}
