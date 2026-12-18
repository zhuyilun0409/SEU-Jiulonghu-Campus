import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {shallowWater} from './basin.js';
import {jetSystem} from './jets.js';
import {sprays} from './fountain-plan.js';

import {axis,campusPoint,inlay} from './library-plan.js';
import {compact} from './web-bridge.js';
const level=.708;
export const court=new T.Vector3(...campusPoint(0,level,inlay.v));

// Artist's addition at the centre of the library inlay. A shallow walk-through
// pool. A broad low coping lets the existing character controller step over.
export function fountain(scene,world,light,stream,random){
 const root=new T.Group();
 root.name='月华 · 图书馆南广场';
 root.position.copy(court);root.rotation.y=axis;scene.add(root);
 const bronze=new T.MeshStandardMaterial({color:0x89603a,metalness:.59,roughness:.31});
 const dark=new T.MeshStandardMaterial({color:0x273840,roughness:.34,metalness:.28});
 const pearl=new T.MeshStandardMaterial({color:0xe8e1c8,emissive:0xffebc8});
 const jetLamp=new T.MeshStandardMaterial({color:0xc3dadc,emissive:0xc3edff});
 const stone=new T.MeshStandardMaterial({color:0x69757a,roughness:.42});
 const tau=Math.PI*2,segments=compact?96:192;
 const tire=(r,t,y,mat,n=segments)=>{
   const m=new T.Mesh(new T.TorusGeometry(r,t,6,n),mat);
   m.rotation.x=Math.PI/2;m.position.y=y;m.receiveShadow=true;root.add(m);
 };
 function circle(radius,top,bottom,material){
   const g=new T.CylinderGeometry(radius,radius,top-bottom,segments);
   const m=new T.Mesh(g,material);m.position.y=(top+bottom)*.5;m.receiveShadow=true;root.add(m);
 }
 const border=9.565;
 circle(border,-.127,-.256,dark);
 circle(border-.058,-.024,-.143,stone);
 tire(border-.048,.013,-.068,bronze);
 const cap=new T.Mesh(new T.RingGeometry(8.874,border-.052,segments),new T.MeshStandardMaterial({color:0x46565d,roughness:.29}));
 cap.geometry.rotateX(-Math.PI/2);cap.position.y=.024;cap.receiveShadow=true;
 cap.material.onBeforeCompile=s=>{
   s.vertexShader='varying vec2 floorP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloorP=position.xz;');
   s.fragmentShader='varying vec2 floorP;uniform float day;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     float sector=atan(floorP.y,floorP.x)*7.63943727;
     float edge=abs(fract(sector)-.5);
     float r=length(floorP);
     float seam=1.-smoothstep(.001,.011+fwidth(sector),edge);
     float fleck=fract(52.982*fract(dot(floor(floorP*247.),vec2(.06711,.00584))));
     diffuseColor.rgb*=(.87+.13*fleck+.08*sin(floor(sector+.5)*39.))*(1.-seam*.75);
     float lamp=length(vec2(min(edge,.5-edge)*1.203,r-9.191));
     totalEmissiveRadiance+=(1.-day)*vec3(.049,.052,.061)*(1.-seam*.84)*exp(-5.*lamp);
   `);
   s.uniforms.day=light.day;
 };
 root.add(cap);
 for(const r of [8.897,9.037,9.35,9.473])tire(r,.011,.026,bronze);
 for(const r of [8.887,border-.065])tire(r,.027,-.002,stone);
 // A 12 cm step at the outer lip and 13 cm of water in the centre.
 world.createCollider(R.ColliderDesc.cylinder(.053,border).setTranslation(court.x,level-.18,court.z));
 for(let i=0;i<96;i++){
   const a=tau*i/96,x=9.19*Math.cos(a),z=9.19*Math.sin(a);
   world.createCollider(R.ColliderDesc.cuboid(.322,.076,.307)
     .setTranslation(court.x+Math.cos(axis)*x+Math.sin(axis)*z,level-.052,court.z+Math.cos(axis)*z-Math.sin(axis)*x)
     .setRotation(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),axis-a)));
 }
 const rows=sprays();
 function cylinders(list,material,r,h,y){
   const geo=new T.CylinderGeometry(r,r,h,compact?8:16);
   const mesh=new T.InstancedMesh(geo,material,list.length),m=new T.Matrix4();
   list.forEach(({x,z},i)=>mesh.setMatrixAt(i,m.makeTranslation(x,y,z)));
   mesh.receiveShadow=true;root.add(mesh);
 }
 const studs=Array.from({length:48},(_,i)=>({x:9.191*Math.cos(tau*i/48),z:9.191*Math.sin(tau*i/48)}));
 cylinders(studs,bronze,.127,.006,.028);
 cylinders(studs,dark,.106,.008,.031);
 cylinders(studs,pearl,.081,.006,.036);
 cylinders(rows,bronze,.079,.104,-.032);
 cylinders(rows,jetLamp,.071,.012,.018);
 cylinders(rows,dark,.036,.034,.028);
 cylinders(rows,bronze,.028,.007,.045);
 const jets=jetSystem(root,light,rows,random,compact);
 const ripples=shallowWater(scene,light,stream,court,axis,compact);
 return (pos,quality)=>{
   const d=pos.distanceTo(court);
   root.visible=d<307;
   ripples(pos,d,quality);
   if(!root.visible)return;
   pearl.emissiveIntensity=.21+2.82*(1.-light.day.value);
   jetLamp.emissiveIntensity=.19+.894*(1.-light.day.value);
   jets(d,quality);
 };
}
