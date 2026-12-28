import {Box3,Frustum,Matrix4,Object3D} from 'three';

// One draw per batch. Within that batch, omit only whole groups of
// triangles that cannot reach this particular camera. The original
// buffer order, material order, physics and visibility radius are kept.
// A shadow camera often sees objects behind the player. It gets its own
// bounds test, after projection and before the actual shadow draw.
const projection=new Matrix4(),frustum=new Frustum(),transform=new Matrix4(),box=new Box3();
const base=Object3D.prototype,none=Infinity;
function chunks(mesh,step,n,margin){
  const geom=mesh.geometry;
  const pos=geom.attributes.position,indices=geom.index?.array;
  const b=new Box3(),blocks=new Float32Array(Math.ceil(n/step)*6);
  if(!geom.boundingBox)geom.computeBoundingBox();
  for(let i=0,off=0;i<n;i+=step,off+=6){
    b.makeEmpty();
    const end=Math.min(n,i+step);
    if(mesh.isInstancedMesh){
      for(let j=i;j<end;j++){
        mesh.getMatrixAt(j,transform);
        b.union(box.copy(geom.boundingBox).applyMatrix4(transform));
      }
    }else{
      for(let j=i;j<end;j++){
        const k=indices?indices[j]:j;
        const x=pos.getX(k),y=pos.getY(k),z=pos.getZ(k);
        if(x<b.min.x)b.min.x=x;if(x>b.max.x)b.max.x=x;
        if(y<b.min.y)b.min.y=y;if(y>b.max.y)b.max.y=y;
        if(z<b.min.z)b.min.z=z;if(z>b.max.z)b.max.z=z;
      }
    }
    // Two extra millimetres cover the Float32 rounding error at the
    // farthest point in this map. Round outwards even for zero padding.
    b.expandByScalar(margin+.002);
    b.min.toArray(blocks,off);b.max.toArray(blocks,off+3);
  }
  return blocks;
}

function intersects(spans,i){
  const off=6*i;
  box.min.fromArray(spans,off);box.max.fromArray(spans,off+3);
  return frustum.intersectsBox(box);
}

// A compacted proxy still uses exactly the original primitive order.
// Convert the prefix and suffix bounds to offsets in its element buffer.
const proxies=new WeakMap();
export function mappedRanges(source,proxy,offset){
  proxies.set(proxy,{source,offset});
}
export function trimRanges(mesh,stats,margin=.9){
  const geom=mesh.geometry,pos=geom.attributes.position,index=geom.index;
  const length=index?.count??pos.count,instanced=!!mesh.isInstancedMesh;
  const n=instanced?mesh.count:length,range=geom.drawRange;
  const tris=length/3*(instanced?n:1);
  if(tris<5200||range.start||range.count<length||mesh.isSkinnedMesh||mesh.morphTargetInfluences||
    mesh.onBeforeRender!==base.onBeforeRender||mesh.onAfterRender!==base.onAfterRender||
    mesh.onBeforeShadow!==base.onBeforeShadow||mesh.onAfterShadow!==base.onAfterShadow)return;
  const step=instanced?Math.max(1,Math.ceil(410*3/length),Math.ceil(n/110)):3*Math.max(360,Math.ceil(n/330));
  const spans=chunks(mesh,step,n,margin),last=spans.length/6;
  if(last<2)return;
  const matrices=mesh.instanceMatrix,version=matrices?.version,pVersion=pos.version,iVersion=index?.version;
  stats.ranges+=last;
  stats.rangeBytes=(stats.rangeBytes||0)+spans.byteLength;
  let change=false,original=none,target=range;

  function trim(camera,shadow){
    const proxy=mesh.geometry===geom?null:proxies.get(mesh.geometry);
    if(!stats.enabled||stats.crop===false||change||mesh.geometry!==geom&&proxy?.source!==geom||pos.version!==pVersion||
       index?.version!==iVersion||mesh.instanceMatrix!==matrices||matrices?.version!==version||instanced&&mesh.count!==n||
       geom.drawRange!==range||
       range.start||range.count<length||geom.index!==index||geom.attributes.position!==pos)return;
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(mesh.matrixWorld);
    frustum.setFromProjectionMatrix(projection);
    let a=0,b=last;
    while(b&&!intersects(spans,b-1))b--;
    if(!instanced)while(a<b&&!intersects(spans,a))a++;
    if(!a&&b===last)return;
    const first=a*step,lastIndex=Math.min(n,b*step),count=lastIndex-first;
    change=true;
    let removed;
    if(instanced){
      mesh.count=count;removed=(n-count)*length/3;
    }else{
      target=mesh.geometry.drawRange;original=target.count;
      target.start=proxy?proxy.offset(first):first;
      target.count=proxy?proxy.offset(lastIndex)-target.start:count;
      removed=((proxy?original:n)-target.count)/3;
    }
    if(shadow)stats.depthCut+=removed;else stats.viewCut+=removed;
  }
  function restore(){
    if(!change)return;
    if(instanced)mesh.count=n;
    else{target.start=0;target.count=original}
    change=false;
  }
  mesh.onBeforeRender=(renderer,scene,camera)=>trim(camera,false);
  mesh.onBeforeShadow=(renderer,mesh,eye,camera)=>trim(camera,true);
  mesh.onAfterRender=mesh.onAfterShadow=restore;
}
