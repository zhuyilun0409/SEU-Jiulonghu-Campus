import {tagFloor} from './step-ground.js';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {ink} from './calligraphy.js';
import artwork from '../assets/axis-letters.json';

// Southern end of the axis garden. #1948 faces south. In the ground-level
// photograph the library is behind this court, so the lettering faces the gate.
export const sealStation=680.9;
const verge=u=>700.9-.01785*u*u;
const walk=u=>680.9-15.35*Math.exp(-u*u/286);
const stand=u=>verge(u)-2.91;

function imprint(ground){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const g=canvas.getContext('2d');
  g.fillStyle=ground?'#d2caba':'#b70d21';g.fillRect(0,0,512,512);
  g.fillStyle=ground?'#817968':'#fff9ec';
  ink(g,'东南大学校标',256,256,492,492);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

// Use the measured outlines, including counters. Return a single geometry for
// both halves of the arc and share the same outline for repeated characters.
function characters(ctx,f){
  const {type,put,solidBox,frame,planting}=ctx;
  const {yaw,point}=f,parts=[];
  for(const [i,ch] of Array.from('为党育人为国育才').entries()){
    const x=[-11.05,-8.34,-5.67,-3.04,3.04,5.67,8.34,11.05][i];
    const z=stand(x),a=Math.atan(.0357*x);
    const width=ch==='人'?1.74:ch==='才'?1.42:1.53,h=1.68;
    const [outer,...holes]=artwork.glyphs[ch].map(ring=>{
      const points=[];
      for(let k=0;k<ring.length;k+=2)points.push(new T.Vector2((ring[k]/1000-.5)*width,(1-ring[k+1]/1000)*h));
      return points;
    });
    const shape=new T.Shape(outer);
    shape.holes=holes.map(loop=>{
      // Open the shadowed counters slightly to compensate for the return
      // hidden inside the low-angle photograph.
      const center=new T.Box2().setFromPoints(loop).getCenter(new T.Vector2());
      for(const p of loop)p.sub(center).multiply(new T.Vector2(1.065,1.195)).add(center);
      return new T.Path(loop);
    });
    const geo=new T.ExtrudeGeometry(shape,{depth:.147,bevelEnabled:false});
    const normals=geo.attributes.normal,colors=new Float32Array(normals.count*3);
    for(let j=0;j<normals.count;j++){
      const rim=normals.getY(j)*.17;
      const value=normals.getZ(j)>.97?1:.37+rim;
      colors.fill(value,j*3,j*3+3);
    }
    geo.setAttribute('color',new T.BufferAttribute(colors,3));
    geo.clearGroups();geo.translate(0,0,-.074);geo.rotateY(a);geo.translate(x,0,z-stand(0));
    parts.push(geo);
    const p=point(x,0,z),local=frame(p.x,p.z,yaw+a);
    solidBox(local,0,1.21,0,width,2.04,.258);
    for(const s of [-1,1]){
      put('构件',local.point(s*.42,.54,-.076),yaw+a,.053,.68,.063,0x751622);
      put('构件',local.point(s*.42,.24,-.076),yaw+a,.226,.08,.286,0x5d554d);
    }
    put('构件',local.point(0,.752,-.089),yaw+a,1.06,.054,.043,0x851521);
    planting.shade(p.x,p.z,1.3);
  }
  const enamel=new T.MeshStandardMaterial({color:0xb9141c,vertexColors:true,metalness:.143,roughness:.428,emissive:0x280810});
  type('南门圆庭 · 为党育人 为国育才',mergeGeometries(parts),enamel,276);
  put('南门圆庭 · 为党育人 为国育才',point(0,.48,stand(0)),yaw,1,1,1,0xffffff);
  const seal=imprint(false),panel=new T.CylinderGeometry(.5,.5,1,96).rotateX(Math.PI/2);
  type('南门圆庭 · 校标底座',panel,new T.MeshStandardMaterial({color:0x9f121c,roughness:.44}),304);
  type('南门圆庭 · 正面校标',new T.CircleGeometry(.5,96),new T.MeshStandardMaterial({
    map:seal,emissiveMap:seal,emissive:0x715f52,roughness:.34
  }),264);
  put('南门圆庭 · 校标底座',point(0,1.41,stand(0)),yaw,2.39,2.39,.37,0xffffff);
  put('南门圆庭 · 正面校标',point(0,1.41,stand(0)+.19),yaw,2.29,2.29,1,0xffffff);
  solidBox(f,0,1.41,stand(0),2.21,2.36,.383);
}

// A ruled strip gives the grass verge and the transverse path matching edges.
// Only the support surface needs a collision shape. The other strips are flush.
function strip(low,high,span=32.8){
  const xyz=[],uv=[],index=[];
  for(let i=0;i<=96;i++){
    const u=span*(i/48-1),j=i*2;
    for(const z of [low(u),high(u)]){
      xyz.push(u,0,z-sealStation);
      uv.push(u,z-sealStation);
    }
    if(i)index.push(j-2,j-1,j,j-1,j+1,j);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(index);geo.computeVertexNormals();
  return geo;
}

export function southRotunda(ctx,f,paths){
  const {light,world,put,type,solidBox,frame,planting}=ctx;
  const {yaw,point}=f;
  const grass=strip(()=>663.71,verge);
  const floor=(name,mesh,y,mat,style,color=0xffffff)=>{
    type(name,mesh,mat,616,0,false,style);
    put(name,point(0,y,sealStation),yaw,1,1,1,color);
  };
  floor('南门圆庭 · 弧形草坡',grass,.216,new T.MeshStandardMaterial({map:light.peachLawn.value}),'turf',0x738442);
  const slope=world.createCollider(R.ColliderDesc.trimesh(grass.attributes.position.array,new Uint32Array(grass.index.array))
    .setTranslation(...point(0,.216,sealStation).toArray()).setRotation(f.rot));
  tagFloor(slope,'grass');
  const stone=()=>new T.MeshStandardMaterial({map:light.libraryPaving.value,roughness:.82});
  floor('南门圆庭 · 青石横道',strip(x=>walk(x)-1.31,x=>walk(x)+1.31),.228,stone(),'stone',0x524d52);
  floor('南门圆庭 · 外弧石缘',strip(x=>verge(x)-.23,x=>verge(x)+.55),.229,stone(),'stone',0xdad5cc);
  const along=[];
  for(let j=0;j<=56;j++){
    const x=32*(j/28-1),p=point(x,0,walk(x));along.push([p.x,p.z]);
  }
  paths.push(along);
  for(const side of [-1,1]){
    const x=side*5.09;
    put('中轴石径',point(x,.214,667.74),yaw-side*.47,3.12,.034,5.63,0xf1ebdb);
  }
  const rim=new T.RingGeometry(3.39,4.28,96).rotateX(-Math.PI/2);
  floor('南门圆庭 · 校标草环',rim,.257,new T.MeshStandardMaterial({map:light.peachLawn.value}),'turf',0x697c3b);
  floor('南门圆庭 · 石刻校标',new T.CircleGeometry(3.41,96).rotateX(-Math.PI/2),.268,
    new T.MeshStandardMaterial({map:imprint(true),roughness:.62}),'');
  for(let k=-6;k<=6;k++){
    const t=k*Math.PI/9,x=11.74*Math.sin(t),z=sealStation+11.74*Math.cos(t);
    const p=point(x,.413,z);
    put('构件',p,yaw+t,.77,.342,.59,0xada99f);
    put('构件',point(x,.598,z),yaw+t,.785,.047,.603,0xd5d0c4);
    solidBox(frame(p.x,p.z,yaw+t),0,.416,0,.77,.402,.59);
  }
  characters(ctx,f);
  for(let k=-4;k<=4;k++){
    const x=k*5.275,z=verge(x)-1.235;
    const p=point(x,.526,z);
    put('构件',p,yaw,.119,.641,.119,0x323938);
    put('灯',point(x,.83,z),yaw,.129,.126,.129,0xffedbc);
    put('构件',point(x,.92,z),yaw,.155,.071,.155,0x22292c);
    for(const y of [.748,.815])put('构件',point(x,y,z),yaw,.143,.022,.143,0x4c504c);
    planting.shine(p.x,p.z,4.47);
  }
}
