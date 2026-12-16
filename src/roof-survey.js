import * as T from 'three';

// Terrace PV in the original scene is often buried by a later hip roof.
// Locate the south eave and ridge on each actual slope, including rotated dorms.
export function solarRoofs({scene,type,put}){
  const mat=new T.MeshStandardMaterial({roughness:.32,metalness:.31});
  type('光伏组件',new T.BoxGeometry(),mat,520,0,true,'pv');
  let mirrored=0;
  const a=new T.Vector3(),b=a.clone(),d=b.clone(),axis=a.clone(),into=a.clone(),up=a.clone();
  const m4=new T.Matrix4(),seen=new Set();
  for(const m of scene.children){
    if(!m.isMesh||!m.geometry.attributes.surface||!/^((桃园|橘园|梅园|兰园)\d|教学楼|计算机楼|软件楼|金智楼|电子电工实验楼|机械楼|材料|化学化工楼|文科|经管楼)/.test(m.name))continue;
    const ix=m.geometry.userData.roofIndex??m.geometry.index.array,{surface,position}=m.geometry.attributes;
    delete m.geometry.userData.roofIndex;
    for(let i=0;i<ix.length;i+=3){
      if(surface.getX(ix[i])!==17)continue;
      a.fromBufferAttribute(position,ix[i]);b.fromBufferAttribute(position,ix[i+1]);d.fromBufferAttribute(position,ix[i+2]);
      if(a.y<10||Math.abs(a.y-b.y)>.06||d.y-a.y<1.3||d.y-a.y>5)continue;
      axis.subVectors(b,a);
      const w=axis.length();
      if(w<31||axis.x<w*.89)continue;
      axis.normalize();into.subVectors(d,a);
      into.addScaledVector(axis,-into.dot(axis));
      const pitch=into.length();
      if(pitch<4||pitch>15||into.z>0)continue;
      into.normalize();up.crossVectors(axis,into).normalize();
      const mid=a.clone().lerp(b,.5).addScaledVector(into,pitch*.47).addScaledVector(up,.165);
      const key=mid.toArray().map(Math.round).join('/');
      if(seen.has(key))continue;
      seen.add(key);
      const q=new T.Quaternion().setFromRotationMatrix(m4.makeBasis(axis,up,into.clone().negate()));
      const dorm=/^(桃|橘|梅)园\d+[ABCD]$/.test(m.name);
      const peach=/^桃园[1-8][ABCD]$/.test(m.name);
      const groups=dorm?4:Math.max(2,Math.floor((w-2*pitch-1)/9.6)),width=dorm?Math.min(9.41,(w-18.1)*.25):Math.min(10,(w-pitch*1.54)/groups);
      const depth=dorm?pitch*.81:Math.min(5.11,pitch*.59);
      // In 117 and 1812 both pitches are covered on Taoyuan 1–8. Mirror
      // at the centre of the ridge and keep the surface normal pointing up.
      let reverse,opposite;
      if(peach){
        const horizontal=into.clone().setY(0);
        const north=into.clone().setY(-into.y);
        const normal=axis.clone().cross(north).normalize();
        opposite=a.clone().lerp(b,.5).addScaledVector(horizontal,pitch*1.53)
          .addScaledVector(horizontal.clone().normalize(),.238).addScaledVector(normal,.165);
        opposite.y=mid.y;
        reverse=new T.Quaternion().setFromRotationMatrix(m4.makeBasis(axis,normal,north.negate()));
        mirrored++;
      }
      for(let j=0;j<groups;j++){
        const p=mid.clone().addScaledVector(axis,(j-(groups-1)*.5)*width);
        put('光伏组件',p,q,width-(dorm?.119:.41),.128,depth,peach?0x425479:dorm?0x667e9b:0x526e8c);
        if(peach){
          const r=opposite.clone().addScaledVector(axis,(j-(groups-1)*.5)*width);
          put('光伏组件',r,reverse,width-.119,.128,depth,0x3b506d);
        }
      }
    }
  }
  scene.userData.aerial.roofs=seen.size;
  scene.userData.aerial.peachSlopes=mirrored;
}
