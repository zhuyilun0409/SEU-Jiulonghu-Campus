import * as T from 'three';
import {limb} from '../rider.js';
import {blob} from '../party/art.js';
import {studyPartner} from '../songfeng.js';
import {captain,photographer} from '../handset/committee.js';
import {enamel} from '../dressing/forms.js';
import {wrists} from '../dressing/fit.js';
import {paint} from '../student-material.js';
import {throat} from '../student-neck.js';
import {garment} from '../dressing/tailoring.js';
import {clamp} from './field.js';
const {PI,sin,cos,abs,max,min,hypot}=Math;
const {lerp}=T.MathUtils;
const jersey=[0x1385dd,0x168bdd,0x653bba,0xff483a,0xee4022,0xffad13];
export const hues=[0x7ce2ff,0xffb391];
const shirts=new Map(),bench=new T.Group(),players=[];
function sub(i){
 if(players[i])return players[i];
 const model=studyPartner(bench,{standing:true,glasses:false,shirt:jersey[i],hair:[0,0x844536,0x402938,0,0x684a3b,0x3d2730][i],style:i===1?photographer:i===2||i===5?captain:null});
 model.gender=i===1?'female':'male';
 // The older spectator model has a padded neck and vest under its
 // sweatshirt. Keep only the hands and the same neck as the playable look.
 let skin;
 model.root.traverse(o=>{if(o.isSkinnedMesh&&o.material.name==='skin')skin=o});
 if(skin){
   skin.geometry=wrists(skin.geometry);
   if(i!==1){skin.material=paint(skin.material);throat(skin,false,skin.material)}
 }
 return players[i]=model;
}
// The wardrobe includes loose trousers designed for a much longer coat.
// Taper their hidden waistband on a cached copy for the shorter sports top.
const kitBottoms=new WeakMap();
function fittedBottoms(source){
 if(kitBottoms.has(source))return kitBottoms.get(source);
 const g=source.clone(),pos=g.attributes.position;
 for(let j=0;j<pos.count;j++){
   const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j);
   const band=T.MathUtils.smoothstep(y,.844,.977);
   if(band)pos.setXYZ(j,x*(1-.29*band),y-.021*band,z*(1-.35*band));
 }
 kitBottoms.set(source,g);return g;
}
// Use the active student's own head & skeleton. The match shirt is a removable
// skinned layer, never a new outfit in the profile. Restore even custom looks.
function strip(model,i){
 const {root}=model,off=[],shadow=[],restore=[];
 let base;
 root.traverse(o=>{
   if(!o.isMesh)return;
   if(o.castShadow&&(o.material?.isMeshBasicMaterial||o.material?.name==='hair'||o.material?.name==='skin')){
     o.castShadow=false;shadow.push(o);
   }
   if(o.isSkinnedMesh&&o.material?.name==='sweater'){
     base??=o;
     if(o.visible){o.visible=false;off.push(o)}
   }
   if(o.name.startsWith('造型 · ')&&o.visible){o.visible=false;off.push(o)}
   if(o.material?.name==='trousers'&&o.visible){
     restore.push([o,o.material,o.geometry]);o.geometry=fittedBottoms(o.geometry);o.material=new T.MeshLambertMaterial({color:i>=3?0x362537:0x122c48});
   }
 });
 const female=model.gender==='female';
 if(!base)throw Error('找不到球衣骨架');
 const number=[7,11,1][i%3],key=number+(female?20:0);
 if(!shirts.has(key))shirts.set(key,garment(base.skeleton,female,'sport',number));
 const mat=enamel({value:new T.Color(jersey[i])});
 const top=new T.SkinnedMesh(shirts.get(key),mat);
 top.bind(base.skeleton,base.bindMatrix);top.frustumCulled=false;top.castShadow=true;base.parent.add(top);
 return {top,dispose(){
   top.removeFromParent();mat.dispose();
   for(const o of shadow)o.castShadow=true;
   for(const o of off)o.visible=true;
   for(const [o,m,g] of restore){o.material.dispose();o.material=m;o.geometry=g}
 }};
}
const temp=new T.Vector3(),target=new T.Vector3(),pole=new T.Vector3(),neutral=new T.Quaternion(),euler=new T.Euler();
function athlete(scene,index,student){
 const model=student||sub(index),{root}=model,kit=strip(model,index);
 const bone=(name,d=0)=>root.getObjectByName('J_Bip_'+(d===0?'C_':d<0?'L_':'R_')+name);
 const [hips,spine,chest,neck,head]=['Hips','Spine','Chest','Neck','Head'].map(n=>bone(n));
 const sides=[-1,1].map(d=>({
   d,hand:bone('Hand',d),foot:bone('Foot',d),shoulder:bone('Shoulder',d),thigh:bone('UpperLeg',d),
   arm:limb(hips,bone('UpperArm',d),bone('LowerArm',d),bone('Hand',d)),
   leg:limb(hips,bone('UpperLeg',d),bone('LowerLeg',d),bone('Foot',d))
 }));
 const parent=root.parent,slot=parent.children.indexOf(root);
 const before={p:root.position.clone(),q:root.quaternion.clone(),s:root.scale.clone(),visible:root.visible};
 const mount=new T.Group(),turn=new T.Group();scene.add(mount);mount.add(turn);turn.add(root);
 root.visible=true;root.position.set(0,0,0);root.rotation.set(0,0,0);
 const shadow=new T.Mesh(new T.PlaneGeometry(1.42,1.28).rotateX(-PI/2),blob());scene.add(shadow);
 const hoop=new T.Mesh(new T.RingGeometry(.459,.514,40).rotateX(-PI/2),new T.MeshBasicMaterial({color:hues[index>2?1:0],transparent:true,opacity:.9,depthWrite:false}));
 scene.add(hoop);let yaw=0,previous=-1;
 function draw(g,dt,pad=-1,replay=false){
   const p=g.line[index];
   shadow.visible=mount.visible=p.active;hoop.visible=p.active&&pad>=0&&!replay;
   if(!p.active)return;
   const {ball:b}=g,owns=b.owner===index,k=p.k,live=g.stage==='play';
   const speed=live?hypot(p.vx,p.vz):0;
   const theta=Math.atan2(-p.dx,-p.dz),diff=theta-yaw;
   const kick=p.boot/18;
   if(previous<0||g.t<previous||g.t-previous>6||kick>.89||p.slide)yaw=theta;
   else yaw+=Math.atan2(sin(diff),cos(diff))*(1-Math.exp(-dt*(p.charge?28:17)));
   previous=g.t;
   const a=p.stride*2.94,step=sin(a),run=clamp(speed/5.9,0,1.14);
   const moving=live?run:0;
   const load=clamp(p.charge/17,0,1);
   const follow=sin(kick*PI),swing=kick?min(1,kick*3):0;
   const slide=p.slide?sin(PI*(p.slide+.15)/16):0;
   const sidestep=sin(PI*p.cut/15)*p.slant;
   const win=g.lastGoal&&g.stage==='goal'&&g.lastGoal.team===p.team?sin(PI*g.pause/135):0;
   const punch=index===g.lastGoal?.n?win:win*.56;
   const dive=k?max(p.dive?sin((17-p.dive)/21*PI):0,p.save>14?(p.save-14)/13:0):0;
   const reach=dive*p.diveZ*(p.team?-1:1);
   const crouch=k&&!owns?.166:.033;
   const sink=crouch+.048*moving+.085*load+.46*slide+.22*abs(sidestep)+.17*(p.stun/21);
   const rise=punch*max(0,cos(g.pause*.117))*.22;
   mount.position.set(p.x,rise,p.z);mount.rotation.y=yaw;
   // Rotate the keeper around the hip rather than the soles. The arms reach
   // towards the estimated point of interception, followed by a recovery.
   turn.rotation.z=-reach*1.43;
   turn.position.set(-.62*reach,dive*clamp(.24+.38*p.gloveY,.37,.96),0);
   if(student)model.animate(dt,speed,false,false,0,0,false,false,false,0,true);
   const yawSwing=-.22*step*moving+.49*load-.35*follow+.52*sidestep;
   const lean=-.069-.229*moving+.10*swing-.17*load+.55*slide-(k?.205:0)+.107*punch;
   const tilt=-.27*sidestep+.088*load-.11*swing;
   hips.position.set(.023*step*moving,.992-sink+.047*abs(step)*moving,slide*.19);
   hips.rotation.set(0,yawSwing*.36,-tilt*.18);
   spine.rotation.set(lean*.53,yawSwing*.44,tilt*.69);chest.rotation.set(lean*.47,yawSwing*.2,tilt*.32);
   const lookAtBall=Math.atan2((b.x-p.x)*cos(yaw)-(b.z-p.z)*sin(yaw),max(.2,-(b.x-p.x)*sin(yaw)-(b.z-p.z)*cos(yaw)));
   neck.rotation.set(-lean*.33,-yawSwing*.37,-tilt*.4);
   head.rotation.set(-lean*.49+(owns?-.115:clamp((b.y-1.09)*.15,-.21,.31)),-yawSwing*.45-clamp(lookAtBall,-.58,.58),-tilt*.42);
   for(const limb of sides){
     const h=limb.d,steps=step*h,drive=moving*steps;
     const footRun=max(0,cos(a)*h)*moving;
     let ax=(k?.26:.138)*h+.019*drive,ay=.103+.236*footRun,az=.428*drive;
     if(k){ax+=h*.049+drive*.18;az*=.42}
     if(owns&&!k){az-=h*.081;az-=max(0,-steps)*.048;ay-=footRun*.041}
     if(h>0){
       az=lerp(az,.58,load);ay=lerp(ay,.34,load);
       az=lerp(az,-.47-.275*follow,swing);ay=lerp(ay,.165+.48*follow,swing);
       ax=lerp(ax,.122,swing);
     }else if(load||swing){
       az=lerp(az,-.068,max(load,swing));ay=lerp(ay,.108,max(load,swing));
     }
     az=lerp(az,h>0?-.724:-.28,slide);ay=lerp(ay,.116,slide);
     neutral.setFromEuler(euler.set(.32*drive-.53*footRun-.41*slide-.28*follow,-h*.112,0));
     limb.leg(target.set(ax,ay,az),pole.set(.28*h,-.12,-1),neutral);
     temp.set(0,-1,0).applyQuaternion(limb.thigh.quaternion);
     kit.top.morphTargetInfluences[h<0?0:1]=clamp((Math.atan2(-temp.z,-temp.y)-.135)/1.4,0,1.19);
     let x=h*(.254+.088*moving+.29*slide+.17*load+.24*follow),y=.866+.31*moving+.084*drive-sink,z=-.154-.396*drive;
     if(k){
       x=h*(owns?.13:.54);y=.98-.11*owns;z=owns?-.319:-.265;
       x=lerp(x,reach*h>0?h*.4:h*.29,dive);y=lerp(y,h*reach>0?1.97:1.72,dive);
     }
     if(p.call)y+=h===-1?.768:0;
     x=lerp(x,.6*h,punch);y=lerp(y,1.97,punch);
     limb.shoulder.rotation.z=h*(-.028+.49*max(0,y-1.42));
     const lift=clamp((y-1.18)*1.44,0,1);
     neutral.setFromEuler(euler.set(.33+.43*drive,h*(.62+.31*drive),h*lerp(-1.16+.52*moving,1.12,lift)));
     limb.arm(target.set(x,y,z),pole.set(.86*h,-.86,.58),neutral);
   }
   if(student)model.finishHair?.();
   shadow.position.set(p.x+.07,.008,p.z+.06);shadow.material.opacity=.78-rise;
   if(hoop.visible){hoop.position.set(p.x,.016,p.z);hoop.material.color.set(g.team&&pad===1?0xffe66a:hues[p.team])}
 }
 function dispose(){
   kit.dispose();root.removeFromParent();parent.add(root);
   parent.children.splice(parent.children.indexOf(root),1);parent.children.splice(slot,0,root);
   root.position.copy(before.p);root.quaternion.copy(before.q);root.scale.copy(before.s);root.visible=before.visible;
   if(student)model.animate(0,0,false,false);
 }
 return {draw,dispose,mount,root,head,sides};
}
export function roster(scene,ctx,other,side,g){
 const a=side===0?ctx.actor:other,b=side===0?other:ctx.actor;
 return g.line.map((p,i)=>athlete(scene,i,i===0?a:i===(g.team?1:3)?b:null));
}
