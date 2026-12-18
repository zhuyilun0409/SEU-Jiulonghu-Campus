import {landingV} from './library-plan.js';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';

// The raised forecourt has two 44 cm outer steps. A wedged strip keeps
// their silhouette on either side while allowing both bikes and walkers up.
// Routes share the same mesh that the character controller tests against.
export function plazaRamps(scene,world){
 const positions=[],colors=[],faces=[],stone=new T.Color();
 function quad(a,b,c,d,color,solid=false){
   const base=positions.length/3;
   stone.setHex(color);
   for(const p of [a,b,c,a,c,d]){positions.push(...p);colors.push(stone.r,stone.g,stone.b)}
   if(solid)for(let j=0;j<6;j++)faces.push(base+j);
 }
 function slab(point,n,w,color){
   const surface=(x,z)=>point(x,z,0),under=(x,z)=>{const p=surface(x,z);p[1]=-.04;return p};
   for(const side of [-1,1]){
     const k=w*side;
     quad(surface(0,k),surface(1,k),under(1,k),under(0,k),0xa7a296,true);
     const u=side===-1?0:1;
     quad(surface(u,-w),surface(u,w),under(u,w),under(u,-w),0x9b968b,true);
     quad(point(0,k,.004),point(1,k,.004),point(1,k-side*.152,.004),point(0,k-side*.152,.004),0xaa9877);
   }
   quad(surface(0,-w),surface(0,w),surface(1,w),surface(1,-w),color,true);
   for(let i=1;i<n;i++){
     const u=i/n;
     quad(point(u,-w+.16,.003),point(u,w-.16,.003),point(u+.002,w-.16,.003),point(u+.002,-w+.16,.003),0x948f83);
   }
 }
 const c=Math.cos(.063),s=Math.sin(.063);
 for(const side of [-1,1]){
   const point=(t,k,rise)=>{
     const u=side*(72.81+9.56*t),v=landingV+k;
     return [u*c+v*s,.842-.701*t+rise,v*c-u*s];
   };
   slab(point,20,1.33,0xd3ccba);
   for(const t of [.061,.918])for(let i=0;i<3;i++){
     const u=t+i*.009;
     quad(point(u,-1.14,.005),point(u,1.14,.005),point(u+.004,1.14,.005),point(u+.004,-1.14,.005),0x756854);
   }
 }
 // Close the short break between the western footpath and the lakeside walk.
 slab((t,k,rise)=>[-118.46-12.92*t+.06*k,.144-.014*t+rise,101.46+.77*t+k],15,1.19,0xccc5b7);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.87}));
 mesh.name='图书馆 · 东西缓坡与湖岸连接道';mesh.receiveShadow=true;scene.add(mesh);
 world.createCollider(R.ColliderDesc.trimesh(geo.attributes.position.array,new Uint32Array(faces)));
}
