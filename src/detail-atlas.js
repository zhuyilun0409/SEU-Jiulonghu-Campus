import * as T from 'three';
import packed from '../assets/campus-details.gz';
import {leavesGLSL} from './season.js';
import {windGLSL} from './wind.js';
import {lightMode} from './web-bridge.js';
import {dressLibrary,dressCourt,dressPavilion} from './landmark-details.js';
import {plantCove} from './cove-garden.js';

// The Blender exporter normalises each axis independently (a bronze lip
// can be millimetres thick). All records fit in 16-bit index buffers.
export async function readDetails(){
  const data=await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const size=new DataView(data).getUint32(0,true);
  const names=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,size)));
  const result=new Map();
  let offset=size+4;
  const linear=Float32Array.from({length:256},(_,i)=>new T.Color().setRGB(i/255,0,0,T.SRGBColorSpace).r);
  for(const [name,[count,n,bias,step]] of Object.entries(names)){
    const read=(ArrayType,length)=>{
      const a=new ArrayType(data,offset,length);offset+=a.byteLength;return a;
    };
    const ints=read(Uint16Array,count*3),normals=read(Int8Array,count*3),bytes=read(Uint8Array,count*3);
    const masks=read(Uint8Array,count*2),indices=read(Uint16Array,n);
    const pos=new Float32Array(count*3),colors=new Uint16Array(count*3);
    for(let j=0;j<pos.length;j++){
      pos[j]=bias[j%3]+ints[j]*step[j%3];
      colors[j]=Math.round(linear[bytes[j]]*65535);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(pos,3));
    g.setAttribute('normal',new T.BufferAttribute(normals,3,true));
    g.setAttribute('color',new T.BufferAttribute(colors,3,true));
    g.setAttribute('profile',new T.BufferAttribute(masks,2));
    g.setIndex(new T.BufferAttribute(indices,1));
    g.computeBoundingSphere();result.set(name,g);
  }
  if(offset!==data.byteLength)throw Error('校园模型数据不完整');
  return result;
}

const bend=`
  #include <begin_vertex>
  vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
  float bend=profile.y/255.;
  if(bend>.001){
    float w=gust(p.xz,t)+.17*sin(3.5*t+p.y*4.31+p.x);
    vec3 force=vec3(.103,-.018*w,.066)*w*(1.+.46*wet)*bend;
    transformed+=inverse(mat3(instanceMatrix))*force;
  }
  if(profile.x==9.||profile.x==4.&&p.y<-.3)
    transformed.y+=.009*sin(t*1.18+p.x*1.12+p.z*1.74);
`;
function finish(light){
  const surface=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.841});
  const depth=new T.MeshDepthMaterial({side:T.DoubleSide,depthPacking:T.RGBADepthPacking});
  for(const m of [surface,depth]){
    m.customProgramCacheKey=()=>m===surface?'campus-atlas':'campus-depth';
    m.onBeforeCompile=s=>{
      Object.assign(s.uniforms,light);
      s.vertexShader=`
        attribute vec2 profile;
        uniform float t,wet;
        varying vec3 itemPoint,baseNormal;
        varying float kind;
        ${windGLSL}
      `+s.vertexShader.replace('#include <begin_vertex>',bend+(m===depth?'':`
        itemPoint=p;kind=profile.x;
        baseNormal=normalize(mat3(instanceMatrix)*normal);
      `));
      if(m===depth)return;
      s.fragmentShader=`
        varying vec3 itemPoint,baseNormal;
        varying float kind;
        uniform float wet,day,golden,overcast;
        uniform vec3 solar;
        ${leavesGLSL}
        float mineral(vec3 p){
          vec3 q=fract(p*vec3(.10274,.10919,.107));
          q+=dot(q,q.zxy+33.33);return fract((q.x+q.y)*q.z);
        }
      `+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 pt=itemPoint;
        float eye=distance(pt,cameraPosition);
        float grain=(mineral(floor(pt*162.))-.5)*(1.-smoothstep(5.,36.,eye));
        float up=normalize(baseNormal).y;
        if(kind==6.){
          // Stratified stone. Wetting is strongest along the splash zone.
          float channel=sin(11.*pt.x+sin(8.*pt.z)+pt.y*26.);
          float fleck=mineral(floor(pt*31.));
          float crust=.45*channel+.29*sin(7.3*pt.z+sin(19.*pt.x))+.39*fleck;
          float cap=smoothstep(.13,.88,up+.57*crust+.39*grain);
          float moss=smoothstep(-.63,.09,pt.y-.24*channel)*cap;
          float stain=smoothstep(-1.01,-.625,pt.y+.039*crust+.017*fleck);
          diffuseColor.rgb*=mix(vec3(1.),vec3(.41,.67,.207),moss);
          diffuseColor.rgb*=(.399+.56*stain)*(.86+.24*grain+.17*crust+.092*fleck)*(1.-.31*wet);
        }else if(kind==3.||kind==5.||kind==9.){
          diffuseColor.rgb=seasonalGrass(diffuseColor.rgb);
          diffuseColor.rgb*=kind==9.?.87:.714+.42*smoothstep(-.79,.79,pt.y);
          float towards=max(0.,dot(normalize(pt-cameraPosition),solar));
          totalEmissiveRadiance+=diffuseColor.rgb*(.116+.77*pow(towards,3.))*(1.-.71*overcast)*day;
        }else if(kind==2.){
          totalEmissiveRadiance+=diffuseColor.rgb*(.154+2.43*(1.-day));
        }else if(kind==0.){
          diffuseColor.rgb*=(.983+.149*grain)*(1.-wet*.297);
        }else if(kind==1.||kind==8.){
          float glint=pow(max(0.,dot(reflect(normalize(pt-cameraPosition),normalize(baseNormal)),solar)),33.);
          totalEmissiveRadiance+=diffuseColor.rgb*(.139+.82*glint*day*(1.-overcast));
          diffuseColor.rgb*=1.+.113*grain;
        }else if(kind==7.||kind==10.){
          float rings=sin(pt.x*23.+pt.z*32.+.39*pt.y+.72*sin(pt.z*17.+pt.y));
          diffuseColor.rgb*=.937+.097*rings+.22*grain;
        }
        if(day<1.&&kind!=2.&&(kind<2.||kind==7.||kind==8.)){
          vec2 a=mat2(.998016,.062958,-.062958,.998016)*pt.xz;
          vec3 amber=vec3(1.,.713,.422)*(1.-day);
          float x=abs(a.x);
          if(a.y< -298.&&a.y> -315.&&x<7.){
            float wash=pt.y>8.?.664:.349;
            totalEmissiveRadiance+=amber*(.042+diffuseColor.rgb)*wash;
          }
          if(a.y>122.&&a.y<145.&&x<72.){
            float f=abs(length(a-vec2(0.,134.28))-9.16);
            totalEmissiveRadiance+=amber*(.084+.16*exp(-1.41*f))*diffuseColor.rgb;
          }
          if(pt.x< -171.&&pt.x> -244.&&pt.z<46.&&pt.z> -60.){
            float rail=exp(-abs(pt.y-1.336)*4.64);
            totalEmissiveRadiance+=amber*(vec3(.038)+diffuseColor.rgb)*(.084+.32*rail);
          }
          if(a.y>46.&&a.y<81.&&x<60.){
            float h=pt.y;
            float jamb=min(abs(x-5.),abs(x-10.92));
            float beacon=exp(-1.43*abs(h-8.18)-1.63*jamb)*smoothstep(50.1,50.83,a.y);
            float soffit=exp(-abs(h-12.96)*.67);
            float door=exp(-abs(h-8.7)*.58)*exp(-abs(a.y-48.)*1.12);
            float cornice=exp(-abs(h-24.46)*.91);
            float base=.123+.324*soffit+.651*beacon+.171*door+.29*cornice;
            if(a.y>56.56)base=.123+.229*exp(-.156*abs(x-10.9));
            totalEmissiveRadiance+=amber*base*(.067+diffuseColor.rgb);
          }
        }
        if(snowPack>0.&&kind!=2.&&kind!=9.)
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.718,.792,.87),snowPack*smoothstep(.32,.94,up+.29*grain));
      `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        if(kind==1.||kind==8.)roughnessFactor=.387-.094*wet;
        else if(kind==9.)roughnessFactor=.41;
        else if(kind==6.)roughnessFactor=.37+.49*smoothstep(-.91,-.54,itemPoint.y)-.17*wet;
        else roughnessFactor-=.18*wet;
      `).replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        if(kind==1.||kind==8.)metalnessFactor=.43;
      `);
    };
  }
  return {surface,depth};
}

export async function addDetails(scene,world,light,planting,water,random,hd=false){
  const geometry=await readDetails(),{surface,depth}=finish(light);
  const obj=new T.Object3D(),table=new Map();
  const report=scene.userData.details={templates:geometry.size,items:0,active:0,triangles:0,groups:{}};
  function place(name,p,angle,scale,range,tint=0xffffff){
    const part=geometry.get(name);
    if(!part)throw Error('缺少模型 '+name);
    if(!table.has(name))table.set(name,[]);
    obj.position.fromArray(p);obj.rotation.y=angle;
    if(Array.isArray(scale))obj.scale.fromArray(scale);else obj.scale.setScalar(scale);
    obj.updateMatrix();
    const center=part.boundingSphere.center.clone().applyMatrix4(obj.matrix);
    const radius=part.boundingSphere.radius*Math.max(obj.scale.x,obj.scale.y,obj.scale.z);
    const rec={m:obj.matrix.clone(),color:new T.Color(tint),center,radius,range,shown:false};
    table.get(name).push(rec);report.items++;
    return rec;
  }
  const ctx={scene,world,light,planting,water,random,place,hd,report};
  dressLibrary(ctx);
  dressCourt(ctx);
  dressPavilion(ctx);
  const trees=plantCove(ctx);
  const batches=[];
  for(const [name,entries] of table){
    const low=geometry.get(name+'Low');
    for(const proxy of low?[false,true]:[false]){
      const items=proxy?entries.map(i=>({...i})):entries;
      const g=proxy?low:geometry.get(name);
      const part=new T.InstancedMesh(g,surface,items.length);
      part.name='细部 · '+name+(proxy?' · 远景':'');part.customDepthMaterial=depth;
      part.receiveShadow=true;part.visible=false;
      part.instanceMatrix.setUsage(T.DynamicDrawUsage);
      part.setColorAt(0,items[0].color);part.instanceColor.setUsage(T.DynamicDrawUsage);
      part.boundingSphere=new T.Sphere();
      for(const item of items)part.boundingSphere.union(new T.Sphere(item.center,item.radius+.16));
      const small=/^(rush|sedge|iris|bloom|pads|rock)/.test(name);
      part.userData.mirrorSkip=small&&!proxy||/^(drain|entrance|nosing|nozzle|well|grate|postCap|lantern)$/.test(name);
      report.groups[name+(proxy?'Low':'')]={count:items.length,triangles:g.index.count/3};
      scene.add(part);batches.push({part,items,small,proxy,low});
    }
  }
  const last=new T.Vector3(Infinity,0,0);
  let previous=-1,season=-1;
  return (position,quality,travel=1)=>{
    trees?.(position,quality,travel);
    const gain=(lightMode?.43:[.59,.825,1][quality])*travel;
    if(Math.abs(previous-gain)<.026&&last.distanceToSquared(position)<1.21&&season===light.season.value)return;
    previous=gain;last.copy(position);season=light.season.value;
    report.active=report.triangles=0;
    for(const {part,items,small,proxy,low} of batches){
      const far=part.boundingSphere.distanceToPoint(position)>250;
      let changed=false,visible=0,nearest=Infinity;
      const hidden=far||season===4&&/ · (pads|bloom|iris)/.test(part.name);
      for(const item of items){
        const d=hidden?Infinity:position.distanceTo(item.center)-item.radius;
        const range=item.range*gain+(item.shown?1.56:0);
        const near=small?(lightMode?9:gain*22):gain*45;
        const show=d<range&&(!low||proxy===(d>=near));
        if(item.shown!==show){changed=true;item.shown=show}
        if(show){visible++;nearest=Math.min(nearest,d)}
      }
      part.visible=visible>0;
      part.castShadow=quality>0&&!proxy&&nearest<(small?27:84)&&!lightMode;
      if(!visible)continue;
      if(changed){
        let n=0;
        for(const item of items)if(item.shown){
          part.setMatrixAt(n,item.m);part.setColorAt(n++,item.color);
        }
        part.instanceMatrix.clearUpdateRanges();
        part.instanceColor.clearUpdateRanges();
        part.instanceMatrix.addUpdateRange(0,n*16);
        part.instanceColor.addUpdateRange(0,n*3);
        part.instanceMatrix.needsUpdate=part.instanceColor.needsUpdate=true;
        part.count=n;
      }
      report.active+=visible;
      report.triangles+=visible*part.geometry.index.count/3;
    }
  };
}
