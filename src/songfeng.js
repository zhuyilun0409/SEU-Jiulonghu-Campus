import {stud} from './student-jewel.js';
import {paint,outline,jawline} from './student-material.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import model from '../assets/songfeng.glb.gz';
import {riding} from './rider.js';
import {pivot} from './student-geometry.js';
import {createGait,createJump} from './student-gait.js';
import {loadLook,installLook} from './student-look.js';

const {damp,smoothstep,clamp}=T.MathUtils;
async function load(){
  const stream=new Blob([model]).stream().pipeThrough(new DecompressionStream('gzip'));
  const bytes=await new Response(stream).arrayBuffer();
  const {scene}=await new GLTFLoader().parseAsync(bytes,'');
  scene.traverse(o=>{
    if(!o.isSkinnedMesh)return;
    o.frustumCulled=false;
    o.material=paint(o.material);
    o.castShadow=true;
  });
  loaded=scene;return scene;
}
let template,loaded;
function rig(avatar,guest=false,extraFaces=[]){
  const bones={},faces=[...extraFaces],lines=[],locks=[];
  avatar.traverse(o=>{
    if(o.isBone)bones[o.name]=o;
    if(o.name.startsWith('HairJoint')&&o.children.length)locks.push(o);
    if(!o.isSkinnedMesh)return;
    if(o.morphTargetInfluences)faces.push(o);
    // An inflated second shell on folded cloth breaks into black pixels in
    // full sun. The seam texture and lighting already describe those folds.
    if(['hair','face','shoes'].includes(o.material.name))lines.push(o);
  });
  for(const mesh of lines){
    const stroke=new T.SkinnedMesh(mesh.geometry,mesh.material.name==='face'?jawline:outline);
    stroke.userData.maleOnly=!guest;
    stroke.bind(mesh.skeleton,mesh.bindMatrix);stroke.frustumCulled=false;
    stroke.morphTargetInfluences=mesh.morphTargetInfluences;
    mesh.parent.add(stroke);
  }
  const hips=bones.J_Bip_C_Hips,spine=bones.J_Bip_C_Spine,chest=bones.J_Bip_C_Chest;
  const neck=bones.J_Bip_C_Neck,head=bones.J_Bip_C_Head;
  const jewel=pivot(head,.0645,.0198,-.0274);
  jewel.name='松风 · 耳坠';
  jewel.userData.maleOnly=!guest;
  if(!guest)stud(jewel);
  const sides=[-1,1].map(d=>{
    const side=d===-1?'L':'R',b=name=>bones['J_Bip_'+side+'_'+name];
    return {d,arm:b('UpperArm'),elbow:b('LowerArm'),hand:b('Hand'),shoulder:b('Shoulder'),
      leg:b('UpperLeg'),knee:b('LowerLeg'),foot:b('Foot'),eye:bones['J_Adj_'+side+'_FaceEye'],
      cord:bones['J_Sec_'+side+'_HoodString1'],
      fingers:['Index','Middle','Ring','Little'].map(f=>[b(f+'1'),b(f+'2'),b(f+'3')]),thumb:b('Thumb1'),thumbTip:b('Thumb2')};
  });
  const mountPose=riding(hips,spine,chest,neck,head,sides);
  const jump=createJump(hips,spine,chest,neck,head,sides);
  const gait=createGait(hips,spine,chest,neck,head,sides);
  let nextPlant=0;
  return (t,phase,pace,run,ride,air,lean,flight,skate,swim,push,dt,speed,sit,mount,turn=0,rise=0,brace=0,airborne=false)=>{
    const breath=Math.sin(t*2.23),move=pace*(1-air),idle=ride?0:1-Math.max(air,pace);
    const step=Math.sin(phase),sway=Math.cos(phase)*move;
    const tilt=ride?-.58:-.05-.24*move-.19*air+.013*breath+flight*(.12-.53*run);
    hips.position.set(.022*idle+.014*sway,ride?1.027:.998-.02*move+.03*move*step*step+.002*breath,ride?.112:-.01);
    hips.rotation.set(0,.083*step*move-.06*idle,.024*idle+.022*sway);
    spine.rotation.set(tilt*.66,-.14*move*step,lean-.038*idle);
    chest.rotation.set(tilt*.34,-.102*move*step+.172*idle,.03*idle);
    neck.rotation.set(-tilt*.57,-.1*idle+.03*Math.sin(t*.8),.031*idle);
    head.rotation.set(-tilt*.31+.012*Math.sin(t*1.74)+.026*idle,.105*idle*Math.sin(t*.72)-.1*idle,-.073*idle);
    const stroke=Math.sin(t*(3.2+pace*1.5));
    if(swim){
      hips.position.set(0,1.05+.041*stroke,0);
      hips.rotation.set(-.72*pace,0,.09*stroke);
      spine.rotation.set(-.29,.23*stroke,0);
      chest.rotation.set(-.09,.19*stroke,0);
      neck.rotation.set(.38*pace,0,0);
      head.rotation.set(.38*pace,0,0);
    }
    const blinkTime=(t+1.56)%4.3-2.9;
    const blink=1-smoothstep(Math.abs(blinkTime),.018,blinkTime<0?.089:.156);
    const smile=idle*(.78+.118*Math.sin(t*1.77));
    for(const f of faces){
      const keys=f.morphTargetDictionary,w=f.morphTargetInfluences;
      w[keys.EYE_Close]=blink;w[keys.MTH_Up]=smile;
      w[keys.EYE_Joy]=.085*smile*(1-blink);
      w[keys.BRW_Fun]=smile*.31;w[keys.BRW_Angry]=run*.31;
      w[keys.MTH_A]=run*(.05+.035*breath);
    }
    const grasp=ride||skate||swim?0:move*(1-flight)*smoothstep(speed,1.7,3.08);
    for(const {d,arm,elbow,hand,shoulder,leg,knee,foot,eye,fingers,thumb,thumbTip} of sides){
      knee.rotation.set(0,0,0);
      elbow.rotation.set(0,0,0);
      eye.rotation.y=.045*idle*Math.sin(t*.83);
      const curl=ride?.99:.27+move*(.1+.52*run)+grasp*(.34-.28*run);
      fingers.forEach(([a,b,c],i)=>{
        a.rotation.z=-d*(curl*.66+.04*i);
        b.rotation.z=-d*(curl+.045*i);
        c.rotation.z=-d*curl*.6;
      });
      thumb.rotation.set(-.31-curl*.26-.19*grasp,-d*.26*grasp,-d*.066*grasp);
      thumbTip.rotation.y=-d*.23*grasp;
      shoulder.rotation.z=-d*.047;
      if(skate||ride)continue;
      if(swim){
        leg.rotation.set(-.19+.38*d*stroke,0,.1*d);
        knee.rotation.x=-.32-.2*d*stroke;
        foot.rotation.set(-.22,0,0);
        arm.rotation.set(.26+pace*1.04+d*stroke*.94,0,-d*(.55+.32*stroke));
        elbow.rotation.y=d*(.85+.5*stroke);
        hand.rotation.set(0,0,0);
      }else{
        const spread=d*.092+idle*(d>0?-.051:-.059);
        leg.rotation.set(.04-.117*d*idle,-d*.088*idle,spread);
        knee.rotation.x=-.093-.068*idle;
        foot.rotation.set(-leg.rotation.x-knee.rotation.x,-d*.15*idle,-spread);
        // Rest the elbow just off the ribs and return the wrist towards
        // the hip. Fade out before taking the jump or an IK pose.
        const rest=guest?0:idle*(1-sit);
        const relax=rest*(.112+.008*d+.004*breath);
        arm.rotation.set(-.15+.016*breath+.066*d*idle,0,-d*(1.17+relax));
        elbow.rotation.y=d*(.238+rest*(.043-.03*d));
        elbow.rotation.z=-d*.078*rest;
        hand.rotation.set(.027,d*(.04+.09*rest),-d*(.09-.045*rest));
        if(flight){
          const blend=(a,b)=>a+(b-a)*flight;
          arm.rotation.z=blend(arm.rotation.z,-d*(.24-.16*run+.045*breath));
          arm.rotation.x=blend(arm.rotation.x,-.2);
          elbow.rotation.y=blend(elbow.rotation.y,d*.22);
          leg.rotation.x=blend(leg.rotation.x,.07-.18*d-.42*run);
          knee.rotation.x=blend(knee.rotation.x,-.34+.12*d);
          foot.rotation.x=blend(foot.rotation.x,-.29);
        }
      }
    }
    if(ride&&mount)mountPose.cycle(mount,t,move,breath,turn);
    else if(skate)mountPose.board(t,dt,speed,lean,air,push,rise,turn);
    const stride=!ride&&!skate&&!swim?gait(dt,speed,move*(1-flight),breath,turn,airborne?0:nextPlant):undefined;
    nextPlant=jump(dt,!sit&&!ride&&!skate&&!swim,airborne,rise,speed,air,flight,brace,move);
    // Secondary motion follows the same two contacts as the feet.
    const bob=stride==null?Math.sin(phase*2)*move:.61*Math.sin(stride*2-.42)*move;
    jewel.rotation.x=.083*breath+.29*bob-.24*air;
    locks.forEach((joint,i)=>joint.rotation.x=.015*Math.sin(t*2+i)+.065*bob+.062*air);
    for(const {d,cord} of sides)cord.rotation.set(.04+.12*move+.092*bob,0,d*(.04+.036*breath));
    if(sit){
      const mix=(v,target)=>T.MathUtils.lerp(v,target,sit);
      hips.position.set(0,mix(hips.position.y,.589),.013);
      hips.rotation.set(0,0,0);
      spine.rotation.set(mix(spine.rotation.x,-.123+.016*breath),0,0);
      chest.rotation.set(-.04,0,0);
      neck.rotation.x=.12;
      head.rotation.x=-.078+.042*breath;
      for(const {d,arm,elbow,hand,leg,knee,foot} of sides){
        leg.rotation.set(mix(leg.rotation.x,1.49),0,d*.084);
        knee.rotation.set(mix(knee.rotation.x,-1.47),0,0);
        foot.rotation.set(-leg.rotation.x-knee.rotation.x,0,-d*.084);
        arm.rotation.set(mix(arm.rotation.x,.24),0,-d*1.35);
        elbow.rotation.y=mix(elbow.rotation.y,d*1.03);
        hand.rotation.set(-d*1.34,d*.07,0);
      }
    }
    return stride??phase;
  };
}
export function student(scene,bike){
  const root=pivot(scene),cycle=bike(root,0xffb822);
  let pose,look,time=0,phase=0,pace=0,air=0;
  let lastPlant=-1,landed=false;
  let hairDt=0,hairRun=0,hairSpeed=0,hairStride=0,hairSit=0;
  function finishHair(){
    if(look?.female&&hairDt)look.hair.update(hairDt,pace,hairRun,hairSpeed,hairStride,air,hairSit);
    hairDt=0;
  }
  function animate(dt,speed,riding,jumping,lean=0,flight=0,skate=false,swim=false,push=false,sit=0,deferHair=false,turn=0,rise=0,brace=0){
    const v=Math.abs(speed),run=smoothstep(v,2.9,6);
    time+=dt;
    pace=damp(pace,Math.min(1,v/(riding||swim||skate?1.59:.62)),19,dt);
    air=damp(air,jumping?1:0,19,dt);
    phase+=dt*(riding?speed*1.16:Math.min(8.2,v*2.7)+run*4.3);
    look?.gaze(.39*Math.sin(time*.73)+.22*Math.sin(time*1.76),-.13+.18*Math.sin(time*.82));
    const mount=riding?cycle.move(dt,speed,lean,turn):undefined;
    const stride=pose?.(time,phase,pace,run,riding,air,lean,flight,skate,swim,push,dt,v,sit,mount,turn,rise,brace,jumping);
    look?.settle();
    // The half-cycle advances exactly once per foot plant. Ignore the
    // free-running idle clock and any poses that don't drive a footstep.
    const walking=v>.36&&!jumping&&!riding&&!skate&&!swim&&flight<.05&&sit<.12;
    const plant=walking&&stride!=null?(stride<Math.PI?0:1):-1;
    landed=plant!==-1&&lastPlant!==-1&&plant!==lastPlant;
    lastPlant=plant;
    if(look?.female){
      look.hair.breeze?.set(time,pace*(.66+.54*run),stride??phase,clamp(turn,-3,3));
      hairDt=dt;hairRun=run;hairSpeed=v;hairStride=stride;hairSit=sit;
      if(!deferHair)finishHair();
    }
    cycle.p.visible=riding;
  }
  cycle.p.visible=false;
  template??=load();
  const ready=Promise.all([template,loadLook()]).then(([source,variant])=>{
    const avatar=clone(source),legacy=[];
    // The shared template is also used for classmates, keep their own faces.
    avatar.traverse(o=>{if(o.isSkinnedMesh&&(o.morphTargetInfluences||o.material.name==='hair'))legacy.push(o)});
    legacy.forEach(o=>o.removeFromParent());
    pose=rig(avatar,false,variant.faces);
    look=installLook(avatar,root,variant);
    root.add(avatar);animate(0,0,false,false);
  });
  return {root,animate,finishHair,ready,repaint:cycle.repaint,dress(value){look.dress(value)},settle(){look?.settle()},
    setGender(value){look.select(value)},get gender(){return look?.female?'female':'male'},
    get landed(){return landed},get hairCount(){return look?.hair.count},get hands(){return ['L','R'].map(side=>root.getObjectByName('J_Bip_'+side+'_Hand'))}};
}

// Use the student's bind pose and shared geometry, with independent bones,
// face weights and a different outfit for the discussion partner.
export function studyPartner(parent,{standing=false,shirt=0x68a997,hair=0xcf9774,glasses=true,style=null}={}){
  const root=pivot(parent),avatar=clone(loaded);
  avatar.traverse(o=>{
    if(!o.isSkinnedMesh)return;
    const name=o.material.name;
    // Portrait helpers patch the neck shader. Give each styled student a
    // private material so a second instance cannot add the same varying twice.
    if(name==='skin'&&style)o.material=paint(o.material);
    if(name==='hair'||name==='sweater'||name==='trousers'){
      const material=paint(o.material);
      material.color.set({hair,sweater:shirt,trousers:0xa99b98}[name]);
      o.material=material;
    }
  });
  const faces=style?.(avatar)||[];
  const pose=rig(avatar,true,faces);
  root.add(avatar);
  const model={root,animate(t){pose(t+1.72,0,0,0,false,0,0,0,false,false,false,.016,0,standing?0:1)}};
  if(!glasses)return model;
  const head=avatar.getObjectByName('J_Bip_C_Head');
  const rim=new T.MeshStandardMaterial({color:0x513026,metalness:.4});
  for(const d of [-1,1]){
    const lens=new T.Mesh(new T.TorusGeometry(.029,.0019,6,36),rim);
    lens.position.set(d*.038,.055,-.11);lens.scale.y=.83;lens.rotation.y=-d*.12;head.add(lens);
    const side=new T.Mesh(new T.BoxGeometry(.003,.003,.111),rim);
    side.position.set(d*.083,.058,-.053);side.rotation.y=d*.32;head.add(side);
  }
  const bridge=new T.Mesh(new T.BoxGeometry(.024,.003,.004),rim);
  bridge.position.set(0,.06,-.114);head.add(bridge);
  return model;
}
