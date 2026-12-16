// Unbranded parked cars. The three shells share the same wheelbase, trim and
// wheel meshes. Their length, stance, roofline and colour vary per bay.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

function shells(variant){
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
    slab(trim,s*.909,edge+.041,.914,.216,.056,.083,black);
    slab(skin,s*.977,edge+.055,.905,.173,.102,.183,enamel,0,.037);
    slab(trim,s*.965,edge+.058,.809,.145,.072,.024,0x536375);
    for(const z of [-1.351,1.351]){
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
  for(const z of [2.233,-2.283])slab(trim,0,.459+lift,z,.427,.133,.029,0x386183);
  return [skin,glass,trim].map(parts=>mergeGeometries(parts,false));
}

export function carPark({type,put,solidBox,planting,frame},random){
  const paint=[0xe1e1dd,0xeceae5,0xadb3b6,0x3a464d,0x272b2c,0x949ea2,0x864136,0xd9dcda,0xe7e5db,0x445d71,0x4f5259];
  for(let i=0;i<3;i++){
    const [shell,window,fittings]=shells(i);
    const mat=(roughness,metalness)=>new T.MeshStandardMaterial({vertexColors:true,roughness,metalness});
    type('停放车辆'+i,shell,mat(.257,.286),593);
    type('车窗'+i,window,mat(.127,.313),593,0,true,'landing');
    type('轮毂与灯组'+i,fittings,mat(.49,.214),158);
  }
  return (f,u,y,v,a=0)=>{
    const i=Math.floor(random()*3),color=paint[Math.floor(random()*paint.length)];
    const length=.928+.104*random(),height=.968+.052*random();
    const p=f.point(u+.093*(random()-.5),y,v+(random()-.5)*.326);
    const yaw=f.yaw+a+.054*(random()-.5),local=frame(p.x,p.z,yaw);
    put('停放车辆'+i,p,yaw,1,height,length,color);
    put('车窗'+i,p,yaw,1,height,length,0xffffff);
    put('轮毂与灯组'+i,p,yaw,1,height,length,0xffffff);
    solidBox(local,0,y+.737,0,1.846,1.412*height,4.417*length);
    for(const z of [-1.33,0,1.33]){
      const t=local.point(0,0,z);planting.shade(t.x,t.z,2.06);
    }
  };
}

// Simple middle-distance silhouette used for racks that would otherwise
// vanish in flight. A wheel has two flat rims instead of individual spokes.
export function cycleOutline(detail=false){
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
    if(detail){
      rod([-.06,.33,z],[.06,.33,z],0x747f88,.035);
      for(let i=0;i<14;i++){
        const a=i*Math.PI/7;
        rod([i%2?.024:-.024,.33,z],[0,.33+.277*Math.sin(a),z+.277*Math.cos(a)],0x9c9d94,.0047);
      }
    }
  }
  const a=[0,.332,-.539],b=[0,.325,-.041],c=[0,.818,-.215],d=[0,.622,.352],e=[0,1.043,.204];
  for(const [u,v] of [[a,b],[a,c],[c,b],[b,d],[c,d],[[0,.332,.539],e]])rod(u,v);
  rod([-.271,1.041,.204],[.271,1.041,.204],dark,.034);
  coat(new T.BoxGeometry(.229,.089,.29).translate(0,.839,-.24),dark);
  if(!detail)coat(new T.BoxGeometry(.348,.2,.222).translate(0,.849,.53),0x494b4c);
  else{
    const metal=0x474944;
    for(const k of [-1,1]){
      rod([0,.325,-.041],[k*.135,.325+k*.134,-.09],metal,.017);
      coat(new T.BoxGeometry(.105,.024,.087).translate(k*.148,.325+k*.134,-.09),dark);
      rod([k*.285,1.04,.204],[k*.184,1.04,.204],0x795239,.041);
      for(const h of [.755,.85,.961]){
        rod([k*.17,h,.432],[k*.17,h,.664],metal,.011);
        rod([-.17,h,.548+k*.116],[.17,h,.548+k*.116],metal,.011);
      }
      for(let i=-2;i<=2;i++)rod([i*.08,.755,.548+k*.116],[i*.08,.96,.548+k*.116],metal,.009);
    }
    rod([0,.749,.295],[0,.751,.562],dark,.029);
    rod([0,.412,-.06],[0,.353,-.538],0x6b8280,.042);
    rod([0,.31,-.06],[0,.30,-.533],metal,.009);
    coat(new T.BoxGeometry(.089,.059,.046).translate(0,.733,.65),0xffdb99);
  }
  return mergeGeometries(arts,false);
}
