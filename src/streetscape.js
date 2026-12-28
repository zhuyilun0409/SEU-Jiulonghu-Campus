import {staticRegion} from './static-region.js';
import {tagFloor} from './step-ground.js';
import {leavesGLSL} from './season.js';
import {phone,lightMode} from './web-bridge.js';
import {commons} from './commons.js';
import {westCourts} from './peach-west.js';
import {peachIsland} from './peach-roundabout.js';
import {peachCourts} from './peach-courts.js';
import {libraryGardens} from './survey-gardens.js';
import {dining,orangeCourt,gardenDoors} from './dining.js';
import {boughs} from './boughs.js';
import {residences} from './residences.js';
import {landscapeGLSL} from './landscape-light.js';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {windGLSL} from './wind.js';
import {sprayTexture} from './planting.js';
import {roadworks} from './verges.js';
import {aerial,blocksArrival} from './aerial.js';
import {peachVerges} from './peach-verges.js';
import {frontages} from './frontages.js';

const axisY=new T.Vector3(0,1,0);
const tau=2*Math.PI;
export function frame(x,z,yaw){
  const u=Math.cos(yaw),v=Math.sin(yaw);
  return {yaw,rot:new T.Quaternion().setFromAxisAngle(axisY,yaw),
    point:(a,y,b)=>new T.Vector3(x+u*a+v*b,y,z-v*a+u*b)};
}

// Each clump has a narrow root and a full, broken silhouette. Leaves and
// umbels are cutouts on several intersecting planes, never camera-facing.
function perennials(random,flower){
  const c=document.createElement('canvas');c.width=c.height=512;
  const g=c.getContext('2d');
  const leaf=(x,y,angle,l,w,color)=>{
    g.save();g.translate(x,y);g.rotate(angle);
    g.fillStyle=color;g.beginPath();g.moveTo(0,0);
    g.bezierCurveTo(l*.3,-w,l*.78,-w*.8,l,0);
    g.quadraticCurveTo(l*.5,w,0,0);g.fill();
    g.strokeStyle='rgba(250,255,218,.38)';g.lineWidth=1;
    g.beginPath();g.moveTo(0,0);g.lineTo(.88*l,0);g.stroke();g.restore();
  };
  for(let i=0;i<94;i++){
    const dx=(random()-.5)*378,x=256+dx,y=72+random()*238+.0032*dx*dx;
    const bx=256+dx*.52,by=516;
    g.strokeStyle='#5d7635';g.lineWidth=3.2;
    g.beginPath();g.moveTo(bx,by);g.quadraticCurveTo(bx,y+22,x,y);g.stroke();
    for(let j=0;j<9;j++){
      const t=j/9,s=(j%2?1:-1);
      leaf(bx+t*t*(x-bx),by*(1-t)+y*t,s*(1.04+random()*.35)-1.57,34+random()*39,15+random()*12,
        'hsl('+(74+random()*42)+' 41% '+(13+t*18+random()*15)+'%)');
    }
    leaf(x,y,Math.atan2(-150,dx),37+random()*27,22,'#8eab4a');
  }
  if(flower)for(let i=0;i<16;i++){
    const cx=55+random()*402,cy=51+random()*136+.0019*(cx-256)**2,r=18+random()*27;
    g.strokeStyle='#728640';g.lineWidth=3;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+(256-cx)*.3,cy+131);g.stroke();
    for(let j=0;j<42;j++){
      const a=j*2.4,dist=Math.sqrt(random())*r;
      const x=cx+dist*Math.cos(a),y=cy+dist*Math.sin(a)*.85;
      const tone=Math.floor(210-40*(y-cy)/r+random()*36);
      g.fillStyle='rgb('+tone+','+tone+','+tone+')';
      for(let k=0;k<4;k++){
        const b=1.57*k+a;
        g.beginPath();g.ellipse(x+Math.cos(b)*4,y+Math.sin(b)*4,5,3.8,b,0,tau);g.fill();
      }
      g.fillStyle='#fff3bf';g.fillRect(x-1,y-1,3,3);
    }
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;
  return tex;
}

function blades(){
  const xyz=[],uv=[],normals=[],idx=[];
  for(let j=0;j<7;j++){
    const a=j*2.4,dx=Math.cos(a),dz=Math.sin(a);
    const r=j===0?0:.18,h=j===0?1:.7+.21*Math.sin(a*3);
    for(const [u,v] of [[0,0],[1,0],[0,1],[1,1]]){
      const x=(u-.5)*(.62+v*.23),z=r*(.21+v*1.6);
      xyz.push(x*dz+z*dx,h*v,z*dz-x*dx);
      normals.push(dx*.56,.829,dz*.56);uv.push(u,v);
    }
    const b=j*4;idx.push(b,b+2,b+1,b+1,b+2,b+3);
  }
  const geom=new T.BufferGeometry();
  for(const [key,values,n] of [['position',xyz,3],['normal',normals,3],['uv',uv,2]])geom.setAttribute(key,new T.Float32BufferAttribute(values,n));
  geom.setIndex(idx);return geom;
}

// A shared district texture keeps the paving, furniture and foliage under
// the same pools of light. Only the visible plants and their shadows sway.
export function streetMaterial(mat,light,wind=0,surface=''){
  const depth=wind?new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:mat.map,side:T.DoubleSide,alphaTest:mat.alphaTest}):null;
  for(const m of [mat,depth].filter(Boolean)){
    m.customProgramCacheKey=()=>'street-'+wind+'-'+surface;
    m.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{t:light.t,wet:light.wet,day:light.day,season:light.season,snowPack:light.snowPack,solar:light.solar,overcast:light.overcast,districtMap:light.districtMap});
      s.vertexShader='uniform float t,wet;varying vec3 streetsPos;varying vec2 uvM;\n'+windGLSL+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 anchor=(instanceMatrix*vec4(position,1.)).xyz;
        streetsPos=anchor;
        uvM=uv*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz));
        ${wind?`float wave=gust(anchor.xz,t)+.27*sin(3.1*t+anchor.y*4.+anchor.x);
          vec3 drift=${wind===1?'vec3(.046,.009,.021)*wave*uv.y*(1.+wet*.65)':'bendTree(anchor,t,wet)'};
          transformed+=inverse(mat3(instanceMatrix))*drift;`:''}
      `);
      if(m===depth)return;
      s.uniforms.lampGrid=light.lampGrid;
      s.fragmentShader=leavesGLSL+landscapeGLSL+`\n
        float streetHash(vec2 p){
          vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
          q+=dot(q,q.yzx+33.33);
          return fract((q.x+q.y)*q.z);
        }
        float streetNoise(vec2 p){
          vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
          return mix(mix(streetHash(i),streetHash(i+vec2(1.,0.)),f.x),
            mix(streetHash(i+vec2(0.,1.)),streetHash(i+vec2(1.)),f.x),f.y);
        }
      `+'uniform vec3 solar;uniform float overcast;uniform float day,wet;uniform sampler2D districtMap;varying vec3 streetsPos;varying vec2 uvM;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 st=(streetsPos.xz+vec2(870.,880.))/2048.;
        vec3 lamp=texture2D(districtMap,vec2(st.x,1.-st.y)).rgb;
        ${surface==='curb'?`
          float h=fract(uvM.x/1.04);
          float joint=1.-smoothstep(.004,.013+fwidth(uvM.x)*.6,min(h,1.-h));
          diffuseColor.rgb*=(.93+.13*fract(sin(floor(uvM.x/1.04)*53.2)*8.1))*(1.-joint*.36);
          `:''}
        ${surface==='road'?`
          // Stable aggregate variation and repaired seams give the asphalt
          // a lived-in scale without adding a texture package.
          vec2 asphalt=uvM*vec2(.71,1.87);
          float aggregate=streetNoise(asphalt*3.6+vec2(streetsPos.x*.017,streetsPos.z*.013));
          float repair=1.-smoothstep(.008,.035,abs(fract(asphalt.y*.117+asphalt.x*.031)-.5));
          diffuseColor.rgb*=.925+.095*aggregate-.032*repair;
          if(wet>.42){
            float sheen=smoothstep(.31,.72,streetNoise(asphalt*.33)+.24*streetNoise(asphalt*2.1));
            totalEmissiveRadiance+=mix(vec3(.008,.015,.023),vec3(.047,.071,.083),sheen)*wet*.18;
          }
          `:''}
        ${surface==='stone'?`
          // Decode the real plaza photograph at metre scale.
          vec3 finish=texture2D(map,uvM/vec2(3.2,2.6)).rgb;
          diffuseColor.rgb=diffuse*vColor.rgb*(.63+.74*finish);
          vec2 course=uvM/vec2(.86,.48);
          vec2 edge=.5-abs(fract(course)-.5);
          vec2 cut=1.-smoothstep(vec2(.002),.01+.48*fwidth(course),edge);
          diffuseColor.rgb*=.91+.11*fract(sin(dot(floor(course),vec2(5.13,2.9)))*190.)-.19*max(cut.x,cut.y);
          `:''}
        ${wind===1?`
          vec3 unpainted=diffuseColor.rgb/max(instanceTint,vec3(.001));
          if(unpainted.g>unpainted.r*1.12)diffuseColor.rgb=unpainted;
          diffuseColor.rgb*=(.37+.84*uvM.y/max(uvScale,.01));`:''}
        ${surface==='crown'||surface==='hedge'?`
          vec2 foliage=vec2(streetsPos.x+.61*streetsPos.z,streetsPos.y+.57*streetsPos.z);
          vec3 textureA=texture2D(map,foliage*.38).rgb;
          vec3 textureB=texture2D(map,foliage.yx*1.62).rgb;
          ${surface==='crown'?'if(textureA.g*.61+textureB.g*.39<.497*(1.-smoothstep(13.,47.,length(streetsPos-cameraPosition))))discard;':''}
          diffuseColor.rgb=diffuse*vColor.rgb*(.19+.94*textureA+.52*textureB);
          diffuseColor.rgb*=.66+.47*smoothstep(0.,${surface==='hedge'?'1.':'9.'},streetsPos.y);
        `:''}
        ${surface==='bark'?`
          vec2 grain=uvM*vec2(14.7,2.39);
          float fibre=floor(grain.x+.53*sin(grain.y*2.74+grain.x));
          float strand=fract(sin(fibre*73.69)*495.11);
          diffuseColor.rgb*=.84+.23*strand;
          diffuseColor.rgb*=.93+.12*fract(sin(dot(floor(grain*2.6),vec2(116.8,78.19)))*363.22);
        `:''}
        ${surface==='tips'?`
          float exposure=smoothstep(2.1,8.,streetsPos.y);
          diffuseColor.rgb*=mix(vec3(.57,.77,.81),vec3(1.3,1.25,1.09),exposure);
        `:''}
        ${surface==='stucco'?`
          vec2 faceUV=vec2(streetsPos.x+streetsPos.z,streetsPos.y);
          vec2 tile=faceUV*vec2(3.,7.);
          vec2 edges=abs(fract(tile)-.5);
          float joints=max(smoothstep(.45,.5,edges.x),smoothstep(.42,.5,edges.y));
          float grain=fract(sin(dot(floor(tile),vec2(45.74,59.42)))*823.29);
          diffuseColor.rgb*=.966+(.064*grain-.1*joints)*(1.-smoothstep(.17,.84,length(fwidth(tile))));
          diffuseColor.rgb*=.82+.18*smoothstep(.0,2.7,streetsPos.y);
        `:''}
        ${surface==='hip'?`
          float lines=fract(streetsPos.y*10.);
          diffuseColor.rgb*=.97-.28*(1.-smoothstep(.0,.22,lines))*(1.-smoothstep(.05,.7,fwidth(streetsPos.y)*10.));
        `:''}
        ${surface==='landing'?`
          vec3 view=normalize(streetsPos-cameraPosition);
          vec2 glint=streetsPos.xz*.53+view.xz*3.2;
          float horizon=.5+.5*sin(glint.x+glint.y)+.3*sin(dot(glint,vec2(3.43,6.1)));
          float sky=smoothstep(.13,.36,view.y+.082*horizon);
          diffuseColor.rgb*=.43+.31*horizon;
          float room=fract(.37*floor(streetsPos.y/3.22)+.739*floor(streetsPos.x*.029+streetsPos.z*.031));
          float lamplight=(1.-day)*smoothstep(.34,.6,room)*.49;
          totalEmissiveRadiance+=mix(vec3(.003,.009,.014),vec3(.102,.167,.224),sky)*day*(.65+.16*horizon)+vec3(1.,.67,.36)*lamplight;
        `:''}
        ${surface==='pv'?`
          vec2 coords=uvM/vec2(1.03,1.74);
          vec2 delta=max(fwidth(coords),vec2(.0001));
          vec2 edges=abs(fract(coords+.5)-.5);
          vec2 edgeCoverage=(1.-smoothstep(vec2(.001),vec2(.023)+.51*delta,edges))*min(vec2(1.),.059/delta);
          vec2 filtered=mix(edgeCoverage,vec2(.042),smoothstep(vec2(.18),vec2(.43),delta));
          float line=max(filtered.x,filtered.y);
          float cell=.5+.5*cos(coords.x*37.7);
          diffuseColor.rgb*=.87+.094*cell*(1.-smoothstep(.045,.164,delta.x));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.51,.557,.631),line);
          // Cloud light on the two opposed slopes breaks the dark band
          // at altitude. Diffuse falloff keeps the cell grid visible nearby.
          vec3 lookout=normalize(cameraPosition-streetsPos);
          vec3 facet=normalize(cross(dFdx(streetsPos),dFdy(streetsPos)));
          float facing=smoothstep(.18,.92,dot(reflect(-lookout,facet),normalize(vec3(.09,.61,-.84))));
          float bounce=smoothstep(28.,177.,cameraPosition.y)*smoothstep(.19,.8,lookout.y);
          totalEmissiveRadiance+=day*(vec3(.007,.016,.033)+bounce*(.028+.19*facing)*vec3(.98,.953,.937));
        `:''}
        ${surface==='turf'?`
          vec3 cutGrass=texture2D(map,streetsPos.xz/vec2(4.7,3.1)).rgb;
          diffuseColor.rgb=diffuse*vColor.rgb*(.62+1.45*cutGrass);
        `:''}
        ${wind>1?`
          float through=max(0.,dot(normalize(streetsPos-cameraPosition),solar));
          float fade=smoothstep(.022,.14,solar.y)*smoothstep(1.5,6.8,streetsPos.y);
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.77,1.09,.31)*pow(through,4.)*fade*(1.-overcast);
        `:''}
        ${(wind>1||surface==='crown'||surface==='hedge')?`
          if(season!=0.)diffuseColor.rgb=seasonalLeaf(diffuseColor.rgb,groves(streetsPos.xz));
          if(season==4.){
            float load=.48+.27*sin(3.75*streetsPos.x+5.11*streetsPos.z);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.514,.627),load*snowPack*.74);
          }
        `:surface==='stone'?`
          if(snowPack>0.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.621,.69,.768),.47*snowPack);
        `:''}
        float low=1.-smoothstep(0.,5.4,streetsPos.y);
        diffuseColor.rgb*=1.-low*(.37*lamp.g+.15*lamp.b)-wet*.13;
        totalEmissiveRadiance+=accentLight(streetsPos,diffuseColor.rgb,day);
        totalEmissiveRadiance+=vec3(.75,.42,.185)*lamp.r*(1.-day)*(.1+diffuseColor.rgb)*low;
      `);
      if(surface==='net'){
        s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
           vMapUv*=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz))*1.6;
        `);
      }
      if(wind===1){
        // Preserve green foliage while tinting the pale flower heads.
        const vary='varying vec3 instanceTint; varying float uvScale;\n';
        s.vertexShader=vary+s.vertexShader.replace('streetsPos=anchor;', 'streetsPos=anchor;instanceTint=instanceColor;uvScale=length(instanceMatrix[2].xyz);');
        s.fragmentShader=vary+s.fragmentShader;
      }
      if(wind)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\nnormal=normalize(normal*faceDirection*.57+mat3(viewMatrix)*vec3(0.,.72,0.));');
    };
  }
  return depth;
}

export async function streetscape(scene,world,light,planting,random,fronts,seats,grass,survey,dorms){
  const stats=scene.userData.precinct={gardens:0,benches:0,trees:0,fronts:0,roadMetres:0,crossings:0};
  const box=new T.BoxGeometry(),stem=new T.CylinderGeometry(.57,1,1,8,1,true);
  const plant=blades(),types=new Map(),cells=new Map(),zones=[];
  const solid=new T.MeshStandardMaterial({roughness:.56,metalness:.16});
  const bulb=new T.MeshStandardMaterial({color:0xffebcc,emissive:0xffc27b});
  const plants=map=>new T.MeshLambertMaterial({map,alphaTest:.39,side:T.DoubleSide});
  function type(key,geometry,mat,range=126,wind=0,cast=true,surface=''){
    const depth=streetMaterial(mat,light,wind,surface);
    types.set(key,{geometry,mat,range,depth,cast});
  }
  type('构件',box,solid,178);
  type('灯',box,bulb,196,0,false);
  type('铺装',box,new T.MeshStandardMaterial({roughness:.81,map:light.libraryPaving.value}),172,0,false,'stone');
  type('枝',stem,new T.MeshLambertMaterial(),158,2,true,'bark');
  type('冠',new T.PlaneGeometry(),plants(sprayTexture(random)),158,2);
  type('花',plant,plants(perennials(random,true)),86,1);
  type('叶',plant,plants(perennials(random,false)),105,1);
  const transform=new T.Object3D(),temp=new T.Color();
  let leaves=0;
  function put(key,p,rotation,w,h,d,hex){
    if(lightMode){
      if(key==='雨箅')return;
      if((key==='叶'||key==='花')&&leaves++%3)return;
    }
    const id=Math.floor(p.x/86)+','+Math.floor(p.z/86);
    let cell=cells.get(id);if(!cell)cells.set(id,cell=new Map());
    let list=cell.get(key);if(!list)cell.set(key,list=[]);
    transform.position.copy(p);
    if(typeof rotation==='number')transform.rotation.set(0,rotation,0);
    else transform.quaternion.copy(rotation);
    transform.scale.set(w,h,d);transform.updateMatrix();
    list.push(...transform.matrix.elements,...temp.set(hex).toArray());
  }
  function solidBox(f,x,y,z,w,h,d,floor){
    const collider=world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(...f.point(x,y,z).toArray()).setRotation(f.rot));
    if(floor)tagFloor(collider,floor);
  }
  const ray=new R.Ray({x:0,y:2.36,z:0},{x:0,y:-1,z:0});
  function level(p){
    ray.origin.x=p.x;ray.origin.z=p.z;
    return 2.36-(world.castRay(ray,2.53,true)?.timeOfImpact??20);
  }
  function lawn(p){
    const x=Math.floor(2*(p.x+900)),z=Math.floor(2*(p.z+800));
    return x>=0&&z>=0&&x<4096&&z<4096?grass[x+4096*z]:0;
  }
  function bloom(p,size,height,color){
    put(color?'花':'叶',p,random()*tau,size,height,size,color||0xffffff);
  }
  function tree(p,height,tone){
    const s=height/4.8,hue=random();
    function branch(a,b,r){
      const dir=b.clone().sub(a),q=new T.Quaternion().setFromUnitVectors(axisY,dir.clone().normalize());
      put('枝',a.clone().lerp(b,.5),q,r,dir.length()+r*.59,r,0x624838);
    }
    const fork=p.clone().add(new T.Vector3(-.08*s,height*.36,.03));
    branch(p,fork,.127*s);
    for(let j=0;j<(lightMode?5:8);j++){
      const a=j*2.4+hue*9;
      const mid=fork.clone().add(new T.Vector3(Math.cos(a)*.71,.69+random()*.51,Math.sin(a)*.71).multiplyScalar(s));
      branch(fork,mid,.067*s);
      for(let k=-1;k<=1;k++){
        const b=a+k*.98,rad=(j<6?.83:.25)*s,tip=mid.clone().add(new T.Vector3(rad*Math.cos(b),(.43+random()*.85+(j<(lightMode?4:6)?0:1))*s,rad*Math.sin(b)));
        branch(mid,tip,.036*s);
        for(let i=0;i<(lightMode?3:9);i++){
          const v=random()*2-1,f=Math.sqrt(1-v*v)*s*random()*.74;
          const t=tip.clone().add(new T.Vector3(f*Math.cos(2.4*i),v*s*.52,f*Math.sin(2.4*i)));
          const size=s*(lightMode?1.48:1)*(.85+random()*.92),r=new T.Quaternion().setFromEuler(new T.Euler(random()*3,random()*tau,random()*tau));
          put('冠',t,r,size,size*.92,1,new T.Color(tone).multiplyScalar((1+v*.32)*(.72+random()*.83)));
        }
      }
    }
    planting.shade(p.x,p.z,height*.69);stats.trees++;
  }
  const ctx={scene,stats,world,light,put,type,solidBox,level,lawn,frame,random,planting,tree,bloom,seats};
  const {road,paths,paving}=roadworks(ctx);
  if(phone)await phone.stage('布置教学楼前庭',.892);
  frontages(ctx,fronts,road);
  gardenDoors(dorms);
  if(phone)await phone.stage('布置广场和运动场',.894);
  aerial(ctx,grass,road,paths,survey);
  if(phone)await phone.stage('布置食堂和宿舍',.896);
  dining(ctx);
  orangeCourt(ctx,grass);
  residences(ctx,dorms);
  if(phone)await phone.stage('铺好湖边小径',.898);
  libraryGardens({...ctx,highDetail:!phone});
  peachCourts(ctx,dorms);
  peachVerges(ctx,road,blocksArrival);
  peachIsland(ctx,road);
  westCourts(ctx);
  if(phone)await phone.stage('整理校园绿化',.900);
  if(!lightMode)boughs({...ctx,road});
  commons(ctx,paving);
  const updatePaving=paving.finish();
  stats.paths=paths.length;
  if(phone)await phone.stage('安放长椅和街灯',.902);
  let last=performance.now();
  for(const [tile,batches] of cells){
    if(phone&&performance.now()-last>38){
      await phone.stage('安放长椅和街灯',.903);last=performance.now();
    }
    const group=new T.Group();group.name='街区 '+tile;scene.add(group);
    const items=[];
    for(const [key,list] of batches){
      const {geometry,mat,depth,range,cast}=types.get(key);
      const mesh=new T.InstancedMesh(geometry,mat,list.length/19);
      mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(mesh.count*3),3);
      for(let i=0;i<mesh.count;i++){
        for(let j=0;j<16;j++)mesh.instanceMatrix.array[i*16+j]=list[i*19+j];
        for(let j=0;j<3;j++)mesh.instanceColor.array[i*3+j]=list[i*19+16+j];
      }
      mesh.name='街景 · '+key;mesh.receiveShadow=true;
      if(depth)mesh.customDepthMaterial=depth;
      mesh.computeBoundingSphere();mesh.boundingSphere.radius+=.28;
      group.add(mesh);items.push({mesh,range,cast});
      staticRegion(scene,mesh);
    }
    zones.push({group,items});
  }
  cells.clear();
  function update(pos,quality,scale=1){
    updatePaving(pos,quality);
    bulb.emissiveIntensity=.1+(1-light.day.value)*3.1;
    const factor=[.34,.72,1][quality];
    for(const {group,items} of zones){
      let any=false;
      for(const {mesh,range,cast} of items){
        const d=mesh.boundingSphere.distanceToPoint(pos);
        mesh.visible=d<factor*range*(range>80?scale:.5+.5*scale);
        mesh.castShadow=cast&&mesh.visible&&quality>0&&d<65;
        any||=mesh.visible;
      }
      group.visible=any;
    }
  }
  return {update,road,paths,level,lawn,boles:planting.boles};
}
