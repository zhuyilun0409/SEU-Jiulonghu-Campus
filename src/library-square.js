import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {axis,benchU,benchV,terraces,campusPoint,westTrees,inlay} from './library-plan.js';
import {bayWalk} from './bay-walk.js';
import {courtStone} from './court-stone.js';
import {lawnSigns} from './lawn-sign.js';

const planters=[-180.6,-160.4,-139.6,-118.32,-98.4,-93.38,-84.2,-57.95,-48.68,-34.35,-26.48,25.14,33.42,43.68,53.23,79.18,88.62,114.12,123.48];

// The clipped foliage is part of the campus wind system. Keep it in the
// planting batches, separate from the solid limestone rims and the lamp casings.
export function plantCourt(bed,tree){
  for(const side of [-1,1]){
    for(const [x,w] of terraces(side)){
      bed(side*x,99.34,1.55,w,2.94,.78,0x54782c);
      bed(side*x,110.68,1.027,w,3.09,.75,0x5a852c);
    }
    for(const [x,w] of terraces(side,true)){
      bed(side*x,126.68,.578,w,2.32,.58,0x51782f,true);
      bed(side*x,139.77,.578,w,2.33,.62,0x507733);
    }
  }
  for(const x of planters)bed(x,144.32,(Math.abs(x)>74?.14:.39)+.446,1.64,1.63,.906,0x416529);
  // Leave the transverse paths and the bridge mouths clear.
  for(const [i,x] of westTrees.entries()){
    tree(x,126.33,8.5+Math.sin(11*i)*.95,8.76);
    tree(x-.35,137.86,5.31+Math.cos(17*i)*.71,5.96);
  }
}

export function librarySquare(scene,world,light,planting,seats){
  const group=new T.Group();
  group.name='李文正图书馆 · 南广场和中央草坪';group.rotation.y=axis;scene.add(group);
  const paving=courtStone(group,world,light),bank=bayWalk(group,world,light);
  const marks=lawnSigns(group,world,light,planting);
  const masonry=[],glass=[],night=new T.MeshStandardMaterial({emissive:0xffdd9f,roughness:.22});
  const spin=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),axis);
  function box(x,y,z,w,h,d,tone,glow=false){
    const t=new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z);
    (glow?glass:masonry).push([t,new T.Color(tone)]);
  }
  function trough(x,z,floor,width,depth,height){
    box(x,floor+height*.48,z,width-.09,height,depth-.06,0x908a80);
    box(x,floor+height-.035,z,width+.09,.09,depth+.085,0xdbd5c9);
    world.createCollider(R.ColliderDesc.cuboid(width/2,height/2,depth/2)
      .setTranslation(...campusPoint(x,floor+height/2,z)).setRotation(spin));
  }
  for(const u of planters){
    const base=Math.abs(u)>74?.14:.39;
    trough(u,144.32,base,1.71,1.68,.445);
    box(u,base+.114,144.32,1.74,.057,1.715,0x716e63);
    const [x,,z]=campusPoint(u,0,144.32);planting.shade(x,z,2.01);
  }
  for(const side of [-1,1]){
    for(const [x,w] of terraces(side)){
      trough(side*x,99.34,1.36,w+.23,3.15,.189);
      trough(side*x,110.68,.83,w+.29,3.28,.192);
      for(const [v,level] of [[99.34,2.34],[110.68,1.78]]){
        const number=6;
        for(let j=0;j<number;j++){
          const u=side*(x+(j-(number-1)/2)*(w-4.4)/(number-1));
          // Small floodlights line the hedges rather than floating point
          // lights. Their pools share the district irradiance texture.
          box(u,level+.133,v,.138,.59,.135,0x37413e);
          box(u,level+.475,v,.636,.421,.258,0x202b29);
          box(u,level+.481,v-.132,.53,.337,.028,0xffebbf,true);
          box(u,level+.485,v+.143,.408,.196,.075,0x394442);
          const [px,,pz]=campusPoint(u,0,v-1.64);
          planting.shine(px,pz,3.22);
        }
      }
    }
    for(const [x,w] of terraces(side,true)){
      for(const v of [126.68,139.77])trough(side*x,v,.39,w+.22,2.5,.181);
    }
    for(const x of benchU){
      for(const place of [-.54,.54]){
        const point=new T.Vector3(...campusPoint(x*side+place,.398,benchV));
        seats.push({point,yaw:axis,facing:axis+Math.PI});
      }
      box(side*x,.787,benchV+.196,1.93,.028,.105,0xffdca0,true);
      const [px,,pz]=campusPoint(side*x,0,benchV+.54);
      planting.shine(px,pz,2.236);
    }
    // Embedded brass markers in the square / circle boundary.
    for(let i=0;i<8;i++){
      const a=(i+.52)*.249;
      const x=side*Math.sin(a)*19.06,v=inlay.v+Math.cos(a)*19.06;
      box(x,.489,v,.349,.035,.349,0x544c43);
      box(x,.515,v,.196,.024,.196,0xffe9b7,true);
      const [px,,pz]=campusPoint(x,0,v);planting.shine(px,pz,1.526);
    }
  }
  const unit=new T.BoxGeometry();
  function batch(name,rows,material){
    const mesh=new T.InstancedMesh(unit,material,rows.length);
    rows.forEach(([m,c],j)=>{mesh.setMatrixAt(j,m);mesh.setColorAt(j,c)});
    mesh.name=name;mesh.receiveShadow=true;group.add(mesh);
    return mesh;
  }
  const blocks=batch('月牙湾 · 桥头花器与绿篱射灯',masonry,new T.MeshStandardMaterial({roughness:.74}));
  const lenses=batch('月牙湾 · 地灯与灯罩',glass,night);
  const center=new T.Vector3(...campusPoint(-31,0,118));
  return (position,quality)=>{
    const distance=position.distanceTo(center),range=[350,546,852][quality];
    group.visible=distance<range+171;
    if(!group.visible)return;
    marks(position,range);
    paving.visible=distance<range+81;
    bank.visible=distance<range+134;
    blocks.visible=distance<range+17;
    blocks.castShadow=distance<213;
    lenses.visible=distance<394;
    night.emissiveIntensity=.039+.995*(1-light.day.value);
  };
}
