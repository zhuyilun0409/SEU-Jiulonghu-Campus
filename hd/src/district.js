import {onCrossing} from '../../src/lake-bridge.js';
import {onTrail} from '../../src/lake-trails.js';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {roads,outdoors,project} from './map.js';
import geo from '../../references/map-data.geojson';
import {inApproach} from './gates.js';

// One metre per texel. Additive channels: road light, tree shade, wall contact.
export function district(light){
  const surface=document.createElement('canvas');
  surface.width=surface.height=2048;
  const map=surface.getContext('2d');
  map.fillRect(0,0,2048,2048);
  map.translate(870,880);map.globalCompositeOperation='lighter';
  const texture=new T.CanvasTexture(surface);
  light.districtMap={value:texture};

  function brush(color){
    const tile=document.createElement('canvas');tile.width=tile.height=64;
    const ctx=tile.getContext('2d'),grad=ctx.createRadialGradient(32,32,0,32,32,32);
    for(const [stop,a] of [[0,'ff'],[.23,'bd'],[.65,'36'],[1,'00']])grad.addColorStop(stop,color+a);
    ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);
    return (x,z,r)=>map.drawImage(tile,x-r,z-r,2*r,2*r);
  }
  const shade=brush('#008c00'),shine=brush('#ff0000'),wash=brush('#480000');
  map.lineJoin='round';
  for(const {properties,geometry} of geo.features){
    if(properties.kind!=='building')continue;
    for(const polygon of geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates){
      map.beginPath();
      for(const ring of polygon){
        const [start,...points]=ring.map(project);
        map.moveTo(...start);
        for(const p of points)map.lineTo(...p);
        map.closePath();
      }
      for(const [width,blue] of [[11,24],[6,46],[2.5,93]]){
        map.strokeStyle='rgb(0,0,'+blue+')';map.lineWidth=width;map.stroke();
      }
    }
  }
  function finish(scene,world,lamps,roadTest){
    const poles=[];
    const down={x:0,y:-1,z:0};
    const level=(x,z)=>2-(world.castRay(new R.Ray({x,y:2,z},down),2.1,true)?.timeOfImpact??10);
    for(const road of roads){
      let next=15,side=1;
      for(let j=1;j<road.length;j++){
        const [a,b]=road[j-1],[x,z]=road[j];
        const len=Math.hypot(x-a,z-b);
        if(len<.05)continue;
        const dx=(x-a)/len,dz=(z-b)/len;
        for(;next<len;next+=23){
          const u=a+dx*next,v=b+dz*next;
          const h=level(u,v);
          if(h<-.01||h>.37)continue;
          side=-side;
          // An OSM line may describe a whole avenue or just one carriageway.
          // Seek the footpath and keep each pole's entire base off the tarmac.
          let px,pz,clear=false;
          for(const offset of [6.45,7.45,8.45,9.45,10.45,11.45,4.37,5.38]){
            px=u+side*dz*offset;pz=v-side*dx*offset;
            if(![0,.41,-.41].some(r=>roadTest({x:px+r*dz,z:pz-r*dx}))){
              clear=true;break;
            }
          }
          if(!clear||onCrossing(px,pz)||onTrail(px,pz))continue;
          // Keep the route from the crosswalk to teaching building 1 open.
          if(Math.abs(px-344.1)<3.2&&Math.abs(pz-111)<10){
            px-=Math.sign(dx)*5.4*dx;pz-=Math.sign(dx)*5.4*dz;
            if(roadTest({x:px,z:pz}))continue;
          }
          if(Math.abs(px-42)<35&&pz>715||Math.abs(px-41)<10&&pz>670)continue;
          const y=level(px,pz);
          if(!outdoors(px,pz)||y<-.03||y>.42||inApproach(px,pz))continue;
          if(poles.some(p=>(px-p.x)**2+(pz-p.z)**2<115))continue;
          const angle=Math.atan2(dx*side,-dz*side);
          poles.push({x:px,y,z:pz,angle});
          lamps.push(px-dz*side*1.16,y+6.67,pz+dx*side*1.16,1.04);
          wash(px-dz*side*3.6,pz+dx*side*3.6,11.5);
        }
        next-=len;
      }
    }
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
  return {shade,shine,finish};
}
