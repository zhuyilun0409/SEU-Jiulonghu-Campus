import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import data from '../assets/campus.json';
import packed from '../assets/campus.bin.gz';

export const v3 = (x,y,z)=>new T.Vector3(x,y,z);
export const clamp = T.MathUtils.clamp;
export function rng(seed) {
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}

const light = {t:{value:0},day:{value:1},wet:{value:0}};
function sceneryMaterial() {
  const material=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.88,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,light);
    shader.vertexShader='attribute float surface; varying float kind; varying vec3 wp;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n kind=surface; wp=position;');
    shader.fragmentShader=`
      varying float kind; varying vec3 wp;
      uniform float t,day,wet;
      float hash2(vec2 p){
        vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
        v+=dot(v,v.yzx+33.33);
        return fract((v.x+v.y)*v.z);
      }
      float noise2(vec2 p){
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+1.),f.x),f.y);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 p=wp.xz;
        float eye=length(cameraPosition-wp);
        float nearAmount=1.-smoothstep(15.,85.,eye);
        float grain=(hash2(floor((p+wp.y*.35)*93.))-.5)*nearAmount;
        if (kind==1.){
          vec2 tile=mat2(.998,.062,-.062,.998)*p/vec2(1.1,.62);
          vec2 edge=abs(fract(tile)-.5);
          vec2 seams=smoothstep(.488-min(fwidth(tile),vec2(.055)),vec2(.499),edge);
          diffuseColor.rgb*=.85+.12*hash2(floor(tile))+.09*grain-.16*max(seams.x,seams.y)*nearAmount;
        }else if(kind==2.){
          float wave=noise2(p*vec2(.6,3.3)+vec2(0.,t*.6))+.36*noise2(p*vec2(2.,12.)-vec2(t*.7,0.));
          float fr=pow(1.-abs(normalize(cameraPosition-wp).y),3.);
          diffuseColor.rgb=mix(vec3(.022,.207,.225),vec3(.24,.58,.63),clamp(.5*wave+fr*.5,0.,1.));
          totalEmissiveRadiance+=vec3(.58,.86,1.)*pow(max(wave-.28,0.),8.)*day;
        }else if(kind==3.){
          float n=noise2(p*.3)*.3+noise2(p*2.2)*.16;
          diffuseColor.rgb*=vec3(.72,.9,.69)*(.74+n+.58*grain);
        }else if(kind==4.){
          float refl=noise2(vec2(p.x+p.y,wp.y)*.105)*.34+smoothstep(1.,32.,wp.y)*.5;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.31,.46),refl);
          totalEmissiveRadiance+=vec3(1.,.55,.18)*(1.-day)*.76*step(.47,hash2(floor(vec2((p.x+p.y)/5.,wp.y/4.))));
        }else if(kind==5.){
          totalEmissiveRadiance+=vec3(1.,.66,.22)*(1.-day)*2.8;
        }else{
          diffuseColor.rgb*=.96+.14*grain;
        }
        diffuseColor.rgb*=mix(.75,1.,smoothstep(.01,1.8,wp.y)+float(wp.y<.4));
        if(wp.y<1.6&&kind!=2.&&kind!=3.){
          if(wet>.5){
            float puddle=smoothstep(.36,.62,noise2(p*.27));
            diffuseColor.rgb*=.62;
            totalEmissiveRadiance+=mix(vec3(.015,.022,.036),vec3(.092,.129,.154),day)*puddle;
          }
          vec2 local=mat2(.998,.062,-.062,.998)*(p-vec2(5.,99.));
          float shine=exp(-.046*pow(abs(abs(local.x)-14.),2.))*(.7+.3*cos(local.y*.24));
          totalEmissiveRadiance+=vec3(.31,.163,.042)*shine*(1.-day)*(1.-smoothstep(38.,62.,abs(local.y)));
        }
    `);
  };
  return material;
}
function style([name,r,g,b]){
  const k=/广场|地砖|Pave|Path|Stone|花岗岩/.test(name)?1:/水面/.test(name)?2:/草坪|草甸|Grass|中轴新草/.test(name)?3:/Glass|玻璃|幕墙|窗|透光/.test(name)?4:0;
  return {col:[r,g,b].map(v=>Math.round(clamp(v,0,1)*255)),k:/灯/.test(name)?5:k,skip:/树干|青叶|嫩叶|黄杨|深叶|红花|Grove|Fir|Leaf|水面/.test(name)};
}

export async function loadCampus(scene,world) {
  const bytes=await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const styles=data.materials.map(style), mat=sceneryMaterial(),chunks=[];
  for(const [name,category,count,n,offset,lo,scale] of data.groups){
    const raw=new Uint16Array(bytes,offset,count*3),ids=new Uint8Array(bytes,(offset+6*count+3)&~3,count);
    const Index=count<65536?Uint16Array:Uint32Array;
    const indices=new Index(bytes,(ids.byteOffset+count+3)&~3,n);
    const p=new Float32Array(count*3),color=new Uint8Array(count*3),surface=new Uint8Array(count);
    for(let i=0;i<count;i++){
      const s=styles[ids[i]];
      for(let a=0;a<3;a++) {
        p[i*3+a]=lo[a]+raw[i*3+a]*scale[a];
        color[i*3+a]=s.col[a];
      }
      surface[i]=s.k;
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(p,3));
    geo.setAttribute('color',new T.BufferAttribute(color,3,true));
    geo.setAttribute('surface',new T.BufferAttribute(surface,1));
    geo.setIndex(new T.BufferAttribute(indices,1));
    // The flat surface shader still needs vertex normals for the shadow bias.
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,mat);
    mesh.name=name;
    mesh.castShadow=category>=3 || /栏杆|花坛|车辆/.test(name);
    mesh.receiveShadow=true;
    scene.add(mesh);
    chunks.push({mesh,category,sphere:geo.boundingSphere});
    if(category===9 || /水面|道路标线/.test(name)||lo[1]>11)continue;
    const faces=[];
    for(let i=0;i<n;i+=3){
      const a=indices[i],b=indices[i+1],c=indices[i+2];
      if(styles[ids[a]].skip)continue;
      const y=Math.min(p[a*3+1],p[b*3+1],p[c*3+1]);
      if(y>10 || Math.max(p[a*3+1],p[b*3+1],p[c*3+1])<-.3)continue;
      faces.push(a,b,c);
    }
    if(faces.length)world.createCollider(R.ColliderDesc.trimesh(p,new Uint32Array(faces)));
  }
  addTrees(scene,world);
  world.step();
  return (position,time,hour,range)=>{
    light.t.value=time;
    light.day.value=daylight(hour);
    for(const {mesh,category,sphere} of chunks){
      const d=position.distanceTo(sphere.center)-sphere.radius;
      mesh.visible=d<(category===9?range*.7:range);
      if(category>=3)mesh.castShadow=d<95;
    }
  };
}

function addTrees(scene,world){
  const random=rng(165),trees=data.trees;
  const trunks=new T.InstancedMesh(new T.CylinderGeometry(.105,.19,1,7),new T.MeshStandardMaterial({color:0x705543}),trees.length);
  const foliage=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({flatShading:true}),trees.length*7);
  let o=new T.Object3D();
  trees.forEach(([x,z,h,w],i)=>{
    o.position.set(x,h*.26,z);o.scale.set(1,h*.52,1);o.rotation.set(0,0,0);o.updateMatrix();trunks.setMatrixAt(i,o.matrix);
    world.createCollider(R.ColliderDesc.cylinder(1.85,.17).setTranslation(x,1.85,z));
    const hue=.211+random()*.066;
    for(let j=0;j<7;j++){
      const a=j*1.047,r=j===6?0:w*(.2+random()*.06);
      o.position.set(x+Math.cos(a)*r,h*(j===6?.85:.52+random()*.22),z+Math.sin(a)*r);
      o.scale.set(w*.25,h*(.16+.09*random()),w*.252);o.rotation.set(random()*.5,a,random()*.5);
      o.updateMatrix();foliage.setMatrixAt(i*7+j,o.matrix);
      foliage.setColorAt(i*7+j,new T.Color().setHSL(hue,.43,.26+random()*.14));
    }
  });
  for(const m of [trunks,foliage]){m.castShadow=m.receiveShadow=true;scene.add(m)}
}

export function daylight(hour){
  return T.MathUtils.smoothstep(Math.sin((hour-6)*Math.PI/12),-.14,.28);
}

export function atmosphere(scene){
  scene.fog=new T.FogExp2(0xd1e5ef,.0036);
  const sun=new T.DirectionalLight(0xffebca,2.2),hemi=new T.HemisphereLight(0xfffaff,0xd1b692,1.35);
  scene.add(hemi,sun,sun.target);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{near:1,far:330,left:-93,right:93,top:93,bottom:-93});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.bias=-.00038;sun.shadow.normalBias=.052;sun.shadow.radius=1.4;
  const sky=new T.Mesh(new T.SphereGeometry(1450,36,22),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{dir:{value:v3(0,1,0)},...light,horizon:{value:scene.fog.color}},
    vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 ray;uniform vec3 dir,horizon;uniform float day,t;
    float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
    float n(vec2 u){vec2 i=floor(u),f=fract(u);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    void main(){
      vec3 r=normalize(ray);
      float y=max(0.,r.y);
      vec3 c=mix(horizon,mix(vec3(.004,.009,.032),vec3(.057,.325,.69),day),pow(min(y*1.55,1.),.65));
      vec2 p=r.xz/(.08+y)*2.9+t*.008;
      float f=n(p)*.52+n(p*2.12)*.28+n(p*4.31)*.14+n(p*9.)*.06;
      c=mix(c,mix(vec3(.044,.066,.095),vec3(1.,.985,.954),day),smoothstep(.53,.73,f)*smoothstep(.035,.31,y)*.78);
      float s=max(dot(r,dir),0.);
      c+=vec3(1.,.72,.42)*(pow(s,26.)*.43+pow(s,430.)*.6+smoothstep(.9996,.9999,s))*day;
      c+=step(.998,hash(floor(p*210.)))*(1.-day)*.6*smoothstep(.1,.5,y);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  }));
  sky.renderOrder=-1;scene.add(sky);
  const night=new T.Color(0x263855),blue=new T.Color(0xcce5ee),dusk=new T.Color(0xffbd89);
  const streaks=new Float32Array(2700*6),rand=rng(308);
  const rainGeo=new T.BufferGeometry();
  rainGeo.setAttribute('position',new T.BufferAttribute(streaks,3));
  const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xcbdde7,transparent:true,opacity:.42,depthWrite:false}));
  rain.frustumCulled=false;scene.add(rain);
  const drops=streaks.map(()=>rand());
  const haze=new T.Color(0xacbdc6);
  return (camera,pos,hour,weather,time)=>{
    const a=(hour-6)*Math.PI/12,d=daylight(hour),warm=1-T.MathUtils.smoothstep(Math.sin(a),0,.56);
    const dir=sky.material.uniforms.dir.value.set(Math.cos(a),Math.max(.15,Math.sin(a)),.48).normalize();
    sky.position.copy(camera.position);
    scene.fog.color.copy(blue).lerp(dusk,warm*.85).lerp(night,1-d);
    hemi.intensity=.49+d*1.12;hemi.color.set(0xd7e8ff).lerp(night,.55*(1-d));
    sun.position.copy(pos).addScaledVector(dir,160);sun.target.position.copy(pos);
    sun.color.set(0xffeed4).lerp(dusk,warm);sun.intensity=.12+2.14*d;
    light.wet.value=weather===2?1:0;
    scene.fog.density=[.0036,.012,.007][weather];
    if(weather){
      sun.intensity*=.39;hemi.intensity*=1.19;
      scene.fog.color.lerp(haze,.77*d);
    }
    rain.visible=weather===2;
    if(!rain.visible)return;
    const p=camera.position;
    for(let i=0;i<streaks.length;i+=6){
      const y=((drops[i+1]*27-time*17-p.y)%27+27)%27-9+p.y;
      const x=((drops[i]*36+time*1.6-p.x)%36+36)%36-18+p.x;
      const z=((drops[i+2]*36-p.z)%36+36)%36-18+p.z;
      streaks[i]=x;streaks[i+1]=y;streaks[i+2]=z;
      streaks[i+3]=x+.035;streaks[i+4]=y-.32;streaks[i+5]=z;
    }
    rainGeo.attributes.position.needsUpdate=true;
  };
}
