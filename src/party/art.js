import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function panelTexture(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  paint(c.getContext('2d'),w,h);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}
export function label(parent,w,h,map,x,y,z,yaw=0){
  const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  o.position.set(x,y,z);o.rotation.y=yaw;parent.add(o);return o;
}
export function pieces(){
  const parts=[];
  const add=(geometry,tint)=>{
    const g=geometry.index?geometry.toNonIndexed():geometry;
    if(g!==geometry)geometry.dispose();
    const count=g.attributes.position.count,rgb=new Float32Array(count*3),color=new T.Color(tint);
    for(let i=0;i<count;i++)color.toArray(rgb,i*3);
    g.setAttribute('color',new T.BufferAttribute(rgb,3));
    g.deleteAttribute('uv');
    parts.push(g);
  };
  const box=(x,y,z,w,h,d,c,a=0)=>add(new T.BoxGeometry(w,h,d).rotateX(a).translate(x,y,z),c);
  const round=(x,y,z,r,b,h,c,n=18)=>add(new T.CylinderGeometry(r,b,h,n).translate(x,y,z),c);
  function geometry(){
    const out=mergeGeometries(parts);parts.forEach(g=>g.dispose());parts.length=0;return out;
  }
  function solid(parent,name){
    const mesh=new T.Mesh(geometry(),new T.MeshStandardMaterial({vertexColors:true,roughness:.76}));
    mesh.receiveShadow=mesh.castShadow=true;mesh.name=name;parent.add(mesh);return mesh;
  }
  return {box,add,round,geometry,solid};
}
export function blob(){
  const map=panelTexture(96,96,ctx=>{
    const g=ctx.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,'#102032a6');g.addColorStop(.51,'#1224355f');g.addColorStop(1,'#12243500');
    ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
  });
  return new T.MeshBasicMaterial({map,depthWrite:false,transparent:true});
}
export function ring(color){
  const mesh=new T.Mesh(new T.RingGeometry(.94,1,56),new T.MeshBasicMaterial({color,transparent:true,opacity:.88,depthWrite:false}));
  mesh.rotation.x=-Math.PI/2;
  return mesh;
}
