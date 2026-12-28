import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {shells} from './parked.js';
import {cityCycle} from './city-cycle.js';
import {compact} from './web-bridge.js';
import {instanceWindow} from './instance-window.js';

const tau=Math.PI*2;
const standard=(roughness,metalness)=>new T.MeshStandardMaterial({vertexColors:true,roughness,metalness});
const paint=standard(.31,.24),windowGlass=standard(.2,.35),trim=standard(.48,.18);
// The campus sky is procedural. A view-dependent horizon on the glazing
// gives it the same directional colour without six environment renders.
const daylight={value:1};
windowGlass.onBeforeCompile=shader=>{
  shader.uniforms.roadDay=daylight;
  shader.fragmentShader='uniform float roadDay;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float rise=smoothstep(-.24,.55,ray.y);
    float trees=.094+.065*sin(17.*ray.x+5.*ray.z)+.031*sin(41.*ray.z-37.*ray.x);
    float canopy=1.-smoothstep(trees-.046,trees+.019,ray.y);
    vec3 sky=mix(vec3(.58,.67,.72),vec3(.139,.376,.674),rise);
    vec3 reflected=mix(sky,vec3(.064,.112,.098),canopy);
    float fresnel=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
    outgoingLight=outgoingLight*.46+reflected*(.155+.28*fresnel)*(.071+.929*roadDay);
    #include <opaque_fragment>
  `);
};
const bodies=new Map();
function shell(variant,moving){
  const key=variant+Number(moving)*3;
  if(!bodies.has(key))bodies.set(key,shells(variant,moving));
  return bodies.get(key);
}

function parkedCycles(){
  const frame=[],parts=[];
  cityCycle(({geometry:g,color})=>{
    const n=g.attributes.position.count,tint=new Float32Array(n*3);
    const c=new T.Color(color==='enamel'?0xffffff:color);
    for(let i=0;i<n;i++)c.toArray(tint,3*i);
    g.setAttribute('color',new T.BufferAttribute(tint,3));
    (color==='enamel'?frame:parts).push(g);
  },false);
  return [mergeGeometries(frame),mergeGeometries(parts)];
}
function shadowPlane(){
  const map=document.createElement('canvas');map.width=64;map.height=128;
  const g=map.getContext('2d'),rgba=g.createImageData(64,128);
  for(let v=0;v<128;v++)for(let u=0;u<64;u++){
    const d=((u-31.5)/32)**4+((v-63.5)/64)**4;
    rgba.data.set([8,17,27,149*(1-T.MathUtils.smoothstep(d,.035,1))],(64*v+u)*4);
  }
  g.putImageData(rgba,0,0);
  const material=new T.MeshBasicMaterial({map:new T.CanvasTexture(map),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const geometry=new T.PlaneGeometry(2.48,5.34).rotateX(-Math.PI/2).translate(0,.014,0);
  return {geometry,material};
}
let shadow,cycles;

// Rebuild a short instance list only when crossing a district or changing
// vehicle. Wheels, bars and trim drop out before the main silhouettes.
export function bays(scene,vehicles){
  shadow??=shadowPlane();cycles??=parkedCycles();
  const capacity=vehicles.length+100;
  const batches=[],matrix=new T.Object3D(),color=new T.Color();
  function layer(geometry,material,casts=true){
    const batch=new T.InstancedMesh(geometry,material,capacity);
    batch.count=0;batch.name='路边 · 停放车辆';
    batch.castShadow=casts;batch.receiveShadow=casts;
    if(casts)instanceWindow(scene,batch,.15);
    batch.visible=false;scene.add(batch);batches.push(batch);
    return batch;
  }
  const fleet=[0,1,2].map(v=>{
    const [body,glass,details]=shell(v,false);
    return [layer(body,paint),layer(glass,windowGlass),layer(details,trim)];
  });
  const cyclesHere=[layer(cycles[0],paint),layer(cycles[1],trim)];
  const contact=layer(shadow.geometry,shadow.material,false);
  const near=compact?76:146,far=compact?240:505;
  let lastX=Infinity,lastZ=Infinity;
  function place(batch,tint){
    if(tint!=null)batch.setColorAt(batch.count,color.setHex(tint));
    batch.setMatrixAt(batch.count++,matrix.matrix);
  }
  function update(eye,force=false,day=daylight.value){
    daylight.value=day;
    if(!force&&(eye.x-lastX)**2+(eye.z-lastZ)**2<144)return;
    lastX=eye.x;lastZ=eye.z;
    for(const batch of batches)batch.count=0;
    for(const v of vehicles){
      if(v.taken||v.route||v.prefab&&!v.moved)continue;
      const bike=v.kind==='bike',d=(v.x-eye.x)**2+(v.z-eye.z)**2;
      if(d>(bike?near*near:far*far))continue;
      matrix.position.set(v.x,v.y,v.z);
      matrix.rotation.set(0,v.angle+(bike?0:Math.PI),0);
      matrix.scale.set(1,v.height,v.length);matrix.updateMatrix();
      const [body,glass,details]=bike?cyclesHere:fleet[v.variant];
      place(body,v.color);place(glass);
      if(d<near*near){
        if(details)place(details);
        if(bike){matrix.scale.set(.29,1,.395);matrix.updateMatrix()}
        place(contact);
      }
    }
    for(const b of batches){
      b.visible=!!b.count;
      if(!b.count)continue;
      b.instanceMatrix.needsUpdate=true;
      if(b.instanceColor)b.instanceColor.needsUpdate=true;
      b.computeBoundingSphere();
    }
  }
  return update;
}

// Driving uses a solid bounding box. For a gum hit, raycast the actual
// windows, bonnet and wheels so it will stick flush even on a sloped roof.
// A single, off-scene mesh reuses the same geometries as all parked models.
export function vehiclePicker(vehicles){
  const shellProxy=new T.Mesh(shell(0,false)[0],paint);
  const cast=new T.Raycaster(),centre=new T.Vector3(),normal=new T.Matrix3();
  const hits=[],colliders=new Set();
  let indexed=0;
  function solid(col){
    while(indexed<vehicles.length)colliders.add(vehicles[indexed++].collider.handle);
    return !colliders.has(col.handle);
  }
  function nearest(origin,direction,limit){
    cast.ray.set(origin,direction);cast.far=limit;
    let result=null;
    for(const v of vehicles){
      const bike=v.kind==='bike',r=bike?1.22:2.84*v.length;
      if(v.taken||Math.abs(v.x-origin.x)>cast.far+r||Math.abs(v.z-origin.z)>cast.far+r)continue;
      centre.set(v.x,v.y+v.center,v.z);
      if(cast.ray.distanceSqToPoint(centre)>r*r)continue;
      shellProxy.position.set(v.x,v.y,v.z);
      shellProxy.rotation.set(0,v.angle+(bike?0:Math.PI),0);
      shellProxy.scale.set(1,v.height,v.length);shellProxy.updateMatrixWorld();
      for(const g of bike?cycles:shell(v.variant,false)){
        shellProxy.geometry=g;hits.length=0;
        shellProxy.raycast(cast,hits);
        for(const h of hits){
          if(h.distance>=cast.far)continue;
          cast.far=h.distance;
          const n=h.face.normal.clone().applyNormalMatrix(normal.getNormalMatrix(shellProxy.matrixWorld));
          result={vehicle:v,distance:h.distance,p:h.point,n};
        }
      }
    }
    return result;
  }
  return {solid,nearest};
}

const wheels=new Map();
function rollingWheel(side){
  if(!wheels.has(side)){
    const parts=[];
    const add=(g,tint)=>{
      const geom=g.index?g.toNonIndexed():g,n=geom.attributes.position.count;
      const rgb=new Float32Array(n*3),color=new T.Color(tint);
      for(let i=0;i<n;i++)color.toArray(rgb,i*3);
      geom.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(geom);
    };
    const disk=(x,r,w,c)=>add(new T.CylinderGeometry(r,r,w,28).rotateZ(Math.PI/2).translate(side*x,0,0),c);
    disk(0,.328,.216,0x191b20);disk(.111,.223,.021,0xbbc3c3);
    disk(.127,.195,.012,0x26333b);disk(.144,.065,.021,0x818b93);
    for(let i=0;i<6;i++){
      const angle=i*tau/6;
      add(new T.BoxGeometry(.014,.042,.174).translate(.14*side,0,.114).rotateX(angle),0xcad0d4);
    }
    wheels.set(side,mergeGeometries(parts));
  }
  return new T.Mesh(wheels.get(side),trim);
}
function numberPlate(){
  const canvas=document.createElement('canvas');canvas.width=320;canvas.height=98;
  const g=canvas.getContext('2d');g.fillStyle='#174379';g.fillRect(0,0,320,98);
  g.lineWidth=4;g.strokeStyle='#9dc5da';g.strokeRect(5,5,310,88);
  g.font='700 64px Helvetica, sans-serif';g.fillStyle='#fafdf9';g.textAlign='center';
  g.fillText('JLH · 1902',160,70,282);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map});
}
function lampPool(){
  const c=document.createElement('canvas');c.width=c.height=128;
  const g=c.getContext('2d'),rgba=g.createImageData(128,128);
  for(let v=0;v<128;v++)for(let u=0;u<128;u++){
    const t=v/128,x=Math.abs(u-64)/64;
    const glow=Math.exp(-(((x-.165-.11*t)/(.096+.327*t))**2))*T.MathUtils.smoothstep(t,0,.09)*(1-t)**1.35;
    rgba.data.set([255,237,192,glow*139],4*(128*v+u));
  }
  g.putImageData(rgba,0,0);
  const material=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),blending:T.AdditiveBlending,transparent:true,depthWrite:false});
  return new T.Mesh(new T.PlaneGeometry(7.45,11.8).rotateX(-Math.PI/2),material);
}

let plate;
export function automobile(scene){
  const root=new T.Group(),coach=new T.Group(),hull=new T.Group();
  root.name='九龙湖 · 行驶中';root.rotation.order='YXZ';root.visible=false;
  root.add(coach);coach.rotation.y=Math.PI;coach.add(hull);scene.add(root);
  shadow??=shadowPlane();
  coach.add(new T.Mesh(shadow.geometry,shadow.material));
  const enamel=paint.clone();
  const panels=[enamel,windowGlass,trim].map(mat=>{
    const m=new T.Mesh(undefined,mat);m.castShadow=m.receiveShadow=true;hull.add(m);return m;
  });
  const rims=[],tail=new T.MeshBasicMaterial(),head=tail.clone(),reverse=tail.clone();
  const lamps=new T.Group();hull.add(lamps);
  function strip(mat,x,y,z,w,h,angle=0){
    const s=new T.Mesh(new T.PlaneGeometry(w,h),mat);s.position.set(x,y,z);
    s.rotation.y=angle;lamps.add(s);return s;
  }
  const beam=lampPool();beam.position.set(0,.049,7.77);coach.add(beam);
  for(const d of [-1,1]){
    for(const axle of [-1,1]){
      const hub=new T.Group(),tire=rollingWheel(d);hub.add(tire);coach.add(hub);
      hub.position.set(d*.817,.328,axle*1.351);tire.castShadow=true;
      rims.push({hub,tire,front:axle>0});
    }
    strip(tail,d*.581,.696,-2.283,.389,.052,Math.PI+d*.155);
    strip(reverse,d*.58,.654,-2.304,.212,.027,Math.PI+d*.155);
    strip(head,d*.569,.618,2.232,.319,.094,-d*.09);
    strip(plate??=numberPlate(),0,.459,d>0?2.253:-2.302,.426,.13,d>0?0:Math.PI);
  }
  const bar=strip(tail,0,.783,-2.235,.395,.021,Math.PI);
  let model=-1;
  function show(v,night,brake=false,dt=0,distance=0){
    if(!v){root.visible=false;return}
    if(model!==v.variant){
      model=v.variant;const parts=shell(model,true);
      panels.forEach((m,i)=>m.geometry=parts[i]);
      lamps.position.y=model===2?.092:0;
    }
    root.visible=true;enamel.color.setHex(v.color);daylight.value=1-night;
    root.position.set(v.x,v.y,v.z);root.rotation.set(v.pitch||0,v.angle,v.roll||0,'YXZ');
    coach.scale.set(1,1,v.length);hull.scale.y=v.height;
    hull.rotation.z=T.MathUtils.damp(hull.rotation.z,.043*(v.turn||0)*Math.min(1,Math.abs(v.speed)/6),7,dt);
    hull.rotation.x=T.MathUtils.damp(hull.rotation.x,.0031*(v.acceleration||0),7,dt);
    for(const {hub,tire,front} of rims){
      if(front)hub.rotation.y=v.turn||0;
      tire.rotation.x=(tire.rotation.x+distance/.328)%tau;
    }
    const backing=v.speed<-.08;
    head.color.setRGB(.56+night*3,.59+night*2.94,.58+night*2.73);
    tail.color.setRGB(brake?4:.42+night*1.38,brake?.095:.021,.012);
    reverse.color.setScalar(backing?2.45:.27);bar.visible=brake;
    beam.visible=night>.03;beam.material.opacity=.76*night;
  }
  return {root,hull,show};
}
