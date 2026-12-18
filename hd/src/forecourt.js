import {campusPoint,benchU,benchV} from '../../src/library-plan.js';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {southPlaza} from './map.js';

export function forecourts(scene,world){
  const box=new T.BoxGeometry();
  const pieces=new Map(),o=new T.Object3D(),a=.063;
  const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),a);
  const matrix=(x,y,z,w,h,d)=>{
    o.position.set(x,y,z);o.quaternion.copy(q);o.scale.set(w,h,d);o.updateMatrix();
    return o.matrix;
  };
  function item(geo,color,x,y,z,w,h,d,solid=false){
    if(!pieces.has(geo))pieces.set(geo,[]);
    pieces.get(geo).push([matrix(x,y,z,w,h,d).clone(),new T.Color(color)]);
    if(solid)world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z).setRotation(q));
  }
  const stone=0xc7c4b8,slate=0x34424b;
  // Extend just the paved approach in front of the existing south gate.
  const {x,z,width,depth}=southPlaza;
  const pavement=new T.Mesh(new T.BoxGeometry(width,.22,depth),new T.MeshStandardMaterial({color:0xb5aaa3}));
  pavement.position.set(x,-.055,z);pavement.quaternion.copy(q);pavement.receiveShadow=true;
  pavement.name='南门 · 门前广场';scene.add(pavement);
  world.createCollider(R.ColliderDesc.cuboid(width/2,.11,depth/2).setTranslation(x,-.055,z).setRotation(q));
  const local=(u,v)=>[x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)];
  for(let i=-20;i<=20;i++){
    const [px,pz]=local(3*i,0);item(box,0x958f89,px,.056,pz,.024,.002,depth);
  }
  for(let i=-10;i<=10;i++){
    const [px,pz]=local(0,3*i);item(box,0x958f89,px,.056,pz,width,.002,.024);
  }
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const [px,pz]=local(side*43,-18+i*16);
      item(box,stone,px,.26,pz,10,.44,15.9,true);
      item(box,0x365630,px,.74,pz,9.76,.64,15.6);
    }
    // Slatted seats face the central lawn. Keep the staircase and central axis open.
    for(const u of benchU){
      const seat=(color,dx,dy,dz,w,h,d,solid)=>item(box,color,...campusPoint(side*u+dx,.398+dy,benchV+dz),w,h,d,solid);
      for(const dx of [-.87,.87]){
        seat(slate,dx,.23,0,.097,.45,.52);
        seat(slate,dx,.61,-.24,.07,.65,.07);
      }
      for(let j=0;j<5;j++)seat(j%2?0x975836:0xb36d3e,0,.47,j*.105-.21,2.3,.058,.09);
      for(let j=0;j<3;j++)seat(0xa86236,0,.64+j*.11,-.2,2.3,.092,.062);
      seat(slate,0,.411,0,2.16,.056,.45,true);
      seat(slate,0,.68,-.255,1.84,.05,.06,true);
    }
  }
  const mat=new T.MeshStandardMaterial({roughness:.85,flatShading:true});
  for(const [geo,items] of pieces){
    const m=new T.InstancedMesh(geo,mat,items.length);
    items.forEach(([transform,color],i)=>{m.setMatrixAt(i,transform);m.setColorAt(i,color)});
    m.castShadow=m.receiveShadow=true;scene.add(m);
  }
}
