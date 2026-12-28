// The collision mesh can omit faces or reorder vertices. Store only the
// material of each retained triangle, in Rapier's order, not the render index.
const floors=new WeakMap();
export function tagFloor(collider,kind){
  floors.set(collider,kind);
}
export function tagTerrain(collider,indices,surface){
  if(!surface)return;
  const faces=new Uint8Array(indices.length/3);
  for(let i=0;i<faces.length;i++)faces[i]=surface[indices[3*i]];
  floors.set(collider,faces);
}
export function groundSound(hit){
  const floor=floors.get(hit?.collider);
  if(!floor)return 'stone';
  if(typeof floor==='string')return floor;
  // Back faces in a two-sided trimesh are numbered after the front faces.
  switch(floor[hit.featureId%floor.length]){
    case 3:case 20:return 'grass';
    case 8:return 'asphalt';
    case 9:return 'wood';
    case 19:return 'rubber';
    default:return 'stone';
  }
}

// Thin decorative floors share a single collision slab with the room.
export function roomSound(id,x,z){
  if(id==='arena'&&Math.abs(x)<1024/42&&Math.abs(z)<640/42)return 'wood';
  if(id==='reading'&&x< -12.67)return 'wood';
  if(id==='theatre'&&z< -12.2)return 'wood';
  return 'stone';
}
