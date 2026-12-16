import * as T from 'three';
import {preparePlayers} from '../../src/character-preload.js';
import {contact,contactGrade} from './hd-occlusion.js';
import {skyGrade,airPass} from './sunlight.js';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';

// Keep the scene linear until after bloom. The blur runs at 1/16 the pixel count.
export function finish(renderer){
  const direct=(scene,camera)=>{
    renderer.render(scene,camera);
    preparePlayers(renderer,scene,camera);
  };
  if(!renderer.extensions.has('EXT_color_buffer_float'))return direct;
  const gl=renderer.getContext();
  const samples=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES);
  if(!samples?.length)return direct;
  const opts={type:T.HalfFloatType,depthBuffer:false};
  const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:Math.min(samples[0],4),depthTexture:new T.DepthTexture(1,1)});
  const small=new T.WebGLRenderTarget(1,1,opts),temp=new T.WebGLRenderTarget(1,1,opts);
  const softened=new T.WebGLRenderTarget(1,1,opts);
  const size=new T.Vector2();
  const uniforms={
    satin:{value:softened.texture},image:{value:target.texture},zMap:{value:target.depthTexture},bloom:{value:small.texture},
    inputMap:{value:null},pixel:{value:new T.Vector2()},axis:{value:new T.Vector2()},
    portrait:{value:false},polished:{value:false},rain:{value:false},viewUp:{value:new T.Vector3()},lens:{value:new T.Vector2()},
    clip:{value:new T.Vector2()},start:{value:false},day:{value:1}
  };
  function pass(code){
    return new FullScreenQuad(new T.ShaderMaterial({
      depthTest:false,depthWrite:false,uniforms,
      vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:'varying vec2 st;uniform float day;uniform vec2 pixel;\n'+code
    }));
  }
  const occlude=contact(renderer,uniforms,pass);
  const volume=airPass(renderer,uniforms,pass,opts);
  const blur=pass(`
    uniform sampler2D inputMap;
    uniform vec2 axis;
    uniform bool start;
    void main(){
      vec3 c;
      if(start){
        c=(texture2D(inputMap,st+pixel).rgb+texture2D(inputMap,st-pixel).rgb+
           texture2D(inputMap,st+pixel*vec2(-1.,1.)).rgb+texture2D(inputMap,st+pixel*vec2(1.,-1.)).rgb)*.25;
        // Prevent a non-finite HDR sample (e.g. a subpixel specular)
        // from being spread by both axes of the bloom kernel.
        if(any(isnan(c))||any(isinf(c)))c=vec3(0.);
        float brightness=max(c.r,max(c.g,c.b));
        c*=smoothstep(.12+.53*day,.55+.58*day,brightness);
      }else{
        c=texture2D(inputMap,st).rgb*.227;
        c+=(texture2D(inputMap,st+axis*1.385).rgb+texture2D(inputMap,st-axis*1.385).rgb)*.316;
        c+=(texture2D(inputMap,st+axis*3.231).rgb+texture2D(inputMap,st-axis*3.231).rgb)*.0705;
      }
      gl_FragColor=vec4(c,1.);
    }`);
  const smoothStone=pass(`
    uniform sampler2D image;
    void main(){
      vec2 k=pixel*1.24;
      vec3 a=texture2D(image,st+k).rgb+texture2D(image,st-k).rgb;
      vec3 b=texture2D(image,st+k*vec2(1.,-1.)).rgb+texture2D(image,st-k*vec2(1.,-1.)).rgb;
      gl_FragColor=vec4((a+b)*.195+texture2D(image,st).rgb*.22,1.);
    }`);
  const grade=pass(`
    uniform sampler2D image,bloom,zMap,satin;
    uniform vec2 clip,lens;
    uniform bool rain,portrait,polished;
    uniform vec3 viewUp;
    ${skyGrade}
    ${contactGrade}
    float depth(vec2 uv){
      float z=texture2D(zMap,uv).r;
      return clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
    }
    float valley(vec2 offset,float z){
      vec2 dz=z-vec2(depth(st+offset),depth(st-offset));
      dz*=1./max(.001,z*length(offset));
      dz=clamp(dz,-4.,4.)*(1.-smoothstep(vec2(4.),vec2(14.),abs(dz)));
      return smoothstep(.26,2.7,dz.x+dz.y);
    }
    // Trace reflected rays on stone, asphalt and wood. Dry surfaces use a broader lobe.
    // Reject off-screen samples and fade unreliable silhouettes at depth jumps.
    vec3 reflection(float z,vec3 incoming,float amount){
      vec3 at=vec3((st*2.-1.)/lens,-1.)*z;
      vec3 wave=(rain&&z<17.)?roadFilm(at)*amount:vec3(0.);
      vec3 bump=transpose(mat3(worldFromView))*vec3(wave.x,0.,wave.y);
      vec3 ray=reflect(normalize(at),normalize(viewUp+bump*.042));
      incoming+=vec3(.75,.895,1.)*abs(wave.z)*(.091+.18*day);
      incoming*=1.-.19*max(0.,-wave.z);
      float grazing=pow(1.-abs(dot(normalize(at),viewUp)),3.);
      float shift=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))));
      float previous=.085;
      float r=.137;
      for(int i=0;i<19;i++){
        r=r*1.31+.12;
        vec3 q=at+ray*r;
        if(q.z>-.12)break;
        vec2 uv=.5-.5*lens*q.xy/q.z;
        if(any(lessThan(uv,vec2(.001)))||any(greaterThan(uv,vec2(.999))))break;
        float delta=-q.z-depth(uv);
        if(delta>=0.){
          for(int j=0;j<4;j++){
            float t=(r+previous)*.5;
            q=at+ray*t;
            uv=.5-.5*lens*q.xy/q.z;
            delta=-q.z-depth(uv);
            if(delta>0.)r=t;else previous=t;
          }
          float confidence=(1.-smoothstep(.17,1.51,abs(delta)))*(1.-smoothstep(32.,66.,r))*smoothstep(.24,.86,r);
          vec2 edge=smoothstep(vec2(.01),vec2(.085),min(uv,1.-uv));
          float rough=rain?.45:1.03;
          vec2 axis=pixel*vec2(1.,1.86)*rough*clamp(1.31+r*.188,1.,6.7);
          vec2 jitter=axis*vec2(shift-.5,fract(shift*11.)-.5);
          uv+=jitter*.355;
          vec3 reflected=texture2D(satin,uv).rgb*.25;
          for(int k=0;k<8;k++){
            float a=float(k)*.785398;
            reflected+=texture2D(satin,uv+axis*vec2(cos(a),sin(a))).rgb*.09375;
          }
          reflected=mix(reflected,texture2D(bloom,uv).rgb,rain?.125:.256);
          float weight=amount*confidence*edge.x*edge.y*(.191+.577*grazing);
          return mix(incoming,min(reflected,vec3(1.46)),weight);
        }
        previous=r;
      }
      return incoming;
    }
    void main(){
      float z=depth(st);
      vec4 pixelColor=texture2D(image,st);
      vec3 c=pixelColor.rgb;
      if(any(isnan(c))||any(isinf(c)))c=vec3(.021,.023,.037);
      if(polished&&pixelColor.a<.98&&z<62.){
        c=reflection(z,c,(1.-pixelColor.a)*(1.-smoothstep(35.,62.,z)));
      }
      if(z<170.){
        vec2 stepSize=pixel*clamp(250./z,2.,9.);
        float valleySum=valley(stepSize*vec2(1.,0.),z)+valley(stepSize*vec2(0.,1.),z)+
                        valley(stepSize*vec2(1.25,1.25),z)+valley(stepSize*vec2(1.25,-1.25),z);
        if(aoDetails){
          float ao=access(z);
          c*=max(vec3(.28),vec3(1.)-ao*vec3(1.12,1.17,1.23)-.036*valleySum);
        }else c*=1.-.118*valleySum*(1.-smoothstep(75.,170.,z));
      }
      if(showAir)c=scatter(c,z);
      if(hasLamps)c+=texture2D(lampHaze,st).rgb;
      if(portrait&&z>1.91){
        // Defocus the room only. Reject closer taps to avoid halos on hair.
        vec2 radius=pixel*vec2(6.,6.)*smoothstep(1.91,3.4,z);
        vec3 sum=c;float samples=1.;
        for(int j=1;j<=20;j++){
          float angle=2.39996*float(j);
          vec2 v=st+radius*sqrt(float(j)*.05)*vec2(cos(angle),sin(angle));
          if(depth(v)<1.91)continue;
          samples+=1.;sum+=texture2D(image,v).rgb;
        }
        c=sum/samples*mix(1.,.68,smoothstep(1.91,2.9,z));
      }
      c+=texture2D(bloom,st).rgb*mix(.42,.104,day);
      c*=mix(1.28,1.1,day);
      float luma=dot(c,vec3(.2126,.7152,.0722));
      c=mix(vec3(luma),c,1.065);
      c=max(vec3(0.),c);
      c=c*(1.11+c*.65)/(1.+c*(.28+c*.65));
      c=pow(c,vec3(1.061,1.047,1.033));
      float mid=1.-smoothstep(.13,.74,luma);
      c*=mix(vec3(1.026,1.008,.987),vec3(.959,.992,1.039),mid*day);
      c+=vec3(.0012,.0018,.0024)*mid;
      vec2 corner=st-.5;
      c*=1.-.35*dot(corner,corner);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`);
  // Compile the remaining high-detail shader variants at the release's
  // first outdoor draw, with the correct light list and HDR target bound.
  // No meshes or textures need uploading to prepare a distant material.
  const primed=new WeakSet();
  function prepareDistricts(scene,camera){
    if(primed.has(scene)||!scene.userData.hydro)return;
    primed.add(scene);
    const batch=new T.Group(),seen=new Set();
    scene.traverse(obj=>{
      const m=obj.material;
      if(!obj.isMesh||!m||Array.isArray(m)||seen.has(m))return;
      if(!obj.isInstancedMesh&&!m.isShaderMaterial&&!m.isMeshStandardMaterial)return;
      if(!m.isShaderMaterial&&!m.isMeshStandardMaterial&&m.onBeforeCompile===T.Material.prototype.onBeforeCompile)return;
      seen.add(m);
      if(renderer.properties.get(m).currentProgram)return;
      // A read-only list for compile(): don't reparent anything in the scene.
      batch.children.push(obj);
    });
    if(!batch.children.length)return;
    if(renderer.extensions.has('KHR_parallel_shader_compile')){
      renderer.compileAsync(batch,camera,scene).catch(e=>console.warn('预载材质',e));
    }else renderer.compile(batch,camera,scene);
  }
  renderer.info.autoReset=false;
  return (scene,camera,quality,day,wet=false)=>{
    renderer.info.reset();
    if(!quality)return direct(scene,camera);
    renderer.getDrawingBufferSize(size);
    const w=Math.ceil(size.x/4),h=Math.ceil(size.y/4);
    target.setSize(size.x,size.y);small.setSize(w,h);temp.setSize(w,h);
    uniforms.pixel.value.set(1/size.x,1/size.y);
    uniforms.day.value=day;
    uniforms.clip.value.set(camera.near,camera.far);
    renderer.setRenderTarget(target);direct(scene,camera);
    prepareDistricts(scene,camera);
    uniforms.portrait.value=!!camera.userData.portrait;
    uniforms.rain.value=wet&&quality===2;
    uniforms.polished.value=quality===2&&(wet||day<.998)&&!uniforms.portrait.value;
    uniforms.viewUp.value.set(0,1,0).transformDirection(camera.matrixWorldInverse);
    uniforms.lens.value.set(camera.projectionMatrix.elements[0],camera.projectionMatrix.elements[5]);
    if(uniforms.polished.value){
      softened.setSize(Math.ceil(size.x/3),Math.ceil(size.y/3));
      renderer.setRenderTarget(softened);smoothStone.render(renderer);
    }
    occlude(size,quality===2&&!uniforms.portrait.value);
    volume(scene,camera,size,quality);
    function filter(from,to,x,y,start=false){
      uniforms.start.value=start;
      uniforms.inputMap.value=from.texture;
      uniforms.axis.value.set(x/w,y/h);
      renderer.setRenderTarget(to);blur.render(renderer);
    }
    filter(target,small,0,0,true);
    filter(small,temp,1.8,0);filter(temp,small,0,1.8);
    renderer.setRenderTarget(null);grade.render(renderer);
  };
}
