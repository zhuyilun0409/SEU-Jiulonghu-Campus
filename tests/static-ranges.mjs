import assert from 'node:assert/strict';
import {Mesh,InstancedMesh,BoxGeometry,Matrix4,Vector3,PerspectiveCamera,OrthographicCamera,Group,Frustum,Box3} from 'three';
import {trimRanges} from '../src/static-ranges.js';

const camera=new PerspectiveCamera(51,1.52,.2,600),light=new OrthographicCamera(-32,32,32,-32,1,600);
let samples=0,cut=0;
const parent=new Group(),stats={enabled:true,viewCut:0,depthCut:0,ranges:0};
const t=new Matrix4(),frustum=new Frustum(),p=new Vector3(),box=new Box3();
const gl={},scene={};
const begin=(m,c)=>c===camera?m.onBeforeRender(gl,scene,camera):m.onBeforeShadow(gl,m,camera,light);
const end=(m,c)=>c===camera?m.onAfterRender(gl,scene,camera):m.onAfterShadow(gl,m,camera,light);
for(const kind of ['plain','index','batch']){
  let g=new BoxGeometry(121,.2,7,86,2,17);
  if(kind==='plain')g=g.toNonIndexed();
  const batch=kind==='batch';
  const m=batch?new InstancedMesh(new BoxGeometry(1,3,1,3,4,3),undefined,190):new Mesh(g);
  if(batch){
    for(let i=0;i<m.count;i++)m.setMatrixAt(i,t.makeRotationY(i*.1).setPosition((i-95)*1.7,1,Math.sin(i*.17)*7));
    g=m.geometry;g.computeBoundingBox();
  }
  const orig={...g.drawRange};
  const n=batch?m.count:g.index?.count??g.attributes.position.count;
  parent.add(m);
  const r0=stats.ranges;
  trimRanges(m,stats,0);assert(stats.ranges>r0);
  const prev=cut;
  const shared=new Mesh(g);
  for(let j=0;j<74;j++){
    parent.position.set(Math.sin(j*.05)*17,0,Math.sin(j*.56)*17);
    parent.rotation.set(.03*Math.sin(j),j*.13,0);
    parent.scale.set(1+.1*Math.cos(j*.8),.7,1.35);parent.updateMatrixWorld();
    for(const c of [camera,light]){
      c.position.set(77*Math.cos(j*.3),19,22+68*Math.sin(j*.17));
      c.lookAt(140*Math.sin(j*.24),0,58*Math.cos(j*.35));c.updateMatrixWorld();
      t.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse).multiply(m.matrixWorld);
      frustum.setFromProjectionMatrix(t);
      begin(m,c);
      const a=batch?0:g.drawRange.start,b=batch?m.count:Math.min(n,a+g.drawRange.count);
      assert(a>=0&&b<=n&&a<=b);
      if(!batch)assert(a%3===0&&b%3===0);
      if(a||b<n)cut++;
      // Any removed face (not just its vertices) must be wholly outside
      // the clip volume, even for non-uniformly scaled parents.
      for(let i=0;i<n;i+=batch?1:3){
        if(i>=a&&i<b)continue;
        if(batch){m.getMatrixAt(i,t);box.copy(g.boundingBox).applyMatrix4(t)}
        else{
          box.makeEmpty();
          for(let k=0;k<3;k++)box.expandByPoint(p.fromBufferAttribute(g.attributes.position,g.index?g.index.getX(i+k):i+k));
        }
        assert(!frustum.intersectsBox(box),kind+' clipped a visible primitive');
        samples++;
      }
      end(m,c);
      assert.deepEqual(shared.geometry.drawRange,orig);
      if(batch)assert.equal(m.count,n);
    }
  }
  assert(cut>prev);
  camera.position.set(0,14,331);camera.lookAt(0,14,440);camera.updateMatrixWorld();
  const untouched=()=>{
    begin(m,camera);assert.deepEqual(g.drawRange,orig);if(batch)assert.equal(m.count,n);end(m,camera);
  };
  stats.enabled=false;untouched();stats.enabled=true;
  stats.crop=false;untouched();stats.crop=true;
  if(batch)m.instanceMatrix.needsUpdate=true;
  else if(g.index)g.index.needsUpdate=true;else g.attributes.position.needsUpdate=true;
  untouched();
  parent.remove(m);
}
const a=new Mesh(new BoxGeometry(120,8,3,120,5,12));
const custom=a.onAfterRender=()=>{};
trimRanges(a,stats);assert.equal(a.onAfterRender,custom);
assert(samples>8000&&stats.viewCut>0&&stats.depthCut>0&&stats.rangeBytes===stats.ranges*24);
console.log('3 geometries on moving parents, 444 view & shadow passes', {samples,cut,...stats});
