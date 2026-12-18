import {cloudGLSL} from './cloud-layer.js';
import {wavesGLSL,overheadWaterGLSL} from './water-motion.js';
import {waterGLSL,lakeField} from './hd-shore.js';
import {noiseGLSL} from './lake.js';
export {onLanding} from './landing.js';
export {atelier} from './hd-models.js';
export {stream} from './hd-stream.js';
export {physical,faces} from './hd-pbr.js';

export async function waterSurface(hd){
  return {fragmentShader,uniforms:{hydrograph:{value:await lakeField()},stones:hd.slot('shore').pair[0]}};
}

const fragmentShader=`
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
    }`;
