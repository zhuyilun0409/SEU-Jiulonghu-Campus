import {Vector3,Quaternion,Box3,Matrix4,Frustum} from 'three';

import {reflectionWindow} from './reflection-window.js';

// A pond may be inside the frustum yet completely behind a courtyard or bank.
// Use the ordinary opaque water draw to test depth, without drawing a proxy,
// fetching pixels or waiting for the GPU. Never suppress the water itself.
export function waterVisibility(mesh,enabled){
  const prepare=mesh.onBeforeRender,finish=mesh.onAfterRender;
  const pending=[],pool=[];
  let current=null,measured=null,frame=0,context=null,owner=null;
  const lastPos=new Vector3(),lastRot=new Quaternion();
  let lastPass=-Infinity;
  mesh.renderOrder=2; // Resolve opaque occluders first. Spray is transparent.
  function forget(){
    pool.length=pending.length=0;
    current=measured=null;
  }
  function allocate(gl){
    const query=gl.createQuery();
    return query&&{query,pos:new Vector3(),rot:new Quaternion(),frame:-1};
  }
  function dispose(){
    if(!context)return;
    owner.removeEventListener('webglcontextlost',forget);
    if(!context.isContextLost()){
      for(const test of [...pending,...pool])context.deleteQuery(test.query);
    }
    forget();context=owner=null;
  }
  mesh.addEventListener('removed',dispose);
  mesh.onBeforeRender=function(renderer,scene,camera){
    frame++;
    const gl=renderer.getContext();
    if(!enabled()||!gl.createQuery||gl.isContextLost()){
      if(measured)pool.push(measured);
      measured=null;lastPass=-Infinity;
      return prepare.apply(this,arguments);
    }
    if(context!==gl){
      dispose();context=gl;owner=renderer.domElement;
      owner.addEventListener('webglcontextlost',forget);
    }
    // At most three outstanding frames. Read only results which are ready.
    while(pending.length&&gl.getQueryParameter(pending[0].query,gl.QUERY_RESULT_AVAILABLE)){
      const test=pending.shift();
      const hidden=!gl.getQueryParameter(test.query,gl.QUERY_RESULT);
      if(measured)pool.push(measured);
      measured=test;test.hidden=hidden;
    }
    // A warp, rotation, new lens or change in viewing height invalidates
    // old evidence. When in doubt, fall back to the regular planar pass.
    const skip=measured?.hidden&&frame-measured.frame<=4&&
      measured.aspect===camera.aspect&&measured.fov===camera.fov&&
      measured.pos.distanceToSquared(camera.position)<.64&&
      Math.abs(measured.rot.dot(camera.quaternion))>.99948;
    // Bound the age and the total movement of the cached projection,
    // even over many small steps. This also catches a newly revealed bank
    // while a previous query is still travelling back from the GPU.
    if(!skip||frame-lastPass>=20||lastPos.distanceToSquared(camera.position)>.64||
       Math.abs(lastRot.dot(camera.quaternion))<.9984){
      prepare.apply(this,arguments);
      lastPass=frame;lastPos.copy(camera.position);lastRot.copy(camera.quaternion);
    }
    if(pending.length>=3)return;
    current=pool.pop()||allocate(gl);
    if(!current)return;
    current.frame=frame;current.aspect=camera.aspect;current.fov=camera.fov;
    current.pos.copy(camera.position);current.rot.copy(camera.quaternion);
    gl.beginQuery(gl.ANY_SAMPLES_PASSED,current.query);
  };
  mesh.onAfterRender=function(){
    if(current){
      context.endQuery(context.ANY_SAMPLES_PASSED);
      pending.push(current);current=null;
    }
    finish.apply(this,arguments);
  };
}

// Both editions use the same triangulated shore. Local boxes are a broad
// phase only. Containment and shortest distances still use mesh triangles.
// Include all vertices, even for triangles larger than the grouping grid.
export function lakeBounds(triangles){
  const cells=new Map();
  for(const tri of triangles){
    const {a,b,c}=tri;
    const key=Math.floor((a.x+b.x+c.x)/60)+4096*Math.floor((a.z+b.z+c.z)/60);
    if(!cells.has(key))cells.set(key,{box:new Box3(),list:[]});
    const {box,list}=cells.get(key);
    box.expandByPoint(a).expandByPoint(b).expandByPoint(c);
    list.push(tri);
  }
  const entries=Array.from(cells.values());
  for(const item of entries)item.box.expandByScalar(.017);
  const probe=new Vector3(),clip=new Matrix4(),frustum=new Frustum();
  const crop=reflectionWindow(.044,.082);
  return {
    crop,
    visible(camera){
      crop.begin(camera);
      let visible=false;
      clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(clip,camera.coordinateSystem,camera.reversedDepth);
      for(const {box,list} of entries){
        if(!frustum.intersectsBox(box))continue;
        // If the entire cell is on the wrong side of any plane, none of
        // its water pixels can contribute. Reject slivers at the edge too.
        for(const {a,b,c} of list){
          let outside=false;
          for(const plane of frustum.planes){
            if(plane.distanceToPoint(a)<-.017&&plane.distanceToPoint(b)<-.017&&plane.distanceToPoint(c)<-.017){
              outside=true;break;
            }
          }
          if(outside)continue;
          visible=true;
          crop.include(a);crop.include(b);crop.include(c);
          if(crop.full())return true;
        }
      }
      return visible;
    },
    distance(point){
      let nearest=Infinity;
      for(const {box,list} of entries){
        if(box.clampPoint(point,probe).distanceToSquared(point)>=nearest)continue;
        for(const tri of list)nearest=Math.min(nearest,tri.closestPointToPoint(point,probe).distanceToSquared(point));
      }
      return Math.sqrt(nearest);
    }
  };
}
