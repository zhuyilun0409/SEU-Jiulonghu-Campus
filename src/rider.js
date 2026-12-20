import * as T from 'three';

const {sin,cos,PI,sqrt}=Math,{clamp,damp,smoothstep}=T.MathUtils;
const xAxis=new T.Vector3(1,0,0),yAxis=new T.Vector3(0,1,0),zAxis=new T.Vector3(0,0,1);
const q=new T.Quaternion(),effector=new T.Quaternion(),anchor=new T.Vector3(),pole=new T.Vector3();
const target=new T.Vector3(),rootPosition=new T.Vector3(),rootRotation=new T.Quaternion();
const direction=new T.Vector3(),bend=new T.Vector3(),a=new T.Quaternion(),b=new T.Quaternion();
const A=new T.Vector3(),B=new T.Vector3();

// Solve a two-link chain in the actor's coordinates. Use bind-pose length
// and axis, including the slight lateral offset of the rest-pose ankles.
export function limb(hips,start,mid,end){
  const u=mid.position.length(),v=end.position.length();
  const first=mid.position.clone().normalize(),second=end.position.clone().normalize();
  const ancestors=[];
  for(let p=start.parent;p&&p!==hips.parent;p=p.parent)ancestors.unshift(p);
  return (point,preferred,orientation)=>{
    rootPosition.set(0,0,0);rootRotation.identity();
    for(const bone of ancestors){
      rootPosition.add(A.copy(bone.position).applyQuaternion(rootRotation));
      rootRotation.multiply(bone.quaternion);
    }
    rootPosition.add(A.copy(start.position).applyQuaternion(rootRotation));
    direction.copy(point).sub(rootPosition);
    const distance=clamp(direction.length(),Math.abs(u-v)+.001,u+v-.0003);
    direction.normalize();
    bend.copy(preferred).addScaledVector(direction,-preferred.dot(direction)).normalize();
    const along=(u*u-v*v+distance*distance)/(2*distance);
    A.copy(direction).multiplyScalar(along).addScaledVector(bend,sqrt(Math.max(0,u*u-along*along)));
    B.copy(direction).multiplyScalar(distance).sub(A);
    a.setFromUnitVectors(first,A.normalize());b.setFromUnitVectors(second,B.normalize());
    start.quaternion.copy(rootRotation).invert().multiply(a);
    mid.quaternion.copy(a).invert().multiply(b);
    if(orientation)end.quaternion.copy(b).invert().multiply(orientation);
    else end.quaternion.identity();
  };
}

export function riding(hips,spine,chest,neck,head,sides){
  const legs=sides.map(s=>limb(hips,s.leg,s.knee,s.foot));
  const arms=sides.map(s=>limb(hips,s.arm,s.elbow,s.hand));
  let shove=0,drive=0,weight=0;
  function cycle(mount,t,move,breath,turn){
    const {phase,roll,steer,targets}=mount;
    const pull=sin(phase)*move,rock=cos(phase)*move,load=cos(2*phase)*move;
    hips.position.set(.012*pull,1.024+.005*load,.118-.013*move).applyAxisAngle(zAxis,roll);
    hips.rotation.set(-.06,.049*rock,roll-.024*pull,'ZXY');
    const lean=-.428-.097*move+.009*load;
    spine.rotation.set(lean*.62+.012*breath,-.081*rock+steer*.29,.023*pull);
    chest.rotation.set(lean*.38,.043*rock+steer*.21,-.02*roll);
    neck.rotation.set(-lean*.55,steer*.24+turn*.028,-.21*roll);
    head.rotation.set(-lean*.262+.013*breath,steer*.31,-.22*roll);
    for(let i=0;i<2;i++){
      const {d}=sides[i],{foot,hand,bar,platform}=targets[i];
      // Place the ball of each shoe over the pedal spindle.
      effector.copy(platform);
      anchor.copy(foot).add(target.set(0,.013,0).applyQuaternion(platform));
      target.set(0,-.121,-.099).applyQuaternion(effector);
      anchor.sub(target);
      legs[i](anchor,pole.set(.152*d,-.07,-1),effector);
      // Both palms face down. The local +X axis of the left hand points
      // toward its wrist, so the wrist yaw mirrors across the stem.
      effector.copy(bar).multiply(q.setFromAxisAngle(xAxis,-.157)).multiply(q.setFromAxisAngle(yAxis,d*1.472));
      target.set(.071*d,-.027,-.004).applyQuaternion(effector);
      anchor.copy(hand).sub(target);
      arms[i](anchor,pole.set(.59*d,-.88,.49),effector);
    }
    drive=0;weight=0;
  }
  function board(t,dt,v,lean,air,push,rise,turn){
    const roll=lean*.38,tilt=clamp(rise*.047,-.16,.22);
    const shoveNow=push&&air<.06&&v<8.29;
    drive=damp(drive,shoveNow?1:0,shoveNow?15:12,dt);
    if(shoveNow||drive>.01)shove=(shove+dt*(1.11+Math.min(v,8)*.067))%1;
    else shove=0;
    const lift=(a,b)=>smoothstep(shove,a,b);
    const out=lift(0,.164)*(1-lift(.72,.983))*drive;
    const plant=lift(.228,.35)*(1-lift(.515,.629))*drive;
    const back=lift(.26,.606);
    weight=damp(weight,air,13,dt);
    const crouch=.066*drive+.078*plant+.158*weight+.119*Math.abs(lean);
    const swing=(.5-back)*out;
    hips.position.set(-.078*out-.29*lean,1.018-crouch,-.047-.052*out);
    hips.rotation.set(.011,1.118-.73*out,roll-.018);
    spine.rotation.set(-.156-.197*out-.147*air,-.49+.21*out,-.075+.26*lean+.213*out);
    chest.rotation.set(-.067-.047*air,-.28+.112*swing,.015);
    neck.rotation.set(.135+.164*out,-.265+.201*out,.012-.21*lean);
    head.rotation.set(.086+.023*air,-.07+.23*out+turn*.052,-.036-.3*lean);
    const boardQ=new T.Quaternion().setFromEuler(new T.Euler(tilt,0,roll));
    for(let i=0;i<2;i++){
      const {arm,elbow,hand,d}=sides[i],front=d>0;
      const angle=front?.928-.483*out:1.217*(1.-out);
      const footTilt=front?0:-.51*out*back*(1.-plant);
      anchor.set(0,.117,front?-.212:.217).applyQuaternion(boardQ);
      effector.copy(boardQ).multiply(q.setFromAxisAngle(yAxis,angle)).multiply(q.setFromAxisAngle(xAxis,footTilt));
      if(!front){
        anchor.x+=.238*out;
        anchor.z+=out*(-.454+.688*back);
        anchor.y+=.086*out-.195*plant+.054*out*back;
      }
      target.set(0,-.121,-.074).applyQuaternion(effector);anchor.sub(target);
      legs[i](anchor,pole.set(-.61+.29*out,.025,-.72+.33*(front?0:1)),effector);
      const reach=.915-.41*weight-.324*Math.abs(lean);
      arm.rotation.set(-.29+.13*d+d*swing*.77,.21*d,-d*(reach+.105*d+.12*sin(t*2.3)+lean*d));
      elbow.rotation.y=d*(.423+.28*out+.119*d*swing);
      hand.rotation.set(-.12,d*.069,-d*(.173+.28*weight));
    }
  }
  return {cycle,board};
}
