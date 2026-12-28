import * as T from 'three';
import {waterLevel} from './lake.js';
import {registerWindow} from './instance-window.js';

// The same slightly curled, split fan is used on the grass, in the air and
// on the lake. Falling leaves have a different time scale for each tree.
function fan(){
  const p=[0,0,.31],vein=[.53],faces=[];
  for(let i=-8;i<=8;i++){
    const a=i*.144,r=i===0?.63:.91+.056*Math.cos(i*5.);
    p.push(Math.sin(a)*r,.143*Math.abs(a)+.055*Math.sin(i*2.18),.31-Math.cos(a)*r);
    vein.push(i%2?.89:1.12);
    if(i>-8)faces.push(0,i+8,i+9);
  }
  p.push(-.033,0,.29,.04,0,.29,.013,-.026,.89);
  vein.push(.54,.68,.88);faces.push(18,19,20);
  const g=new T.InstancedBufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('vein',new T.Float32BufferAttribute(vein,1));
  g.setIndex(faces);return g;
}
const vert=`
 uniform float t,wet,day;
 uniform vec3 solar;
 #ifdef LAKE
   uniform vec4 impact;
   uniform vec2 impulse;
 #endif
 attribute vec4 leafBase,variation;
 attribute float vein;
 varying vec3 tint;
 mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
 void main(){
   vec3 p=leafBase.xyz;
   float k=variation.z,swirl=variation.y;
   float scale=leafBase.w;
   float a=variation.x;
   float time=t*(.77+.45*k);
   vec3 q=position;
   float bright=.81;
   #ifdef AIR
     float f=fract(time*(.129+.046*swirl)+a);
     float wave=swirl*11.+time*1.72;
     p.y+=variation.w*(1.-f)+.11*sin(3.4*wave)*sin(3.14159*f);
     p.xz+=vec2(1.87,1.02)*f*(1.+.52*wet)+vec2(.7*cos(wave),.65*sin(wave*.67))*sin(f*3.14159);
     scale*=smoothstep(.0,.091,f)*(1.-smoothstep(.88,1.,f));
     q.yz=spin(.63+1.52*sin(wave*1.44))*q.yz;
     a+=.74*time+sin(wave);
     bright=1.04+.18*sin(2.4*wave);
   #endif
   #ifdef LAKE
     float wave=time*1.44+dot(p.xz,vec2(.39,.78));
     p.xz+=vec2(.134*sin(time*.72+swirl*22.),.16*cos(time*.59+a*11.));
     p.y+=.0053*sin(wave);
     a+=.39*cos(wave*.52);q.yz=spin(.12*sin(wave))*q.yz;
     if(impact.w>0.){
       vec2 from=p.xz-impact.xy-impulse*min(.14,impact.z*.41);
       float r=length(from);
       float size=.63+.55*impact.w;
       float jet=impact.z/size;
       float d=.32+3.5*jet/(1.+.17*jet)-r/size;
       float energy=(1.-smoothstep(.28,3.43,impact.z))*impact.w;
       float tilt=sin(10.8*d)*smoothstep(-.42,.13,d)*(1.-smoothstep(.24,2.4,d))*energy;
       p.xz+=from/max(.015,r)*(.37*smoothstep(-.21,.56,d)*energy+.046*tilt);
       p.y+=.018+.048*tilt;
       a+=.12*tilt;
       q.xy=spin(.36*tilt)*q.xy;
     }
     bright=1.02+.21*k+.13*sin(wave);
   #endif
   q.xz=spin(a*6.283)*q.xz;
   float dist=distance(p,cameraPosition);
   p+=q*scale*(1.-smoothstep(23.,43.,dist));
   vec3 tone=mix(vec3(.85,.285,.018),vec3(1.,.833,.109),k);
   tint=tone*vein*bright*mix(vec3(.115,.128,.167),vec3(1.04,.96,.82),day);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`;
const frag=`
 varying vec3 tint;
 void main(){
   gl_FragColor=vec4(tint,1.);
   #include <colorspace_fragment>
 }`;
function leafCell(x,z,set,kind){
  const data=new Float32Array(set),bounds=new T.Box3(),p=new T.Vector3();
  for(let i=0;i<data.length;i+=8){
    p.fromArray(data,i);bounds.expandByPoint(p);
    if(kind==='AIR'){p.y+=data[i+7];bounds.expandByPoint(p)}
  }
  // Include the fan itself, the full wet-weather drift in the wind
  // shader and the maximum water impulse from a moving swimmer.
  bounds.expandByScalar(kind==='FLOOR'?.18:kind==='LAKE'?.98:.31);
  if(kind==='AIR'){
    bounds.min.x-=.71;bounds.min.z-=.66;
    bounds.max.x+=3.58;bounds.max.z+=2.28;
  }
  return {x,z,data,bounds,drawn:false};
}
function leafWindow(scene,mesh,stream,active){
  // These fans are explicitly excluded from planar mirrors and have no
  // shadow material. Their vertices shrink to exactly zero at 43 metres.
  const triangles=mesh.geometry.index.count/3;
  let dirty=true;
  registerWindow(scene,mesh,(camera,frustum,stats,enabled)=>{
    let size=0,full=0;
    for(const cell of active){
      const draw=!enabled||cell.bounds.distanceToPoint(camera.position)<43.1&&frustum.intersectsBox(cell.bounds);
      if(draw!==cell.drawn){cell.drawn=draw;dirty=true}
      if(draw)size+=cell.data.length;
      full+=cell.data.length;
    }
    stats.streamCut+=(full-size)*triangles/8;
    mesh.geometry.instanceCount=size/8;
    if(!dirty||!size)return;
    let offset=0;
    for(const cell of active){
      if(!cell.drawn)continue;
      stream.array.set(cell.data,offset);offset+=cell.data.length;
    }
    stream.clearUpdateRanges();stream.addUpdateRange(0,size);
    stream.needsUpdate=true;dirty=false;
  });
  return ()=>{dirty=true};
}
export function driftingLeaves(scene,trees,number,light,level,water,rand){
  const {contains,motion}=water;
  const groups={AIR:[],LAKE:[],FLOOR:[]};
  function scatter(kind,x,y,z,size,h=0){
    groups[kind].push(x,y,z,size,rand(),rand(),rand(),h);
  }
  for(let i=0;i<number;i++){
    const [x,y,z,h]=trees[i];
    if(y<-.4||y>1)continue;
    for(let j=0;j<15;j++){
      const a=j*2.4,r=1.+rand()*2.8;
      scatter('AIR',x+Math.sin(a)*r,.09+y,z+Math.cos(a)*r,.048+.051*rand(),h*(.54+.31*rand()));
    }
    for(let j=0;j<27;j++){
      const a=rand()*6.283,r=.71+rand()*4.4;
      const u=x+Math.cos(a)*r,v=z+Math.sin(a)*r;
      if(contains(u,v))continue;
      const l=level({x:u,z:v});
      if(l<-.04||l>.19)continue;
      for(let k=0;k<7;k++){
        scatter('FLOOR',u+rand()*.86-.43,l+.009+rand()*.012,v+rand()*.89-.445,.044+.056*rand());
      }
    }
    // Select a subset of lake patches within a gust's travel of the tree.
    for(let j=0;j<77;j++){
      const a=rand()*6.283,r=2+rand()*15;
      const u=x+Math.cos(a)*r,v=z+Math.sin(a)*r;
      if(contains(u,v))scatter('LAKE',u,waterLevel+.022,v,.051+rand()*.061);
    }
  }
  // Group by 16 m cells once. Refill at most three instanced buffers
  // when the observer moves; the many leaves on the far bank cost nothing.
  const batches=[];
  for(const [kind,data] of Object.entries(groups)){
    const geom=fan(),count=data.length/8;
    const tiles=new Map();
    for(let i=0;i<data.length;i+=8){
      const x=Math.floor(data[i]/16)*16+8,z=Math.floor(data[i+2]/16)*16+8;
      const key=10000*x+z;
      if(!tiles.has(key))tiles.set(key,{x,z,set:[]});
      tiles.get(key).set.push(...data.slice(i,i+8));
    }
    const cells=Array.from(tiles.values(),({x,z,set})=>leafCell(x,z,set,kind));
    const stream=new T.InstancedInterleavedBuffer(new Float32Array(data.length),8,1);
    stream.setUsage(T.DynamicDrawUsage);
    geom.setAttribute('leafBase',new T.InterleavedBufferAttribute(stream,4,0));
    geom.setAttribute('variation',new T.InterleavedBufferAttribute(stream,4,4));geom.instanceCount=count;
    const mat=new T.ShaderMaterial({uniforms:{...light,...motion},vertexShader:vert,fragmentShader:frag,defines:{[kind]:1},side:T.DoubleSide});
    const mesh=new T.Mesh(geom,mat);
    mesh.userData.mirrorSkip=true;
    mesh.name='银杏 · '+({FLOOR:'落叶',AIR:'随风',LAKE:'浮叶'})[kind];
    mesh.frustumCulled=false;scene.add(mesh);mesh.visible=false;
    const active=[];
    batches.push({mesh,kind,cells,count,active,refresh:leafWindow(scene,mesh,stream,active)});
  }
  scene.userData.ginkgo.leaves=Object.fromEntries(batches.map(b=>[b.kind,b.count]));
  const last=new T.Vector3(Infinity,0,0);
  let previous=-1,priorSeason=-1;
  return (pos,quality)=>{
    if(previous===quality&&light.season.value===priorSeason&&last.distanceToSquared(pos)<13)return;
    priorSeason=light.season.value;
    last.copy(pos);previous=quality;
    let visible=0;
    for(const {mesh,kind,cells,active,refresh} of batches){
      active.length=0;
      if((priorSeason===0||priorSeason===3)&&pos.y<51&&(quality>0||kind!=='FLOOR')){
        for(const cell of cells){
          if((pos.x-cell.x)**2+(pos.z-cell.z)**2>64**2)continue;
          active.push(cell);visible+=cell.data.length/8;
        }
      }
      mesh.visible=!!active.length;
      refresh();
    }
    scene.userData.ginkgo.activeLeaves=visible;
  };
}
