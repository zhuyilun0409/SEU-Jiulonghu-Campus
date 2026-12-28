import assert from 'node:assert/strict';
import {CircleGeometry,PerspectiveCamera,Vector3,Vector4} from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {poolWindow,reflectionWindow} from '../src/reflection-window.js';
import {reflectScene,waterSchedule} from '../src/planar.js';

// Exercise the actual Three.js oblique camera without a display. All pixels
// which can be sampled from the pool must remain inside the cropped viewport.
// Pixel positions before and after the crop must coincide.
const camera=new PerspectiveCamera(56,16/9,.1,1000);
const plane=new Reflector(new CircleGeometry(8.907,192),{textureWidth:1280,textureHeight:720});
plane.position.set(8.45,.708,134.01);plane.rotation.set(-Math.PI/2,.063,0,'YXZ');
plane.updateMatrixWorld();
const crop=poolWindow(plane.position,8.907);
const rt=plane.getRenderTarget(),tex=plane.material.uniforms.textureMatrix.value;
const other={isReflector:true,visible:true},hidden={userData:{mirrorSkip:true},visible:true};
const scene={children:[plane,other,hidden],userData:{}};
let viewport,projection;
const renderer={
  getRenderTarget(){return null},setRenderTarget(){},
  xr:{enabled:false},shadowMap:{autoUpdate:true},state:{buffers:{depth:{setMask(){}}}},
  render(s,virtual){
    assert(!plane.visible&&!other.visible&&!hidden.visible);
    viewport=rt.viewport.clone();
    projection=virtual.projectionMatrix.clone().multiply(virtual.matrixWorldInverse).multiply(plane.matrixWorld);
  }
};
let n=0,clipped=0;
for(const w of [1280,704,393]){
  const h=w===393?852:w*9/16;
  rt.setSize(w,h);
  camera.aspect=w/h;
  for(let i=0;i<120;i++){
    const a=i*.443,r=4+i*.54;
    camera.position.copy(plane.position).add(new Vector3(r*Math.sin(a),.58+i%6,r*Math.cos(a)));
    camera.lookAt(plane.position);
    camera.rotateY(.27*Math.cos(i*.172));camera.rotateZ(.3*Math.sin(i*.333));
    camera.fov=37+i%35;camera.updateProjectionMatrix();camera.updateMatrixWorld();
    reflectScene(plane,plane.onBeforeRender,renderer,scene,camera);
    const original=tex.clone();
    reflectScene(plane,plane.onBeforeRender,renderer,scene,camera,crop);
    assert(plane.visible&&other.visible&&hidden.visible&&!rt.scissorTest);
    const {x,y,z:width,w:height}=viewport;
    if(width*height<w*h)clipped++;
    for(let t=0;t<192;t++){
      const turn=t*Math.PI/96,rad=t%2?8.907:8.907*(t%19)/19;
      const local=new Vector4(rad*Math.sin(turn),rad*Math.cos(turn),0,1);
      const ndc=local.clone().applyMatrix4(projection);
      const p=local.clone().applyMatrix4(original),q=local.clone().applyMatrix4(tex);
      if(p.w<=.1)continue;
      const u=p.x/p.w,v=p.y/p.w;
      if(Math.min(u,v,1-u,1-v)<0)continue;
      n++;
      assert(Math.abs(q.x/q.w-u)+Math.abs(q.y/q.w-v)<1e-8);
      assert(Math.abs(u*w-(x+width*(.5+.5*ndc.x/ndc.w)))<1e-5);
      assert(Math.abs(v*h-(y+height*(.5+.5*ndc.y/ndc.w)))<1e-5);
      assert(u*w>=x&&u*w<=x+width&&v*h>=y&&v*h<=y+height);
    }
  }
}
assert(n>36000&&clipped>210);

// An oversized lake polygon straddles the camera on the bridge. Compare
// against a complete virtual camera in multiple screen shapes and banks.
const windowed=reflectionWindow(.044,.082),oldWindow=reflectionWindow(.044,.082);
let shore=0,cuts=0,oldArea=0,newArea=0;
const localPoints=[[-90,-90],[90,-90],[90,90],[-90,90]].map(([x,y])=>new Vector3(x,y,0));
const worldPoints=localPoints.map(p=>p.clone().applyMatrix4(plane.matrixWorld));
const [a,b,c,d]=worldPoints;
for(const [w,h] of [[1280,720],[1440,900],[480,990],[965,569]]){
 rt.setSize(w,h);camera.aspect=w/h;
 for(let i=0;i<72;i++){
   const near=.115+i%7*.15;
   camera.near=near;camera.fov=45+(i*9)%29;
   camera.position.copy(plane.position).add(new Vector3(Math.sin(i)*3,1.6+i%9*.5,2));
   camera.rotation.set(-.052-(i%8)*.027,i*.355,.072*Math.sin(i),'YXZ');
   camera.updateProjectionMatrix();camera.updateMatrixWorld();
   reflectScene(plane,plane.onBeforeRender,renderer,scene,camera);
   const base=tex.clone();
   oldWindow.begin(camera);worldPoints.forEach(oldWindow.include);
   reflectScene(plane,plane.onBeforeRender,renderer,scene,camera,oldWindow);
   oldArea+=viewport.z*viewport.w/(w*h);
   windowed.begin(camera);windowed.triangle(a,b,c);windowed.triangle(a,c,d);
   reflectScene(plane,plane.onBeforeRender,renderer,scene,camera,windowed);
   const {x,y,z:width,w:height}=viewport;
   if(width*height<w*h)cuts++;
   newArea+=width*height/(w*h);
   for(let j=0;j<24;j++)for(let k=0;k<24;k++){
     const point=new Vector4(j*7-83,k*7-83,0,1);
     const p=point.clone().applyMatrix4(base),q=point.clone().applyMatrix4(tex);
     const u=p.x/p.w,v=p.y/p.w;
     if(p.w<near||Math.min(u,v,1-u,1-v)<0)continue;
     shore++;
     assert(Math.abs(q.x/q.w-u)+Math.abs(q.y/q.w-v)<1e-8);
     const clip=point.clone().applyMatrix4(projection);
     assert(Math.abs(u*w-x-width*(.5+.5*clip.x/clip.w))<1e-5);
     assert(Math.abs(v*h-y-height*(.5+.5*clip.y/clip.w))<1e-5);
     const lo=Math.max(0,v-.082),hi=Math.min(1,v+.082);
     assert(u*w>=x&&u*w<=x+width&&lo*h>=y&&hi*h<=y+height);
   }
 }
}
assert(shore>17000&&cuts>80&&newArea<oldArea*.91);
console.log('PASS',shore,'samples of near-plane crossings,',cuts,'clipped, viewport pixels',Math.round(newArea/oldArea*100)+'%');

// A stationary shot can wait, a discontinuity cannot. A failed visibility
// check must not advance the schedule or override a previously valid image.
const light={t:{value:0},solar:{value:{x:0,y:1}},day:{value:1},overcast:{value:0},wet:{value:0},afterHours:{value:0}};
const due=waterSchedule(plane,light),needed=()=>due(scene,camera,.055,.3);
assert(needed()&&!needed());
light.wet.value=1;assert(needed());
camera.fov++;assert(needed());
light.t.value=.04;assert(!needed());
light.t.value=.081;assert(!due(scene,camera,.055,.3,()=>false));assert(needed());
camera.position.x+=1;assert(needed());
camera.rotateY(1.1);assert(needed());
rt.setSize(130,130);assert(needed());
light.t.value=-1;assert(needed());
console.log('PASS',n,'samples in 360 projections,',clipped,'cropped views, sky/pose/lens invalidation');
plane.dispose();

// A remote wing must clear the whole inset, including its highest corner.
// Test the mask through a nested mirror pass and preserve existing culling.
const {libraryOcclusion,behindLibrary}=await import('../src/library-occlusion.js');
const box={left:-22,right:20,low:1,high:34,front:-140,back:-205};
assert(behindLibrary(box,0,3,127));
assert(!behindLibrary({...box,right:240},0,3,127));
assert(!behindLibrary({...box,high:94},0,3,127));
assert(!behindLibrary(box,0,3,-60));
const {BoxGeometry,Mesh,Scene}=await import('three');
const courtyard=new Scene(),block=new Mesh(new BoxGeometry(32,12,27,12,12,12).translate(0,7,-170));
courtyard.add(block);
libraryOcclusion(courtyard,[{mesh:block,category:3}]);
camera.position.set(0,2,118);
courtyard.onBeforeRender(renderer,courtyard,camera);assert(!block.visible);
camera.position.set(220,2,118);
courtyard.onBeforeRender(renderer,courtyard,camera);assert(block.visible);
courtyard.onAfterRender();assert(!block.visible);
courtyard.onAfterRender();assert(block.visible);
block.visible=false;courtyard.onBeforeRender(renderer,courtyard,camera);
courtyard.onAfterRender();assert(!block.visible);
block.visible=true;block.castShadow=true;camera.position.set(0,2,118);
courtyard.onBeforeRender(renderer,courtyard,camera);assert(block.visible);
courtyard.onAfterRender();
console.log('PASS wall occlusion, nested reflection, shadow casters and prior culling');
