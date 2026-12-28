import * as T from 'three';

// Three dynamic layers regardless of how many feathers, embers and arcs
// are alive. No per-projectile material, geometry or point light. All
// vertices are already in the playing field's coordinate system.
const {sin,cos,PI,sqrt,min,max}=Math,tau=2*PI;
const colours=new Map();
function rgb(c){
 let t=colours.get(c);
 if(!t){t=new T.Color(c);colours.set(c,t)}
 return t;
}
export function ink(root,layer,cap,depth=false,blend=false){
 const geo=new T.BufferGeometry(),data=new Float32Array(7*cap);
 const buf=new T.InterleavedBuffer(data,7);buf.setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',new T.InterleavedBufferAttribute(buf,3,0));
 geo.setAttribute('color',new T.InterleavedBufferAttribute(buf,4,3));
 const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({
   vertexColors:true,side:T.DoubleSide,transparent:!depth,depthWrite:depth,
   blending:blend?T.AdditiveBlending:T.NormalBlending,toneMapped:false
 }));
 mesh.material.forceSinglePass=true;mesh.renderOrder=layer;mesh.frustumCulled=false;
 mesh.name='守灯 · '+layer;root.add(mesh);
 let i=0,peak=0;
 function at(x,y,z,c,a=1){
   const color=rgb(c);
   data[i++]=x;data[i++]=y;data[i++]=z;data[i++]=color.r;data[i++]=color.g;data[i++]=color.b;data[i++]=a;
 }
 function tri(a,b,c,k,t=1){at(a[0],a[1],a[2],k,t);at(b[0],b[1],b[2],k,t);at(c[0],c[1],c[2],k,t)}
 function facet(a,b,c,d,k,t=1){tri(a,b,c,k,t);tri(c,d,a,k,t)}
 function strip(x,z,u,v,y,w,k,a=1,tip=w,y2=y){
   const dx=u-x,dz=v-z,f=.5/max(.0001,sqrt(dx*dx+dz*dz)),m=f*dz,n=-f*dx;
   at(x+m*w,y,z+n*w,k,a);at(x-m*w,y,z-n*w,k,a);at(u+m*tip,y2,v+n*tip,k,a);
   at(x-m*w,y,z-n*w,k,a);at(u-m*tip,y2,v-n*tip,k,a);at(u+m*tip,y2,v+n*tip,k,a);
 }
 function band(x,z,r,w,k,a=1,y=.04,p=1,start=0,sides=40,fade=a){
   const n=max(3,Math.ceil(sides*p)),f=p*tau/n,u=r-w*.5,v=r+w*.5;
   let c1=cos(start),s1=sin(start);
   for(let j=1;j<=n;j++){
     const c=cos(start+f*j),s=sin(start+f*j);
     at(x+u*c1,y,z+u*s1,k,a);at(x+v*c1,y,z+v*s1,k,fade);at(x+v*c,y,z+v*s,k,fade);
     at(x+v*c,y,z+v*s,k,fade);at(x+u*c,y,z+u*s,k,a);at(x+u*c1,y,z+u*s1,k,a);
     c1=c;s1=s;
   }
 }
 // A soft spot on the platform or a vertical glint seen against the water.
 function spot(x,y,z,r,k,a,v=r,edge=0,h=0,n=14){
   let c1=1,s1=0;
   for(let j=1;j<=n;j++){
     const c=cos(tau*j/n),s=sin(tau*j/n);
     at(x,y,z,k,a);
     at(x+r*c1,y+h*s1,z+v*s1,k,edge);
     at(x+r*c,y+h*s,z+v*s,k,edge);
     c1=c;s1=s;
   }
 }
 function spark(x,y,z,r,k,a=1,d=1.5){
   for(let n=0;n<4;n++){
     const sx=n&1?-1:1,sz=n&2?-1:1;
     at(x,y,z,k,a);at(x+sx*r,y,z,k,a*.45);at(x+sx*r*.22,y,z+sz*r*.3,k,a);
     at(x,y,z,k,a);at(x,y,z+sz*r*d,k,a*.45);at(x+sx*r*.22,y,z+sz*r*.3,k,a);
   }
 }
 function flush(){
   peak=max(peak,i/7);mesh.visible=i>0;
   if(i>0){
     const limit=min(i,21*Math.floor(cap/3));
     geo.setDrawRange(0,limit/7);
     buf.clearUpdateRanges();buf.addUpdateRange(0,limit);buf.needsUpdate=true;
   }
   i=0;
 }
 return {mesh,at,tri,facet,strip,band,spot,spark,flush,get peak(){return peak}};
}
export function random(seed){
 let k=seed;
 return ()=>((k=(Math.imul(k,1664525)+1013904223)>>>0)/4294967296);
}
