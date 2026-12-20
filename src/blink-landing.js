import {atTaobei,stairRay} from './taobei-plan.js';
import {collegeAt,insideOldHall,oldHallDoor} from './taoyuan-plan.js';
import {underDrum} from './autumn-plan.js';
import {atVenuePorch} from './term-plan.js';

export const flightCeiling=145;
export const roofHeight=y=>Number.isFinite(y)&&y>=8&&y<=flightCeiling;

// Resolve without moving the controller. The preview and the actual jump
// use the same physical capsule, including while the player is indoors.
export function makeLanding({ground,clear,outdoors,places}){
  function groundSpot(x,z,known=false){
    const covered=collegeAt(x,z);
    if(insideOldHall(x,z)||!known&&!covered&&!atTaobei(x,z)&&!outdoors(x,z))return;
    const y=ground(x,z,covered||underDrum(x,z)||atVenuePorch(x,z)?2.24:stairRay(x,z));
    if(y==null||y<-.045||y>(covered?.38:known||atTaobei(x,z)?7.8:3.5)||!clear(x,y,z))return;
    // Leave space for one step. Avoid balancing on a rail, chair or kerb
    // with no walkable surface beside it.
    if(!known){
      let contact=0;
      for(const [dx,dz] of [[.47,0],[-.47,0],[0,.47],[0,-.47]]){
        const h=ground(x+dx,z+dz,y+.35);
        if(h!=null&&Math.abs(h-y)<.35)contact++;
      }
      if(contact<3)return;
    }
    return {x,y:y+.02,z};
  }
  function land(x,z,named=false){
    let point=groundSpot(x,z,named);
    if(point)return point;
    const door=oldHallDoor(x,z);
    if(door)return groundSpot(door[1],door[2],true);
    // Expanding rings, refined toward the tap once the shore has been
    // located. Only a tap/selection runs this search, never a render frame.
    for(let radius=.87;radius<238;radius+=radius<9?1.14:radius<48?3.37:8.25){
      const count=Math.min(58,Math.ceil(11+radius*1.14));
      for(let i=0;i<count;i++){
        const a=i*2*Math.PI/count+radius*.327,u=Math.sin(a),v=Math.cos(a);
        point=groundSpot(x+radius*u,z+radius*v);
        if(point){
          for(let d=radius-.65;d>0;d-=.65){
            const q=groundSpot(x+d*u,z+d*v);
            if(!q)break;
            point=q;
          }
          return point;
        }
      }
    }
    const dist=p=>Math.hypot(x-p[1],z-p[2]);
    for(const p of [...places].sort((a,b)=>dist(a)-dist(b))){
      point=groundSpot(p[1],p[2],true);if(point)return point;
    }
  }
  return function resolve(x,z,{named=false,air=0}={}){
    if(![x,z,air].every(Number.isFinite))return;
    const floor=land(x,z,named);
    if(!floor)return;
    if(!air)return {...floor,offset:Math.hypot(floor.x-x,floor.z-z)};
    // Keep an independent ground checkpoint for loading a save over water.
    const roof=ground(x,z,160)??0;
    const height=Math.max(12,Math.min(139,air),roof+9.5);
    if(height>flightCeiling-1||!clear(x,height,z))return;
    return {x,y:height,z,offset:0,air:true,checkpoint:[floor.x,floor.z]};
  };
}
