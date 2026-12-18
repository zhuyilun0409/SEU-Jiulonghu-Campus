import {Color} from 'three';

// A bay is authored by its scenery module. Only the vehicle is movable.
// Heading uses the same -Z forward convention as the student controller.
const lots=new WeakMap();
export function parking(scene){
  if(!lots.has(scene))lots.set(scene,[]);
  return lots.get(scene);
}
// Coordinates survive changes in batching, LOD and the order of districts.
// Repositionable racks use the slot number and retain the first key as an alias.
export const placementKey=(kind,p)=>kind[0]+Math.round(p.x*100)+'_'+Math.round(p.z*100);
export function addVehicle(scene,kind,p,angle,color,variant=0,length=1,height=1,id=null){
  const key=id??placementKey(kind,p);
  const bay={kind,id:key,x:p.x,y:p.y,z:p.z,angle,color,variant,length,height};
  parking(scene).push(bay);return bay;
}

// The original survey stores a chassis, cabin and roof (eight corners each)
// in a single mesh. Decode the chassis before creating any static collider.
export function surveyCars(scene,p,ids,materials){
  for(let i=0;i+71<p.length;i+=72){
    const x=(p[i]+p[i+6])*.5,z=(p[i+2]+p[i+8])*.5;
    const angle=Math.atan2(p[i+9]-p[i],p[i+11]-p[i+2]);
    const [,r,g,b]=materials[ids[i/3]];
    const color=new Color(r,g,b).getHex();
    addVehicle(scene,'car',{x,y:.13,z},angle,color,(i/72)%3);
  }
}
