import {Frustum,Matrix4} from 'three';

// Reject only clumps that cannot put a blade on screen, even on the
// windiest frame. The geometry follows a torus around the player, so a
// root at a seam may reappear at the opposite edge between two uploads.
const travel=1.2,headroom=1.02,blade=.58;
export function meadowVisibility(){
  const clip=new Matrix4(),frustum=new Frustum(),saved=new Frustum();
  let x=Infinity,z=Infinity,range=-1;
  const planes=saved.planes;
  function change(camera,pos,radius){
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(clip);
    let stale=range!==radius||(pos.x-x)**2+(pos.z-z)**2>travel**2;
    // Bound the change of each signed distance over the full patch. This
    // also handles FOV, portrait rotation and automatic camera zoom. Tiny
    // camera bob and stationary wind need no new instance buffer.
    for(let j=0;j<4&&!stale;j++){
      const a=frustum.planes[j],b=planes[j];
      const dx=a.normal.x-b.normal.x,dy=a.normal.y-b.normal.y,dz=a.normal.z-b.normal.z;
      const delta=Math.abs(dx*x+dz*z+a.constant-b.constant)+
        (Math.abs(dx)+Math.abs(dz))*radius+Math.abs(dy)*2.54;
      if(delta>headroom)stale=true;
    }
    if(stale){saved.copy(frustum);x=pos.x;z=pos.z;range=radius}
    return stale;
  }
  function culled(u,y,v){
    for(let j=0;j<4;j++){
      const p=planes[j],n=p.normal;
      if(n.x*u+n.y*y+n.z*v+p.constant< -(headroom+blade))return true;
    }
    return false;
  }
  return {change,culled,travel};
}
