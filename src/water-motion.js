import * as T from 'three';

// These uniforms belong to the water, not the camera. They only affect
// actual water triangles and continue to spread after the swimmer has left.
export function surfaceMotion(){
  return {impact:{value:new T.Vector4(0,0,9,0)},impulse:{value:new T.Vector2()},
    wakeOrigin:{value:new T.Vector3(0,0,-1)},tracks:{value:Array.from({length:6},()=>new T.Vector4(0,0,9,0))}};
}
export const wavesGLSL=`
 uniform vec4 impact,tracks[6];
 uniform vec2 impulse;
 uniform vec3 wakeOrigin;
 // xy = local normal deflection, z = entrained air and foam.
 vec3 disturbance(vec2 p, float smallWave){
   vec3 result=vec3(0.);
   if(impact.w>0.){
     float age=impact.z, strength=impact.w;
     vec2 q=p-impact.xy-impulse*min(.14,age*.41);
     float r=length(q);
     if(r<11.5){
       float size=.63+.55*strength;
       float jet=age/size;
       float d=r/size;
       float cloud=noise2(4.7*q-t*.36);
       float edge=.32+3.5*jet/(1.+.17*jet);
       float ruffle=smallWave*.027+.21*(cloud-.5);
       float u=d-edge+ruffle;
       float front=smoothstep(-2.76,-.29,u)*(1.-smoothstep(.0,.45,u));
       float energy=(1.-smoothstep(.27,3.43,age))*smoothstep(0.,.078,age);
       float rings=sin(11.8*u)*.63+sin(6.6*u+.557)*.43;
       result.xy+=q/max(.018,r)*front*rings*energy*.95;
       vec2 swash=q*17.+vec2(2.07*t,5.1*t);
       float mist=.61*noise2(swash)+.39*noise2(swash*3.1+vec2(t,-t));
       float inside=(1.-smoothstep(-1.25,.12,u))*(1.-smoothstep(.15,1.63,age));
       float crest=exp(-7.5*abs(u+.036))+.38*exp(-10.*abs(u+.91));
       result.z+=energy*(.47*crest*(.46+mist)+inside*1.04*smoothstep(.41,.82,.51*cloud+.49*mist));
       result.z+=energy*front*.32*pow(max(.0,cos(u*13.)),4.)*mist;
     }
   }
   if(wakeOrigin.z>0.&&length(wakeOrigin.xy-p)<9.){
     for(int i=0;i<6;i++){
       vec4 ring=tracks[i];
       if(ring.w<=0.)continue;
       vec2 d=p-ring.xy;
       float r=length(d);
       float x=r-(.186+ring.z*(.882+.351*ring.w))+.025*smallWave;
       float amplitude=ring.w*(1.-smoothstep(.01,1.93,ring.z));
       float g=exp(-7.*abs(x))*amplitude;
       result.xy+=d/max(.03,r)*g*sin(x*20.)*.79;
       result.z+=g*(.21+.4*max(.0,smallWave+.43));
     }
   }
   return result;
 }
`;

// From high above the surface the reflected sky occupies less of the image.
// Keep low-angle reflections intact and reveal a broad, green-grey water body
// as in images 1184 and 1978. Daylight, angle and altitude change continuously.
export const overheadWaterGLSL=`
      float heightFade=smoothstep(38.,207.,cameraPosition.y)*smoothstep(.105,.71,abs(view.y));
      vec3 column=vec3(.048,.064,.059)*(.765+.318*noise2(p*.037)+.153*noise2(p*.0094));
      // The shallow campus channels look more olive than the open lake.
      // Only tint the water column seen above the bank, never the reflected image.
      vec2 bay=mat2(.998016,.062958,-.062958,.998016)*p;
      if(bay.y>142.&&bay.y<188.&&abs(bay.x)<201.){
        float shallow=.86+.19*noise2(p*.09)+.09*wave;
        column=mix(column,vec3(.226,.251,.139)*shallow,.83);
        deep=mix(deep,vec3(.106,.193,.139)*shallow,day*.39*abs(view.y));
      }
      deep=mix(deep,column,heightFade*day);
      mirror=mix(mirror,.029+.073*(1.-abs(view.y)),heightFade*day);
`;
