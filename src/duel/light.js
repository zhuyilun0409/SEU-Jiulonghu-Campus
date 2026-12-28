import * as T from 'three';
import {vec,mesh,paint,pi,up} from '../range/geometry.js';

export function penumbra(){
  return paint(128,128,(c,w)=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'#fff');g.addColorStop(.34,'#ffffffad');g.addColorStop(1,'#ffffff00');
    c.fillStyle=g;c.fillRect(0,0,w,w);
  });
}
// Build the entire set of luminous ribbons, halos and sparks as a single
// indexed draw. Distances are world units, including on small screens.
export function lightBrush(scene){
  const geo=new T.BufferGeometry(),max=4096;
  const floats=(name,size)=>{
    const a=new T.BufferAttribute(new Float32Array(max*4*size),size);
    a.setUsage(T.DynamicDrawUsage);geo.setAttribute(name,a);return a;
  };
  const pos=floats('position',3),colors=floats('tint',4),uv=floats('uv',2);
  const indices=new Uint16Array(max*6);
  for(let i=0,j=0;i<indices.length;i+=6,j+=4)indices.set([j,j+1,j+2,j+2,j+3,j],i);
  geo.setIndex(new T.BufferAttribute(indices,1));
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:`
      attribute vec4 tint;
      varying vec4 shade;
      varying vec2 v;
      void main(){
        v=uv;shade=tint;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec4 shade;
      varying vec2 v;
      void main(){
        float d=dot(v,v);
        float a=max(0.,1.-d);
        gl_FragColor=vec4(shade.rgb,shade.a*a*a);
      }`
  });
  mat.forceSinglePass=true;
  const obj=mesh(scene,geo,mat);obj.frustumCulled=false;obj.renderOrder=12;
  const shard=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshStandardMaterial({
    metalness:.21,roughness:.29,emissive:0x122342,flatShading:true
  }),96);
  shard.frustumCulled=false;scene.add(shard);
  const basis=new T.Object3D();
  const eye=vec(),right=vec(),above=vec(),delta=vec(),p=vec(),q=vec(),prev=vec(),next=vec();
  const cache=new Map();
  let n=0,k=0,soft=false;
  function begin(camera,reduced){
    n=k=0;soft=reduced;eye.copy(camera.position);
    right.setFromMatrixColumn(camera.matrixWorld,0);
    above.setFromMatrixColumn(camera.matrixWorld,1);
  }
  function color(c){
    if(!cache.has(c))cache.set(c,new T.Color(c));
    return cache.get(c);
  }
  function quad(a,b,offset,r,c,opacity,uvY,end=r){
    if(n>=max*4)return;
    // Soft halos stack additively. Dim them more than the readable edges.
    if(soft)opacity*=uvY?.23:.63;
    const col=color(c);
    for(let i=0;i<4;i++){
      const pt=i<2?a:b,s=(i%3===0?1:-1)*(i<2?r:end);
      pos.setXYZ(n,pt.x+offset.x*s,pt.y+offset.y*s,pt.z+offset.z*s);
      uv.setXY(n,i%3===0?1:-1,i<2?-uvY:uvY);
      colors.setXYZW(n++,Math.sqrt(col.r),Math.sqrt(col.g),Math.sqrt(col.b),opacity);
    }
  }
  function line(a,b,width,c,opacity=1,end=width){
    delta.subVectors(b,a).cross(p.subVectors(eye,a)).normalize();
    quad(a,b,delta,width,c,opacity,0,end);
  }
  function dot(a,r,c,opacity=1){
    p.copy(a).addScaledVector(above,r);q.copy(a).addScaledVector(above,-r);
    quad(p,q,right,r,c,opacity,1);
  }
  function ring(o,r,w,c,alpha=1,start=0,span=pi*2,normal=up,segments=36){
    const len=Math.max(6,Math.round(segments*span/(pi*2)));
    const horizontal=normal===up;
    const b=horizontal?null:new T.Quaternion().setFromUnitVectors(up,normal);
    for(let i=0;i<=len;i++){
      const a=start+i/len*span;
      next.set(r*Math.cos(a),0,r*Math.sin(a));if(b)next.applyQuaternion(b);next.add(o);
      if(i)line(prev,next,w,c,alpha);
      prev.copy(next);
    }
  }
  function crystal(o,axis,r,len,c){
    if(k>=96)return;
    basis.position.copy(o);basis.scale.set(r,len,r);
    basis.quaternion.setFromUnitVectors(up,axis);
    basis.updateMatrix();shard.setMatrixAt(k,basis.matrix);shard.setColorAt(k++,color(c));
  }
  function finish(){
    for(const attr of [pos,colors,uv]){
      attr.clearUpdateRanges();if(n)attr.addUpdateRange(0,n*attr.itemSize);
      attr.needsUpdate=true;
    }
    geo.setDrawRange(0,n/4*6);obj.visible=!!n;
    shard.count=k;shard.visible=k>0;
    if(k)shard.instanceMatrix.needsUpdate=shard.instanceColor.needsUpdate=true;
  }
  return {begin,finish,line,dot,ring,crystal};
}
