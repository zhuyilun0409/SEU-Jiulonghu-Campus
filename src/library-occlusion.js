import {cos,sin} from './library-plan.js';

// The continuous southern curtain wall is at v=46.50, from .14 to 24.96.
// Its two solid stair towers extend it to ±65.05. Inset all edges and
// project the whole bounds of a remote block, never just its centre.
export function behindLibrary(box,eyeU,eyeY,eyeV){
  if(eyeV<=48.5||box.front>=45.9)return false;
  for(let i=0;i<2;i++){
    const k=(eyeV-46.5)/(eyeV-(i?box.front:box.back));
    const x=(1-k)*eyeU,y=(1-k)*eyeY;
    if(x+k*box.left< -64||x+k*box.right>64||
       y+k*box.low<.28||y+k*box.high>24.56)return false;
  }
  return true;
}

function localBounds(mesh){
  const p=mesh.geometry.attributes.position.array;
  let left=Infinity,right=-Infinity,back=Infinity,front=-Infinity,low=Infinity,high=-Infinity;
  for(let i=0;i<p.length;i+=3){
    const u=cos*p[i]-sin*p[i+2],h=p[i+1],v=sin*p[i]+cos*p[i+2];
    left=Math.min(left,u);right=Math.max(right,u);
    back=Math.min(back,v);front=Math.max(front,v);
    high=Math.max(high,h);low=Math.min(low,h);
  }
  return {mesh,left:left-.3,right:right+.3,back:back-.3,front:front+.3,low:low-.12,high:high+.3};
}

export function libraryOcclusion(scene,chunks,mask,blocks){
  // Only static campus meshes use coordinates baked into world space.
  const buildings=chunks.filter(({mesh,category})=>
    category>=3&&category!==9&&mesh.geometry.index?.count>3000
  ).map(({mesh})=>localBounds(mesh)).filter(row=>row.front<45.9);
  const before=scene.onBeforeRender,after=scene.onAfterRender;
  const stack=[],spare=[];
  const stats=scene.userData.libraryOcclusion={blocks:0,triangles:0};
  scene.onBeforeRender=function(renderer,world,camera){
    before.apply(this,arguments);
    // A glass or water pass can look around a different edge of the wall.
    // Restore the outer pass before testing its virtual camera independently.
    if(!stack.length)blocks?.select();
    else if(stack.length===1)blocks?.restore();
    if(stack.length)for(const mesh of stack.at(-1))mesh.visible=true;
    const blocked=spare.pop()||[];
    stack.push(blocked);
    const {x,y,z}=camera.position;
    const u=cos*x-sin*z,v=sin*x+cos*z;
    let saved=0;
    if(v>48.5&&v<530&&Math.abs(u)<270&&y<105){
      for(const row of buildings){
        const mesh=row.mesh;
        if(!mesh.visible||mesh.castShadow||!behindLibrary(row,u,y,v))continue;
        blocked.push(mesh);mesh.visible=false;
        saved+=mesh.geometry.index.count/3;
      }
    }
    if(stack.length===1){stats.blocks=blocked.length;stats.triangles=saved}
    mask?.(renderer,camera,blocked,stack.length===1);
    if(stack.length===1)blocks?.apply(camera);
  };
  scene.onAfterRender=function(){
    if(stack.length===1)blocks?.end();
    const blocked=stack.pop();
    if(stack.length===1)blocks?.resume();
    for(const mesh of blocked)mesh.visible=true;
    blocked.length=0;spare.push(blocked);
    if(stack.length)for(const mesh of stack.at(-1))mesh.visible=false;
    after.apply(this,arguments);
  };
}
