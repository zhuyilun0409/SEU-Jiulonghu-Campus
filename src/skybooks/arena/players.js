import * as T from 'three';
import {studyPartner} from '../../songfeng.js';
import {captain,photographer} from '../../handset/committee.js';
import {limb} from '../../rider.js';
import {blob} from '../../party/art.js';
import {group,mesh,batch} from '../../range/geometry.js';
import {tint,alive,clamp,inside} from './rules.js';
const {sin,cos,min,max,abs,PI}=Math;
const {lerp}=T.MathUtils;
const bench=new T.Group(),spares=[];
function student(i,team){
 const slot=(team?2:0)+i-2;
 if(spares[slot])return spares[slot];
 const male=i===2;
 const actor=studyPartner(bench,{standing:true,shirt:team?male?0xe2683b:0xfba436:male?0x8549c9:0x409e68,
   glasses:false,hair:male?0x30223f:0x77372c,style:male?captain:photographer});
 return spares[slot]=actor;
}
function paperWings(host){
 const parts=[];
 for(const d of [-1,1]){
   const hinge=group(host,.038*d,1.23,.189),b=batch();
   for(let n=0;n<3;n++){
     const len=.336+n*.058;
     b.box(n===1?0x81dfff:0xfff6ce,(.177+n*.044)*d,.106*n,.246+n*.058,len,.119,.093,.026,[0,-d*.55,d*.38]);
     b.box(0x276bc6,(.262+n*.044)*d,.106*n+.035,.297+n*.058,.055,.128,.096,0,[0,-d*.55,d*.38]);
   }
   b.finish(hinge);parts.push(hinge);
 }
 return parts;
}
const target=new T.Vector3(),pole=new T.Vector3(),turn=new T.Quaternion(),euler=new T.Euler();
function borrow(scene,index,actor,prop,team){
 const sub=!actor;
 actor??=student(index,team);
 const root=actor.root,parent=root.parent,slot=parent.children.indexOf(root);
 const pre={p:root.position.clone(),q:root.quaternion.clone(),s:root.scale.clone(),visible:root.visible};
 const mount=group(scene),frame=group(mount),weapon=prop.attach(frame),wings=paperWings(frame);
 mount.name='书梯 · 选手 '+(index+1);
 frame.add(root);root.position.set(0,0,0);root.rotation.set(0,0,0);root.visible=true;
 const bone=(name,d=0)=>root.getObjectByName('J_Bip_'+(d===0?'C_':d<0?'L_':'R_')+name);
 const [hips,spine,chest,neck,head]=['Hips','Spine','Chest','Neck','Head'].map(v=>bone(v));
 const limbs=[-1,1].map(d=>({
   d,shoulder:bone('Shoulder',d),hand:bone('Hand',d),
   arm:limb(hips,bone('UpperArm',d),bone('LowerArm',d),bone('Hand',d)),
   leg:limb(hips,bone('UpperLeg',d),bone('LowerLeg',d),bone('Foot',d))
 }));
 const shadow=mesh(scene,new T.PlaneGeometry(1.45,1.13).rotateX(-PI/2),blob());
 let last=-1,face=0;
 function draw(g,dt,unit){
   const p=g.seats[index],on=p.on>=0;
   mount.visible=alive(p);shadow.visible=false;
   if(!mount.visible)return;
   const clock=g.t/60,breath=sin(g.t*.08+index),stride=p.step*.00237;
   const speed=on?clamp(abs(p.vx)/137,0,1):0,step=sin(stride);
   const land=p.landing?sin(PI*p.landing/10):0,retreat=clamp(p.flash*.1,0,1);
   const fling=p.canPose?sin((18-p.canPose)/18*PI):0;
   const fire=max(0,1-(g.t-p.lastFire)/(p.item===1?5:12));
   const recoil=fire*fire*(p.item===1?.49:p.item===0?.74:1);
   const dash=p.dash?sin(PI*(p.dash+1)/15):0;
   const upper=g.finish&&g.winner===p.team?sin(PI*g.finish/77):0;
   const air=on?0:clamp(p.air*.18,0,1),lift=clamp(p.vy/206,-1,1);
   const sink=.044+.139*land+.065*speed+.16*dash+.046*retreat-.043*air;
   const lean=-.084-.196*speed-.57*dash+.123*recoil+.368*retreat-.131*air;
   const flip=face&&p.face!==face&&g.t>last?1:0;
   last=g.t;face=p.face;
   const yaw=-(PI*.5+.149+.166*flip)*p.face;
   const depth=[.211,-.189,.07,-.336][index];
   mount.position.set(p.x*.001,p.y*.001+.036,depth);
   mount.rotation.set(0,yaw,0);
   const spawn=p.spawn?1-(p.spawn/29)**3:1;
   frame.scale.setScalar((unit<32?1.136:1.066)*spawn);
   frame.rotation.x=.135*retreat-.122*dash;
   frame.position.z=-frame.rotation.x;
   if(sub)actor.animate(clock);
   else actor.animate(min(.066,dt),abs(p.vx)*.056,false,!on,0,0,false,false,false,0,true);
   hips.position.set(.027*speed*step,.985-sink+.058*abs(step)*speed+.011*breath,0);
   hips.rotation.set(0,-.084+.114*step*speed,0);spine.rotation.set(lean*.59,-.105+.15*fling,0);
   chest.rotation.set(lean*.41,-.098+.18*fling,.072*retreat);
   neck.rotation.set(-lean*.41,.186,0);
   head.rotation.set(-lean*.37+.036*breath-.113*retreat,.129-p.face*.05,-.051*recoil);
   const h=1.192-sink*.57+.016*breath+.031*speed*abs(step)-.092*fling+.244*upper;
   const z=-.28+.087*recoil+.07*retreat-.095*speed-.133*dash;
   const pitch=.216*recoil+.114*retreat-.191*fling+.73*upper+
     (p.item===5?.169:p.item===4?0:clamp(p.aim/485,-.12,.12))*(fire>0?1:0);
   weapon.show(p.item);
   const {rack}=weapon;
   rack.position.set(.088,h,z);rack.rotation.set(pitch,0,0);
   for(let i=0;i<2;i++){
     const leg=limbs[i],d=leg.d;
     const strideY=max(0,d*cos(stride))*speed;
     let fy=.103+.24*strideY,fz=d*(.217*(1-speed)+.394*speed*step);
     fy=lerp(fy,d>0?.322+.132*lift:.239-.104*lift,air);
     fz=lerp(fz,d>0?-.301+.145*lift:.36+.082*lift,air);
     fz=lerp(fz,d>.5?.62:-.229,dash);fy=lerp(fy,d>0?.224:.131,dash);
     turn.setFromEuler(euler.set(.291*step*d*speed-.36*strideY-.278*air-.19*dash,-d*.09,0));
     leg.leg(target.set(d*.132,fy,fz),pole.set(.17*d,-.16,-1),turn);
     const forward=d>0?.006:.287;
     let x=d>0?.126:.014,y=h-(d>0?.091:.078)+sin(pitch)*forward,rz=z-cos(pitch)*forward;
     if(d<0&&fling){
       x-=.21*fling;y+=.433*fling;rz-=.15*fling;
     }
     if(d<0&&upper){x-=.338*upper;y+=.512*upper;rz+=.327*upper}
     leg.shoulder.rotation.z=d*(-.034+.39*max(0,y-1.414));
     turn.setFromEuler(euler.set(d>0?.054:1.12,d>0?.61:-1.32,d>0?-.753:.259));
     leg.arm(target.set(x,y,rz),pole.set(d*.77,-1,.152),turn);
     const wing=wings[i];
     wing.visible=!!p.wings;
     if(p.wings)wing.rotation.set(-.156,0,d*(p.gliding?.33*sin(g.t*.114):-.57+.11*breath));
   }
   actor.finishHair?.();
   let at=-Infinity;
   for(const a of g.pages)if(a.y<=p.y&&inside(a,p.x,0))at=max(at,a.y);
   if(p.y-at<4420){
     shadow.visible=true;shadow.position.set(mount.position.x,at*.001+.106,depth);
     const a=1-(p.y-at)*.00016;shadow.material.opacity=.71*a;shadow.scale.setScalar(a);
   }
 }
 function dispose(){
   root.removeFromParent();parent.add(root);
   const children=parent.children;
   children.splice(children.indexOf(root),1);children.splice(slot,0,root);
   root.position.copy(pre.p);root.quaternion.copy(pre.q);root.scale.copy(pre.s);root.visible=pre.visible;
   actor.animate(0,0,false,false);
 }
 return {draw,dispose,root,head,limbs,mount,weapon};
}
export function crew(scene,ctx,g,friend,side,prop){
 const pair=friend||ctx.peer;
 const actors=Array.isArray(friend)?friend.slice():side?[pair,ctx.actor]:[ctx.actor,pair];
 actors[side]=ctx.actor;
 return g.seats.map((p,i)=>borrow(scene,i,actors[i],prop,g.mode===2));
}
