import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Simple middle-distance silhouette used for racks that would otherwise
// vanish in flight. A wheel has two flat rims instead of individual spokes.
export function cycleOutline(){
  const arts=[],dark=0x27292a,frame=0x4da5ca;
  function coat(g,hex){
    const color=new T.Color(hex),n=g.attributes.position.count,list=new Float32Array(n*3);
    for(let i=0;i<n;i++)color.toArray(list,i*3);
    g.setAttribute('color',new T.BufferAttribute(list,3));arts.push(g);
  }
  const rod=(p,q,c=frame,r=.026)=>{
    const a=new T.Vector3(...p),b=new T.Vector3(...q);
    const g=new T.CylinderGeometry(r,r,a.distanceTo(b),4,1,true);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize()));
    g.translate(...a.lerp(b,.5).toArray());coat(g,c);
  };
  for(const z of [-.539,.539]){
    for(const dir of [-1,1]){
      const g=new T.RingGeometry(.263,.335,12).rotateY(dir*Math.PI/2);
      g.translate(.027*dir,.329,z);coat(g,dark);
    }
    const tyre=new T.CylinderGeometry(.331,.331,.056,12,1,true).rotateZ(Math.PI/2);
    tyre.translate(0,.329,z);coat(tyre,dark);

  }
  const a=[0,.332,-.539],b=[0,.325,-.041],c=[0,.818,-.215],d=[0,.622,.352],e=[0,1.043,.204];
  for(const [u,v] of [[a,b],[a,c],[c,b],[b,d],[c,d],[[0,.332,.539],e]])rod(u,v);
  rod([-.271,1.041,.204],[.271,1.041,.204],dark,.034);
  coat(new T.BoxGeometry(.229,.089,.29).translate(0,.839,-.24),dark);
  coat(new T.BoxGeometry(.348,.2,.222).translate(0,.849,.53),0x494b4c);
  return mergeGeometries(arts,false);
}
