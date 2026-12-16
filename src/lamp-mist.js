import * as T from 'three';

// Only the occupied volume of each luminaire is shaded. Stop integration at
// the first opaque object in the main view, including branches and passers-by.
export function lampsInAir(uniforms,light){
  const volume=new T.Scene(),target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
  volume.background=new T.Color(0);
  const geo=new T.InstancedBufferGeometry(),box=new T.BoxGeometry();
  geo.index=box.index;geo.attributes={...box.attributes};
  const data=new T.InstancedBufferAttribute(new Float32Array(128*4),4).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('lamp',data);
  const pixel={value:new T.Vector2()};
  const m=new T.Mesh(geo,new T.ShaderMaterial({
    depthWrite:false,depthTest:false,side:T.BackSide,transparent:true,blending:T.AdditiveBlending,
    uniforms:{pixel,lens:uniforms.lens,clip:uniforms.clip,zMap:uniforms.zMap,day:light.day,cover:light.overcast},
    vertexShader:`
      attribute vec4 lamp;
      varying vec3 relative;
      varying float style;
      void main(){
        relative=lamp.xyz-cameraPosition;
        style=lamp.w;
        float radius=lamp.w<.8?1.3:4.7;
        float drop=lamp.w<.8?1.7:6.96;
        vec3 p=lamp.xyz+position*vec3(radius*2.,drop,radius*2.)-vec3(0.,drop*.5,0.);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 relative;
      varying float style;
      uniform sampler2D zMap;
      uniform vec2 pixel,lens,clip;
      uniform float day,cover;
      void main(){
        vec2 uv=gl_FragCoord.xy*pixel;
        float z=texture2D(zMap,uv).r;
        float stop=clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
        vec3 dir=vec3((uv*2.-1.)/lens,-1.);
        float dl=length(dir);dir=transpose(mat3(viewMatrix))*dir/dl;
        bool small=style<.8;
        float h=small?1.68:6.88;
        vec3 center=relative-vec3(0.,h*.47,0.);
        float mid=dot(center,dir),radius=h*.853;
        float start=max(0.,mid-radius);
        float span=min(stop*dl,mid+radius)-start;
        if(span<.001)discard;
        float total=0.;
        float stride=span/24.;
        for(int i=0;i<24;i++){
          vec3 p=(start+(float(i)+.5)*stride)*dir-relative;
          float u=-p.y/h;
          float width=.039+.58*max(u,0.);
          float r2=dot(p.xz,p.xz)/(h*h*width*width);
          float scatter=exp2(-r2*2.85)*smoothstep(0.,.056,u)*(1.-smoothstep(.55,1.,u));
          total+=scatter/(.185+max(u,0.));
        }
        float power=total*stride/h*(.044+.072*cover)*(1.-day)*(1.-smoothstep(72.,128.,mid));
        vec3 color=style<1.02?vec3(1.,.51,.16):vec3(1.,.761,.46);
        gl_FragColor=vec4(color*power,1.);
      }`
  }));
  m.frustumCulled=false;volume.add(m);
  const point=new T.Vector3();
  return (renderer,camera,size,quality)=>{
    const lamps=light.emitters;
    let count=0;
    for(let i=0;i<lamps.length&&count<data.count;i+=4){
      point.fromArray(lamps,i);
      if(point.distanceToSquared(camera.position)>132*132)continue;
      data.setXYZW(count++,point.x,point.y,point.z,lamps[i+3]);
    }
    if(!count)return;
    data.needsUpdate=true;geo.instanceCount=count;
    const factor=quality===2?2:3;
    const w=Math.ceil(size.x/factor),h=Math.ceil(size.y/factor);
    target.setSize(w,h);pixel.value.set(1/w,1/h);
    renderer.setRenderTarget(target);renderer.render(volume,camera);
    uniforms.lampHaze.value=target.texture;
    uniforms.hasLamps.value=true;
  };
}
