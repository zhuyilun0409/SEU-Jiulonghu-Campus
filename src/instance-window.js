import {Box3,Matrix4,Object3D} from 'three';

// Only for opaque draw-only lists rewritten in full by the district
// streamer. Actors, picked objects, individually edited instances,
// transparent layers and gl_InstanceID-based variation must stay out.
const state=new WeakMap(),base=Object3D.prototype,box=new Box3(),matrix=new Matrix4();
export function registerWindow(scene,mesh,prepare){
  let list=state.get(scene);
  if(!list)state.set(scene,list=[]);
  list.push({mesh,prepare});
}

// The main camera is known before the renderer uploads instance buffers.
// Pack a stable visible prefix, keeping the complete list behind it for
// shadow maps and for a reflected camera which may look the other way.
// Only the count changes during an actual draw. Never swap GPU buffers
// from the middle of a depth/colour pass.
export function prepareWindows(scene,camera,frustum,stats){
  const list=state.get(scene);
  if(!list)return;
  stats.streamCut=0;
  const enabled=stats.enabled&&stats.stream!==false;
  for(const {mesh,prepare} of list){
    if(mesh.visible)prepare(camera,frustum,stats,enabled);
  }
}
export function instanceWindow(scene,mesh,margin=.7,localMotion=0){
  const geo=mesh.geometry;
  const triangles=(geo.index?.count??geo.attributes.position.count)/3;
  if(triangles*mesh.instanceMatrix.count<5400||mesh.material.transparent||
     mesh.onBeforeRender!==base.onBeforeRender||mesh.onAfterRender!==base.onAfterRender)return;
  const source=new Box3();
  let n=0,capacity=0,version=-1,tintVersion=-1,count=0,cropped=false,ordered=true,eye=null,summary;
  let bounds,mask,matrices,colors;
  function refill(mat,color){
    n=mesh.count;
    if(n>capacity||color&&!colors){
      capacity=Math.max(n,capacity*2,8);
      bounds=new Float32Array(capacity*6);
      mask=new Uint8Array(capacity);
      matrices=new Float32Array(capacity*16);
      if(color)colors=new Float32Array(capacity*3);
    }
    if(!geo.boundingBox)geo.computeBoundingBox();
    source.copy(geo.boundingBox).expandByScalar(localMotion);
    matrices.set(mat.array.subarray(0,16*n));
    if(color)colors.set(color.array.subarray(0,3*n));
    for(let j=0;j<n;j++){
      mesh.getMatrixAt(j,matrix);
      box.copy(source).applyMatrix4(matrix).applyMatrix4(mesh.matrixWorld).expandByScalar(margin+.002);
      box.min.toArray(bounds,j*6);box.max.toArray(bounds,j*6+3);
      mask[j]=1;
    }
    ordered=true;version=mat.version;tintVersion=color?.version;
  }
  function dirty(attribute,width){
    attribute.clearUpdateRanges();attribute.addUpdateRange(0,n*width);
    attribute.needsUpdate=true;
  }
  function update(camera,frustum,stats,enabled){
    eye=null;
    if(mesh.count*triangles<5400||mesh.geometry!==geo)return;
    const mat=mesh.instanceMatrix,color=mesh.instanceColor;
    if(n!==mesh.count||version!==mat.version||color?.version!==tintVersion)refill(mat,color);
    if(!enabled&&ordered)return;
    let changed=false;
    count=0;
    for(let j=0;j<n;j++){
      box.min.fromArray(bounds,6*j);box.max.fromArray(bounds,6*j+3);
      const show=(!enabled||frustum.intersectsBox(box))?1:0;
      if(show!==mask[j]){changed=true;mask[j]=show}
      count+=show;
    }
    eye=camera;summary=stats;
    if(!changed)return;
    let left=0,right=count;
    // Keep matrix/colour pairs together. Normal camera movement within
    // the same visible set costs no buffer write or allocation.
    let same=true;
    for(let j=0;j<n;j++){
      const k=mask[j]?left++:right++;
      if(k!==j){same=false;break}
    }
    if(same&&ordered)return;
    ordered=same;
    left=0;right=count;
    for(let j=0;j<n;j++){
      const k=mask[j]?left++:right++;
      for(let d=0;d<16;d++)mat.array[k*16+d]=matrices[j*16+d];
      if(color)for(let d=0;d<3;d++)color.array[k*3+d]=colors[j*3+d];
    }
    dirty(mat,16);if(color)dirty(color,3);
    version=mat.version;tintVersion=color?.version;
  }
  registerWindow(scene,mesh,update);
  mesh.onBeforeRender=(renderer,world,camera)=>{
    if(camera!==eye||mesh.count!==n||count===n||version!==mesh.instanceMatrix.version)return;
    cropped=true;mesh.count=count;
    summary.streamCut+=(n-count)*triangles;
  };
  mesh.onAfterRender=()=>{if(cropped){mesh.count=n;cropped=false}};
}
