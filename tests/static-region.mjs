import assert from 'node:assert/strict';
import {Scene,Matrix4,BoxGeometry,InstancedMesh,PerspectiveCamera,Mesh,Group,Vector3} from 'three';
import {staticRegion,districtView} from '../src/static-region.js';
import {libraryOcclusion} from '../src/library-occlusion.js';
const world=new Scene(),camera=new PerspectiveCamera(50,1.6,.11,1800);
const to=(x,y,z)=>{
  camera.lookAt(x,y,z);camera.updateMatrixWorld();
};
const geo=new BoxGeometry(240,8,3,12,12,12);
const side=new Mesh(geo);
side.position.set(0,8,60);world.add(side);staticRegion(world,side);
const batch=new Group();world.add(batch);
const lane=new InstancedMesh(new BoxGeometry(2,3,4),undefined,240);
for(let i=0;i<240;i++)lane.setMatrixAt(i,new Matrix4().makeTranslation(i-119,8,-125));
batch.add(lane);staticRegion(world,lane);
const display={shadowMap:{enabled:true}},test=districtView(world);
libraryOcclusion(world,[],test.mask);
world.updateMatrixWorld();test.select();
camera.position.set(0,6,1);
to(0,4,-50);
world.onBeforeRender(display,world,camera);
assert(!side.visible&&lane.visible);
assert.equal(world.userData.districtView.blocks,1);
// A nested glass pass looks behind the player.
to(0,6,190);
world.onBeforeRender(display,world,camera);
assert(side.visible&&!lane.visible);
world.onAfterRender();assert(!side.visible&&lane.visible);
world.onAfterRender();assert(side.visible&&lane.visible);
lane.castShadow=true;test.select();
world.onBeforeRender(display,world,camera);assert(lane.visible);
world.onAfterRender();
display.shadowMap.enabled=false;
world.onBeforeRender(display,world,camera);assert(!lane.visible);
world.onAfterRender();
lane.castShadow=false;
// Sample points strictly inside the clip volume on moving and rotated
// parent frames. Visible geometry must survive any earlier culling.
const v=new Vector3(),matrix=new Matrix4();
let views=0;
for(let j=0;j<300;j++){
  batch.position.set(Math.sin(j*.45)*36,0,Math.cos(j*.32)*19);
  batch.rotation.y=Math.sin(j*.17)*1.53;world.updateMatrixWorld();
  camera.position.set(6*Math.sin(j*.12),j%100,12);
  camera.aspect=[.55,1.2,2.23][j%3];camera.updateProjectionMatrix();
  to(Math.sin(j*.172)*115,6,Math.cos(j*.11)*120);
  test.select();world.onBeforeRender(display,world,camera);
  for(let i=0;i<240;i+=11){
    lane.getMatrixAt(i,matrix);v.setFromMatrixPosition(matrix).applyMatrix4(lane.matrixWorld);
    const eye=v.clone().applyMatrix4(camera.matrixWorldInverse);
    v.project(camera);
    if(eye.z<-.2&&Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))<1){
      views++;assert(lane.visible);
    }
  }
  world.onAfterRender();
}
assert(views>350);
console.log('PASS',views,'visible samples, 300 cameras, nested windows, off-camera shadows and moved districts');
