import {northEntry,northGate} from './north-arrival.js';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {title,fan,roman} from './lettering.js';

// North is the arrival gate. The other three viewpoints face out from campus.
const northeast=['东北门',1008,-691,-.68,'NORTHEAST GATE',18];
export const entrances=[
  ['东门',1019.4,66.9,-1.513,'EAST GATE',22],
  ['西门',-690,174.7,1.513,'WEST GATE',23],
  northGate,
  northeast
];
// The diagonal edge of the original lake mesh extends under the approach.
// Only the new paved surfaces mask water, including on the light web build.
const approachWidth=12.8,streetWidth=115;
const [,gateX,gateZ,gateYaw]=northeast,c=Math.cos(gateYaw),s=Math.sin(gateYaw);
export function onNortheastStreet(x,z){
  const dx=x-gateX,dz=z-gateZ;
  if(Math.abs(dx)>68||Math.abs(dz)>68)return false;
  const v=dx*s+dz*c,u=Math.abs(dx*c-dz*s);
  return v>=-31.5&&v<=-6.5&&u<=(v<=-14?streetWidth:approachWidth)/2;
}
export const gatePlaces=entrances.map(([label,x,z,yaw,,dist])=>label===northGate[0]?northEntry:[label,x+dist*Math.sin(yaw),z+dist*Math.cos(yaw),yaw]);

export function inApproach(x,z,margin=0){
  return entrances.some(([name,u,v,a,,distance])=>{
    const local=(x-u)*Math.cos(a)-(z-v)*Math.sin(a);
    const along=(x-u)*Math.sin(a)+(z-v)*Math.cos(a);
    return Math.abs(local)<(name==='东北门'?6:5)+margin&&along>=(name==='北门'?-13:-3)&&along<distance+6;
  });
}

export function clearGateTrees(p,ids,materials){
  // Move the complete tree, including the leaf sample positions and its shadow.
  for(let i=0;i+38<ids.length;i+=39){
    if(materials[ids[i]][0]!=='Wood')continue;
    const x=p[3*i],z=p[3*i+2];
    if(!inApproach(x,z,3))continue;
    const dx=x>965&&z<0?-14:x>350&&z<0?-11:0;
    const dz=dx?0:12;
    for(let j=i;j<i+39;j++){p[3*j]+=dx;p[3*j+2]+=dz}
  }
}

function gateSign(name,english){
  const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=256;
  const c=canvas.getContext('2d');
  c.fillStyle='#ffe1a0';
  title(c,'东南大学',438,121,773,170,28);
  c.fillRect(857,46,3,164);
  title(c,name,1194,94,514,115,28);
  c.fillStyle='#fff3d3';title(c,english,1194,191,502,34,8,roman,600);
  for(const x of [925,1465])fan(c,x,107,34,'#fcda98');
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshBasicMaterial({map,alphaTest:.32});
}

export function buildGates(scene,world){
  const tiltAxis=new T.Vector3(1,0,0),stone=0xc5c2b7,steel=0x334344,base=0x696f71,brass=0xb88e51;
  const masonry=new T.MeshStandardMaterial({vertexColors:true,roughness:.75});
  const lit=new T.MeshBasicMaterial({color:0xffe6ab});
  for(const [label,x,z,yaw,english] of entrances){
    const west=label==='西门',foot=label==='东北门',north=label==='北门';
    const root=new T.Group();root.name='校门 · '+label;
    root.position.set(x,.196,z);root.rotation.y=yaw;scene.add(root);
    const batch=[],lights=[];
    function solidBox(u,y,v,w,h,d,tilt=0){
      const p=new T.Vector3(u,y,v).applyQuaternion(root.quaternion).add(root.position);
      const q=tilt?root.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(tiltAxis,tilt)):root.quaternion;
      world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(p.x,p.y,p.z).setRotation(q));
    }
    function box(color,u,y,v,w,h,d,solid=false,tilt=0){
      const shape=new T.BoxGeometry(w,h,d);
      if(tilt)shape.rotateX(tilt);
      shape.translate(u,y,v);
      if(color===null)lights.push(shape);
      else{
        const tint=new T.Color(color),colors=new Float32Array(shape.attributes.position.count*3);
        for(let j=0;j<colors.length;j+=3)tint.toArray(colors,j);
        shape.setAttribute('color',new T.BufferAttribute(colors,3));batch.push(shape);
      }
      // A small overlap at both ends avoids a ray-sized gap between
      // adjacent rotated colliders at kilometre-scale world coordinates.
      if(solid)solidBox(u,y,v,w,h,d+(tilt ? .08 : 0),tilt);
    }
    const span=west?7.45:foot?4.9:north?9.25:10.55;
    const high=west?9.4:foot?4.94:north?7.6:6.86;
    const depth=foot?2.6:3.6;
    // Each landing is inset from the edge of the playable terrain.
    const middle=foot?8.5:1,length=foot?30:11;
    box(0xa29f98,0,-.16,middle,span*2+3,.32,length,true);
    for(let i=-Math.floor(span);i<=span;i++)box(0x7f817f,i,.001,middle,.014,.003,length);
    // Outside the navigable campus only a short strip of street is modelled.
    box(0x6c8049,0,-.53,-27,122,.34,41);
    if(foot){
      // Run a single shallow ramp from the gate apron to the road. Tilt
      // both the visible slab and its support around their top midpoint.
      const rise=.12,run=7.5,tilt=-Math.atan2(rise,run);
      box(0x99978f,0,-rise/2-.1*Math.cos(tilt),-10.25-.1*Math.sin(tilt),
        approachWidth,.2,Math.hypot(run,rise),true,tilt);
      box(0x555963,0,-rise-.1,-21.25,streetWidth,.2,14.5,true);
      box(0xb0aca0,0,-rise-.07,-30,streetWidth,.2,3.04,true);
      for(let j=-6;j<=6;j++)if(j)box(0xe8e0d1,j*8,-rise+.003,-21.25,3.7,.006,.17);
      for(let j=-4;j<=4;j++)box(0xe8e0d1,.88*j,-rise+.003,-21.25,.46,.006,13.5);
    }else{
      box(0x555963,0,-.35,-21,115,.14,14);
      box(0xb0aca0,0,-.33,-30,114,.2,3);
      box(0x696a68,0,-.26,-8,15,.15,13);
      for(let j=-6;j<=6;j++)box(0xe8e0d1,j*8,-.273,-21,3.7,.014,.17);
      for(let j=-4;j<=4;j++)box(0xe8e0d1,.88*j,-.272,-18,.46,.016,5.4);
    }
    if(north){
      // The source terrain ends diagonally just behind the student's feet.
      // Carry the two sidewalks through to the crossing rather than leaving
      // a visible cut in the street when looking back or using a tall phone.
      box(0x777d62,0,-.31,-10.47,45,.19,8.62,true);
      box(0x555963,.99,-.142,-21.07,115,.172,14.26);
      solidBox(.99,-.142,-19.97,22.68,.172,12.06);
      for(const j of [-6,-5,-4,-3,-2,-1,1,2,3,4,5,6])box(0xe8e0d1,j*8,-.049,-21.08,3.7,.011,.17);
      for(let j=-4;j<=4;j++)box(0xe8e0d1,.88*j,-.049,-18.415,.46,.011,5.16);
      box(0x535860,.98,-.065,-12.32,11.71,.182,3.431,true);
      box(0xdfdbcd,.98,.03,-13.26,11.36,.007,.202);
      box(0xe9e6d5,.98,.03,-11.698,.095,.007,2.71);
      for(const side of [-1,1]){
        const edge=.98+side*5.882,middle=edge+side*1.322;
        box(0xc2beb5,middle,-.147,-10.584,2.79,.207,7.047,true);
        box(0xb0b0a9,edge,-.116,-10.57,.152,.201,7.079,true);
        for(let j=0;j<=10;j++)box(0x939690,middle,-.042,-7.211-.682*j,2.642,.005,.016);
        box(0xc6a462,edge+side*1.024,-.037,-10.57,.345,.012,6.994);
        for(let j=-1;j<=1;j++)box(0xd0ad68,edge+side*1.024+j*.094,-.027,-10.59,.036,.012,6.951);
        box(0xf1ebd9,edge-side*.255,.031,-12.201,.099,.009,3.174);
        for(let i=0;i<6;i++)box(0xaba79b,edge+side*2.88,-.139,-7.6-i*1.21,.21,.157,1.199);
      }
    }
    const sign=gateSign(label,english);
    const plaque=foot?6.5:west?10.8:12;
    const h=plaque/6;
    box(base,0,high-.12,0,2*span+2,.58,depth+.65,false);
    box(stone,0,high+.26,0,2*span+2.27,.27,depth+.91);
    box(steel,0,high+.444,0,2*span+2.31,.115,depth+.99);
    box(stone,0,high-.86,0,2*span+.64,1.14,depth);
    // Match the full cap and both projecting sign faces, including their
    // bottom trim. Rays under the eaves must hit the same surface we draw.
    solidBox(0,high+.046,0,2*span+2.31,.912,depth+.99);
    solidBox(0,high-.91,0,2*span+.64,1.05,depth);
    const lip=high-.581-h;
    solidBox(0,(lip+high-.39)/2,0,plaque+.32,high-.39-lip,depth+.45);
    if(north){
      // Close the soffit between the two back-to-back signs.
      box(0x273839,0,high-1.974,0,plaque+.31,1.106,depth+.034);
      for(let j=-5;j<=5;j++)box(steel,j,high-2.532,0,.027,.018,depth);
      for(const x of [-4.4,-1.47,1.47,4.4]){
        box(steel,x,high-2.544,0,.51,.051,.33);
        box(null,x,high-2.573,0,.36,.021,.2);
      }
    }
    for(const d of [-1,1]){
      const at=d*span;
      box(stone,at,high*.5,0,1.36,high,depth+.44,true);
      box(base,at,.42,0,1.53,.96,depth+.58);
      for(let j=1;j<high;j+=.83)box(0x8f8b82,at,j,0,1.365,.023,depth+.452);
      box(steel,at-d*.59,high*.5,0,.21,high-.9,depth+.54);
      box(brass,at-d*.59,high*.5,0,.06,high-1.4,depth+.58);
      if(west){
        box(stone,d*3.3,3.74,0,1.12,7.48,2.12,true);
        box(base,d*3.3,.26,0,1.21,.56,2.23);
        box(stone,d*11.8,5.47,0,7.3,1.14,2.55,true);
        box(stone,d*15,2.5,0,1.32,5,2.6,true);
      }
      const y=high-.45-h*.5;
      box(0x1a3235,0,y,d*(depth*.5+.079),plaque+.32,h+.15,.218);
      for(const k of [-1,1])box(brass,0,y+k*(h*.5+.044),d*(depth*.5+.198),plaque+.22,.048,.05);
      const face=new T.Mesh(new T.PlaneGeometry(plaque,h),sign);
      face.position.set(0,y,d*(depth*.5+.205));face.rotation.y=d>0?0:Math.PI;root.add(face);
      box(null,0,y-h*.5-.116,d*(depth*.5+.077),plaque,.045,.14);
      for(let i=0;i<3;i++){
        const u=d*(foot?2.4:west?5.96:6.25),v=(i-1)*2.33;
        box(steel,u,.46,v,.21,.92,.21,true);box(null,u,.768,v,.219,.12,.219);
      }
      if(!foot){
        const u=d*(west?12.35:span+4.83);
        box(base,u,.33,0,7,.69,.65,true);
        for(let i=-10;i<=10;i++)box(steel,u+i*.326,1.47,0,.063,1.78,.08);
        box(steel,u,2.22,0,7,.085,.12);
      }
    }
    for(const [parts,material] of [[batch,masonry],[lights,lit]]){
      const mesh=new T.Mesh(mergeGeometries(parts),material);
      mesh.castShadow=mesh.receiveShadow=material===masonry;root.add(mesh);
      for(const g of parts)g.dispose();
    }
  }
}
