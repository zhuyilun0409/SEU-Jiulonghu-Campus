import * as T from 'three';

// Zero retains the mixed-season sakura and golden ginkgo of existing saves.
export const seasonNames=['原景','春樱','盛夏','金秋','冬雪'];
export function seasonMenu(state,redraw){
  const strip=document.getElementById('seasons'),weather=document.getElementById('weather');
  for(const [i,name] of seasonNames.entries()){
    const b=document.createElement('button');b.textContent=name;b.dataset.season=i;
    b.onclick=()=>{state.season=i;refresh();redraw()};
    strip.appendChild(b);
  }
  function refresh(){
    Array.from(strip.children).forEach((b,i)=>b.setAttribute('aria-pressed',i===state.season));
    weather.options[2].textContent=state.season===4?'降雪':'阵雨';
  }
  refresh();return refresh;
}

export const leavesGLSL=`
 uniform float season,snowPack;
 float groves(vec2 p){
   return .55*sin(dot(p,vec2(.1625,.127)))+.45*sin(dot(p,vec2(-.029,.186)));
 }
 vec3 seasonalLeaf(vec3 base,float species){
   if(season<.5)return base;
   if(season<1.5)return base*vec3(1.18,1.23,.78)+vec3(.009,.012,.001);
   if(season<2.5)return base*vec3(.68,1.02,1.04);
   float y=dot(base,vec3(.24,.64,.12));
   if(season<3.5){
     vec3 rust=mix(vec3(2.42,1.08,.143),vec3(2.07,.275,.069),smoothstep(.24,.94,species));
     return mix(base*vec3(1.14,.85,.61),y*rust,smoothstep(-.35,.29,species));
   }
   return mix(base*vec3(.61,.67,.95),vec3(.73,.65,.61)*y,smoothstep(-.58,.27,species));
 }
 vec3 seasonalGrass(vec3 base){
   if(season==0.)return base;
   if(season==1.)return base*vec3(1.01,1.2,.883);
   if(season==2.)return base*vec3(.63,1.09,.91);
   float y=dot(base,vec3(.28,.63,.09));
   return mix(base*vec3(1.18,.91,.62),y*vec3(1.13,.852,.514),season==4.?.91:.36);
 }
`;
// Apply only to upper faces. Noise is continuous across separately streamed
// roads, stone courses and roof pieces. Vertical windows remain clear.
export const coatGLSL=`
 vec3 powder(vec3 base,vec3 p,float up,float kind,float sky){
   if(snowPack<.001||up<.36)return base;
   vec2 uv=p.xz;
   float drifts=noise2(uv*.335)+.23*(noise2(uv*2.6)-.5);
   float grain=hash2(floor(uv*77.))-.5;
   float dust=smoothstep(.4,.95,up)*(.61+.39*sky)*snowPack;
   float wind=smoothstep(.29,.62,drifts);
   float dep=kind==8.?(.071+.41*wind):(kind==1.?(.32+.46*wind):.88+.119*wind);
   if(p.y>4.4)dep=mix(.62,.999,wind);
   vec3 lightSnow=vec3(.811,.86,.927)*(.864+.12*drifts+grain*.085);
   return mix(base,lightSnow*(.84+.25*min(1.,dot(base,vec3(.28,.64,.08)))),dust*dep);
 }
`;

// World-space, fixed-seed snow volume. Keep the flake size in metres and
// wrap only past the fade distance. One draw, no per-frame CPU particle loop.
export function flurries(scene,light,random){
  const count=3800,a=new Float32Array(count*3);
  for(let i=0;i<a.length;i++)a[i]=random();
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(a,3));
  const mat=new T.ShaderMaterial({
    uniforms:{t:light.t,day:light.day},transparent:true,depthWrite:false,
    vertexShader:`
      uniform float t,day;
      varying float alpha;
      void main(){
        vec3 seed=position;
        float speed=1.06+seed.z*.87;
        float size=fract(seed.z*385.47);
        float phase=seed.x*38.+t*(.81+seed.y*.58);
        vec3 move=vec3(.436*t+.32*sin(phase),-speed*t+.047*sin(phase*1.58),.117*t+.27*cos(phase*.789));
        vec3 volume=vec3(28.,17.,28.);
        vec3 offset=mod(position*volume+move-cameraPosition,volume)-volume*.5;
        vec3 p=cameraPosition+offset;
        vec2 court=mat2(.978148,.207912,-.207912,.978148)*(p.xz-vec2(656.,-408.));
        bool dry=p.y<3.77&&((abs(court.x-16.)<4.55&&abs(court.y+9.)<1.97)||
          (abs(court.x)<3.3&&abs(court.y-47.)<7.83));
        if(dry||p.y<.055){
          gl_Position=vec4(0.,0.,2.,1.);alpha=0.;gl_PointSize=1.;return;
        }
        vec4 v=viewMatrix*vec4(p,1.);
        float d=length(offset);
        float edge=max(abs(offset.y)*.118,max(abs(offset.x),abs(offset.z))*.072);
        alpha=(1.-smoothstep(.66,1.,edge))*smoothstep(.47,1.49,d)*(.41+size*.55);
        float px=clamp((6.4+16.*size)/max(1.,-v.z),1.14,9.);
        gl_PointSize=px;gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying float alpha;
      uniform float day;
      void main(){
        vec2 q=gl_PointCoord*2.-1.;
        float shape=1.-smoothstep(.055,1.,dot(q,q));
        gl_FragColor=vec4(mix(vec3(.33,.429,.639),vec3(1.31,1.39,1.53),day),alpha*shape);
        #include <colorspace_fragment>
      }`
  });
  const flakes=new T.Points(g,mat);flakes.frustumCulled=false;flakes.visible=false;
  flakes.name='冬雪 · 飘雪';scene.add(flakes);
  return (snow,quality)=>{flakes.visible=snow;g.setDrawRange(0,[970,2350,count][quality])};
}

// A small circular buffer records compacted snow. Reuse the actual support
// height so crossing a ramp doesn't paint prints in mid-air.
export function footmarks(scene,ground){
  const count=88,geo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const stamps=new T.InstancedBufferAttribute(new Float32Array(count*2),2);
  geo.setAttribute('imprint',stamps);
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
    uniforms:{now:{value:0},day:{value:1}},
    vertexShader:`
      varying vec2 p;varying vec2 mark;attribute vec2 imprint;
      void main(){p=uv*2.-1.;mark=imprint;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`
      uniform float now,day;varying vec2 p,mark;
      void main(){
        float age=1.-smoothstep(17.,38.,now-mark.x);
        float fade;
        if(mark.y>.5){
          float x=mark.y>1.5?abs(abs(p.x)-.638)*3.3:abs(p.x);
          fade=1.-smoothstep(.33,1.,x);
        }else{
          vec2 heel=(p+vec2(.02,.546))*vec2(1.5,2.47);
          vec2 toe=(p-vec2(.0,.36))*vec2(1.11,1.59);
          fade=1.-smoothstep(.65,1.,min(dot(heel,heel),dot(toe,toe)));
          fade*=.88+.12*cos(28.*p.y);
        }
        gl_FragColor=vec4(mix(vec3(.011,.017,.026),vec3(.064,.095,.14),day),age*fade*.38);
        #include <colorspace_fragment>
      }`
  });
  const prints=new T.InstancedMesh(geo,mat,count),stamp=new T.Object3D();
  prints.frustumCulled=false;prints.visible=false;prints.count=0;prints.name='雪地 · 足迹与车辙';scene.add(prints);
  const last=new T.Vector3();let next=0,reset=true,side=1,latest=-99;
  return (foot,time,state,standing,day)=>{
    if(state.season!==4){prints.visible=false;prints.count=0;reset=true;next=0;return}
    mat.uniforms.day.value=day;mat.uniforms.now.value=time;
    prints.visible=prints.count>0&&time-latest<38;
    if(!standing){reset=true;return}
    const d=last.distanceTo(foot),mode=state.bike?1:state.skate?2:0;
    if(reset||d>3.2){last.copy(foot);reset=false;return}
    if(d<(mode?.34:.64))return;
    const angle=Math.atan2(last.x-foot.x,last.z-foot.z);
    const pt=stamp.position.copy(foot);
    if(mode)pt.lerp(last,.5);
    else{side*=-1;pt.x+=Math.cos(angle)*.101*side;pt.z-=Math.sin(angle)*.101*side}
    last.copy(foot);
    const h=ground(pt.x,pt.z,pt.y+.27);
    if(h==null||h<.008||Math.abs(h-pt.y)>.2)return;
    pt.y=h+.012;
    stamp.rotation.y=angle;stamp.scale.set(mode===2?.265:mode===1?.051:.137,1,mode?d+.028:.303);
    stamp.updateMatrix();prints.setMatrixAt(next,stamp.matrix);stamps.setXY(next,time,mode);
    prints.count=Math.min(count,prints.count+1);next=(next+1)%count;
    stamps.needsUpdate=prints.instanceMatrix.needsUpdate=true;latest=time;
  };
}
