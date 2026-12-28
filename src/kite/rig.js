import * as T from 'three';
import {field,flightX,flightY} from './model.js';
import {drawFabric,outlineForShape,anchorUV} from './cloth.js';
import {pieces} from '../party/art.js';
import {kitePose} from './pose.js';
/*
 * A kite is made from a curved cloth sail, bamboo spars and fabric tails.
 * Keeping the artwork on the sail means that a kite designed in the workshop
 * still appears in the 3D activity without turning the sail into a flat card.
 */

function designTexture(d,size){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  drawFabric(canvas.getContext('2d'),d,canvas.width);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  return texture;
}

const localPoint=(u,v,width,height,z=0)=>new T.Vector3((u-.5)*width,(.5-v)*height,z);

function createFabric(design,size){
  const outline=outlineForShape(design.shape),width=5.55,height=5.55;
  const center=localPoint(.5,.5,width,height,.17),vertices=[center.x,center.y,center.z],uvs=[.5,.5];
  outline.forEach(([u,v],index)=>{
    const edge=localPoint(u,v,width,height,index%2?.025:.008);
    vertices.push(edge.x,edge.y,edge.z);uvs.push(u,1-v);
  });
  const indices=[];
  for(let i=0;i<outline.length;i++){const next=(i+1)%outline.length;indices.push(0,1+next,1+i)}
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);geometry.computeVertexNormals();
  geometry.attributes.position.setUsage(T.DynamicDrawUsage);geometry.attributes.normal.setUsage(T.DynamicDrawUsage);
  const tex=designTexture(design,size);
  const material=new T.MeshStandardMaterial({map:tex,roughness:.86,metalness:0,side:T.DoubleSide,
    emissive:0xfffaf1,emissiveMap:tex,emissiveIntensity:.37});
  const mesh=new T.Mesh(geometry,material);mesh.name='有弧度的风筝布面';
  return {mesh,geometry,material,width,height,outline};
}

function createHardware(fabric,kite){
  const frame=pieces(),dir=new T.Vector3(),middle=new T.Vector3(),q=new T.Quaternion(),up=new T.Vector3(0,1,0);
  function beam(a,b,radius,color){
    dir.copy(b).sub(a);middle.copy(b).add(a).multiplyScalar(.5);
    const rod=new T.CylinderGeometry(radius,radius,dir.length(),7,1,false);
    q.setFromUnitVectors(up,dir.normalize());
    frame.add(rod.applyQuaternion(q).translate(middle.x,middle.y,middle.z),color);
  }
  const point=([u,v],z)=>localPoint(u,v,fabric.width,fabric.height,z);
  const edge=fabric.outline.map(p=>point(p,.042));
  for(let i=0;i<edge.length;i++)beam(edge[i],edge[(i+1)%edge.length],.029,0x673e28);
  const [a,b]=anchorUV(kite.shape),top=point(a,.096),bottom=point(b,.096);
  beam(top,bottom,.032,0xb97d40);
  const span=kite.shape==='butterfly'?5:1;
  const wing=point(fabric.outline[span],.11);
  const hub=point([.5,.5],.175);
  beam(wing,hub,.033,0xb97d40);wing.x*=-1;beam(wing,hub,.033,0xb97d40);
  frame.add(new T.SphereGeometry(.089,10,7).translate(0,0,.19),0x8c5533);
  frame.add(new T.SphereGeometry(.092,10,7).translate(bottom.x,bottom.y,.135),0x9e5430);
  const group=new T.Mesh(frame.geometry(),new T.MeshStandardMaterial({vertexColors:true,roughness:.72}));
  group.name='竹骨与布边';return {group,top,bottom};
}

function createRibbon({width,length,phase,color,offset=0,anchor,segments=18}){
  const geometry=new T.BufferGeometry(),positions=new Float32Array((segments+1)*2*3),uvs=new Float32Array((segments+1)*2*2),indices=[];
  for(let i=0;i<=segments;i++){
    const t=i/segments;uvs[i*4]=0;uvs[i*4+1]=1-t;uvs[i*4+2]=1;uvs[i*4+3]=1-t;
    if(i<segments){const a=i*2,b=a+2;indices.push(a,b,a+1,b,b+1,a+1)}
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);
  const material=new T.MeshStandardMaterial({color,roughness:.92,metalness:0,side:T.DoubleSide});
  const mesh=new T.Mesh(geometry,material);mesh.name='分段布尾';mesh.userData={width,length,phase,offset,segments,anchor};
  mesh.frustumCulled=false;geometry.attributes.position.setUsage(T.DynamicDrawUsage);
  return {mesh,geometry,material};
}

function updateRibbon(ribbon,time,wind){
  const {width,length,phase,offset,segments,anchor}=ribbon.mesh.userData;
  const positions=ribbon.geometry.attributes.position.array;
  for(let i=0;i<=segments;i++){
    const t=i/segments;
    const wave=Math.sin(time*1.7+phase+t*6.2)*(.055+t*.30);
    const windWave=wind*(t*t)*.9;
    const x=(offset+wave)*Math.min(1,t*5)+windWave;
    const y=anchor-t*length+Math.sin(time*1.2+phase+t*4)*.055*t;
    const z=.15+Math.sin(time*1.45+phase+t*5.1)*(.025+t*.11);
    const taper=1-t*.25,w=width*taper;
    const base=i*6;positions[base]=x-w/2;positions[base+1]=y;positions[base+2]=z;positions[base+3]=x+w/2;positions[base+4]=y;positions[base+5]=z;
  }
  ribbon.geometry.attributes.position.needsUpdate=true;ribbon.geometry.computeVertexNormals();
}

// The same 3D sail, IK poses and slack line are used for both the
// controlled player and nearby classmates. Remote sails use smaller maps.
export function kiteRig(scene,actor,yaw,kite,guest=false){
  const root=new T.Group();root.name=guest?'好友 · 放风筝':'九龙湖 · 三维风筝活动';scene.add(root);
  const fabric=createFabric(kite,guest?320:768),hardware=createHardware(fabric,kite);
  const sailGroup=new T.Group();sailGroup.name='风筝布面与骨架';sailGroup.add(fabric.mesh,hardware.group);root.add(sailGroup);
  const tailGroup=new T.Group();tailGroup.name='风筝布尾';
  const start=hardware.bottom.y,tailLength=(.72+.93*kite.tailLength)*fabric.height*.5;
  const tails=[
    createRibbon({width:.25,length:tailLength,anchor:start,phase:.2,color:kite.tail,offset:0}),
    createRibbon({width:.12,length:tailLength*.81,anchor:start,phase:2.1,color:kite.base,offset:-.13}),
    createRibbon({width:.11,length:tailLength*.88,anchor:start,phase:4.25,color:'#e5ad52',offset:.14})
  ];
  tails.forEach(({mesh})=>tailGroup.add(mesh));
  root.add(tailGroup);
  const lineMaterial=new T.LineBasicMaterial({color:0xfff1cb,transparent:true,opacity:.88});
  const stringGeometry=new T.BufferGeometry(),string=new T.Line(stringGeometry,lineMaterial);scene.add(string);
  const towLocal=localPoint(.5,.61,fabric.width,fabric.height,.21);
  const bridleGeometry=new T.BufferGeometry().setFromPoints([hardware.top.clone().lerp(towLocal,.30),towLocal,hardware.bottom.clone().lerp(towLocal,.47)]);
  const bridle=new T.Line(bridleGeometry,new T.LineBasicMaterial({color:0xeadcb7,transparent:true,opacity:.78}));root.add(bridle);
  const reelGroup=new T.Group();reelGroup.name='放风筝线轮';
  const reelWood=new T.MeshStandardMaterial({color:0x70442d,roughness:.72,metalness:.02}),reelGold=new T.MeshStandardMaterial({color:0xe0ae52,roughness:.58,metalness:.08});
  const reelCore=new T.Mesh(new T.CylinderGeometry(.035,.035,.045,12),reelWood),reelLeft=new T.Mesh(new T.CylinderGeometry(.064,.064,.012,12),reelGold),reelRight=new T.Mesh(new T.CylinderGeometry(.064,.064,.012,12),reelGold);
  reelCore.rotation.z=reelLeft.rotation.z=reelRight.rotation.z=Math.PI/2;reelLeft.position.x=-.027;reelRight.position.x=.027;reelGroup.add(reelCore,reelLeft,reelRight);scene.add(reelGroup);
  const pose=kitePose(actor,yaw),lineStart=new T.Vector3(),towWorld=new T.Vector3(),point=new T.Vector3();
  const thread=new T.BufferAttribute(new Float32Array(33),3).setUsage(T.DynamicDrawUsage);
  stringGeometry.setAttribute('position',thread);string.frustumCulled=false;
  const back=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw)),side=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
  const plane=new T.Vector3(),up=new T.Vector3(0,1,0);
  const worldPosition=(x,y)=>point.copy(plane).addScaledVector(side,flightX(x)).addScaledVector(up,flightY(y));
  root.scale.setScalar(.76);
  function updateThread(game,time){
    root.localToWorld(towWorld.copy(towLocal));
    // The first span unwinds from the reel to the lifted hand, followed
    // by a wind-bent catenary to the bridle. The buffer is reused.
    thread.setXYZ(0,reelGroup.position.x,reelGroup.position.y,reelGroup.position.z);
    for(let i=0;i<10;i++){
      const f=i/9,k=4*f*(1-f);
      point.copy(lineStart).lerp(towWorld,f);
      point.x+=k*(game.wind*1.34+.074*Math.sin(time*1.9+f*2));
      point.y-=k*(.19+.23*(1-game.stability)+.019*Math.sin(time*1.68));
      point.z+=k*Math.sin(time*1.32+f)*.117;
      thread.setXYZ(i+1,point.x,point.y,point.z);
    }
    thread.needsUpdate=true;
  }
  function show(on){
    root.visible=string.visible=reelGroup.visible=on;
  }
  function fly(game,input,time,step,anchor,camera,view){
    plane.copy(anchor).addScaledVector(back,-field.depth);
    const p=worldPosition(game.x,game.y);
    root.position.copy(p);root.rotation.y=yaw+Math.sin(time*.62)*.14;
    root.rotation.x=Math.sin(time*.86+1.1)*.045;root.rotation.z=Math.sin(time*.74)*.105-game.vx*.5;
    sailGroup.rotation.y=Math.sin(time*1.05)*.025;sailGroup.rotation.z=Math.sin(time*.92+1)*.018;
    const attr=fabric.geometry.attributes.position;
    attr.setZ(0,.173+Math.sin(time*2.15)*.067);attr.needsUpdate=true;fabric.geometry.computeVertexNormals();
    for(const tail of tails)updateRibbon(tail,time,game.wind);
    actor.root.position.copy(anchor);
    pose(game,input,time,step,lineStart,reelGroup.position);
    view?.(step);reelGroup.quaternion.copy(camera.quaternion);reelGroup.rotateZ(Math.PI/2);
    updateThread(game,time);
  }
  function dispose(gate){
    const resources=new Set();
    for(const obj of [root,string,reelGroup,gate]){
      if(!obj)continue;
      obj.removeFromParent();
      obj.traverse(child=>{
        if(child.geometry)resources.add(child.geometry);
        if(child.material){resources.add(child.material);if(child.material.map)resources.add(child.material.map)}
        if(child.isInstancedMesh)child.dispose();
      });
    }
    for(const item of resources)item.dispose();
  }
  return {root,fly,show,dispose,worldPosition};
}
