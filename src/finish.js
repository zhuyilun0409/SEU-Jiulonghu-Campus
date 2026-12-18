import {compact,lightMode,phone} from './web-bridge.js';
import * as T from 'three';
import {preparePlayers} from './character-preload.js';
import {skyGrade,airPass} from './sunlight.js';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';

// Keep the scene linear until after bloom. The blur runs at 1/16 the pixel count.
export function finish(renderer){
  const direct=(scene,camera)=>{
    renderer.render(scene,camera);
    if(!lightMode)preparePlayers(renderer,scene,camera);
  };
  if(lightMode)return phone.firstView(renderer);
  if(!renderer.extensions.has('EXT_color_buffer_float'))return direct;
  const gl=renderer.getContext();
  const samples=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES);
  if(!samples?.length)return direct;
  const opts={type:T.HalfFloatType,depthBuffer:false};
  const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:compact?0:Math.min(samples[0],4),depthTexture:new T.DepthTexture(1,1)});
  const small=new T.WebGLRenderTarget(1,1,opts),temp=new T.WebGLRenderTarget(1,1,opts);
  const size=new T.Vector2();
  const uniforms={
    image:{value:target.texture},zMap:{value:target.depthTexture},bloom:{value:small.texture},
    inputMap:{value:null},pixel:{value:new T.Vector2()},axis:{value:new T.Vector2()},
    portrait:{value:false},rain:{value:false},viewUp:{value:new T.Vector3()},lens:{value:new T.Vector2()},
    clip:{value:new T.Vector2()},start:{value:false},day:{value:1}
  };
  function pass(code){
    return new FullScreenQuad(new T.ShaderMaterial({
      depthTest:false,depthWrite:false,uniforms,
      vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:'varying vec2 st;uniform float day;uniform vec2 pixel;\n'+code
    }));
  }
  const volume=airPass(renderer,uniforms,pass,opts);
  const blur=pass(`
    uniform sampler2D inputMap;
    uniform vec2 axis;
    uniform bool start;
    vec3 highlight(vec2 uv){
      vec3 c=texture2D(inputMap,uv).rgb;
      if(any(isnan(c))||any(isinf(c)))return vec3(0.);
      // Extract light before downsampling. Cap very hot sign strokes so
      // their halo doesn't bleach neighbours or reprint text on a face.
      float peak=max(c.r,max(c.g,c.b));
      float gain=smoothstep(.59+.46*day,1.48+.6*day,peak);
      return c*gain*min(1.,2.55/max(.001,peak));
    }
    void main(){
      vec3 c;
      if(start){
        vec2 diag=vec2(pixel.x,-pixel.y);
        c=(highlight(st+pixel)+highlight(st-pixel)+highlight(st+diag)+highlight(st-diag))*.25;
      }else{
        // Bilinear pairs (1,2) and (3,4) cover every reduced texel once.
        // Stretching their offsets leaves gaps between bright replicas.
        c=texture2D(inputMap,st).rgb*.227027;
        c+=(texture2D(inputMap,st+axis*1.384615).rgb+texture2D(inputMap,st-axis*1.384615).rgb)*.316216;
        c+=(texture2D(inputMap,st+axis*3.230769).rgb+texture2D(inputMap,st-axis*3.230769).rgb)*.070270;
      }
      gl_FragColor=vec4(c,1.);
    }`);
  const grade=pass(`
    uniform sampler2D image,bloom,zMap;
    uniform vec2 clip,lens;
    uniform bool rain,portrait;
    uniform vec3 viewUp;
    ${skyGrade}
    float depth(vec2 uv){
      float z=texture2D(zMap,uv).r;
      return clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
    }
    // Trace a short view-space reflection only for rain-soaked pavement.
    // Reject off-screen samples and fade unreliable silhouettes at depth jumps.
    vec3 reflection(float z,vec3 incoming,float amount){
      vec3 at=vec3((st*2.-1.)/lens,-1.)*z;
      vec3 wave=(rain&&z<17.)?roadFilm(at)*amount:vec3(0.);
      vec3 bump=transpose(mat3(worldFromView))*vec3(wave.x,0.,wave.y);
      vec3 ray=reflect(normalize(at),normalize(viewUp+bump*.042));
      incoming+=vec3(.75,.895,1.)*abs(wave.z)*(.091+.18*day);
      incoming*=1.-.19*max(0.,-wave.z);
      float grazing=pow(1.-abs(dot(normalize(at),viewUp)),3.);
      float shift=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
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
          float confidence=(1.-smoothstep(.26,1.32,abs(delta)))*(1.-smoothstep(23.,48.,r));
          vec2 edge=smoothstep(vec2(.0),vec2(.1),min(uv,1.-uv));
          vec2 jitter=pixel*vec2(shift-.5,fract(shift*11.)-.5)*(1.3+r*.18);
          vec3 reflected=texture2D(image,uv+jitter).rgb;
          reflected=mix(reflected,texture2D(bloom,uv+jitter).rgb,.28);
          return mix(incoming,min(reflected,vec3(2.6)),amount*confidence*edge.x*edge.y*(.21+.52*grazing));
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
      if(rain&&pixelColor.a<.98&&z<58.){
        c=reflection(z,c,(1.-pixelColor.a)*(1.-smoothstep(32.,58.,z)));
      }
      // Mesh AO and contact shadows stay attached to the subject. Sampling
      // neighbouring depth here projected a second outline onto the floor.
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
      c+=texture2D(bloom,st).rgb*mix(.15,.032,day);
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
    uniforms.portrait.value=!!camera.userData.portrait;
    uniforms.rain.value=wet&&quality===2;
    uniforms.viewUp.value.set(0,1,0).transformDirection(camera.matrixWorldInverse);
    uniforms.lens.value.set(camera.projectionMatrix.elements[0],camera.projectionMatrix.elements[5]);
    volume(scene,camera,size,quality);
    function filter(from,to,x,y,start=false){
      uniforms.start.value=start;
      uniforms.inputMap.value=from.texture;
      uniforms.axis.value.set(x/w,y/h);
      renderer.setRenderTarget(to);blur.render(renderer);
    }
    filter(target,small,0,0,true);
    filter(small,temp,1,0);filter(temp,small,0,1);
    renderer.setRenderTarget(null);grade.render(renderer);
  };
}
