import {addVehicle} from './vehicle-lots.js';
// Unbranded parked cars. The three shells share the same wheelbase, trim and
// wheel meshes. Their length, stance, roofline and colour vary per bay.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export function shells(variant,moving=false){
  const skin=[],trim=[],glass=[];
  const enamel=0xffffff,tyre=0x181b1c,black=0x22252a,steel=0xa2a6a3;
  function part(group,geo,color,x=0,y=0,z=0,rot=0){
    const g=geo.index?geo.toNonIndexed():geo;
    g.rotateY(rot);g.translate(x,y,z);
    const n=g.attributes.position.count,c=new T.Color(color),tint=new Float32Array(n*3);
    for(let i=0;i<n;i++)c.toArray(tint,i*3);
    g.setAttribute('color',new T.BufferAttribute(tint,3));
    group.push(g);return g;
  }
  function slab(group,x,y,z,w,h,d,c,angle=0,r=0){
    part(group,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),c,x,y,z,angle);
  }
  // Sweep an octagonal shoulder line. Narrow the nose and rear deck.
  function contour(y,w,a,b,r){
    return [[-w+r,y,a],[w-r,y,a],[w,y,a+r],[w,y,b-r],[w-r,y,b],[-w+r,y,b],[-w,y,b-r],[-w,y,a+r]];
  }
  function join(group,levels,c){
    const verts=[],put=(a,b,c)=>verts.push(...a,...b,...c);
    for(let k=1;k<levels.length;k++){
      const p=levels[k-1],q=levels[k];
      for(let i=0;i<p.length;i++){
        const j=(i+1)%p.length;
        put(p[i],q[i],q[j]);put(q[j],p[j],p[i]);
      }
    }
    const top=levels.at(-1);
    for(let j=1;j<top.length-1;j++)put(top[0],top[j+1],top[j]);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(verts.length*2/3),2));
    geo.computeVertexNormals();
    part(group,geo,c);
  }
  const lift=variant===2?.092:0,rear=[-1.65,-1.931,-2.039][variant];
  const h=[1.416,1.477,1.649][variant],cap=[-1.018,-1.439,-1.704][variant];
  const edge=.875+lift;
  join(skin,[contour(.19+lift,.76,-2.19,2.13,.2),contour(.32+lift,.864,-2.275,2.211,.211),
    contour(.61+lift,.878,-2.266,2.21,.168),contour(.772+lift,.849,-2.198,2.116,.165),
    contour(edge,.828,-1.973,1.385,.17)],enamel);
  join(glass,[contour(edge-.004,.837,rear,1.235,.158),contour(h-.09,.688,cap,.419,.185),
    contour(h-.045,.66,cap+.077,.352,.169)],0x344855);
  join(skin,[contour(h-.059,.684,cap,.412,.186),contour(h-.013,.647,cap+.062,.335,.173),
    contour(h,.561,cap+.19,.229,.164)],enamel);
  slab(trim,0,.239+lift,0,1.617,.14,3.936,black);
  for(const s of [-1,1]){
    slab(trim,s*.866,.323+lift,0,.052,.071,1.88,black);
    // A, B, C pillars, brushed sill and door handles.
    for(const [z0,z1,w,color] of [[1.085,.244,.059,enamel],[-.192,-.212,.113,black],[rear+.144,cap+.159,.146,enamel]]){
      const p=new T.Vector3(.843*s,edge,z0),q=new T.Vector3(.686*s,h-.066,z1);
      const bar=new T.BoxGeometry(.041,p.distanceTo(q)+.025,w);
      bar.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),q.clone().sub(p).normalize()));
      part(color===enamel?skin:trim,bar,color,...p.lerp(q,.5).toArray());
    }
    slab(trim,s*.842,edge+.003,(rear+1.235)/2,.021,.027,1.08-rear,steel);
    for(const z of [-1.06,-.055])slab(trim,s*.874,.732+lift,z,.035,.031,.158,steel);
    // Rubber seals, sculpted sill and recessed wheel arches.
    for(const z of [-1.351,1.351]){
      const arch=new T.TorusGeometry(.365,.032,5,16,Math.PI).rotateY(Math.PI/2);
      part(trim,arch,black,s*.87,.33,z);
    }
    slab(trim,s*.881,.541+lift,-.203,.008,.371,.012,0x38414a);
    slab(trim,s*.885,.361+lift,0,.025,.023,1.861,steel);
    slab(trim,s*.614,.338+lift,-2.274,.258,.041,.033,0x9f211a);
    slab(trim,s*.909,edge+.041,.914,.216,.056,.083,black);
    slab(skin,s*.977,edge+.055,.905,.173,.102,.183,enamel,0,.037);
    slab(trim,s*.965,edge+.058,.809,.145,.072,.024,0x536375);
    if(!moving)for(const z of [-1.351,1.351]){
      const disk=(x,r,w,c,n=18)=>part(trim,new T.CylinderGeometry(r,r,w,n).rotateZ(Math.PI/2),c,s*x,.327,z);
      disk(.817,.328,.214,tyre);disk(.931,.223,.017,steel);disk(.942,.183,.015,0x37414a);disk(.956,.07,.02,steel,12);
      for(let i=0;i<5;i++){
        const a=i*1.257;
        part(trim,new T.BoxGeometry(.009,.057,.298).rotateX(a),steel,.956*s,.327,z);
      }
    }
    slab(trim,s*.569,.616+lift,2.192,.331,.136,.059,0xe4ebed,-s*.09);
    slab(trim,s*.571,.574+lift,2.219,.315,.023,.045,0xadc2d3,-s*.09);
    slab(trim,s*.581,.668+lift,-2.247,.397,.142,.051,0xa72524,s*.155);
    slab(trim,s*.58,.654+lift,-2.274,.236,.031,.048,0xeeb195,s*.155);
    if(variant)slab(trim,s*.566,h+.016,(cap+.196)/2,.051,.048,.29-cap,steel);
  }
  slab(trim,0,.542+lift,2.215,.772,.215,.026,black);
  for(let i=0;i<3;i++)slab(trim,0,.511+lift+i*.043,2.233,.726,.013,.018,steel);
  slab(trim,0,.352+lift,2.213,1.21,.099,.026,tyre);
  for(const z of [2.233,-2.283])slab(trim,0,.459+lift,z,.455,.153,.029,0x153452);
  // The deck and bumper remain readable from a low chase camera.
  slab(trim,0,.281+lift,-2.245,1.362,.097,.092,black);
  slab(trim,0,.292+lift,-2.298,.889,.031,.019,steel);
  slab(trim,0,.628+lift,-2.276,.8,.032,.037,0x394856);
  slab(trim,0,.631+lift,-2.298,.764,.009,.011,steel);
  slab(trim,0,.78+lift,-2.182,1.264,.026,.099,0x2a3339);
  const ring=new T.RingGeometry(.038,.049,20).rotateY(Math.PI);
  part(trim,ring,0xc8d5dc,0,.636+lift,-2.312);
  slab(trim,0,.636+lift,-2.313,.076,.012,.005,0xc8d5dc);
  // Lower rear window seal and wiper, just outside the sloped glass.
  const slope=(cap-rear)/(h-.09-edge+.004);
  const rearZ=dy=>rear+(dy+.004)*slope;
  slab(trim,0,edge+.018,rearZ(.018)-.011,1.342,.029,.052,black);
  if(variant){
    part(trim,new T.BoxGeometry(.536,.018,.026).rotateZ(.095),black,-.121,edge+.071,rearZ(.044)-.025);
    slab(trim,.113,edge+.042,rearZ(.042)-.036,.056,.049,.021,black);
    slab(skin,0,h-.029,cap+.048,1.271,.042,.184,enamel);
  }
  return [skin,glass,trim].map(parts=>mergeGeometries(parts,false));
}

export function carPark({scene},random){
  const paint=[0xe1e1dd,0xeceae5,0xadb3b6,0x3a464d,0x272b2c,0x949ea2,0x864136,0xd9dcda,0xe7e5db,0x445d71,0x4f5259];
  return (f,u,y,v,a=0)=>{
    const i=Math.floor(random()*3),color=paint[Math.floor(random()*paint.length)];
    const length=.928+.104*random(),height=.968+.052*random();
    const p=f.point(u+.093*(random()-.5),y,v+(random()-.5)*.326);
    const yaw=f.yaw+a+.054*(random()-.5);
    addVehicle(scene,'car',p,yaw+Math.PI,color,i,length,height);
  };
}
