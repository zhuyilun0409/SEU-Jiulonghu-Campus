import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {poolWindow} from './reflection-window.js';
import {noiseGLSL} from './lake.js';
import {reflectScene,waterSchedule} from './planar.js';
import {outerCount,innerCount} from './fountain-plan.js';

const surface={
 name:'Moon Court · shallow water',
 uniforms:Reflector.ReflectorShader.uniforms,
 vertexShader:`
 uniform mat4 textureMatrix;
 varying vec3 world;
 varying vec4 projected;
 varying vec2 p;
 void main(){
   p=position.xy*vec2(1.,-1.);
   projected=textureMatrix*vec4(position,1.);
   world=(modelMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`,
 fragmentShader:`
 varying vec3 world;
 varying vec4 projected;
 varying vec2 p;
 uniform vec3 solar,haze,feet;
 uniform float t,day,wet,overcast,density,strength;
 uniform sampler2D tDiffuse,stone;
 ${noiseGLSL}
 const float tau=6.283185307;
 // Polar folding gives the actual nearest impact point on a complete ring.
 // Keep the wave train continuous by damping before the next sector.
 vec2 relative(vec2 q,float n,float radius,float offset){
   float div=tau/n;
   float angle=(floor(atan(q.y,q.x)/div+.5-offset)+offset)*div;
   return q-radius*vec2(cos(angle),sin(angle));
 }
 vec2 wake(vec2 dp,float freq,float decay,float speed,float seed){
   float d=length(dp);
   float phase=d*freq-speed*t+seed+.16*sin(d*4.-t);
   return dp/max(.012,d)*exp(-d*decay)*(sin(phase)+.32*sin(phase*1.7+t*1.32));
 }
 float line(float x,float width,float px){
   return 1.-smoothstep(width,width+px,abs(x));
 }
 vec3 floorInlay(vec2 q,float px,vec2 slope){
   float r=length(q),a=atan(q.y,q.x);
   vec3 sampleStone=texture2D(stone,q*.71).rgb;
   float albedo=clamp(dot(sampleStone,vec3(.71,.92,.44)),.24,1.48);
   float arc=mod(a*48./tau+.5,1.)-.5;
   float fan=cos(a*12.);
   vec2 tile=vec2(arc*tau*max(1.,r)/48.,mod(r+.07,.46)-.23);
   float seams=line(min(abs(tile.x),abs(tile.y)),.0038,px)*clamp(.012/px,0.,1.);
   // Limestone, celadon tesserae and two inset brass hairlines.
   vec3 pale=vec3(.367,.466,.419),blue=vec3(.064,.201,.228);
   float wreath=max(line(r-4.2,.265,px),max(line(r-8.41,.166,px),line(r-1.62,.181,px)));
   float petals=abs(r-(5.76+.801*fan));
   float blades=.5+.5*cos(a*24.+r*1.2);
   float dark=.57*wreath+(.102+.094*blades)*line(petals,.11,px);
   dark+=.19*line(r-3.18-.48*fan,.064,px)+.49*line(r-.78,.52,px);
   vec3 c=mix(pale,blue,dark);
   c*=mix(.54+albedo*.46,.63+noise2(q*14.)*.33,wreath);
   c=mix(c,vec3(.446,.323,.137),.86*max(line(abs(r-4.19)-.318,.022,px),line(r-7.75,.028,px)));
   c*=1.-.33*seams;
   float ct=sin(q.x*8.37+2.3*slope.y+t)+cos(q.y*7.36+4.3*slope.x+t*.84);
   float focusing=pow(max(0.,1.-abs(ct)*.54),7.);
   c+=(.03+.19*focusing)*vec3(.83,.99,.88);
   c*=mix(vec3(.086,.122,.162),vec3(.84,.965,1.02),day);
   c*=.97-.42*smoothstep(8.42,8.89,r);
   vec2 outer=relative(q,${outerCount}.,7.72,0.);
   vec2 inner=relative(q,${innerCount}.,1.73,.25);
   float lamps=exp(-4.1*dot(outer,outer))+.94*exp(-4.6*dot(inner,inner));
   float heart=exp(-.71*r*r);
   vec3 lum=vec3(.52,.83,1.)*(.103*lamps+.085*heart);
   lum+=vec3(1.,.781,.488)*(.37*heart+lamps*lamps*.063);
   c+=(1.-day)*lum*(.69+.44*focusing);
   c*=1.-.62*line(min(length(outer),length(inner)),.079,px);
   return c;
 }
 void main(){
   vec3 v=cameraPosition-world;
   float dist=length(v);v/=dist;
   float r=length(p);
   float px=clamp(.54*length(fwidth(p)),.001,.14);
   vec2 a=relative(p,${outerCount}.,4.79,0.),b=relative(p,${innerCount}.,3.69,.25);
   vec2 d=relative(p,9.,1.51,0.);
   vec2 dp=(world-feet).xz;
   float vein=noise2(p*vec2(4.9,8.6)+vec2(.72,-1.14)*t)-.5;
   float crest=noise2(p*vec2(9.5,4.7)+vec2(-.42,.74)*t)-.5;
   vec2 current=vec2(vein,crest)+.42*sin(p.yx*4.1+t*2.);
   vec2 wave=.83*wake(a,33.,2.88,11.65,.3)+.69*wake(b,35.,2.84,12.46,1.35);
   wave+=.61*wake(d,29.,3.12,10.8,.2)+.36*wake(p,26.,.27,10.4,.41);
   wave+=wake(dp,16.,1.75,7.6,.41)*(1.-smoothstep(.25,.7,abs(feet.y-world.y)));
   float near=1.-smoothstep(28.,87.,dist);
   float churn=1.31*exp(-r*r*.37)+.88*exp(-5.9*dot(a,a))+.82*exp(-7.8*dot(b,b));
   vec2 slope=(.37+.37*near)*wave+current*(.22+.67*churn+.21*wet);
   vec3 n=normalize(vec3(.115*slope.x,1.,.115*slope.y));
   vec3 ray=reflect(-v,n);
   vec2 refracted=p-.097*v.xz+slope*.064;
   vec3 bed=floorInlay(refracted,px,slope);
   vec3 sky=mix(haze,vec3(.204,.457,.723),day*max(.0,ray.y));
   vec3 environment=sky;
   if(strength>.001&&projected.w>0.){
     vec2 uv=projected.xy/projected.w;
     uv+=slope*vec2(.019,.041);
     vec2 border=smoothstep(vec2(0.),vec2(.039),min(uv,1.-uv));
     vec3 image=texture2D(tDiffuse,clamp(uv,.001,.999)).rgb;
     environment=mix(sky,image,strength*border.x*border.y);
   }
   float fres=.146+.71*pow(1.-clamp(dot(v,n),0.,1.),4.9);
   vec3 c=mix(bed,environment,fres);
   float shine=pow(max(0.,dot(solar,ray)),290.);
   c+=vec3(1.,.821,.613)*shine*2.7*day*(1.-overcast);
   // Discontinuous whitecaps are brightest at the ends of the jets.
   float scatter=noise2(26.*p+3.2*current+vec2(1.8,-2.7)*t);
   float foam=(1.-smoothstep(.032,.31,min(length(a),length(b))+.073*vein));
   foam+=.51*exp(-dot(d,d)*9.)+.56*exp(-1.11*r*r);
   c+=foam*(.051+smoothstep(.41,.8,scatter)*.37)*vec3(.81,.938,1.);
   // Thin reflected crests widen and weaken as they leave each impact.
   // The near pattern is filtered out before the rings go subpixel.
   float impact=min(length(a),length(b));
   float phase=fract(impact*2.65-t*1.13+.054*vein);
   float front=line(phase-.52,.027,.034+min(.14,2.6*px))*(1.-smoothstep(.22,.964,impact));
   float glimmer=front*near*(1.-smoothstep(.031,.092,px));
   c+=vec3(.33,.48,.52)*glimmer*(.118+.361*scatter);
   float rim=1.-smoothstep(.017,.097,abs(8.841-r+.017*crest));
   c=mix(c,c*vec3(.58,.681,.691),smoothstep(8.68,8.882,r));
   c+=vec3(.59,.51,.32)*rim*(.046+.136*scatter)*(1.-.35*wet);
   if(day<.99){
     vec2 nearLamp=relative(p,48.,9.191,0.);
     float falloff=exp(-2.34*dot(nearLamp,nearLamp));
     c+=vec3(.488,.281,.127)*(1.-day)*falloff*(.48+.39*scatter+.113*vein);
   }
   float pin=max(0.,dot(normalize(vec3(-.48,.82,.241)),ray));
   c+=vec3(.69,.84,1.)*pow(pin,94.)*.22*churn;
   c=mix(haze,c,exp(-density*density*dist*dist));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`
};
export function shallowWater(scene,light,stream,center,yaw,compact){
 const water=new Reflector(new T.CircleGeometry(8.907,192),{shader:surface,textureWidth:8,textureHeight:8,multisample:0,clipBias:0});
 water.rotation.set(-Math.PI/2,yaw,0,'YXZ');water.position.copy(center);
 water.name='月华 · 浅水与图书馆倒影';
 const u=water.material.uniforms;
 Object.assign(u,light,{haze:{value:scene.fog.color},feet:{value:new T.Vector3()},density:{value:0},stone:stream?stream.slot('plaza').pair[0]:light.libraryPaving,strength:{value:0}});
 scene.add(water);
 const crop=poolWindow(center,8.907);
 const render=water.onBeforeRender,refresh=waterSchedule(water,light);
 let q=0;
 water.onBeforeRender=function(renderer,scene,camera){
   if(!u.strength.value)return;
   if(!renderer.extensions.has('EXT_color_buffer_float')){u.strength.value=0;return}
   const target=water.getRenderTarget(),s=compact?(q===2?576:352):q===2?1280:720;
   const aspect=T.MathUtils.clamp(camera.aspect,.48,2.36);
   const w=Math.round(s*Math.min(aspect,1)),h=Math.round(s/Math.max(1,aspect));
   if(target.width!==w||target.height!==h)target.setSize(w,h);
   const far=T.MathUtils.smoothstep(camera.position.distanceTo(center),9,30);
   if(!refresh(scene,camera,(compact?.083:q===2?.038:.057)+far*.056,.096+far*.51))return;
   reflectScene(this,render,renderer,scene,camera,crop);
 };
 return (position,dist,quality)=>{
   q=quality;
   water.visible=dist<307;
   u.feet.value.copy(position);u.density.value=scene.fog.density;
   u.strength.value=q===0?0:1-T.MathUtils.smoothstep(dist,q===2?42:25,q===2?85:50);
 };
}
