import {MathUtils,Quaternion,Vector3} from 'three';

const {lerp,smoothstep,clamp}=MathUtils;
const tau=Math.PI*2;
const wave=t=>Math.cos(t*tau);
const arc=t=>Math.sin(t*Math.PI);
const down=new Vector3(0,-1,0);
const transverse=new Vector3(1,0,0);

function cubic(a,b,va,vb,t){
  return lerp(a,b,t*t*(3-2*t))+t*(1-t)*((1-t)*va-t*vb);
}

// Both limb axes in this avatar tilt slightly in bind pose. Solve in the
// character's coordinate system so that pelvis roll doesn't slide the shoe.
function legSolver({leg,knee,foot,d}){
  const u=knee.position.length(),l=foot.position.length();
  const thigh=knee.position.clone().normalize(),shin=foot.position.clone().normalize();
  const target=new Vector3(),bend=new Vector3(),upper=new Vector3(),lower=new Vector3();
  const a=new Quaternion(),b=new Quaternion(),q=new Quaternion();
  return (hips,x,y,forward,pitch,weight)=>{
    upper.copy(leg.position).applyQuaternion(hips.quaternion).add(hips.position);
    target.set(x*d,y,-forward).sub(upper);
    const reach=target.length();
    target.normalize();
    // Ease the last few millimetres of extension to avoid a knee snap.
    const margin=clamp((reach-u-l+.022)/.022,0,1);
    const length=Math.min(reach,u+l-.022)+.021*(1-(1-margin)**2);
    const along=(u*u+length*length-l*l)/(2*length);
    bend.set(.06*d,0,-1);
    bend.addScaledVector(target,-bend.dot(target)).normalize();
    upper.copy(target).multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,u*u-along*along)));
    lower.copy(target).multiplyScalar(length).sub(upper);
    a.setFromUnitVectors(thigh,upper.normalize());
    b.setFromUnitVectors(shin,lower.normalize());
    leg.quaternion.slerp(q.copy(hips.quaternion).invert().multiply(a),weight);
    knee.quaternion.slerp(q.copy(a).invert().multiply(b),weight);
    q.setFromAxisAngle(down,d*.048).multiply(a.setFromAxisAngle(transverse,pitch));
    foot.quaternion.slerp(b.invert().multiply(q),weight);
  };
}

// Heel, flat sole and toe contact are measured relative to the ankle joint.
// Rotate around the current contact point rather than around the ankle.
function roll(pitch){
  const pivot=pitch>0?-.049:.206;
  return pivot*(1-Math.cos(pitch))-.121*Math.sin(pitch);
}
function sole(pitch){
  return .121*Math.cos(pitch)-(pitch>0?-.049:.206)*Math.sin(pitch);
}

export function createGait(hips,spine,chest,neck,head,sides){
  const legs=sides.map(legSolver);
  let phase=0,speed=0,swerve=0,brake=0;
  return (dt,velocity,move,breath,turn=0)=>{
    swerve=MathUtils.damp(swerve,clamp(turn,-2.8,2.8)*move,11,dt);
    brake=MathUtils.damp(brake,clamp((speed-velocity)*.14,-.1,.146),8.9,dt);
    speed=MathUtils.damp(speed,Math.min(velocity,8.5),17,dt);
    if(move<.001)return;
    const jog=smoothstep(speed,1.8,3.25),sprint=smoothstep(speed,3.05,6.6);
    const scale=clamp(.48+speed*.31,.5,1);
    const distance=(1.56+.65*jog+1.58*sprint)*scale;
    phase=(phase+dt*Math.min(velocity/distance,2.15))%1;
    const contact=lerp(.57,(.73+.11*sprint)/distance,jog);
    const reach=(.347-.109*jog+.041*sprint)*scale;
    const trail=reach-distance*contact;
    const heel=(.246-.19*jog)*scale,toe=(-.75-.26*jog)*scale;
    const weight=move*scale;
    const drive=wave(phase+.035+.068*jog),balance=wave(phase-contact*.5);
    const walkY=.957-.026*wave(2*(phase-.043));
    const runY=.945+.01*sprint-(.048+.026*sprint)*wave(2*phase-contact);
    hips.position.set(lerp(hips.position.x,(.032-.018*jog)*balance,move),
      lerp(hips.position.y,lerp(walkY,runY,jog),weight),lerp(hips.position.z,0,move));
    hips.rotation.y=lerp(hips.rotation.y,.118*drive,move);
    hips.rotation.z=lerp(hips.rotation.z,.042*balance,move);
    const bank=swerve*(.012+.044*jog+.047*sprint);
    hips.position.x-=bank*.213;
    hips.rotation.z+=bank*.57;
    hips.position.y-=bank*bank*.94;
    const lean=-.068-.092*jog-.124*sprint+.008*breath+brake;
    spine.rotation.x=lerp(spine.rotation.x,lean*.61,move);
    chest.rotation.x=lerp(chest.rotation.x,lean*.39,move);
    spine.rotation.z=lerp(spine.rotation.z,-.06*balance+bank*.47,move);
    spine.rotation.y=lerp(spine.rotation.y,-.153*drive,move);
    chest.rotation.y=lerp(chest.rotation.y,-(.076+.087*jog)*drive,move);
    neck.rotation.x=lerp(neck.rotation.x,-.58*lean,move);
    neck.rotation.y=lerp(neck.rotation.y,.084*drive+swerve*.096,move);
    head.rotation.x=lerp(head.rotation.x,-.26*lean,move);
    head.rotation.y=lerp(head.rotation.y,(.028+.071*jog)*drive+swerve*.045,move);
    head.rotation.z-=bank*.43;

    for(let i=0;i<sides.length;i++){
      const {d,arm,elbow,hand}=sides[i];
      const t=(phase+(d<0?.5:0))%1;
      let forward,height,pitch;
      if(t<=contact){
        const u=t/contact;
        pitch=heel*(1-smoothstep(u,0,.22))+toe*smoothstep(u,.61,1);
        forward=reach-distance*t+roll(pitch);
        height=sole(pitch);
      }else{
        // Recover the heel under the thigh, then extend before the next landing.
        const s=(t-contact)/(1-contact),travel=distance*(1-contact);
        const back=trail+roll(toe),front=reach+roll(heel);
        const rear=back-.15*travel*.55,lead=front+.057*travel;
        if(s<.15)forward=cubic(back,rear,-.15*travel,0,s/.15);
        else if(s<.89)forward=cubic(rear,lead,0,0,(s-.15)/.74);
        else forward=cubic(lead,front,0,-.11*travel,(s-.89)/.11);
        pitch=lerp(toe,heel,smoothstep(s,.15,.84))-.14*arc(s);
        const lift=(.064+.164*jog+.125*sprint)*scale;
        height=sole(pitch)+lift*arc(s)**1.35*(1+.46*Math.cos(Math.PI*s));
      }
      legs[i](hips,.068-.015*jog,height,forward,pitch,move);

      const swing=-d*drive;
      const pump=.365+.26*jog+.222*sprint;
      arm.rotation.set(lerp(arm.rotation.x,(-.11-.18*jog+pump*swing)*scale,move),0,
        lerp(arm.rotation.z,-d*(1.346-.042*jog),move));
      arm.rotation.z+=bank*.73;
      elbow.rotation.y=lerp(elbow.rotation.y,d*(.322+1.036*jog+(.119+.106*jog)*swing),move);
      hand.rotation.set(.026,d*.035,-d*(.08+.092*jog*move));
    }
    return phase*tau;
  };
}
