import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// A continuous laminated deck. The two upturned ends each need their own
// vertices. Triangulating the entire outline and then lifting its perimeter
// incorrectly bows the two triangles directly under the shoes.
function laminate(y,h){
  const p=[],index=[],zStops=[];
  for(let j=0;j<=72;j++)zStops.push(-.467+.934*j/72);
  for(let j=0;j<zStops.length;j++){
    const z=zStops[j],end=Math.max(0,Math.abs(z)-.328);
    const w=.12*Math.sqrt(Math.max(.001,1-(end/.14)**2));
    const kick=Math.max(0,Math.abs(z)-.311)**2*2.21;
    const v=y+kick;
    p.push(-w,v,z,w,v,z,-w,v+h,z,w,v+h,z);
    const i=j*4;
    if(j){
      index.push(i-2,i,i-4, i,i-2,i+2, i-3,i+1,i-1,i-1,i+1,i+3);
      index.push(i-4,i-3,i,i,i-3,i+1,i-2,i+2,i-1,i-1,i+2,i+3);
    }
  }
  const a=p.length/3-4;index.push(0,2,1,1,2,3,a,a+1,a+2,a+1,a+3,a+2);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));geometry.setIndex(index);geometry.computeVertexNormals();return geometry;
}
export function skateboard(parent){
  const root=new T.Group(),wheels=[];
  parent.add(root);root.visible=false;root.name='滑板';
  const deck=[],axles=[],rolling=[];
  function piece(batch,geo,color,x=0,y=0,z=0){
    const g=geo.index?geo.toNonIndexed():geo;
    g.deleteAttribute('uv');g.translate(x,y,z);
    const a=new Float32Array(g.attributes.position.count*3),c=new T.Color(color);
    for(let j=0;j<a.length;j+=3)c.toArray(a,j);
    g.setAttribute('color',new T.BufferAttribute(a,3));batch.push(g);
  }
  const bar=(batch,c,x,y,z,w,h,d)=>piece(batch,new T.BoxGeometry(w,h,d),c,x,y,z);
  const stud=(batch,c,x,y,z,r,len)=>piece(batch,new T.CylinderGeometry(r,r,len,12),c,x,y,z);
  const nut=(batch,c,x,y,z,r,len,n=12)=>piece(batch,new T.CylinderGeometry(r,r,len,n).rotateZ(-Math.PI/2),c,x,y,z);
  const merge=(batch,roughness=.59,metalness=.09)=>{
    const m=new T.Mesh(mergeGeometries(batch),new T.MeshStandardMaterial({vertexColors:true,roughness,metalness}));
    for(const g of batch)g.dispose();
    root.add(m);m.castShadow=m.receiveShadow=true;return m;
  };
  for(const [color,y,h] of [[0x086b67,.089,.004],[0xde9856,.093,.005],[0x5c3824,.098,.002],[0xffcd84,.1,.006],[0x252933,.106,.008]])
    piece(deck,laminate(y,h),color);
  // A continuous zig-zag stripe follows the same motif as the bridge.
  const bend=[[-.12,.012],[-.075,.012],[-.075,-.028],[-.015,-.028],[-.015,.028],[.054,.028],[.054,-.012],[.12,-.012]];
  for(let i=1;i<bend.length;i++){
    const [x,z]=bend[i-1],[a,b]=bend[i];
    bar(deck,0xe5af55,(a+x)/2,.11435,(b+z)/2,Math.abs(a-x)+.006,.00063,Math.abs(z-b)+.006);
  }
  for(const d of [-1,1]){
    const z=d*.292;
    nut(axles,0x9aadb2,0,.043,z,.014,.227);
    bar(axles,0x596263,0,.082,z,.083,.012,.064);
    stud(axles,0xa6b0b0,0,.064,z,.018,.04);
    stud(axles,0x4d8e72,0,.061,z,.024,.012);
    for(const x of [-.029,.029])for(const a of [-.022,.022]){
      stud(deck,0x737982,x,.1143,z+a,.0048,.0016);
      stud(deck,0x2f3c46,x,.1152,z+a,.0022,.0003);
    }
    const c=d<0?0x52b9ac:0xeca047;
    bar(deck,c,0,.1144,z*.766,.236,.0006,.005);
    bar(deck,c,0,.1144,z*.799,.236,.0006,.002);
  }
  for(const d of [-1,1]){
    nut(rolling,0xeabd68,d*.106,0,0,.043,.052,32);
    nut(rolling,0xa9622f,d*.133,0,0,.028,.003,24);
    nut(rolling,0x373d42,d*.135,0,0,.018,.004,18);
    nut(rolling,0xb7c0c7,d*.139,0,0,.008,.008,6);
    bar(rolling,0xf6f6ec,d*.133,0,.033,.002,.004,.011);
    bar(rolling,0x175952,d*.133,0,-.033,.002,.007,.011);
  }
  const grip=merge(deck,.78,0),base=merge(axles,.38,.51);
  const front=merge(rolling),rear=front.clone();root.add(rear);
  for(const [i,w] of [front,rear].entries()){
    w.position.set(0,.043,i?.292:-.292);
    w.name=i?'滑板 · 后轮':'滑板 · 前轮';w.rotation.order='ZYX';wheels.push(w);
  }
  return (active,dt,speed,lean,rise)=>{
    root.visible=active;
    if(!active)return;
    for(const [i,w] of wheels.entries()){
      w.rotation.x=(w.rotation.x-dt*speed/.043)%(Math.PI*2);
      w.rotation.y=(i?1:-1)*lean*.36;
    }
    root.rotation.z=lean*.38;
    root.rotation.x=T.MathUtils.clamp(rise*.047,-.16,.22);
    // Trucks articulate so both wheels meet the pavement in a carve.
    base.rotation.z=-root.rotation.z*.68;
    grip.rotation.z=0;
    for(const w of wheels)w.rotation.z=-root.rotation.z;
  };
}
