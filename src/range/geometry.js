import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const up=vec(0,1,0);
export const pi=Math.PI;
export function group(parent,x=0,y=0,z=0){
  const obj=new T.Group();obj.position.set(x,y,z);parent.add(obj);return obj;
}
export function mesh(parent,geo,material,x=0,y=0,z=0){
  const obj=new T.Mesh(geo,material);obj.position.set(x,y,z);parent.add(obj);return obj;
}
export function paint(w,h,fn){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const g=canvas.getContext('2d');fn(g,w,h);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}
// One draw per rigid part, with vertex colours instead of a material per bolt.
export function batch(){
  const pieces=[];
  function add(geometry,hex,point,rot){
    const c=new T.Color(hex);
    const geo=geometry.index?geometry.toNonIndexed():geometry;
    if(geo!==geometry)geometry.dispose();
    if(rot)geo.applyQuaternion(rot.isQuaternion?rot:new T.Quaternion().setFromEuler(new T.Euler(...rot)));
    if(point)geo.translate(...point);
    const data=new Float32Array(geo.attributes.position.count*3);
    for(let i=0;i<data.length;i+=3)c.toArray(data,i);
    geo.setAttribute('color',new T.BufferAttribute(data,3));pieces.push(geo);
  }
  function box(c,x,y,z,w,h,d,r=0,rot=null){
    add(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),c,[x,y,z],rot);
  }
  function rod(c,a,b,r,end=r,n=10){
    const v=vec(...b).sub(vec(...a)),middle=vec(...a).addScaledVector(v,.5);
    const geo=new T.CylinderGeometry(end,r,v.length(),n);
    add(geo,c,middle.toArray(),new T.Quaternion().setFromUnitVectors(up,v.normalize()));
  }
  function ball(c,x,y,z,r,h=r,d=r,rot=null){
    add(new T.SphereGeometry(1,12,8).scale(r,h,d),c,[x,y,z],rot);
  }
  function ring(c,x,y,z,r,b,rot=null){
    add(new T.TorusGeometry(r,b,8,40),c,[x,y,z],rot);
  }
  function bend(c,points,r){
    const path=new T.CatmullRomCurve3(points.map(p=>vec(...p)));
    add(new T.TubeGeometry(path,points.length*4,r,8,false),c);
  }
  function finish(parent,metalness=.14,roughness=.63,shadows=false){
    const geo=mergeGeometries(pieces);
    for(const piece of pieces)piece.dispose();
    pieces.length=0;
    const part=mesh(parent,geo,new T.MeshStandardMaterial({vertexColors:true,metalness,roughness}));
    part.castShadow=part.receiveShadow=shadows;
    return part;
  }
  return {add,box,rod,ball,ring,bend,finish};
}
