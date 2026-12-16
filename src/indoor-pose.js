import * as T from 'three';

const V=(...p)=>new T.Vector3(...p),Q=()=>new T.Quaternion();
const {clamp,lerp}=T.MathUtils;
const rotation=(x,y,z)=>Q().setFromEuler(new T.Euler(x,y,z,'YXZ'));

// All targets are in the seated character's frame. Work from the live shoulder
// and bind lengths so breathing, head movement and hand contacts can coexist.
export function deskPose(root){
  const central=name=>root.getObjectByName('J_Bip_C_'+name);
  const spine=central('Spine'),chest=central('Chest'),neck=central('Neck'),head=central('Head');
  const faces=[];
  root.traverse(o=>{
    if(o.morphTargetDictionary?.MTH_A!==undefined)faces.push(o);
  });
  const pos=o=>root.worldToLocal(o.getWorldPosition(V()));
  let weight=1;
  function arm(d){
    const joint=name=>root.getObjectByName('J_Bip_'+(d===1?'R':'L')+'_'+name);
    const thumb=joint('Thumb1'),upper=joint('UpperArm'),lower=joint('LowerArm'),hand=joint('Hand');
    const fingers=['Index','Middle','Ring','Little'].map(f=>[1,2,3].map(i=>joint(f+i)));
    const a=lower.position.length(),b=hand.position.length();
    const outward=rotation(0,0,-1.45*d);
    const align=(axis,direction)=>{
      const start=axis.clone().normalize().applyQuaternion(outward);
      return Q().setFromUnitVectors(start,direction.normalize()).multiply(outward);
    };
    function orient(bone,q){
      const local=bone.parent.getWorldQuaternion(Q()).invert().multiply(root.getWorldQuaternion(Q())).multiply(q);
      bone.quaternion.slerp(local,weight);
    }
    return (goal,grip=.1,yaw=1.78,dip=-.09,roll=0,cup=null,hold=0,pen=0)=>{
      const shoulder=pos(upper),dir=goal.clone().sub(shoulder);
      const dist=clamp(dir.length(),Math.abs(a-b)+.001,a+b-.0004);
      dir.normalize();
      const pole=V(d*.193,-.31,.185);
      pole.addScaledVector(dir,-pole.dot(dir)).normalize();
      const along=(a*a-b*b+dist*dist)/(2*dist);
      const elbow=dir.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)));
      const fore=dir.multiplyScalar(dist).sub(elbow);
      orient(upper,align(lower.position,elbow));
      orient(lower,align(hand.position,fore));
      const wrist=rotation(roll*d,yaw*d,dip*d);
      if(cup){
        wrist.slerp(cup.clone().multiply(rotation(1.43,1.72,-.05)),hold);
        thumb.rotation.x=lerp(thumb.rotation.x,-.83,hold*weight);
      }
      if(pen){
        thumb.rotation.x=lerp(thumb.rotation.x,-.38,pen*weight);
        thumb.rotation.y=-.54*pen*weight;
      }
      orient(hand,wrist);
      fingers.forEach((chain,i)=>chain.forEach((joint,j)=>{
        const curl=Array.isArray(grip)?grip[i]:grip;
        joint.rotation.z=lerp(joint.rotation.z,-d*curl*[.71,1,.66][j],weight);
      }));
    };
  }
  function posture(amount,lean,nod,look=0,speech=0){
    weight=amount;
    spine.rotation.x=lerp(spine.rotation.x,lean,weight);
    chest.rotation.x=lerp(chest.rotation.x,-.045,weight);
    neck.rotation.x=lerp(neck.rotation.x,.053,weight);
    head.rotation.x=lerp(head.rotation.x,nod,weight);head.rotation.y=lerp(head.rotation.y,look,weight);
    head.rotation.z*=1-weight;
    for(const mesh of faces)mesh.morphTargetInfluences[mesh.morphTargetDictionary.MTH_A]=speech;
  }
  return {posture,right:arm(1),left:arm(-1),
    lips:()=>root.worldToLocal(head.localToWorld(V(0,.002,-.114)))};
}
