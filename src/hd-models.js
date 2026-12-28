import {addVehicle} from './vehicle-lots.js';
import {instanceWindow} from './instance-window.js';
import {leavesGLSL} from './season.js';
import everyday from '../hd/lib/everyday.gz';
import {eaves} from './eaves.js';
import {cycleOutline} from './cycle-outline.js';
import {libraryCycleRows} from './survey-gardens.js';
// Blender collection instances. One draw per finish and prototype within a
// radius, even when hundreds of repetitions are scattered around a district.
import {entryGlass} from './entry-glass.js';
import {accent} from './landscape-light.js';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import cycles from '../hd/lib/cycles.gz';
import {maples} from './maples.js';
import maple from '../hd/lib/maple.gz';
import shore from '../hd/lib/shore.gz';
import {shoreline} from './hd-shore.js';
import library from '../hd/lib/library.gz';
import {libraryDetails} from './hd-library.js';
import food from '../hd/lib/food.gz';
import {diningDetails} from './hd-sites.js';
import residence from '../hd/lib/residence.gz';
import {skyGLSL} from './horizon.js';
import {noiseGLSL} from './lake.js';
import {nightGLSL} from './night.js';
const v=(x,y,z)=>new T.Vector3(x,y,z),up=v(0,1,0);
export function frame(x,z,a){
 const c=Math.cos(a),s=Math.sin(a);
 const abs=(u,h,w)=>v(x+c*u+s*w,h,z+c*w-s*u);
 return {x,z,a,abs};
}
const trim={trim:[.69,.05],metal:[.31,.46],glass:[.17,.15],glow:[.41,.12],rubber:[.88,0],cloth:[.82,0],flora:[.82,0],reed:[.77,0],pad:[.56,0],leaf:[.75,0]};
function material(kind,light){
 const [roughness,metalness]=trim[kind];
 const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness,metalness});
 const plants=['leaf','reed','flora','pad'].includes(kind);
 const motion=kind==='cloth'?`
      float amp=clamp(-position.y,0.,1.4);
      vec3 wave=vec3(.041,.021,.117)*sin(1.86*t+hp.x*1.37+hp.z*.61-amp*3.21)*amp;
      wave.z+=.086*amp*amp*(.48+.52*sin(t*2.34+hp.x*.59+hp.z*.31));
      transformed+=wave;
   `:plants?`
      float amp=${kind==='reed'?'max(0.,position.y)*.095':kind==='leaf'?'smoothstep(.6,5.,position.y)*.16':kind==='pad'?'.018':'.012'};
      float guy=sin(t*1.83+hp.x*.72+hp.z*.58)+.34*sin(t*3.47+hp.x*4.89-hp.z*3.5);
      transformed+=amp*vec3(guy,.24*cos(t*1.73+hp.x*.55),guy*.44);
   `:'';
 const vs=`
   vec4 hdOrigin=vec4(position,1.);
   #ifdef USE_INSTANCING
     hdOrigin=instanceMatrix*hdOrigin;
   #endif
   hp=(modelMatrix*hdOrigin).xyz;
   hn=inverseTransformDirection(transformedNormal,viewMatrix);
   localPoint=position;
   ${motion}
 `;
 const vary='varying vec3 hp,hn,localPoint;\n';
 m.name='手作 · '+kind;
 m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,light);
   s.vertexShader=vary+'uniform float t;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vs);
   s.fragmentShader=vary+'uniform float t,day,wet;\n'+skyGLSL+noiseGLSL+leavesGLSL+nightGLSL+(kind==='glass'?entryGlass:'')+s.fragmentShader
    .replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 nSurface=normalize(hn)*(gl_FrontFacing?1.:-1.);
      vec3 hpView=cameraPosition-hp;
      float hDist=length(hpView);
      ${kind==='leaf'?`
        // Fade only foliage very close to the lens. Do not leave an opaque
        // leaf filling the screen when the chase camera passes a hanging twig.
        if(hDist<1.46){
          float screen=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))));
          if(screen>smoothstep(.86,1.46,hDist))discard;
        }
      `:''}
      float groundShade=smoothstep(.09,.8,hp.y);
      float micro=hash2(floor((hp.xz+hp.y*.49)*163.))-.5;
      diffuseColor.rgb*=(.96+.038*micro)*(.67+.33*groundShade);
      if(day<.999&&hp.y<34.&&hDist<165.){
        totalEmissiveRadiance+=masonry(mat2(.998,.063,-.063,.998)*hp.xz,hp,nSurface,1.,diffuseColor.rgb)*(1.-day)*.74;
        if(hp.y<10.)totalEmissiveRadiance+=pools(hp,nSurface,diffuseColor.rgb,1.,hDist)*(1.-day);
      }
      ${plants?`
        if(season!=0.){
          bool red=diffuseColor.r>diffuseColor.g*1.45;
          if(season==1.||season==2.){
            if(red)diffuseColor.rgb=dot(diffuseColor.rgb,vec3(.319,.534,.147))*vec3(.553,1.367,.278);
          }
          if(!red||season!=3.)diffuseColor.rgb=seasonalLeaf(diffuseColor.rgb,groves(hp.xz));
          if(snowPack>0.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.704,.79),snowPack*smoothstep(.07,.96,nSurface.y)*.78);
        }
        float sss=pow(max(0.,dot(-normalize(hpView),solar)),2.);
        diffuseColor.rgb*=.9+.18*noise2(hp.xz*3.12+hp.y);
        totalEmissiveRadiance+=diffuseColor.rgb*day*(.091+.48*sss)*(1.-overcast);
      `:''}
      ${kind==='glow'?`float opal=1.-smoothstep(18.,30.,length(hp.xz+vec2(210.,43.)));
        float panel=1.-.22*abs(sin(localPoint.y*5.81));
        totalEmissiveRadiance+=diffuseColor.rgb*(.18+mix(3.17,1.84*panel,opal)*(1.-day));`:''}
      ${kind==='cloth'?`
        float thread=sin(hp.x*417.)*sin(hp.y*422.);
        diffuseColor.rgb*=.93+.057*thread;
        totalEmissiveRadiance+=diffuseColor.rgb*.056*day;
      `:''}
    `)
    .replace('#include <opaque_fragment>',`
      ${kind==='metal'||kind==='glass'?`
        vec3 rc=reflect(-normalize(hpView),nSurface);
        float grazing=1.-abs(dot(normalize(hpView),nSurface));
        vec3 ambient=mix(vec3(.14,.129,.103)*day,skyColor(rc),smoothstep(-.23,.17,rc.y));
        ${kind==='glass'?`
          vec2 pr=vec2(rc.x-rc.z,rc.y)*vec2(4.,7.);
          float hedge=noise2(pr*.89)*.122+noise2(pr*3.52)*.083+noise2(pr*22.1)*.024;
          float silhouette=smoothstep(.014,.033,hedge-rc.y)*smoothstep(-.24,.061,rc.y);
          vec3 vegetation=vec3(.09,.175,.107)*(.29+.71*day)*(.4+.72*noise2(pr*16.));
          ambient=mix(ambient,vegetation,silhouette*.82);
          float transmit=(1.-smoothstep(.45,1.,grazing))*(1.-smoothstep(.28,.62,abs(nSurface.y)));
          // A small dorm transom has no door hall behind its glass.
          bool sash=localPoint.z>0.&&localPoint.z<.5&&localPoint.y<2.08;
          vec3 behind=sash?vec3(.032,.051,.059)*day:
            behindGlass(hp,localPoint,nSurface,normalize(hpView),1.-day);
          if(sash)ambient*=.66;
          outgoingLight=mix(outgoingLight*.29+behind*transmit,ambient*vec3(.66,.833,.92),.23+.29*day+.342*grazing);
        `:`
          outgoingLight+=ambient*(.081+.22*pow(grazing,3.))*mix(vec3(1.),diffuseColor.rgb,.49);
        `}
      `:''}
      #include <opaque_fragment>
    `);
 };
 m.customProgramCacheKey=()=>'seu/detail.7/'+kind;
 return m;
}
const toLinear=Array.from({length:256},(_,i)=>Math.round(255*new T.Color().setRGB(i/255,0,0,T.SRGBColorSpace).r));
const columnTrim=new Set([0x363936,0x6a3f30,0xbe8859,0x8a412f,0x91472b,0xbd7c4a,0xa0afa9]);
async function decode(source,models){
 const buf=await new Response(new Blob([source]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const size=new Uint32Array(buf,0,1)[0],base=4+((size+3)&~3);
 const header=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,size)));
 for(const [key,parts] of Object.entries(header)){
   if(key==='cafeSteps')continue; // Superseded by the shared two-run stair.
   const finishes=[];
   for(const [kind,off,n,ni] of parts){
    const start=base+off;
    const p=new Float32Array(n*3),normal=new Int8Array(n*3),uv=new Float32Array(n*2),sky=new Uint8Array(n),colors=new Uint8Array(n*3);
    const xyz=new Float32Array(buf,start,5*n),u8=new Uint8Array(buf,start,20*n),i8=new Int8Array(buf,start,20*n);
    for(let i=0;i<n;i++){
     for(let j=0;j<3;j++){
      p[3*i+j]=xyz[5*i+j];normal[3*i+j]=i8[i*20+12+j];
      colors[3*i+j]=toLinear[u8[i*20+15+j]];
     }
     const x=xyz[5*i],y=xyz[5*i+1],z=xyz[5*i+2];
     // The two shop columns were set back for the stair. Select whole
     // bronze collars and bolts by their baked colours (the overhead
     // bracket crosses the same volume). Never split the crown triangles.
     if(key==='portico'&&kind==='metal'&&z>1.75&&z<2.65&&
        (Math.abs(x-11.52)<.45||Math.abs(x-14.95)<.45)){
      const j=i*20+15;
      if(columnTrim.has((u8[j]<<16)|(u8[j+1]<<8)|u8[j+2]))p[3*i+2]-=1.72;
     }
     const nx=Math.abs(normal[3*i]),ny=Math.abs(normal[3*i+1]),nz=Math.abs(normal[3*i+2]);
     const top=ny>Math.max(nx,nz);
     uv[i*2]=!top&&nx>nz?-z:x;uv[i*2+1]=top?-z:y;
     sky[i]=Math.min(255,154+Math.max(0,y)*62);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(p,3));
    g.setAttribute('normal',new T.BufferAttribute(normal,3,true));
    g.setAttribute('uv',new T.BufferAttribute(uv,2));
    g.setAttribute('skylight',new T.BufferAttribute(sky,1,true));
    g.setAttribute('color',new T.BufferAttribute(colors,3,true));
    const ix=n<65536?Uint16Array:Uint32Array;
    // Keep only the index span. A view here would retain the whole unpacked
    // model a second time, including all vertices already copied above.
    g.setIndex(new T.BufferAttribute(new ix(buf,start+20*n,ni).slice(),1));
    g.computeBoundingSphere();finishes.push([kind,g]);
   }
   models.set(key,finishes);
 }
}
export async function atelier(scene,world,light,stream,pbr,dorms,rng,seats,streets){
 const models=new Map(),batches=new Map(),mats={},updates=[],listeners=[];
 const random=rng(13697);
 await Promise.all([residence,cycles,food,library,shore,maple,everyday].map(s=>decode(s,models)));
 const temp=new T.Object3D();
 const stats=scene.userData.arts={models:models.size,prototypes:{},instances:0,active:0,triangles:0};
 function put(key,f,u,y,w,rot=0,dist=50,scale=1,color=0xffffff){
  const m=models.get(key);
  if(!m)throw Error('Missing prefab '+key);
  temp.position.copy(f.abs(u,y,w));
  temp.rotation.set(0,f.a+rot,0);
  if(Array.isArray(scale))temp.scale.fromArray(scale);else temp.scale.setScalar(scale);
  temp.updateMatrix();
  const item={key,p:temp.position.clone(),matrix:temp.matrix.clone(),dist,color:new T.Color(color)};
  if(!batches.has(key))batches.set(key,[]);
  batches.get(key).push(item);
  if(!stats.prototypes[key]){
   stats.prototypes[key]=0;
   stats.triangles+=m.reduce((n,[k,g])=>n+g.index.count/3,0);
  }
  stats.prototypes[key]++;stats.instances++;
  return item;
 }
 function solid(f,x,y,z,w,h,d,rot=0){
   const p=f.abs(x,y,z),q=new T.Quaternion().setFromAxisAngle(up,f.a+rot);
   world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setRotation(q).setTranslation(p.x,p.y,p.z));
 }
 function finish(){
  for(const [key,batch] of batches){
    const layers=[];
    for(const [kind,geo] of models.get(key)){
     const solid=Object.hasOwn(trim,kind);
     const mat=solid?(mats[kind]??=material(kind,light)):pbr(kind);
     if(!solid){
      const zones=new Set();
      for(const o of batch){
       const k=Math.round(o.p.x/55)*128+Math.round(o.p.z/55);
       if(zones.has(k))continue;
       zones.add(k);stream.register(kind,o.p.x,o.p.z,Math.min(100,o.dist+26));
      }
     }
     const mesh=new T.InstancedMesh(geo,mat,batch.length);
     mesh.name='Blender · '+key+' / '+kind;
     mesh.castShadow=!['glass','glow','pad'].includes(kind);
     mesh.receiveShadow=true;
     mesh.frustumCulled=true;mesh.count=0;mesh.visible=false;
     mesh.setColorAt(0,new T.Color());
     mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
     mesh.instanceColor.setUsage(T.DynamicDrawUsage);
     // Only unpickable, opaque scenery with a bounded vertex offset.
     if(kind==='leaf'||kind==='flora'||kind==='reed'||key==='bole'||key==='cycle-outline'){
       if(kind==='reed'&&!geo.boundingBox)geo.computeBoundingBox();
       instanceWindow(scene,mesh,.14,kind==='reed'?Math.max(.12,geo.boundingBox.max.y*.145):.25);
     }
     scene.add(mesh);layers.push(mesh);
    }
    updates.push([batch,layers]);
  }
 }
 const ctx={put,solid,seats,level:streets.level,road:streets.road,grass:streets.lawn,scene,world,light,frame,random,stream,listeners,pbr};
 houses(ctx,dorms);eaves(ctx,dorms);
 diningDetails(ctx);
 libraryDetails(ctx);
 shoreline(ctx);
 maples(ctx,rng(429507));
 models.set('cycle-outline',[['metal',cycleOutline()]]);
 const cycleRng=rng(36111),back=frame(0,0,.063);
 for(const [x,z,side] of libraryCycleRows){
   const angle=side<0?0:Math.PI;
   put('bikeLane',back,x,0,z,angle,183);
   for(let i=0;i<8;i++){
     if(cycleRng()<.26)continue;
     const model=cycleRng()<.119?'scooter'+Math.floor(cycleRng()*3):'bike'+Math.floor(cycleRng()*5);
     const xyz=[back,x+(i-3.5)*.672,.183,z+.19*(cycleRng()-.5),angle+(cycleRng()-.5)*.171];
     const size=.936+.058*cycleRng();
     const close=put(model,...xyz,38,size);
     const far=put('cycle-outline',...xyz,469,size,i%5===0?0xf5ad8a:0xf5faff);
     far.near=38;
     if(model.startsWith('bike')){
       // Hide both authored LODs as soon as this particular bike leaves.
       const color=[0x279aaf,0xe8a044,0x4a727f,0xb25b4b,0x3a867c][Number(model.at(-1))];
       const bay=addVehicle(scene,'bike',close.p,back.a+xyz[4]+Math.PI,color);
       bay.prefab=true;bay.invalidate=()=>lastQ=-1;
       far.bay=close.bay=bay;
     }else solid(back,xyz[1],.64,xyz[3],.47,.94,1.73,xyz[4]);
   }
 }
 // Keep measured crown heights and collision geometry. Root flares and
 // scaly bark only load within walking distance, hiding the 5-sided trunks.
 const canopyRand=rng(92377);
 const spots=[...scene.userData.hydro.willows];
 function flood(x,y,z,h){
   if(h<4.6)return;
   const shore=(x> -335&&x< -114&&z> -131&&z<123),east=x>490&&x<866&&z> -317&&z<82;
   const library=x> -113&&x<114&&z> -88&&z<190;
   if(!shore&&!east&&!library)return;
   const separation=shore?11.6:library?12.8:16.1;
   if(spots.some(([u,w])=>(x-u)**2+(z-w)**2<separation**2))return;
   spots.push([x,z]);
   const style=spots.length%6;
   const spot=v(x+.508,y+.10,z-.46);
   accent(light,spot,style===1||style===4?2:style===3?3:1);
   if(streets.lawn(spot))put('treeSpot',frame(spot.x,spot.z,.6),0,y+.017,0,0,38);
 }
 for(const [x,y,z,h,,tone,r] of streets.boles){
   flood(x,y,z,h);
   const a=canopyRand()*Math.PI*2,rad=Math.min(r,.48)/.27;
   const f=frame(x,z,a);
   put('bole',f,0,-.026+y,0,0,41,[rad,Math.min(2.05,h/9.72),rad],canopyRand()>.35?0xfff5df:0xd1c4b8);
   if(rad>.56&&streets.lawn(f.abs(0,0,0)))put('duff',f,0,.06,0,-a*.37,19,Math.min(1.25,.73+.41*rad));
 }
 finish();
 const last=v(Infinity,0,0);
 let lastQ=-1,lastSeason=-1,lastScale=-1;
 return (pos,time,q,moving=1)=>{
  for(const tick of listeners)tick(pos,time,q);
  if(q===lastQ&&lastScale===moving&&lastSeason===light.season.value&&pos.distanceToSquared(last)<3.2)return;
  lastScale=moving;
  lastSeason=light.season.value;
  last.copy(pos);lastQ=q;
  stats.active=0;
  for(const [batch,layers] of updates){
   const scale=[.53,.82,1][q]*moving;
   let n=0;
   for(const o of batch){
    if(o.bay?.taken||o.bay?.moved)continue;
    const d2=o.p.distanceToSquared(pos);
    if(d2>(o.dist*scale)**2||(o.near&&d2<=(o.near*scale)**2))continue;
    for(const m of layers){m.setMatrixAt(n,o.matrix);m.setColorAt(n,o.color)}
    n++;
   }
   stats.active+=n;
   for(const m of layers){
    m.visible=n>0&&!(lastSeason!==0&&lastSeason!==3&&m.name.startsWith('Blender · litter'));
    m.count=n;
    if(!n)continue;
    m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,16*n);
    m.instanceColor.clearUpdateRanges();m.instanceColor.addUpdateRange(0,3*n);
    m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;
    m.computeBoundingSphere();
   }
  }
 };
}
function houses({put,solid,frame,random},dorms){
 for(const b of dorms){
  if(b.district!=='桃')continue;
  const special=b.name==='桃园8B'||b.name==='桃园8D';
  const f=frame(b.x,b.z,b.a),d=b.depth;
  if(!special&&b.court>0)put('hall',f,0,0,d+2.635,0,85);
  const n=Math.round((2*b.width-2)/3.68),step=(2*b.width-2)/n;
  for(const sign of [1,-1]){
   if(sign!==b.court)continue;
   const side=sign>0?0:Math.PI;
   for(const x of [1,Math.floor(n/2)-2,n-2]){
    put('stack',f,(x-n/2)*step,0,sign*(d+.966),side,56);
   }
   for(let l=special?1:0;l<6;l++){
    const base=l*3.22+.77;
    for(let i=0;i<n;i++){
     if(!l&&Math.abs(i+.5-n/2)<1.1&&sign>0)continue;
     const u=step*(i+.5-n/2);
     const add=(k,x,y,z,dist,s=1)=>put(k,f,u+x*sign,base+y,(d+z)*sign,side,dist,s);
     add('balcony',0,0,.037,48,[step/3.68,1,1]);
     if(l===0)continue;
     const seed=random();
     if(i%4===1&&(l+b.number+i)%5!==2)add('condenser',-.14,.244,1.204,37,.95);
     if(seed>.54&&seed<.94){
       const j=Math.floor(random()*6);
       add('linen'+j,.41,2.08,.712,42);
       if(seed<.73)add('linen'+((j+3)%6),-.424,2.07,.756,41,.83);
     }
     if(i%4!==1&&random()>.86)add('terrace',.58,.687,.95,37,.92);
    }
   }
  }
 }
}
