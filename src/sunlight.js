import {deckGLSL} from './cloud-layer.js';
import * as T from 'three';
import {lampsInAir} from './lamp-mist.js';

// Only the outdoor scene owns this light path. Indoor cameras, the map
// and the native wrapper can all use the same renderer without leakage.
const outside=new WeakMap();
export function linkDaylight(scene,sun,light){
  outside.set(scene,{sun,light});
}

// The low-resolution pass integrates *lit* air in the actual shadow volume.
// Reconstruct each camera ray, then move along it in directional-light space.
// R = illuminated length, G = moving cloud shade, B = linear depth, A = total air.
const marchCode=`
  #include <packing>
  ${deckGLSL}
  uniform sampler2D zMap,sunMap,weatherMap;
  uniform mat4 shadowFromView,worldFromView;
  uniform vec2 clip,lens;
  uniform float seconds,detail;
  uniform vec3 sunlight;
  void main(){
    float depth=texture2D(zMap,st).r;
    float z=-perspectiveDepthToViewZ(depth,clip.x,clip.y);
    vec3 v=vec3((st*2.-1.)/lens,-1.);
    vec3 worldDir=mat3(worldFromView)*v;
    vec3 origin=worldFromView[3].xyz;
    vec3 dst=origin+worldDir*z;
    vec2 u=deckUV(sunlight,dst,seconds);
    float shade=smoothstep(.23,.86,textureLod(weatherMap,u,4.3).r);
    // Use one sample near the eye to make the forward shaft track the cloud bank.
    float thru=1.-.59*smoothstep(.21,.94,textureLod(weatherMap,deckUV(sunlight,origin,seconds),3.8).r);
    vec3 p=shadowFromView[3].xyz;
    vec3 d=mat3(shadowFromView)*v;
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    float total=0.,lit=0.;
    float lengthZ=min(z,88.);
    float stepZ=lengthZ/detail;
    for(int i=0;i<36;i++){
      if(float(i)>=detail)break;
      float t=(float(i)+jitter)*stepZ;
      vec3 q=p+d*t;
      vec3 edge=min(q,1.-q);
      float fade=smoothstep(.002,.068,min(min(edge.x,edge.y),edge.z));
      float visibility=.69;
      if(fade>0.){
        float h=unpackRGBAToDepth(texture2D(sunMap,q.xy));
        visibility=mix(.69,step(q.z-.00036,h),fade);
      }
      float altitude=max(0.,origin.y+t*worldDir.y);
      float a=exp2(-altitude*.041-t*.009);
      lit+=a*visibility;
      total+=a;
    }
    float k=.0165*stepZ*length(v);
    gl_FragColor=vec4(lit*k*thru,shade,min(z,1900.),total*k);
  }
`;

export const skyGrade=`
  uniform sampler2D air,lampHaze;
  uniform bool hasLamps;
  uniform vec2 airStep;
  uniform vec3 sunView,beamColor;
  uniform float warm,powerAir,cover;
  uniform bool showAir;
  uniform float seconds;
  uniform mat4 worldFromView;
  // Two small, offset pools of expanding rings. A fixed world grid makes the
  // glints stay on the asphalt even when the rider is turning.
  vec3 impact(vec2 p,float sec){
    vec2 id=floor(p);
    vec3 seed=fract(id.xyx*vec3(.1593,.2217,.1355));
    seed+=dot(seed,seed.yzx+19.19);
    seed=fract((seed.xxy+seed.yzz)*seed.zyx);
    float age=fract(sec*(.87+.87*seed.y)+seed.x);
    vec2 d=fract(p)-.5-.39*(seed.yz-.5);
    float r=length(d),t=r-.204*age;
    float wave=exp2(-abs(t)*69.)-.59*exp2(-abs(t+.034)*80.);
    wave*=(1.-smoothstep(.06,.92,age))*smoothstep(.0,.062,age)*smoothstep(.04,.44,seed.z);
    return vec3(d/max(.002,r)*wave,wave);
  }
  vec3 roadFilm(vec3 pos){
    vec2 p=(worldFromView*vec4(pos,1.)).xz;
    vec3 drop=impact(p*1.81,seconds)+impact(p*2.48+1.637,seconds+5.17)*.72;
    return drop*(1.-smoothstep(5.,17.,-pos.z));
  }
  vec3 scatter(vec3 rgb,float z){
    // Filter with depth rejection. Clear sky behind a silhouette must not
    // bleed into a nearby trunk or an archway.
    vec4 accum=vec4(0.);
    float sum=0.;
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      vec2 delta=vec2(float(i),float(j));
      vec4 tap=texture2D(air,st+delta*airStep);
      float edge=abs(z-tap.b)/max(.6,.14*z);
      float w=(1.-.244*dot(delta,delta))/(1.+edge*edge);
      accum+=tap*w;sum+=w;
    }
    vec4 v=accum/max(.0001,sum);
    vec3 ray=normalize(vec3((st*2.-1.)/lens,-1.));
    float angle=clamp(dot(ray,sunView),0.,1.);
    float forward=.043+.29*pow(angle,4.)+1.16*pow(angle,22.)+.96*pow(angle,105.);
    float airAmount=powerAir*(.043+.106*warm)*forward;
    float fade=smoothstep(.15,2.6,z);
    float ground=1.-smoothstep(515.,1030.,z);
    float cloud=(.041-v.g*.247)*ground*(1.-warm*.58)*(1.-cover);
    rgb*=vec3(1.)+vec3(1.08,1.,.76)*cloud*powerAir*fade;
    float gaps=smoothstep(.0,.33,v.r)*smoothstep(.07,.46,v.a);
    rgb+=beamColor*powerAir*(.003+.016*warm)*gaps*pow(angle,9.)*ground;
    // The warm forward lobe is broken by every leaf and building casting a shadow.
    float field=max(0.,v.r-.235*v.a);
    rgb+=beamColor*field*airAmount*fade*(.18+.82*ground);
    rgb+=vec3(.018,.035,.063)*min(1.,v.a)*powerAir*(1.-angle)*.34*ground;
    return rgb;
  }
`;

export function airPass(renderer,uniforms,pass,opts){
  const air=new T.WebGLRenderTarget(1,1,opts);
  Object.assign(uniforms,{
    lampHaze:{value:null},hasLamps:{value:false},
    air:{value:air.texture},airStep:{value:new T.Vector2()},showAir:{value:false},
    sunMap:{value:null},weatherMap:{value:null},worldFromView:{value:new T.Matrix4()},
    shadowFromView:{value:new T.Matrix4()},beamColor:{value:new T.Color()},
    sunView:{value:new T.Vector3()},sunlight:{value:new T.Vector3()},
    warm:{value:0},seconds:{value:0},cover:{value:0},powerAir:{value:0},detail:{value:36}
  });
  const march=pass(marchCode);
  let shafts;
  return (scene,camera,size,quality)=>{
    const env=outside.get(scene);
    uniforms.showAir.value=false;
    uniforms.hasLamps.value=false;
    if(!env)return;
    uniforms.worldFromView.value.copy(camera.matrixWorld);
    uniforms.seconds.value=env.light.t.value;
    if(env.light.day.value<.998&&env.light.emitters){
      shafts??=lampsInAir(uniforms,env.light);
      shafts(renderer,camera,size,quality);
    }
    if(!env.sun.shadow.map)return;
    const {light,sun}=env;
    const power=light.beam.value;
    if(power<.008)return;
    const ratio=quality===2?3:5,w=Math.ceil(size.x/ratio),h=Math.ceil(size.y/ratio);
    air.setSize(w,h);
    uniforms.showAir.value=true;
    uniforms.airStep.value.set(.94/w,.94/h);
    uniforms.detail.value=quality===2?36:18;
    uniforms.shadowFromView.value.multiplyMatrices(sun.shadow.matrix,camera.matrixWorld);
    uniforms.sunView.value.copy(light.solar.value).transformDirection(camera.matrixWorldInverse);
    uniforms.sunlight.value.copy(light.solar.value);
    uniforms.sunMap.value=sun.shadow.map.texture;
    uniforms.weatherMap.value=light.autumnClouds.value;
    uniforms.warm.value=light.golden.value;uniforms.cover.value=light.overcast.value;
    uniforms.beamColor.value.copy(sun.color);
    uniforms.powerAir.value=power;
    renderer.setRenderTarget(air);march.render(renderer);
  };
}
