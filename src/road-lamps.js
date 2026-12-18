import * as T from 'three';

// Keep the light pools in the shared atlas and stream just the visible hardware.
export function roadLamps(scene,light,poles){
  const metal=new T.MeshStandardMaterial({color:0x344754,metalness:.28});
  const bulb=new T.MeshStandardMaterial({color:0xffefc8,emissive:0xffd383});
  const trim=new T.MeshStandardMaterial({color:0xb78549,metalness:.46,roughness:.38});
  const transform=new T.Object3D(),parts=[];
  for(const [geometry,material,local,height] of [
    [new T.CylinderGeometry(.065,.114,6.8,10),metal,0,3.4],
    [new T.CylinderGeometry(.149,.188,.78,10),metal,0,.39],
    [new T.CylinderGeometry(.202,.227,.132,12),metal,0,.066],
    [new T.CylinderGeometry(.125,.164,.109,10),trim,0,.814],
    [new T.CylinderGeometry(.099,.099,.061,10),trim,0,5.99],
    [new T.CylinderGeometry(.126,.126,.094,10),metal,0,6.803],
    [new T.BoxGeometry(1.63,.128,.23),metal,.72,6.8],
    [new T.BoxGeometry(1.02,.137,.118).rotateZ(.714),metal,.388,6.431],
    [new T.BoxGeometry(.986,.089,.357),metal,1.147,6.735],
    [new T.BoxGeometry(.926,.037,.331),trim,1.147,6.683],
    [new T.BoxGeometry(.804,.047,.284),bulb,1.147,6.64]
  ]){
    const mesh=new T.InstancedMesh(geometry,material,poles.length);
    mesh.name='校园道路 · 路灯';
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.castShadow=material!==bulb;scene.add(mesh);
    // Keep the distant silhouette. Footings, finials and trim resolve only up close.
    const far=height===3.4||local===.72||material===bulb;
    parts.push({mesh,local,height,limit:far?435:height<1?104:142});
  }
  const last=new T.Vector3(Infinity,0,0);
  let q=-1;
  for(const p of poles){p.s=Math.sin(p.angle);p.c=Math.cos(p.angle)}
  return (pos,quality)=>{
    bulb.emissiveIntensity=(1-light.day.value)*2.8;
    if(q===quality&&last.distanceToSquared(pos)<6.25)return;
    q=quality;last.copy(pos);
    for(const p of poles)p.d=(p.x-pos.x)**2+(p.z-pos.z)**2;
    for(const {mesh,local,height,limit} of parts){
     const max=(limit*[.39,.78,1][quality])**2;
     let n=0;
     for(const p of poles){
      if(p.d>max)continue;
      transform.position.set(p.x+local*p.c,p.y+height,p.z+local*p.s);
      transform.rotation.y=-p.angle;transform.updateMatrix();
      mesh.setMatrixAt(n++,transform.matrix);
     }
     mesh.count=n;mesh.visible=n>0;
     if(!n)continue;
     mesh.instanceMatrix.clearUpdateRanges();mesh.instanceMatrix.addUpdateRange(0,16*n);
     mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();
    }
  };
}
