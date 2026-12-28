import {Group,Scene,BoxGeometry,InstancedMesh,Matrix4,Frustum,PerspectiveCamera,Color,Box3} from 'three';
import assert from 'node:assert/strict';
import {prepareWindows,instanceWindow} from '../src/instance-window.js';

const scene=new Scene(),camera=new PerspectiveCamera(52,1.4,.2,630),mirror=camera.clone();
const stats={enabled:true};
const mesh=new InstancedMesh(new BoxGeometry(1,2,1.6,4,3,5),undefined,292);
mesh.geometry.computeBoundingBox();
const group=new Group();group.add(mesh);scene.add(group);
const mat=new Matrix4(),tint=new Color(),clip=new Matrix4(),f=new Frustum(),box=new Box3();
instanceWindow(scene,mesh,.8);
let total=0,rejected=0,stable=0;
for(const n of [15,81,270,179,52,2,226]){
  mesh.count=n;
  for(let i=0;i<n;i++){
    mesh.setMatrixAt(i,mat.makeRotationY(i).setPosition(Math.sin(i*41.2)*82,i%6,Math.cos(i*11.2)*72));
    mesh.setColorAt(i,tint.setRGB((i+1)/512,.5,.75));
  }
  mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
  const source=mesh.instanceMatrix.array.slice(0,n*16);
  const read=(length,eye)=>{
    const seen=[];
    for(let j=0;j<length;j++){
      mesh.getColorAt(j,tint);
      const k=Math.round(tint.r*512)-1;
      assert(k>=0&&k<n);
      for(let d=0;d<16;d++)assert.equal(mesh.instanceMatrix.array[16*j+d],source[16*k+d]);
      if(eye&&j)assert(k>seen[j-1],'Relative order changed');
      seen.push(k);
    }
    return seen;
  };
  for(let frame=0;frame<76;frame++){
    stats.enabled=frame%9!==0;
    camera.position.set(43*Math.sin(frame*.082),2,58);
    camera.lookAt(120*Math.sin(frame*.45),4,98*Math.cos(frame*.44));camera.updateMatrixWorld();
    f.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    scene.updateMatrixWorld();
    const prepare=()=>prepareWindows(scene,camera,f,stats);
    prepare();
    const version=mesh.instanceMatrix.version;
    prepare();
    assert.equal(mesh.instanceMatrix.version,version);stable++;
    mesh.onBeforeRender({},scene,mirror);
    assert.equal(mesh.count,n);
    assert.equal(new Set(read(n)).size,n);
    mesh.onAfterRender();
    mesh.onBeforeRender({},scene,camera);
    const seen=new Set(read(mesh.count,true));
    if(!stats.enabled)assert.equal(mesh.count,n);
    for(let i=0;i<n;i++){
      total++;
      if(seen.has(i))continue;
      box.copy(mesh.geometry.boundingBox).applyMatrix4(mat.fromArray(source,i*16)).expandByScalar(.8);
      assert(!f.intersectsBox(box));rejected++;
    }
    mesh.onAfterRender();assert.equal(mesh.count,n);
  }
}
assert(rejected>10000);
console.log({total,rejected,stable});
