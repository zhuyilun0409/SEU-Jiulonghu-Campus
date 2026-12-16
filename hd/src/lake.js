import {cloudGLSL} from '../../src/cloud-layer.js';
import {surfaceMotion,wavesGLSL,overheadWaterGLSL} from '../../src/water-motion.js';
import {waterVisibility} from './water-visibility.js';
import {reflectScene,reflectionSky} from './planar.js';
import * as T from 'three';
import {waterGLSL} from './hd-shore.js';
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
    uniform sampler2D tDiffuse;
    uniform float day,wet,t,amount,density;
    uniform vec3 haze,solar;
    uniform float golden,sunrise,overcast;
    varying vec3 wp;
    varying vec4 projected;
    ${noiseGLSL}
    ${wavesGLSL}
    ${cloudGLSL}
    ${waterGLSL}
    void main(){
      vec3 view=cameraPosition-wp;
      float dist=length(view);
      view/=dist;
      float night=1.-day;
      float quiet=night*(1.-.74*wet);
      vec2 p=wp.xz;
      float swell=noise2(p*.31+vec2(.13,-.17)*t)-.5;
      float ripple=noise2(p*vec2(.93,4.1)+vec2(.42,-.68)*t+swell)-.5;
      float wind=noise2(p*vec2(3.7,11.)+t*vec2(-1.,1.3))-.5;
      float fine=1.-smoothstep(18.,94.,dist);
      float wave=.48*swell+ripple+wind*.49*fine;
      vec2 slope=vec2(swell+ripple*.24,wave)*(1.+wet*.6);
      vec4 depthMask=shoreData(p);
      float bank=max(0.,(depthMask.r-.502)*15.94);
      float shoal=1.-smoothstep(.32,4.4,bank);
      slope+=spectral(p,bank,fine)*(.58+.46*fine);
      slope*=.681+.216*wet-.211*quiet;
      // Decimetre-scale cross ripples; high frequency energy dies out over
      // distance so the distant bank and its reflected trees stay connected.
      float textureWave=noise2(p*vec2(8.4,21.2)+t*vec2(.59,-1.17))-.5;
      float swellFine=textureWave*(1.-smoothstep(7.,34.,dist));
      slope+=vec2(.108,.16)*swellFine;
      // In clear weather the far bank stays legible. Sub-metre wind
      // ripples keep breaking the highlights close to the observer.
      float calm=day*(1.-.88*wet)*(1.-.73*golden);
      slope*=1.-calm*(.47-.13*fine);
      vec3 wake=disturbance(p,wave);
      slope+=wake.xy;
      vec3 n=normalize(vec3(slope.x*.14,1.,slope.y*.17));
      vec3 ray=reflect(-view,n);
      vec3 sky=mix(vec3(.01,.025,.068),vec3(.19,.48,.75),day);
      vec3 reflection=mix(haze,sky,.42+ray.y*.45);
      if(amount<.999&&day>.01){
        vec3 air=fineWeather(normalize(mix(vec3(-view.x,abs(view.y),-view.z),ray,.23)),day,golden,overcast,solar,t,haze);
        reflection=mix(reflection,air,day*.93);
      }
      if(amount>.001&&projected.w>0.){
        vec2 center=projected.xy/projected.w;

        // Tighter crests at right angles to the observer, long coloured
        // highlights in the direction of view. The source is the clipped scene.
        float crest=noise2(p*vec2(1.9,8.1)+vec2(-.77,.81)*t);
        float crossWave=noise2(p.yx*vec2(1.62,6.4)+vec2(.86,-.54)*t);
        float streak=mix(crossWave,crest,abs(view.z))-.5;
        // Rotate the water gradients into the current view. The horizontal
        // component stays narrow for near-grazing, low-angle reflections.
        vec2 forward=normalize(view.xz+vec2(.0001));
        vec2 breeze=vec2(dot(slope,vec2(-forward.y,forward.x)),dot(slope,forward));
        float contact=smoothstep(.08,2.9,bank);
        vec2 uv=center+breeze*mix(vec2(.010,.026),vec2(.0042,.017),quiet)*(.74+.26*contact);
        uv.y+=(streak*.0056+swellFine*.004)*night;
        // Clamp the offset at the edge of the visible reflection. A fade
        // on the inside of this rectangle left bright vertical strips.
        vec2 edge=smoothstep(vec2(-.038),vec2(-.001),min(center,1.-center));
        vec3 planar=texture2D(tDiffuse,clamp(uv,.0007,.9993)).rgb;
        if(night>.001){
          vec3 spread=vec3(0.);
          float extent=(.016+.033*abs(wave)+wet*.021)*(.65+.46*fine);
          float jitter=hash2(floor(p*vec2(29.,57.)))-.5;
          for(int i=-4;i<=4;i++){
            float k=(float(i)+.57*streak+.18*jitter)*.25;
            vec2 tap=uv+vec2(.0013*streak*k,k*extent);
            vec3 color=texture2D(tDiffuse,clamp(tap,.001,.999)).rgb;
            float power=max(color.r,max(color.g,color.b));
            spread+=min(color,vec3(3.4))*(1.-abs(k)*.72)*smoothstep(.294,.922,power);
          }
          planar+=night*spread*(.083+.073*streak+.056*wave);
          planar*=mix(vec3(1.),vec3(.774,.872,.91),night)*(1.+night*(.131*streak+.044*wind));
          float brightSky=smoothstep(.078,.244,planar.b)*(1.-smoothstep(.62,.94,planar.r/max(.004,planar.b)));
          planar*=1.-.36*brightSky*night;
        }
        reflection=mix(reflection,planar,amount*edge.x*edge.y);
      }
      vec3 deep=mix(vec3(.0026,.0162,.021),vec3(.026,.115,.149),day);
      deep*=.91+.22*wave+.21*noise2(p*.052);
      deep=lakeEdge(p,deep,shoal,dist,depthMask,slope);
      deep=mix(deep*vec3(.78,.897,.80),deep,.42+.58*depthMask.g);
      float fresnel=.186+.725*pow(1.-clamp(abs(dot(n,view)),0.,1.),3.13);
      // A dark, slightly green return under the overhang, with a warm reflected
      // rim only immediately below the submerged fascia.
      vec2 landing=mat2(.96509,.26191,-.26191,.96509)*(p+vec2(204.845,45.138));
      float edgeDistance=min(max(abs(landing.x)-3.805,landing.y-4.468),
                        max(abs(landing.x+5.)-13.77,landing.y-1.576));
      float mirror=mix(fresnel+.057,.61+.341*pow(1.-abs(view.y),2.),calm*(1.-.59*shoal));
      ${overheadWaterGLSL}
      vec3 c=mix(deep,reflection,clamp(mirror*(.979+.047*ripple),.0,.985));
      c*=mix(vec3(1.),vec3(.769,.921,.94),night*(.77-.38*shoal));
      c+=vec3(.001,.005,.002)*night;
      if(bank<1.97){
        float rim=1.-smoothstep(.018,.141,abs(bank-.475-.107*sin(t*1.66+p.x*.92+p.y*.67)-.176*swell));
        c+=vec3(.352,.501,.443)*rim*(.023+.236*day)*noise2(p*13.+t*.78);
      }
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
        c+=vec3(.001,.004,.007)*(1.-day)*(.7+wave);
      }
      c+=vec3(.69,.89,1.)*smoothstep(.59,.8,wave)*fine*(.021+.42*day);
      if(landing.y>-.4&&edgeDistance<1.4){
        float ao=smoothstep(-.46,.75,edgeDistance);
        c*=.49+.51*ao;
        c+=vec3(.037,.018,.006)*night*exp(-4.5*abs(edgeDistance))*(.75+wave*.32);
      }
      c=mix(c,mix(vec3(.15,.27,.37),vec3(.88,1.08,1.14),day),min(.93,wake.z));
      c=mix(haze,c,exp(-density*density*dist*dist));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
};

export const waterLevel=-1.02;
export function lake(scene,geo,light,hd,field){
  // Use the actual triangulated shoreline, including islands, for the reflection budget.
  const triangles=[],position=geo.attributes.position;
  for(let i=0;i<geo.index.count;i+=3){
    const [a,b,c]=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(position,geo.index.getX(i+j)));
    triangles.push(new T.Triangle(a,b,c));
  }
  // Several ponds share one mesh. Its sphere can enclose the player even
  // when no water is visible. Ignore dry views before drawing the mirror.
  const samples=triangles.map(({a,b,c})=>new T.Box3().setFromPoints([a,b,c]).expandByScalar(.012));
  const clip=new T.Matrix4(),frustum=new T.Frustum();
  function visibleFrom(camera){
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(clip,camera.coordinateSystem,camera.reversedDepth);
    for(const bounds of samples)if(frustum.intersectsBox(bounds))return true;
    return false;
  }
  const level=waterLevel;
  const surface=new Path2D(),test=document.createElement('canvas').getContext('2d');
  for(const {a,b,c} of triangles){
    surface.moveTo(a.x,a.z);surface.lineTo(b.x,b.z);surface.lineTo(c.x,c.z);surface.closePath();
  }
  const contains=(x,z)=>test.isPointInPath(surface,x,z);
  geo.translate(0,-level,0).rotateX(Math.PI/2);
  const water=new Reflector(geo,{shader,textureWidth:640,textureHeight:384,multisample:0});
  water.name='九龙湖 · 水光';
  water.material.side=T.DoubleSide;
  water.position.y=level;water.rotation.x=-Math.PI/2;
  const uniforms=water.material.uniforms;
  const motion=surfaceMotion();
  Object.assign(uniforms,light,motion,{hydrograph:{value:field},stones:hd.slot('shore').pair[0],amount:{value:0},haze:{value:scene.fog.color},density:{value:0}});
  scene.add(water);

  const render=water.onBeforeRender,probe=new T.Vector3(),last=new T.Vector3(Infinity,0,0);
  let next=-1,distance=Infinity,interval=0,qualityLevel=0,travel=0,skyState='';
  const previousAngle=new T.Quaternion(),previousEye=new T.Vector3();
  water.onBeforeRender=function(renderer,scene,camera){
    if(uniforms.amount.value===0)return;
    const target=water.getRenderTarget(),size=qualityLevel===2?1440:832;
    const aspect=T.MathUtils.clamp(camera.aspect,.46,2.35);
    const w=Math.round(size*Math.min(aspect,1)),h=Math.round(size/Math.max(1,aspect));
    if(target.width!==w||target.height!==h){target.setSize(w,h);next=-1}
    // Refresh immediately on a warp or abrupt camera turn.
    const sky=reflectionSky(light,camera);
    if(light.t.value<next&&sky===skyState&&previousEye.distanceToSquared(camera.position)<travel&&Math.abs(previousAngle.dot(camera.quaternion))>.9997)return;
    if(!visibleFrom(camera))return;
    skyState=sky;previousAngle.copy(camera.quaternion);previousEye.copy(camera.position);
    next=light.t.value+Math.max(interval,scene.userData.reflectionInterval);
    reflectScene(this,render,renderer,scene,camera);
  };
  waterVisibility(water,()=>uniforms.amount.value>0&&distance>4.5);
  function update(pos,time,quality){
    if(last.distanceToSquared(pos)>9){
      last.copy(pos);distance=Infinity;
      for(const tri of triangles)distance=Math.min(distance,tri.closestPointToPoint(pos,probe).distanceTo(pos));
    }
    qualityLevel=quality;uniforms.density.value=scene.fog.density;
    const radius=quality===2?155:92;
    uniforms.amount.value=quality?1-T.MathUtils.smoothstep(distance,radius*.56,radius):0;
    // The cached reflection already reprojects in world coordinates.
    // At altitude, a metre of travel is only a few pixels in the reflection.
    const high=T.MathUtils.smoothstep(pos.y,10,52);
    travel=.083+high*4.8;
    interval=quality===2?(1+high*.41)/30:1/18;
    if(!uniforms.amount.value)next=-1;
  }
  return {contains,update,motion};
}
