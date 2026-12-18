import {MathUtils} from 'three';

// A capsule can ride over an internal triangle edge for a tick, even on a
// perfectly level path. Only stabilise the drawn pose. Physics, jump height,
// water entry, checkpoints and the collision capsule keep their own positions.
export function strideGround(ground,clearance){
  let height,previousX,previousZ;
  const reset=()=>{height=undefined};
  const sample=(x,z,y)=>{
    const floor=ground(x,z,y+.27);
    return floor!=null&&Math.abs(floor+clearance-y)<.165?floor+clearance:null;
  };
  function update(p,angle,speed,dt,grounded,vertical){
    if(!grounded&&(vertical>0||vertical< -2.2||height==null))return reset();
    const floor=sample(p.x,p.z,p.y);
    if(floor==null||(!grounded&&Math.abs(p.y-floor)>.084))return reset();
    let target=floor;
    if(speed>.1){
      // Let the body start moving onto a tread as the leading shoe reaches
      // it. Ignore distant surfaces across a curb, a doorway or a drop.
      const reach=Math.min(.37,.075*speed+.09);
      const dx=Math.sin(angle)*reach,dz=Math.cos(angle)*reach;
      const ahead=sample(p.x-dx,p.z-dz,floor),behind=sample(p.x+dx,p.z+dz,floor);
      target+=.41*((ahead??floor)-floor)+.18*((behind??floor)-floor);
    }
    if(height==null||Math.abs(target-height)>.25||Math.hypot(p.x-previousX,p.z-previousZ)>1){
      height=target;
    }else{
      height=MathUtils.damp(height,target,18,dt);
    }
    previousX=p.x;previousZ=p.z;
  }
  return {update,reset,get y(){return height}};
}
