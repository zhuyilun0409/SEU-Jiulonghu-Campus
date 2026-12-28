import * as T from 'three';
import {limb} from '../rider.js';
import {limits,receiving} from './model.js';

const {min,max,abs,sin,cos,PI}=Math,{lerp,smoothstep,clamp,damp}=T.MathUtils;
const pulse=(v,a,b,c)=>smoothstep(v,a,b)*(1-smoothstep(v,b,c));

// All targets use the actor's own coordinate frame. Forward is -Z for
// both skeletons. The second player faces us, so the court axes reverse.
export function discPose(actor,mate){
  const sign=mate?-1:1;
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
  const q=new T.Quaternion(),ang=new T.Euler(),point=new T.Vector3(),pole=new T.Vector3();
  let pace=0,lateral=0,depth=0,stride=0,load=0;
  return function pose(g,dt,held){
    const {phase,age,elapsed}=g,home=mate?g.runner:g.x,z0=mate?-g.distance-2*limits.reach:0;
    const velocity=clamp(sign*(mate?g.runnerVel:g.vx),-5.6,5.6);
    lateral=damp(lateral,velocity,14,dt);
    depth=damp(depth,mate?clamp(g.runnerDepth||0,-5.8,5.8):0,17,dt);
    const speed=Math.hypot(lateral,depth);
    pace=damp(pace,min(1,speed/.9),23,dt);
    stride+=dt*(7+speed*2.3);
    const side=clamp(lateral/3.9,-1,1),walking=pace*sin(stride);
    actor.animate(dt,speed,false,false,0,0,false,false,false,0,true);
    const tossing=mate?(g.relay?g.mateThrow:phase==='turn'):phase==='throw';
    const following=mate?phase==='back':phase==='out';
    const clock=following?age+limits.toss:tossing?age+(mate&&!g.relay?limits.toss-.86:0):-2;
    const turn=smoothstep(clock,0,limits.toss);
    const snap=turn*(1-smoothstep(clock,.26,.65)),follow=pulse(clock,.153,.316,.69);
    const preparing=mate?(g.relay?damp(load,+g.mateArmed,12,dt):tossing?smoothstep(age,.24,.58):0):g.charge?smoothstep(g.hold,0,.28):0;
    if(!tossing&&!following)load=preparing;
    else if(mate&&clock<0)load=preparing;
    const coil=(tossing?max(load,smoothstep(clock,0,.057)*.52):0)*(1-turn)+(!tossing&&!following?load:0);
    const ready=mate?(phase==='ready'||phase==='throw'||phase==='out'||phase==='recover'):receiving(g);
    const incoming=mate?phase==='out':phase==='back';
    const clasp=mate?(g.relay?g.mateCaught:phase==='turn'):phase==='catch';
    const secs=incoming?g.shot.travel-age:Infinity;
    const reach=incoming?smoothstep(.45-secs,0,.4):clasp?1-smoothstep(age,.024,mate?.27:.47):0;
    const stop=clasp?pulse(age,0,.097,.32):0;
    const goal=incoming?(mate?g.shot.end.x:g.receiveX):clasp?g.saved.x:home;
    const yGoal=incoming?(mate||g.relay?g.shot.end.y:1.15):clasp?g.saved.y:1.17;
    const xCatch=clamp(sign*(goal-home),-1.1,1.1);
    const yCatch=clamp(yGoal,.51,1.92);
    const lineX=xCatch*reach,lower=max(0,1.14-yCatch)*reach;
    const breath=.009*sin(elapsed*2.25+(mate?1.35:0));
    const offset=.154*lineX-.048*coil+.071*follow;
    const bend=.108+.057*coil+.055*stop+.238*lower+.061*pace;
    const plant=.091*snap+.113*follow+.068*reach;
    const slide=.02*cos(2*stride)*pace;
    const hipsY=.998-bend+.072*snap+.10*reach*max(0,yCatch-1.44)+slide+breath;
    hips.position.set(offset,hipsY,.027-plant+.086*coil);
    hips.rotation.set(.013,.248*coil-.30*follow-.093*side,-.074*lineX);
    const lean=-.151-.133*coil-.17*reach-.29*lower+.102*follow;
    const tilt=-.164*side-.42*lineX-.102*follow;
    const yaw=.64*coil-.53*follow-.17*snap-.18*side;
    spine.rotation.set(.58*lean,.56*yaw,.52*tilt);
    chest.rotation.set(.42*lean,.44*yaw,.48*tilt);
    const gaze=clamp((home-(mate?g.x:g.runner))*sign/g.distance,-.41,.41);
    neck.rotation.set(-.45*lean,.37*(gaze-yaw),-.41*tilt);
    head.rotation.set(-.46*lean+.094*reach*(yCatch-1.15),.56*(gaze-yaw)-hips.rotation.y,-.51*tilt);

    // The owner's palm carries the exact centre used by the simulation.
    // Backhand moves across the left hip, accelerates across the chest and
    // leaves the fingertips 60 cm ahead, before the arm sweeps outward.
    const carrying=(mate?g.discAt==='mate':g.discAt==='you')&&phase!=='end';
    let x=.235-.47*coil+.055*snap+.313*follow;
    let y=1.077+breath-.122*coil+.043*snap+.179*follow;
    let z=-.397+.056*coil-.203*snap+.12*follow;
    if(tossing&&turn>0){
      x=lerp(x,.29,turn);y=lerp(y,1.12,turn);z=lerp(z,-limits.reach,turn);
    }
    const catchZ=-.60+.139*stop;
    x=lerp(x,xCatch,reach);y=lerp(y,yCatch,reach);z=lerp(z,catchZ,reach);
    if(carrying)held.set(home+x*sign,y,z0+z*sign);
    for(const {d,arm,leg,shoulder,fingers} of arms){
      const trail=clamp(d*walking,-1,1),lift=max(0,trail);
      const footX=d*(.198+.051*pace+.046*reach)+.146*side*trail+.104*lineX;
      const footZ=-d*(.113+.138*snap+.129*coil)+.04*pace+.053*trail-.192*depth/5.8*trail;
      q.setFromEuler(ang.set(-.25*lift,-d*.164+.201*coil,-.058*side));
      leg(point.set(footX,.096+.13*lift,footZ),pole.set(.37*d,-.21,-1),q);
      const right=d>0;
      const holding=carrying||snap>.02||follow>.02;
      const grip=right?(holding?1:reach):max(reach,.56*coil);
      const freeX=d*(ready?.405:.339)-.042*side;
      const freeY=(ready?1.126:.926)+.078*trail+.068*reach;
      const freeZ=(ready?-.372:-.262)+.068*d*walking;
      const px=x+.103*d,py=y+(right?-.021:.04)*reach,pz=z+.073;
      const handX=lerp(freeX,px,grip),handY=lerp(freeY,py,grip),handZ=lerp(freeZ,pz,grip);
      shoulder.rotation.z=d*(-.055+.31*max(0,handY-1.33));
      const twist=right?.21*coil-.28*snap:-.23*reach;
      q.setFromEuler(ang.set(-.06+twist,d*(1.43+.41*grip),-.12*d));
      arm(point.set(handX,handY,handZ),pole.set(.71*d,-.9,.27),q);
      const curl=right&&carrying?.39-.21*reach:.157-.107*reach;
      for(const [a,b,c] of fingers){a.rotation.z=-.64*d*curl;b.rotation.z=-d*curl;c.rotation.z=-d*.78*curl}
    }
    actor.settle();actor.finishHair();
  };
}
