import {Matrix4,Vector4} from 'three';

// A horizontal mirror reverses X and preserves Y. Compute a conservative
// footprint in mirror texture space, padding it for refraction and the
// bilinear taps. Isolated points without connectivity use the safe fallback.
export function reflectionWindow(dx,dy){
  const vp=new Matrix4(),p=new Vector4(),scale=new Matrix4(),restore=new Matrix4();
  const vertices=()=>Array.from({length:10},()=>new Vector4());
  const first=vertices(),other=vertices();
  const cameraCopy={projectionMatrix:new Matrix4()};
  let left,right,bottom,top,cut;
  function begin(camera){
    left=bottom=1;right=top=0;
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    cut=camera.isPerspectiveCamera&&!camera.projectionMatrix.elements[15]?camera.near*.5:0;
  }
  function include({x,y,z}){
    p.set(x,y,z,1).applyMatrix4(vp);
    extend(p);
  }
  function extend(p){
    if(p.w<=.001){
      left=bottom=0;right=top=1;
      return;
    }
    const u=.5-.5*p.x/p.w,v=.5+.5*p.y/p.w;
    if(u<left)left=u;
    if(u>right)right=u;
    if(v<bottom)bottom=v;
    if(v>top)top=v;
  }
  // Large shoreline triangles often continue underneath the eye on a
  // bridge. Stop each crossing edge halfway to the near plane, *before*
  // the perspective divide. Projective coordinates are monotone along
  // these clipped edges, so their endpoints bound every visible sample.
  // Retain a generous guard around all four sides for camera motion.
  // Without the side planes, a rolled camera can send a point kilometres
  // outside the image and falsely cover the whole vertical texture.
  function distance(v,edge){
    if(!edge)return v.w-cut;
    return 1.24*v.w+(edge===1?v.x:edge===2?-v.x:edge===3?v.y:-v.y);
  }
  function triangle(a,b,c){
    first[0].set(a.x,a.y,a.z,1).applyMatrix4(vp);
    first[1].set(b.x,b.y,b.z,1).applyMatrix4(vp);
    first[2].set(c.x,c.y,c.z,1).applyMatrix4(vp);
    let src=first,dst=other,n=3;
    for(let edge=0;cut>.002&&edge<5&&n;edge++){
      let u=src[n-1],du=distance(u,edge),length=0;
      for(let i=0;i<n;i++){
        const v=src[i],dv=distance(v,edge);
        if((du>=0)!==(dv>=0))dst[length++].lerpVectors(u,v,du/(du-dv));
        if(dv>=0)dst[length++].copy(v);
        u=v;du=dv;
      }
      const temp=src;src=dst;dst=temp;n=length;
    }
    for(let i=0;i<n;i++)extend(src[i]);
  }
  function full(){return left<=dx&&right>=1-dx&&bottom<=dy&&top>=1-dy}
  function draw(plane,pass,renderer,scene,camera){
    const target=plane.getRenderTarget(),w=target.width,h=target.height;
    const x=Math.max(0,Math.floor((left-dx)*w)),y=Math.max(0,Math.floor((bottom-dy)*h));
    const width=Math.min(w,Math.ceil((right+dx)*w))-x,height=Math.min(h,Math.ceil((top+dy)*h))-y;
    // Do not crop asymmetric stereo lenses or the degenerate edge case.
    const lens=camera.projectionMatrix.elements;
    if(width<=0||height<=0||width*height>.87*w*h||lens[8]||lens[9]||camera.viewport){
      pass.call(plane,renderer,scene,camera);
      return;
    }
    // Restrict both rasterization and the virtual camera frustum. The
    // projection used for texture lookups stays in full-frame coordinates.
    const a=width/w,b=height/h,c=x/w,d=y/h;
    scale.set(1/a,0,0,(1-a-2*c)/a, 0,1/b,0,(1-b-2*d)/b, 0,0,1,0, 0,0,0,1);
    restore.set(a,0,0,c, 0,b,0,d, 0,0,1,0, 0,0,0,1);
    cameraCopy.matrixWorld=camera.matrixWorld;
    cameraCopy.far=camera.far;
    cameraCopy.projectionMatrix.multiplyMatrices(scale,camera.projectionMatrix);
    target.scissor.set(x,y,width,height);
    target.viewport.copy(target.scissor);target.scissorTest=true;
    try{
      pass.call(plane,renderer,scene,cameraCopy);
      plane.material.uniforms.textureMatrix.value.premultiply(restore);
    }finally{
      target.viewport.set(0,0,w,h);
      target.scissor.set(0,0,w,h);target.scissorTest=false;
    }
  }
  return {begin,include,triangle,full,draw};
}

export function poolWindow(center,radius){
  const crop=reflectionWindow(.06,.119),rim=[];
  // Circumscribe the circular pool, including the very tips between samples.
  const r=(radius+.02)/Math.cos(Math.PI/16);
  for(let i=0;i<16;i++){
    const t=i*Math.PI/8;
    rim.push({x:center.x+r*Math.cos(t),y:center.y,z:center.z+r*Math.sin(t)});
  }
  return {draw(plane,pass,renderer,scene,camera){
    crop.begin(camera);
    for(const pt of rim)crop.include(pt);
    crop.draw(plane,pass,renderer,scene,camera);
  }};
}
