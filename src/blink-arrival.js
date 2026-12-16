import * as T from 'three';

// One grid for the actual posed skin, its ink contours, the light's depth pass
// and the incoming blocks. A row is about seven pixels tall at the walk camera.
const cell=.052;
const duration=1.22;
const grid=`
  uniform float pixelFront;
  const float blockSize=${cell};
  float pixelNoise(vec2 id){
    vec3 q=fract(id.xyx*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float pixelAge(vec2 id){
    float islands=pixelNoise(floor(id*.5)+31.7)-.5;
    return pixelFront-id.y+(pixelNoise(id)-.5)*4.9+islands*2.3;
  }
  vec3 pixelDye(float key){
    if(key>.83)return mix(vec3(1.55,.57,.08),vec3(2.,1.46,.47),(key-.83)*5.88);
    return mix(vec3(.008,.38,.49),vec3(.14,1.68,1.24),key*1.20);
  }
`;
const mask=`
  vec2 tile=floor(pixelGrid);
  float age=pixelAge(tile);
  if(age<0.)discard;
  // Each cell pops in separately. The dark seams close before its real
  // colour comes through, even on the reverse hull of the jacket.
  vec2 within=abs(fract(pixelGrid)-.5);
  float edge=max(within.x,within.y);
  if(edge>mix(.24,.502,smoothstep(0.,1.6,age)))discard;
`;
const light=`
  if(age<6.5){
    float seed=pixelNoise(tile+17.3);
    vec3 dye=pixelDye(seed);
    vec3 white=mix(vec3(.78,2.15,1.92),vec3(2.4,1.9,.89),step(.83,seed));
    float flash=(1.-smoothstep(.5,2.6,age))*(.37+.42*pixelNoise(tile+63.1));
    float seam=smoothstep(.394,.49,edge)*(1.-smoothstep(.64,3.,age));
    vec3 fill=mix(dye,white,flash)*(1.-.51*seam);
    outgoingLight=mix(fill,outgoingLight,smoothstep(1.14,5.1+seed*1.4,age));
  }
`;

// The two actors share some materials. Only swap this actor's mesh references,
// and reuse the variants across jumps. Preserve hair, skin and lamp hooks.
function pixelMaterial(original,uniforms,depth=false){
  const mat=depth?new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}):original.clone();
  const key=depth?'shadow':original.customProgramCacheKey();
  if(!depth)mat.onBeforeRender=original.onBeforeRender;
  mat.customProgramCacheKey=()=>key+'-blink-pixels';
  mat.onBeforeCompile=(s,renderer)=>{
    if(!depth)original.onBeforeCompile(s,renderer);
    Object.assign(s.uniforms,uniforms);
    s.vertexShader=`
      uniform vec3 pixelOrigin;
      uniform vec2 pixelAxis;
      varying vec2 pixelGrid;
    `+s.vertexShader.replace('#include <project_vertex>',`
      vec3 offsetWorld=(modelMatrix*vec4(transformed,1.)).xyz-pixelOrigin;
      pixelGrid=vec2(dot(offsetWorld.xz,pixelAxis),offsetWorld.y)/${cell}+vec2(.5,0.);
      #include <project_vertex>`);
    const at=depth?'#include <logdepthbuf_fragment>':'#include <opaque_fragment>';
    s.fragmentShader=grid+'varying vec2 pixelGrid;\n'+s.fragmentShader.replace(at,
      '{\n'+mask+(depth?'':light)+'\n}\n'+at);
  };
  return mat;
}

// Sample the indexed triangles only. The GLB garment submeshes use the same
// POSITION attribute, including vertices that are not in their own draw range.
function collectTargets(body,root,cloud){
  const {targetCell:slots,poseShift:shift}=cloud.geometry.attributes;
  const counts={shoes:235,trousers:430,sweater:510,skin:96,face:158};
  const point=new T.Vector3(),toLocal=new T.Matrix4(),seen=new Map(),anchors=[];
  root.updateMatrixWorld(true);
  const inverse=cloud.matrixWorld.clone().invert();
  shift.array.fill(0);shift.needsUpdate=true;
  let n=0;
  body.traverseVisible(m=>{
    if(!m.isMesh)return;
    const geo=m.geometry,idx=geo.index;
    const samples=geo.hasAttribute('lockPhase')?270:counts[m.material.name];
    if(!samples)return;
    toLocal.multiplyMatrices(inverse,m.matrixWorld);
    const len=idx?.count??geo.attributes.position.count;
    for(let k=0;k<samples;k++){
      const j=Math.floor((k+.5)*len/samples);
      const index=idx?idx.getX(j):j;
      m.getVertexPosition(index,point).applyMatrix4(toLocal);
      const x=Math.round(point.x/cell),y=Math.floor(point.y/cell);
      if(y<0||y>38)continue;
      const key=y*128+x;
      let slot=seen.get(key);
      if(slot===undefined){
        if(n===slots.count)return;
        slot=n++;seen.set(key,slot);
      }else if(slots.getZ(slot)>=point.z)continue;
      slots.setXYZ(slot,x,y,point.z);
      anchors[slot]={m,index,initial:point.clone(),y};
    }
  });
  slots.needsUpdate=true;
  cloud.geometry.instanceCount=n;
  // Only follow vertices in the rising band. IDs stay stable as limbs move
  // so starting to run doesn't re-roll the particles or leave a second pose.
  return front=>{
    root.updateMatrixWorld(true);
    inverse.copy(cloud.matrixWorld).invert();
    let last;
    for(let i=0;i<n;i++){
      const {m,index,initial,y}=anchors[i];
      if(y<front-7||y>front+16)continue;
      if(last!==m){toLocal.multiplyMatrices(inverse,m.matrixWorld);last=m}
      m.getVertexPosition(index,point).applyMatrix4(toLocal).sub(initial);
      shift.setXYZ(i,point.x,point.y,point.z);
    }
    shift.needsUpdate=true;
  };
}

// A single instanced draw. Loose chips follow short curved paths into
// the sampled cells. In the last few frames each cube squares up with
// the grid, then hands its colour to the character surface beneath it.
function blocks(front){
  const box=new T.BoxGeometry(1,1,1);
  const shape=new T.InstancedBufferGeometry();
  shape.setIndex(box.index);
  for(const k of ['position','normal'])shape.setAttribute(k,box.attributes[k]);
  const slots=new T.InstancedBufferAttribute(new Float32Array(480*3),3);
  slots.setUsage(T.DynamicDrawUsage);
  shape.setAttribute('targetCell',slots);
  shape.setAttribute('poseShift',new T.InstancedBufferAttribute(new Float32Array(slots.array.length),3).setUsage(T.DynamicDrawUsage));
  const paint=new T.ShaderMaterial({
    uniforms:{pixelFront:front},
    vertexShader:grid+`
      attribute vec3 targetCell,poseShift;
      varying vec3 glow;
      mat2 spin(float a){
        float c=cos(a),s=sin(a);
        return mat2(c,s,-s,c);
      }
      void main(){
        vec2 id=targetCell.xy;
        float age=pixelAge(id);
        float seed=pixelNoise(id+17.3);
        float a=pixelNoise(id+6.2);
        float b=pixelNoise(id+43.6);
        float lead=4.8+6.7*b;
        if(age< -lead||age>2.7){
          gl_Position=vec4(2.,2.,2.,1.);
          return;
        }
        vec3 goal=vec3(id.x*blockSize,(id.y+.5)*blockSize,targetCell.z+.013);
        float s=clamp(-age/lead,0.,1.);
        float drift=s*s*(1.88-.88*s);
        float side=id.x==0.?sign(a-.5):sign(id.x);
        vec3 delta=vec3(side*(.16+.44*b),(.5-a)*.49-.07,(seed-.5)*.66);
        delta.xz=spin(side*(a-.4)*drift*1.65)*delta.xz;
        vec3 center=goal+drift*delta+poseShift*(1.-drift);
        center.y=max(.035,center.y+.105*sin(3.14159*drift));
        float arrive=smoothstep(-lead,-lead+.38*lead,age);
        float shrink=1.-smoothstep(.22,2.65,age);
        float extent=blockSize*(.76+.21*a)*arrive*shrink*(1.-.72*drift);
        vec3 q=position,face=normal;
        mat2 turn=spin(side*(1.+seed*3.)*drift);
        q.xz=turn*q.xz;face.xz=turn*face.xz;
        q.xy=turn*q.xy;face.xy=turn*face.xy;
        float shading=.65+.35*dot(face,normalize(vec3(.52,.63,.72)));
        glow=pixelDye(seed)*shading*(.92+.65*arrive);
        glow+=vec3(1.1,1.55,1.22)*.46*smoothstep(-2.,0.,age);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(center+q*extent,1.);
      }`,
    fragmentShader:`
      varying vec3 glow;
      void main(){
        gl_FragColor=vec4(glow,1.);
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(shape,paint);
  mesh.name='瞬移 · 像素归位';mesh.frustumCulled=false;
  return mesh;
}

// Resolve the camera separately from the landing point. A back wall can
// otherwise push the camera through the actor and hide the entire reveal.
// Only a blocked view gets a new yaw. Check the line to the ankles too.
export function landingView(state,foot,inside,cast){
  const dist=Math.min(state.zoom,inside?4.13:6.25);
  const eye=foot.clone(),focus=foot.clone(),heel=foot.clone(),back=new T.Vector3();
  focus.y+=1.28;heel.y+=.14;
  const lift=Math.tan(.164-state.pitch+.072*inside);
  let turn=state.yaw,best=-Infinity;
  for(const offset of [0,1.5,-1.5,Math.PI,.79,-.79,2.32,-2.32]){
    const a=state.yaw+offset;
    back.set(Math.sin(a),lift,Math.cos(a)).normalize();
    const d=(cast(focus,back,dist+.26)??dist+.26)-.26;
    eye.copy(focus).addScaledVector(back,d).sub(heel);
    const range=eye.length();
    const blocked=cast(heel,eye.normalize(),range-.08)!=null;
    if(d>=Math.min(dist-.01,2.59)&&!blocked)return a;
    const score=d-(blocked?1.6:0);
    if(score>best){best=score;turn=a}
  }
  return turn;
}

export function pixelArrival(actor){
  const root=actor.root;
  const body=root.children.find(part=>part.getObjectByName('J_Bip_C_Hips'));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const front={value:0},axis={value:new T.Vector2()};
  const uniforms={pixelFront:front,pixelOrigin:{value:root.position},pixelAxis:axis};
  let cloud,variants,track,elapsed=0,active=false;
  function prepare(){
    const cache=new Map();
    variants=[];
    body.traverse(node=>{
      if(!node.isMesh)return;
      const base=node.material;
      if(!cache.has(base))cache.set(base,{
        color:pixelMaterial(base,uniforms),depth:pixelMaterial(base,uniforms,true)
      });
      variants.push({node,base,originalDepth:node.customDepthMaterial,...cache.get(base)});
    });
    cloud=blocks(front);
  }
  // While the map is up, compile only the current look. Match the linear
  // colour target used by finish() without submitting a second scene draw.
  const prepared=new WeakMap();
  function prime(renderer,camera,scene,quality){
    if(reduced.matches||!body||active)return;
    const hdr=quality>0&&renderer.extensions.has('EXT_color_buffer_float');
    const key=actor.gender+Number(hdr);
    if(prepared.get(scene)?.has(key))return;
    if(!cloud)prepare();
    const batch=new T.Group();
    body.traverseVisible(o=>{
      if(!o.isMesh)return;
      const {color}=variants.find(v=>v.node===o);
      const Part=o.isSkinnedMesh?T.SkinnedMesh:T.Mesh;
      batch.add(new Part(o.geometry,color));
    });
    batch.children.push(cloud);
    const previous=renderer.getRenderTarget();
    const target=hdr?new T.WebGLRenderTarget(1,1,{depthBuffer:false}):null;
    try{
      if(target)renderer.setRenderTarget(target);
      renderer.compile(batch,camera,scene);
      if(!prepared.has(scene))prepared.set(scene,new Set());
      prepared.get(scene).add(key);
    }finally{
      if(target){renderer.setRenderTarget(previous);target.dispose()}
    }
  }
  function stop(){
    if(!active)return;
    active=false;
    cloud.removeFromParent();track=null;
    for(const {node,base,originalDepth} of variants){
      node.material=base;
      node.customDepthMaterial=originalDepth;
    }
  }
  function start(){
    stop();
    if(reduced.matches||!body)return;
    if(!cloud)prepare();
    active=true;elapsed=0;
    front.value=-3.;
    for(const {node,color,depth} of variants){
      node.material=color;
      if(node.castShadow)node.customDepthMaterial=depth;
    }
    root.add(cloud);
  }
  function frame(step,camera){
    if(!active)return;
    if(reduced.matches||!root.visible)return stop();
    elapsed+=step;
    if(elapsed>=duration)return stop();
    front.value=-3.+50.*elapsed/duration;
    if(!track){
      cloud.rotation.y=camera.rotation.y-root.rotation.y;
      track=collectTargets(body,root,cloud);
    }else track(front.value);
    const angle=root.rotation.y+cloud.rotation.y;
    axis.value.set(Math.cos(angle),-Math.sin(angle));

    // Very close walk cameras crop the shoes. Start a little lower only
    // if needed. Leave the player's actual pitch and zoom untouched.
    const pos=camera.position,at=root.position;
    const feet=Math.atan2(pos.y-at.y+.054,Math.hypot(pos.x-at.x,pos.z-at.z));
    const limit=Math.atan(.86*Math.tan(camera.fov*Math.PI/360));
    const correction=T.MathUtils.clamp(feet+camera.rotation.x-limit,0,.46);
    camera.rotation.x-=correction*(1-T.MathUtils.smoothstep(front.value,7,40));
  }
  return {start,prime,frame,stop,get active(){return active},
    get wake(){return active?T.MathUtils.smoothstep(front.value,24,34):1}};
}
