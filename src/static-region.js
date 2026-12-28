import {trimRanges} from './static-ranges.js';
import {prepareWindows} from './instance-window.js';
import {Frustum,Matrix4,Box3} from 'three';

// An 86 m tree belt or a long slab building can fill a large sphere even
// with its entire silhouette outside the lens. Use a second, conservative
// box for fixed transforms. Keep the original spheres for LOD and physics.
const regions=new WeakMap(),sunlight=new WeakMap();
export function outdoorShadow(scene,shadow){sunlight.set(scene,shadow)}
export function staticRegion(scene,mesh,margin=.82){
  if(!mesh.frustumCulled)return;
  const geometry=mesh.geometry;
  const triangles=(geometry.index?.count??geometry.attributes.position.count)*(mesh.isInstancedMesh?mesh.count:1)/3;
  if(triangles<275)return;
  const source=mesh.isInstancedMesh?mesh:geometry;
  if(!source.boundingBox)source.computeBoundingBox();
  if(source.boundingBox.isEmpty())return;
  const box=source.boundingBox.clone().expandByScalar(margin);
  // The registered batches have fixed local coordinates. Do not repeat
  // the local TRS composition at every pass through the same district.
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;
  const row={mesh,box,margin,version:mesh.instanceMatrix?.version,triangles};
  let list=regions.get(scene);
  if(!list)regions.set(scene,list=[]);
  list.push(row);
}

export function districtView(scene){
  const rows=regions.get(scene)||[],nearby=[];
  const clip=new Matrix4(),unit=new Matrix4(),worldBox=new Box3(),frustum=new Frustum();
  const stats=scene.userData.districtView={enabled:true,blocks:0,triangles:0,registered:rows.length};
  Object.assign(stats,{crop:true,ranges:0,viewCut:0,depthCut:0});
  for(const row of rows)trimRanges(row.mesh,stats,row.margin);
  function select(){
    stats.viewCut=stats.depthCut=0;
    nearby.length=0;
    for(const row of rows){
      const m=row.mesh;
      if(m.visible&&m.parent?.visible&&m.instanceMatrix?.version===row.version)nearby.push(row);
    }
  }
  function mask(renderer,camera,blocked,outer){
    if(!outer&&!stats.enabled)return;
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(clip);
    if(outer)prepareWindows(scene,camera,frustum,stats);
    if(!stats.enabled)return;
    const sun=sunlight.get(scene);
    // Reused shadow maps contain the off-camera casters already. On a
    // refresh the whole caster set still participates, including wind.
    const shadows=renderer.shadowMap.enabled&&(!sun||sun.autoUpdate||sun.needsUpdate);
    let n=0,saved=0;
    for(const {mesh,box,triangles} of nearby){
      // A caster outside the eye may still throw shadows into it.
      if(!mesh.visible||shadows&&mesh.castShadow)continue;
      const m=mesh.matrixWorld;
      const bounds=m.equals(unit)?box:worldBox.copy(box).applyMatrix4(m);
      if(frustum.intersectsBox(bounds))continue;
      if(outer&&frustum.intersectsObject(mesh)){saved+=triangles;n++}
      blocked.push(mesh);mesh.visible=false;
    }
    if(outer){stats.blocks=n;stats.triangles=saved}
  }
  return {select,mask};
}
