import * as T from 'three';
import {limb} from '../rider.js';
import {pieces,blob} from '../party/art.js';
import {sample,forward,limit} from './flight.js';

const {max,min,hypot,sin,cos,abs,PI}=Math;
const {damp,lerp}=T.MathUtils;
const ease=(from,to,t)=>{
 const n=limit((t-from)/(to-from),0,1);
 return n*n*(3-2*n);
};
export const hues=[0x77f7ef,0xffac64];
const racketLength=.543;
function racket(parent,i){
 const group=new T.Group(),m=pieces();
 const c=hues[i],frame=0x192939;
 m.round(0,.049,0,.022,.022,.20,frame,10);
 m.round(0,-.046,0,.028,.028,.022,c,10);
 for(let n=0;n<9;n++)m.round(0,n*.0175-.032,0,.0225,.0225,.004,0x54616e,9);
 m.round(0,.32,0,.0075,.011,.411,0x132638,9);
 m.round(0,.172,0,.011,.022,.072,c,8);
 for(const [x,y,r,col] of [[.124,.158,.012,frame],[.116,.146,.0065,c]]){
   m.add(new T.TorusGeometry(1,r/x,6,34).scale(x,y,x).translate(0,racketLength,0),col);
 }
 const face=m.solid(group,'球拍');face.castShadow=false;
 const pts=[];
 for(let a=-8;a<=8;a++){
   const u=a/9,len=Math.sqrt(1-u*u);
   pts.push(.114*u,racketLength-.144*len,0,.114*u,racketLength+.144*len,0);
   pts.push(-.114*len,racketLength+.144*u,0,.114*len,racketLength+.144*u,0);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 group.add(new T.LineSegments(g,new T.LineBasicMaterial({transparent:true,opacity:.54,color:0xf5f8e9})));
 parent.add(group);return group;
}
function prepare(g,p){
 const strike=p.swing;
 if(strike&&g.t-strike.at<23&&!p.plan)return {q:g.t-strike.at,hit:strike};
 if(!p.plan)return null;
 const ball=g.ball,serve=!ball;
 const q=serve?g.age-p.plan.at:ball.age-p.plan.at;
 if(q< -26)return null;
 const goal=serve?g.shuttle:sample(ball,Math.max(p.plan.at,ball.age));
 return {q:Math.min(0,q),hit:{x:goal.x,y:goal.y,z:goal.z,kind:p.plan.kind,serve}};
}
function actorRig(model){
 const root=model.root,bone=(part,d=0)=>root.getObjectByName('J_Bip_'+(d===0?'C_':d<0?'L_':'R_')+part);
 const [hips,spine,chest,neck,head]=['Hips','Spine','Chest','Neck','Head'].map(id=>bone(id));
 if(!hips)throw Error('缺少学生角色骨架');
 const limbs=[-1,1].map(d=>{
   const hand=bone('Hand',d);
   return {d,hand,shoulder:bone('Shoulder',d),
     arm:limb(hips,bone('UpperArm',d),bone('LowerArm',d),hand),
     leg:limb(hips,bone('UpperLeg',d),bone('LowerLeg',d),bone('Foot',d)),
     digits:['Little','Ring','Middle','Index'].map(part=>[1,2,3].map(n=>bone(part+n,d)))};
 });
 return {hips,spine,chest,neck,head,limbs};
}
export function player(scene,model,i){
 const {root}=model,rig=actorRig(model);
 const parent=root.parent,slot=parent.children.indexOf(root);
 const before={p:root.position.clone(),q:root.quaternion.clone(),s:root.scale.clone(),visible:root.visible};
 const mount=new T.Group();scene.add(mount);mount.add(root);
 root.visible=true;root.position.set(0,0,0);root.rotation.set(0,0,0);
 const d=forward(i),bat=racket(mount,i),axis=new T.Vector3(),normal=new T.Vector3();
 const spot=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),blob());
 const rim=new T.Mesh(new T.RingGeometry(.42,.447,48).rotateX(-PI/2),new T.MeshBasicMaterial({
   color:hues[i],transparent:true,depthWrite:false,opacity:.8}));
 const poi=new T.Vector3(),pole=new T.Vector3(),fist=new T.Vector3(),reach=new T.Vector3();
 const rotation=new T.Quaternion(),euler=new T.Euler(),basis=new T.Matrix4(),lateral=new T.Vector3();
 const tip=new T.Vector3();
 scene.add(spot,rim);
 let yaw=-d*PI*.5,last=-1;
 function draw(g,dt){
   const p=g.seats[i],s=g.shuttle;
   const {hips,spine,chest,neck,head,limbs}=rig;
   const swing=prepare(g,p),clock=swing?.q??-48,hit=swing?.hit;
   const over=hit&&!hit.serve&&hit.y>=1.73,smash=over&&hit.kind===2;
   const follow=ease(1,11,clock),snap=ease(-8,0,clock);
   const upper=ease(-25,-8,clock)*(1-ease(7,23,clock));
   const plant=ease(-22,-10,clock)*(1-ease(-10,-4,clock));
   const land=ease(4,11,clock)*(1-ease(11,21,clock));
   const form=upper*(1-ease(-8,0,clock)),strike=upper*snap*(1-follow),release=upper*follow;
   const hang=smash?max(0,1-((clock+.3)/11.4)**2):over?limit((hit.y-2.018)*2.11,.12,.91)*max(0,1-(clock/9)**2):0;
   const lift=.34*hang;
   const close=hit?limit(1.04-hit.y,0,.82)*upper:0;
   const wide=hit?limit(hypot(hit.x-p.x,hit.z-p.z)-.58,0,.68)*upper:0;
   const stretch=hit ? .212*ease(.41,.69,wide)*ease(1.06,1.55,hit.y) : 0;
   const chase=p.pulse>0,serve=g.stage==='serve'&&p.i===g.serve;
   const readiness=g.stage==='play'||serve||g.stage==='toss';
   const twist=hit?limit(Math.atan2((hit.z-p.z)*d,(hit.x-p.x)*d)-.22,-1.69,1.61):0;
   const goal=-d*PI*.5-twist*upper-.121*form+.22*release;
   yaw=last<0||g.t<last?goal:damp(yaw,goal,25+24*strike,dt);
   last=g.t;mount.position.set(p.x,lift,p.z);mount.rotation.y=yaw;
   const speed=hypot(p.vx,p.vz),run=limit(speed/3.2,0,1);
   model.animate(dt,speed,false,false,0,0,false,false,false,0,true);
   const beat=p.stride*4.28,step=sin(beat);
   const tx=p.vx*cos(yaw)-p.vz*sin(yaw),tz=p.vx*sin(yaw)+p.vz*cos(yaw);
   const lean=(readiness?-.225:-.10)-run*.146-.27*plant-.21*land+.276*hang-.48*close-.55*wide-.185*release;
   const turn=.39*form-.26*release-.11*step*run;
   const tilt=-limit(tx*.029,-.155,.155)+.107*form-.205*release;
   const sink=(readiness?.093:.026)+run*.025+plant*.112+land*.138+.39*close+.19*wide;
   hips.position.set(.022*step*run,.995-sink+.051*hang+stretch*.55,-wide*.38-stretch);
   hips.rotation.set(0,turn*.45,-tilt*.16);
   spine.rotation.set(lean*.67,turn*.43,tilt*.56);chest.rotation.set(lean*.33,turn*.26,tilt*.44);
   const watch=limit((s.y-1.44)*.156,-.175,.52);
   neck.rotation.set(-lean*.33+watch*.42,-turn*.34,-tilt*.3);
   head.rotation.set(-lean*.38+watch*.58,-turn*.55-limit((s.z-p.z)*d*.079,-.32,.32),-tilt*.6);
   for(const side of limbs){
     const h=side.d,phase=step*h,drive=run*(1-hang);
     const spread=(readiness?.206:.163)+drive*abs(tx)*.019;
     const toe=.103+drive*max(0,cos(beat)*h)*.153+hang*(h===1?.174:.315);
     const x=spread*h+limit(tx*.087,-.31,.31)*phase*drive;
     const z=limit(tz*.096,-.39,.39)*phase*drive-h*(.104+.24*upper+.14*wide)+hang*(h>.1?.093:.23)-(h===1?1.66:.98)*stretch;
     rotation.setFromEuler(euler.set(-.24*drive*phase-.33*hang,-h*.149,0));
     side.leg(poi.set(x,toe,z),pole.set(h*.29,-.14,-1),rotation);
     const free=h===-1;
     let ax=h*(.36+.06*run),ay=1.225+.075*run*phase,az=-.36+.09*phase*run;
     if(free){
       ax-=upper*.18;ay+=form*(over?.614:.137)-.18*release;
       az-=form*.048;
       if(serve){ax=-.053;ay=1.04;az=-.46}
     }else{
       if(hit){
         const dx=hit.x-p.x,dz=hit.z-p.z;
         reach.set(dx*cos(yaw)-dz*sin(yaw),hit.y-lift,dx*sin(yaw)+dz*cos(yaw));
       }
       // Blend wind-up, actual contact and follow-through in the player's
       // frame. The face is then anchored to the animated hand, not the ball.
       if(hit){
         axis.copy(reach).sub(poi.set(.18,1.38-sink+stretch*.55,-.19-wide*.33-stretch)).normalize();
         poi.copy(reach).addScaledVector(axis,-racketLength);
         ax=ax*(1-upper)+.525*form+poi.x*strike+(over?-.17:.23)*release;
         ay=ay*(1-upper)+(over?1.69:.855)*form+poi.y*strike+(over?1.05:1.57)*release;
         az=az*(1-upper)+(over?.08:.064)*form+poi.z*strike-.42*release;
       }else if(serve){ax=.37;ay=.94;az=-.31}
     }
     side.shoulder.rotation.z=h*(-.025+.502*max(0,ay-1.427));
     rotation.setFromEuler(euler.set(.11+h*.27*hang,h*1.35,h*.072));
     side.arm(poi.set(ax,ay,az),pole.set(.89*h,-.78,.58),rotation);
     for(const [a,b,c] of side.digits){
       a.rotation.z=-h*(free?.26:.59);b.rotation.z=-h*(free?.31:.87);c.rotation.z=-h*(free?.21:.61);
     }
   }
   model.settle();model.finishHair();
   limbs[1].hand.getWorldPosition(fist);mount.worldToLocal(fist);
   bat.position.copy(fist);
   axis.set(.12,.77,-.6);
   if(serve)axis.set(-.25,-.44,-.86);
   if(hit){
     axis.multiplyScalar(1-upper);
     axis.addScaledVector(poi.set(.21,over?.77:-.76,.75),form);
     axis.addScaledVector(poi.copy(reach).sub(fist).normalize(),strike);
     axis.addScaledVector(poi.set(over?-.63:-.43,over?-.19:.753,-.59),release);
   }
   axis.normalize();
   normal.set(.24+.46*form,.14+close,-1);
   lateral.crossVectors(axis,normal).normalize();normal.crossVectors(lateral,axis);
   bat.quaternion.setFromRotationMatrix(basis.makeBasis(lateral,axis,normal));
   tip.set(0,racketLength,0);bat.localToWorld(tip);
   spot.position.set(p.x+.049,.008,p.z+.045);spot.scale.set(1.35+lift,1.12+lift,1);spot.material.opacity=.81-lift;
   rim.position.set(p.x,.015,p.z);rim.material.opacity=chase?1:g.receiver===i?.86:.53;
 }
 function dispose(){
   root.removeFromParent();parent.add(root);
   const children=parent.children;children.splice(children.indexOf(root),1);children.splice(slot,0,root);
   root.position.copy(before.p);root.quaternion.copy(before.q);root.scale.copy(before.s);root.visible=before.visible;
   model.animate(0,0,false,false);
 }
 return {mount,draw,dispose,tip};
}
