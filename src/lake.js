import {marginField,waterMargin} from './cove-water.js';
import {lakeBounds,waterVisibility} from './water-visibility.js';
import {reflectScene,waterSchedule} from './planar.js';
import {compact} from './web-bridge.js';
import {cloudGLSL} from './cloud-layer.js';
import {surfaceMotion,wavesGLSL,overheadWaterGLSL} from './water-motion.js';
import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';

export const noiseGLSL=`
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
`;

const shader={
  name:'Jiulonghu',
  uniforms:Reflector.ReflectorShader.uniforms,
  vertexShader:`
    uniform mat4 textureMatrix;
    varying vec4 projected;
    varying vec3 wp;
    void main(){
      projected=textureMatrix*vec4(position,1.);
      wp=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,
  fragmentShader:`
    uniform sampler2D tDiffuse,nearShore;
    uniform float day,wet,t,amount,density;
    uniform vec3 haze,solar;
    uniform float golden,sunrise,overcast;
    varying vec3 wp;
    varying vec4 projected;
    ${noiseGLSL}
    ${wavesGLSL}
    ${cloudGLSL}
    void main(){
      vec3 view=cameraPosition-wp;
      float dist=length(view);
      view/=dist;
      float grazing=pow(1.-abs(view.y),3.);
      vec2 p=wp.xz;
      float swell=noise2(p*.31+vec2(.13,-.17)*t)-.5;
      float ripple=noise2(p*vec2(.93,4.1)+vec2(.42,-.68)*t+swell)-.5;
      float wind=noise2(p*vec2(3.7,11.)+t*vec2(-1.,1.3))-.5;
      float fine=1.-smoothstep(18.,94.,dist);
      float wave=.65*swell+ripple+wind*.6*fine;
      vec2 slope=vec2(swell+ripple*.24,wave)*(1.+wet*.6);
      // In clear weather the far bank stays legible. Sub-metre wind
      // ripples keep breaking the highlights close to the observer.
      float calm=day*(1.-.88*wet)*(1.-.73*golden);
      slope*=1.-calm*(.47-.13*fine);
      vec3 wake=disturbance(p,wave);
      slope+=wake.xy;
      vec3 n=normalize(vec3(slope.x*.13,1.,slope.y*.17));
      vec3 ray=reflect(-view,n);
      vec3 sky=mix(vec3(.01,.025,.068),vec3(.19,.48,.75),day);
      vec3 reflection=mix(haze,sky,.42+ray.y*.45);
      if(amount<.999&&day>.01){
        vec3 air=fineWeather(normalize(mix(vec3(-view.x,abs(view.y),-view.z),ray,.23)),day,golden,overcast,solar,t,haze);
        reflection=mix(reflection,air,day*.93);
      }
      if(amount>.001&&projected.w>0.){
        vec2 center=projected.xy/projected.w;
        float night=1.-day;
        // Tighter crests at right angles to the observer, long coloured
        // highlights in the direction of view. The source is the clipped scene.
        float crest=noise2(p*vec2(1.9,8.1)+vec2(-.77,.81)*t);
        float crossWave=noise2(p.yx*vec2(1.62,6.4)+vec2(.86,-.54)*t);
        float streak=mix(crossWave,crest,abs(view.z))-.5;
        vec2 uv=center+slope*mix(vec2(.012,.033),vec2(.005,.029),night);
        uv.y+=streak*.014*night;
        // Clamp the offset at the edge of the visible reflection. A fade
        // on the inside of this rectangle left bright vertical strips.
        vec2 edge=smoothstep(vec2(-.038),vec2(-.001),min(center,1.-center));
        vec3 planar=texture2D(tDiffuse,clamp(uv,.0007,.9993)).rgb;
        if(night>.001){
          vec3 spread=vec3(0.);
          float extent=(.023+.041*abs(wave)+wet*.021)*(.73+.45*fine);
          float jitter=hash2(floor(p*vec2(29.,57.)))-.5;
          for(int i=-5;i<=5;i++){
            float k=(float(i)+.74*streak+.29*jitter)*.2;
            vec2 tap=uv+vec2(.0013*streak*k,k*extent);
            vec3 color=texture2D(tDiffuse,clamp(tap,.001,.999)).rgb;
            float power=max(color.r,max(color.g,color.b));
            spread+=min(color,vec3(3.4))*(1.-abs(k)*.72)*smoothstep(.047,.41,power);
          }
          planar+=night*spread*(.151+.127*streak+.081*wave);
          planar*=1.+night*(.07+.26*streak+.09*wind);
        }
        reflection=mix(reflection,planar,amount*edge.x*edge.y);
      }
      vec3 deep=mix(vec3(.004,.018,.028),vec3(.031,.14,.166),day);
      deep*=.91+.22*wave+.21*noise2(p*.052);
      float mirror=mix(.29+.53*grazing,.59+.344*grazing,calm);
      ${overheadWaterGLSL}
      vec3 c=mix(deep,reflection,mirror*(.974+.044*ripple));
      ${waterMargin}
      float glint=max(dot(ray,solar),0.);
      vec3 sunlight=mix(vec3(1.,.927,.794),mix(vec3(1.,.46,.139),vec3(1.,.674,.325),sunrise),golden);
      float flash=smoothstep(.008,.132,solar.y)*(1.-overcast);
      vec2 rippled=normalize(ray.xz+vec2(.0001));
      float aligned=max(dot(rippled,normalize(solar.xz+vec2(.0001))),0.);
      float path=pow(aligned,223.)*exp(-6.1*abs(ray.y-solar.y));
      float glimmer=pow(glint,83.)*.26+pow(glint,641.)*1.37+pow(glint,3650.)*4.52;
      c+=sunlight*flash*(glimmer+path*(.16+.28*wave)*golden);
      if(day<.999){
        vec3 moon=normalize(vec3(.44,.52,-.78));
        float m=max(0.,dot(ray,moon));
        float line=pow(max(0.,dot(rippled,normalize(moon.xz))),117.)*exp(-5.6*abs(ray.y-moon.y));
        c+=vec3(.436,.697,1.)*(1.-day)*(1.-overcast)*(.32*pow(m,86.)+1.94*pow(m,832.)+line*(.18+.22*wave));
        c+=vec3(.001,.008,.014)*(1.-day)*(.7+wave);
      }
      c+=vec3(.69,.89,1.)*smoothstep(.59,.8,wave)*fine*(.045+.48*day);
      c=mix(c,mix(vec3(.15,.27,.37),vec3(.88,1.08,1.14),day),min(.93,wake.z));
      c=mix(haze,c,exp(-density*density*dist*dist));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
};

export const waterLevel=-1.02;
export function lake(scene,geo,light,desktop){
  // Use the actual triangulated shoreline, including islands, for the reflection budget.
  const triangles=[],position=geo.attributes.position;
  for(let i=0;i<geo.index.count;i+=3){
    const [a,b,c]=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(position,geo.index.getX(i+j)));
    triangles.push(new T.Triangle(a,b,c));
  }
  const budget=lakeBounds(triangles);
  const level=waterLevel;
  const surface=new Path2D(),test=document.createElement('canvas').getContext('2d');
  for(const {a,b,c} of triangles){
    surface.moveTo(a.x,a.z);surface.lineTo(b.x,b.z);surface.lineTo(c.x,c.z);surface.closePath();
  }
  const contains=(x,z)=>test.isPointInPath(surface,x,z);
  geo.translate(0,-level,0).rotateX(Math.PI/2);
  const water=new Reflector(geo,{shader:desktop?{...shader,fragmentShader:desktop.fragmentShader}:shader,textureWidth:640,textureHeight:384,multisample:0});
  water.name='九龙湖 · 水光';
  water.material.side=T.DoubleSide;
  water.position.y=level;water.rotation.x=-Math.PI/2;
  const uniforms=water.material.uniforms;
  const motion=surfaceMotion();
  Object.assign(uniforms,light,motion,desktop?.uniforms??{nearShore:{value:marginField()}},{amount:{value:0},haze:{value:scene.fog.color},density:{value:0}});
  scene.add(water);

  const render=water.onBeforeRender,last=new T.Vector3(Infinity,0,0);
  const refresh=waterSchedule(water,light);
  let distance=Infinity,interval=0,qualityLevel=0,travel=0;
  water.onBeforeRender=function(renderer,scene,camera){
    if(uniforms.amount.value===0)return;
    if(!renderer.extensions.has('EXT_color_buffer_float')){uniforms.amount.value=0;return}
    const target=water.getRenderTarget(),size=desktop?(qualityLevel===2?1440:832):compact?(qualityLevel===2?704:416):(qualityLevel===2?1152:704);
    const aspect=T.MathUtils.clamp(camera.aspect,.46,2.35);
    const w=Math.round(size*Math.min(aspect,1)),h=Math.round(size/Math.max(1,aspect));
    if(target.width!==w||target.height!==h)target.setSize(w,h);
    if(!refresh(scene,camera,interval,travel,budget.visible))return;
    reflectScene(this,render,renderer,scene,camera,budget.crop);
  };
  waterVisibility(water,()=>uniforms.amount.value>0&&distance>4.5);
  function update(pos,time,quality){
    if(last.distanceToSquared(pos)>9){
      last.copy(pos);distance=budget.distance(pos);
    }
    qualityLevel=quality;uniforms.density.value=scene.fog.density;
    const radius=quality===2?155:92;
    uniforms.amount.value=quality?1-T.MathUtils.smoothstep(distance,radius*.56,radius):0;
    const high=T.MathUtils.smoothstep(pos.y,10,52);
    const far=T.MathUtils.smoothstep(distance,12,69);
    travel=.108+far*2.36+high*4.8;
    interval=(quality===2?.032:.054)+.076*far+.021*high;
  }
  return {contains,update,motion};
}
