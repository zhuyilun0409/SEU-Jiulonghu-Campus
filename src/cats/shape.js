import * as T from 'three';

const {sin,cos,PI}=Math,tau=2*PI;
export function group(parent,name,x=0,y=0,z=0){
 const a=new T.Group();parent.add(a);a.position.set(x,y,z);a.name=name;return a;
}
const color=new T.Color();
export function sculpt(){
 const xyz=[],tint=[],uv=[],ix=[];
 function net(columns,rows,fn,reverse=false){
  const first=xyz.length/3;
  for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
   const [x,y,z,col,u=0,v=0]=fn(i/columns,j/rows);
   xyz.push(x,y,z);uv.push(u,v);color.set(col);tint.push(color.r,color.g,color.b);
   if(!j||!i)continue;
   const a=first+j*(columns+1)+i,b=a-columns-1;
   if(reverse)ix.push(b-1,a-1,b,b,a-1,a);else ix.push(b-1,b,a-1,b,a,a-1);
  }
 }
 function oval(col,center,radius,rot=null,w=14,h=10){
  const q=rot&&new T.Quaternion().setFromEuler(new T.Euler(...rot));
  const v=new T.Vector3(),[cx,cy,cz]=center,[a,b,c]=radius;
  net(w,h,(u,t)=>{
    const lat=(t-.5)*PI,r=cos(lat),f=tau*u;
    v.set(a*sin(f)*r,b*sin(lat),c*cos(f)*r);
    if(q)v.applyQuaternion(q);
    return [cx+v.x,cy+v.y,cz+v.z,col];
  });
 }
 function rod(col,points,radius,steps,segments=7){
   const curve=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)));
   const frames=curve.computeFrenetFrames(steps);
   const spine=curve.getSpacedPoints(steps);
   net(segments,steps,(s,t)=>{
     const i=Math.round(t*steps),angle=tau*s,r=typeof radius==='number'?radius:radius(t);
     const v=spine[i].clone().addScaledVector(frames.normals[i],r*cos(angle)).addScaledVector(frames.binormals[i],r*sin(angle));
     return [v.x,v.y,v.z,typeof col==='number'?col:col(t)];
   });
 }
 function mesh(parent,material,casts=false){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
   if(material.map)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   g.setIndex(ix);g.computeVertexNormals();
   const o=new T.Mesh(g,material);o.castShadow=casts;o.receiveShadow=casts;parent.add(o);return o;
 }
 return {net,oval,rod,mesh};
}
