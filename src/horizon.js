import * as T from 'three';
import {noiseGLSL} from './lake.js';
import cloudBaking from '../assets/cloud-field.json';
import {cloudGLSL} from './cloud-layer.js';
import panorama from '../assets/clouds.json';

// The reflective glass and lake share the same horizon and sunlight as the sky.
export const skyGLSL=`
  uniform vec3 horizon,solar;
  uniform float golden,overcast,sunrise;
  vec3 skyColor(vec3 r){
    float h=max(0.,r.y);
    float sun=max(0.,dot(r,solar));
    float direct=smoothstep(-.045,.078,solar.y)*(1.-overcast);
    float dawn=sunrise;
    vec3 overhead=mix(vec3(.032,.208,.502),mix(vec3(.057,.092,.222),vec3(.061,.143,.254),dawn),golden);
    overhead=mix(overhead,vec3(.214,.28,.34),overcast);
    vec3 zenith=mix(vec3(.002,.006,.028),overhead,day);
    // A band of residual sunlight stays above the horizon after sundown.
    float blueHour=(1.-day)*smoothstep(-.569,-.149,solar.y);
    zenith+=blueHour*vec3(.007,.022,.069);
    vec3 c=mix(horizon,zenith,1.-exp(-h*4.1));
    c+=blueHour*(1.-overcast)*exp(-h*9.4)*vec3(.156,.076,.056)*(.29+.71*pow(sun,2.));
    float clearAir=day*(1.-golden)*(1.-overcast);
    c+=clearAir*vec3(.003,.056,.089)*exp(-abs(h-.34)*5.1);
    float path=exp(-h*6.2);
    vec3 peach=mix(vec3(1.29,.328,.081),vec3(.99,.495,.163),dawn);
    vec3 against=vec3(.052,.092,.19)*exp(-abs(h-.17)*8.);
    c+=golden*(1.-overcast)*(peach*path*(.048+.52*pow(sun,5.))+against*(1.-sun));
    // A narrow rose band above a cool earth shadow. Retain the western arc
    // through civil twilight, even when the directional light has set.
    float last=smoothstep(-.39,-.086,solar.y)*(1.-smoothstep(.075,.26,solar.y))*(1.-overcast);
    vec3 rose=mix(vec3(.48,.086,.04),vec3(.283,.128,.092),dawn);
    c+=last*(rose*exp(-abs(h-.074)*10.)*(.115+.885*pow(sun,3.))+
          vec3(.124,.053,.094)*exp(-abs(h-.169)*15.)*(1.-sun));
    float radial=max(0.,1.-sun);
    vec3 sunColor=mix(vec3(1.,.95,.82),mix(vec3(1.,.498,.166),vec3(1.,.71,.382),dawn),golden);
    float scatter=.027*pow(sun,3.)+.142*pow(sun,19.)+.24*pow(sun,112.);
    c+=sunColor*direct*(scatter+.00051/(.0011+radial));
    return c;
  }
`;

export function dome(scene,light){
  const clouds=new T.TextureLoader().load(panorama);
  clouds.wrapS=T.RepeatWrapping;clouds.wrapT=T.MirroredRepeatWrapping;
  const layers=new T.TextureLoader().load(cloudBaking);
  layers.wrapS=T.RepeatWrapping;
  layers.name='秋空 · 积云光学厚度与散射';
  light.autumnClouds={value:layers};
  light.cloudLayer={value:clouds};light.beam={value:0};
  light.horizon={value:scene.fog.color};
  light.sunrise={value:0};light.golden={value:0};
  light.overcast={value:0};
  const sky=new T.Mesh(new T.SphereGeometry(1550,40,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{...light,cloudLayer:{value:clouds}},
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform float day,t;
      uniform sampler2D cloudLayer;
      ${noiseGLSL}
      ${skyGLSL}
      ${cloudGLSL}
      // Use the cloud contours without the source panorama's fixed sun or horizon.
      vec2 cloudSample(vec3 dir,float offset){
        float lat=asin(clamp(dir.y,0.,1.))*.6366198;
        vec2 uv=vec2(atan(dir.x,-dir.z)*.15915494+offset,lat);
        vec2 dx=dFdx(uv),dy=dFdy(uv);
        dx.x-=round(dx.x);dy.x-=round(dy.x);
        vec3 rgb=textureGrad(cloudLayer,uv,dx,dy).rgb;
        float luminance=dot(rgb,vec3(.28,.62,.10));
        float cover=smoothstep(.386,.776,luminance+.5*(rgb.r-rgb.b)+.08*lat);
        return vec2(cover,min(.89,luminance));
      }
      // Low, hazy Jiangnan ridges. The silhouettes use azimuth, not a sky
      // billboard, so turning through north or looking at the lake has no seam.
      vec3 skyline(vec3 rgb,vec3 r,float sun){
        float h=r.y+max(-5.,cameraPosition.y)*.000071;
        if(h>.104||h<-.19)return rgb;
        vec2 d=normalize(r.xz);
        float base=.063*noise2(d*4.9)+.031*noise2(d*13.1);
        float farHill=-.008+base+.009*noise2(d*37.)+.0036*noise2(d*114.);
        float nearHill=.002+.012*noise2(13.+d*8.)+.014*noise2(d*23.)+.0017*noise2(d*419.);
        vec3 blue=mix(vec3(.011,.021,.037),vec3(.117,.226,.339),day);
        blue=mix(blue,vec3(.29,.175,.245),golden*.7);
        float fade=smoothstep(-.012,.029,h)*(1.-.88*overcast)*(1.-.57*sun);
        rgb=mix(rgb,blue,.237*fade*(1.-smoothstep(farHill-.002,farHill+.002,h)));
        rgb=mix(rgb,blue*.85,.256*fade*(1.-smoothstep(nearHill-.001,nearHill+.001,h)));
        return rgb;
      }
      void main(){
        vec3 r=normalize(ray);
        float h=max(r.y,0.);
        vec3 col=skyColor(r);
        float s=max(0.,dot(r,solar));
        vec3 drift=normalize(r+vec3(.026,.015,.012)*h*sin(.037*t+4.*r.z));
        vec2 field=cloudSample(drift,.395+t*.00039);
        vec2 low=cloudSample(normalize(r*vec3(1.,1.5,1.)),.892+t*.00056);
        float cover=max(field.x,low.x*(.35+.5*overcast))*smoothstep(.008,.142,h);
        float tone=mix(field.y,low.y,smoothstep(-.095,.095,low.x*.35-field.x));
        vec3 highlights=mix(vec3(1.02,1.,.984),vec3(1.32,.648,.35),golden);
        vec3 shade=mix(vec3(.228,.338,.474),mix(vec3(.28,.178,.263),vec3(.225,.237,.321),sunrise),golden);
        vec3 vapor=mix(shade,highlights,smoothstep(.48,.91,tone+.08*s));
        vapor=mix(vapor,vec3(.31,.368,.43)*(.42+tone),overcast*.93);
        // Keep the original panorama as streaks and high humidity. The baked
        // cumulus has no fixed sun, so its bright edge follows the game clock.
        vec3 puffs=cloudField(r,t);
        float fair=day*(1.-.91*overcast)*(1.-.73*golden);
        float highCloud=cover*(.19+.19*field.x);
        float puff=puffs.x*(.72+.21*smoothstep(.08,.46,h));
        vec3 cool=mix(vec3(.347,.441,.571),vec3(.906,.923,.959),
                      smoothstep(.18,.811,puffs.y+.083*puffs.z));
        cool+=vec3(.13,.109,.085)*puffs.z*(.21+.79*s);
        cool=mix(cool,cool*vec3(1.17,.741,.584),golden);
        float combined=highCloud*(1.-puff)+puff;
        vec3 cloudTone=mix(vec3(.862,.891,.949),cool,puff/max(combined,.001));
        vapor=mix(vapor,cloudTone,fair);
        cover=mix(cover,combined,fair);
        float twilight=smoothstep(-.569,-.142,solar.y);
        vec3 blueAir=vec3(.012,.024,.053)*(.47+tone);
        float moonRim=smoothstep(.43,.94,tone);
        vec3 pearl=mix(vec3(.022,.047,.105),vec3(.091,.137,.204),moonRim);
        blueAir=mix(blueAir,pearl,twilight);
        blueAir+=twilight*vec3(.171,.063,.034)*pow(s,6.)*exp(-h*3.2);
        col=mix(col,mix(blueAir,vapor,day),min(1.,cover+.25*overcast));
        float direct=smoothstep(-.025,.045,solar.y)*(1.-overcast);
        float halo=pow(s,32.)+.47*pow(s,280.);
        float silver=4.*cover*(1.-cover);
        vec3 tint=mix(vec3(1.,.964,.863),mix(vec3(1.,.46,.132),vec3(1.,.68,.284),sunrise),golden);
        col+=tint*direct*((.56-.35*fair)*halo*silver+.11*pow(s,9.)*cover);
        // Sunward wisps are brighter than the shadowed lower shelves.
        float after=smoothstep(-.348,-.052,solar.y)*(1.-smoothstep(.025,.41,solar.y))*(1.-overcast);
        float thin=4.*puffs.x*(1.-puffs.x);
        vec3 rose=mix(vec3(1.,.322,.147),vec3(1.,.51,.262),sunrise);
        col+=rose*after*(.156+.84*pow(s,4.))*(.165*thin+.229*cover*moonRim)*exp(-h*1.17);
        col+=tint*direct*(.07+.45*halo)*puffs.z*thin;
        // A small white core surrounded by a warmer aureole behind the cloud layer.
        float disk=length(r-solar);
        float gap=(1.-.94*cover)*direct;
        col+=gap*(tint*(.009/(.013+disk*disk*33.)+.15*exp(-26.*disk))+
                  vec3(6.8,5.6,3.95)*(1.-smoothstep(.010,.0135,disk)));
        vec3 lunar=normalize(vec3(.44,.52,-.78));
        float moon=max(0.,dot(r,lunar));
        float night=1.-day;
        float veil=night*(1.-twilight*.78)*(1.-overcast)*(1.-cover)*smoothstep(.02,.23,h);
        vec2 stars=r.xz/(.5+h)*214.;
        float id=hash2(floor(stars));
        float distanceStar=length(fract(stars)-.5);
        float points=smoothstep(.987,1.,id)*(1.-smoothstep(.013,.236,distanceStar));
        vec3 starsTint=mix(vec3(.43,.665,1.),vec3(1.,.804,.51),hash2(floor(stars)+17.));
        col+=starsTint*points*veil*(.63+.12*sin(6300.*id+t*1.6));
        float disc=length(r-lunar);
        float body=1.-smoothstep(.0186,.0202,disc);
        float mottling=.39*noise2(r.xy*106.)+.17*noise2(r.xy*282.);
        vec3 moonlight=vec3(.51,.719,1.);
        col+=moonlight*(.047*pow(moon,14.)+.12*pow(moon,172.)+.43*pow(moon,2230.))*
             night*(1.-overcast)*(.86+.35*silver);
        col+=vec3(1.14,1.32,1.51)*(1.87-mottling)*body*veil;
        float edge=pow(max(0.,1.-abs(cover-.54)*2.1),1.18);
        col+=night*(1.-overcast)*edge*(.62+.38*tone)*
             (vec3(.007,.013,.021)+vec3(.049,.072,.096)*twilight+moonlight*pow(moon,12.)*.077);
        // Thin, cooler high clouds with a faint glow above the skyline.
        col+=night*vec3(.008,.017,.042)*(.42+.58*silver)*exp(-h*2.8);
        col+=night*vec3(.023,.012,.006)*exp(-h*12.)*(.43+.57*noise2(r.xz*7.));
        gl_FragColor=vec4(skyline(col,r,s),1.);
        #include <colorspace_fragment>
      }`
  }));
  sky.renderOrder=-1;scene.add(sky);
  return sky;
}
