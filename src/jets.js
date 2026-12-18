import * as T from 'three';
import {noiseGLSL} from './lake.js';

const common=`
 uniform float t,day,overcast;
 uniform vec2 nozzleRaster;
 uniform vec3 solar;
 attribute vec4 originDelta,mechanics;
 vec3 sunColor(vec3 eye){
   float back=max(0.,dot(-eye,solar));
   return mix(vec3(.316,.403,.516),vec3(1.12,1.21,1.22),day)+
     (1.-overcast)*day*(pow(back,9.)*2.3+pow(back,168.)*3.7)*vec3(1.,.85,.55);
 }
 float pressure(float a,float offset,float h,float kind){
   float s=t-a*sqrt(.81549*h);
   float pulse=.083*sin(s*1.22)+.06*sin(s*.72+1.74);
   float small=.048*sin(s*2.27+offset)+.03*cos(s*4.6-offset);
   return 1.+smoothstep(.5,1.5,kind)*pulse+small*(kind<.5?.28:1.);
 }
 vec3 path(float a,vec4 od,vec4 mh){
   float h=mh.x,phase=mh.z,k=mh.w;
   float pressureAtStart=pressure(a,phase,h,k);
   vec2 point=od.xy+od.zw*a;
   float u=a*sqrt(.81549*h)-t;
   float sway=smoothstep(.03,.86,a);
   float gust=sin(.86*t)+.22*sin(t*2.31);
   point+=sway*vec2(.05+.034*gust,.018)*k;
   point+=vec2(sin(u*25.+phase),sin(u*32.-phase))*sway*(.007+.016*k);
   return vec3(point.x,4.*h*a*(1.-a)*pressureAtStart,point.y);
 }
`;
const jetVertex=common+`
 varying vec3 pigment;
 varying vec4 coord;
 void main(){
   float a=position.y;
   vec3 p=path(a,originDelta,mechanics);
   vec3 flow=normalize(path(a+.004,originDelta,mechanics)-path(a-.004,originDelta,mechanics));
   vec3 cam=(viewMatrix*modelMatrix*vec4(p,1.)).xyz;
   vec3 along=mat3(viewMatrix*modelMatrix)*flow;
   vec3 side=normalize(cross(normalize(-cam),along)+vec3(.00001));
   float h=mechanics.x,phase=mechanics.z,k=mechanics.w;
   float stretch=a*sqrt(.81549*h)-t;
   float aeration=smoothstep(.22,.87,a)*(.35+.28*k);
   float freq=stretch*(68.+k*18.)+phase;
   float radius=mechanics.y*(1.+.16*sin(a*3.14)+a*.11+aeration*(1.48+.27*sin(freq)));
   float px=max(.0001,-cam.z*nozzleRaster.x/projectionMatrix[1][1]);
   float spread=max(px*1.26,radius);
   cam+=side*position.x*spread;
   gl_Position=projectionMatrix*vec4(cam,1.);
   vec3 v=normalize(cameraPosition-(modelMatrix*vec4(p,1.)).xyz);
   float silver=pow(clamp(1.-abs(dot(normalize(mat3(modelMatrix)*flow),v)),0.,1.),2.);
   vec3 uplight=vec3(.81,.69,.49)*(1.-day)*(.198+.121*k)/(1.+p.y*1.32);
   pigment=(.6+.4*silver+nozzleRaster.y*(.13-.04*silver))*sunColor(v)+uplight;
   pigment+=vec3(.26,.32,.41)*(1.-day)*(.58+.35*k)*nozzleRaster.y;
   float coverage=min(1.,radius/spread);
   coverage=mix(coverage,sqrt(coverage),nozzleRaster.y*(1.-smoothstep(28.,83.,-cam.z)));
   coord=vec4(position.x,stretch*59.+phase,aeration,coverage);
 }`;
const jetFragment=`
 uniform vec2 nozzleRaster;
 varying vec3 pigment;
 varying vec4 coord;
 ${noiseGLSL}
 void main(){
   float x=coord.x,y=coord.y;
   float sparkle=noise2(vec2(x*3.+17.,y));
   float edge=1.-smoothstep(.68,1.,abs(x));
   float core=1.-smoothstep(.01,.33,abs(x+.35));
   float rim=smoothstep(.48,.86,abs(x));
   float alpha=coord.w*edge*mix(.143+.253*core+.099*rim+.166*sparkle,
     .283+.215*core+.111*rim+.133*sparkle,nozzleRaster.y);
   alpha*=1.-coord.z*smoothstep(.04,.63,1.-sparkle);
   vec3 c=pigment*(.226+.91*sparkle+nozzleRaster.y*(.304-.154*sparkle)+.74*core+.48*rim+pow(sparkle,7.)*6.1);
   gl_FragColor=vec4(c,alpha);
   #include <colorspace_fragment>
 }`;

// Rain-sized fragments are elongated along their instantaneous projected
// velocity. Secondary splashes and low fog use separate, short lifetimes.
const sprayVertex=common+`
 attribute vec4 seeds;
 attribute vec2 part;
 varying vec4 tint;
 varying vec2 plane;
 varying float fog;
 void main(){
   float h=mechanics.x,k=mechanics.w,m=part.x;
   float life=sqrt(.81549*h)*(.91+.17*seeds.y);
   if(m>.5)life=m<1.5?.21+.31*seeds.y:.74+seeds.y*.85;
   float a=fract(t/life+seeds.x);
   vec2 d=vec2(sin(seeds.z*6.28319),cos(seeds.z*6.28319));
   float br=seeds.w*seeds.w;
   vec3 p,v;
   float opacity=1.;
   float rad=.0041+.0052*br;
   if(m<.5){
     vec4 spec=mechanics;
     spec.x*=.83+.25*seeds.y;
     float disperse=(.09+.139*k)*(.35+1.55*br);
     vec4 launch=originDelta;
     launch.zw+=d*disperse;
     p=path(a,launch,spec);
     p.xz+=d*br*(.012+.022*k);
     v=(path(a+.006,launch,spec)-path(a-.006,launch,spec))/(.012*life);
     opacity=(.22+.6*br)*smoothstep(.05,.34,a);
     rad*=.91+.18*k;
   }else{
     vec2 source=path(1.,originDelta,mechanics).xz;
     float dist=(.09+.6*br)*(1.+k*.35);
     vec2 dest=source+d*(dist*a+.06*seeds.y);
     p=vec3(dest.x,4.905*life*life*a*(1.-a),dest.y);
     v=vec3(d.x*dist/life,4.905*life*(1.-2.*a),d.y*dist/life);
     opacity=(.32+.55*br)*(1.-a*.6);
     if(m>1.5){
       p.xz+=vec2(.31,-.073)*a;
       p.y=.045+.19*seeds.w+a*(.21+.31*br+.28*k);
       rad=(.18+.39*a)*(.75+.6*br);
       opacity=(.023+.008*k)*sin(3.14159*a);v=vec3(.01,0.,0.);
     }
   }
   vec3 world=(modelMatrix*vec4(p,1.)).xyz;
   vec3 cam=(viewMatrix*vec4(world,1.)).xyz;
   vec3 velocity=mat3(viewMatrix*modelMatrix)*v;
   vec2 motion=velocity.xy-velocity.z*cam.xy/min(-.001,cam.z);
   float px=max(.0001,-cam.z*mix(.00086,nozzleRaster.x*.892,nozzleRaster.y)/projectionMatrix[1][1]);
   float w=max(rad,px*1.11);
   float l=w+min(.091,length(motion)*(.0012+.0027*br));
   vec2 orient=normalize(motion+vec2(.0001));
   cam.xy+=orient*position.x*l+vec2(-orient.y,orient.x)*position.y*w;
   gl_Position=projectionMatrix*vec4(cam,1.);
   vec3 eye=normalize(cameraPosition-world);
   vec3 c=sunColor(eye)*(.56+part.y+3.2*pow(part.y,9.))*(1.-.11*overcast);
   c+=vec3(1.,.81,.53)*(1.-day)*(.114+.145*k)/(1.+p.y*p.y*1.39);
   float fade=(1.-smoothstep(75.,160.,length(cam)))*smoothstep(.04,.77,-cam.z);
   float coverage=min(1.,rad/w);
   coverage=mix(coverage,sqrt(coverage),.63*nozzleRaster.y*(1.-smoothstep(22.,53.,-cam.z)));
   tint=vec4(c,opacity*coverage*fade*.84);
   fog=step(1.5,m);
   plane=position.xy;
 }`;
const sprayFragment=`
 varying vec4 tint; varying vec2 plane; varying float fog;
 void main(){
    float d=dot(plane,plane);
    if(d>=1.)discard;
    float mask=1.-d;
    gl_FragColor=vec4(tint.rgb,tint.a*mix(mask,mask*mask*mask,fog));
    #include <colorspace_fragment>
 }`;
function attach(root,light,label,meshData,vs,fs,geometry,order){
 const geo=new T.InstancedBufferGeometry().copy(geometry);
 const size=meshData.length;
 geo.instanceCount=size;
 function attr(name,n,fn){
   geo.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(meshData.flatMap(fn)),n));
 }
 attr('originDelta',4,([r])=>[r.x,r.z,r.dx,r.dz]);
 attr('mechanics',4,([r])=>[r.h,r.r,r.phase,r.kind]);
 if(order===3){
   attr('seeds',4,r=>r.slice(1,5));attr('part',2,r=>r.slice(5));
 }
 const material=new T.ShaderMaterial({uniforms:light,vertexShader:vs,fragmentShader:fs,
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
 const obj=new T.Mesh(geo,material);
 obj.name=label;obj.renderOrder=order;
 geo.boundingSphere=new T.Sphere(new T.Vector3(0,1.2,0),9.3);
 root.add(obj);
 return obj;
}
export function jetSystem(root,light,rows,random,compact){
 const strip=new T.PlaneGeometry(2,1,1,compact?32:60);
 strip.translate(0,.5,0);
 // Coverage is measured in pixels of this pass, including the small
 // reflection target. Keep narrow arcs continuous when the browser lowers
 // its resolution. Particle counts and physical launch radii stay unchanged.
 const viewport=new T.Vector4(),raster=new T.Vector2(.00089,0);
 const uniforms={...light,nozzleRaster:{value:raster}};
 const before=renderer=>{
   const height=Math.max(1,renderer.getCurrentViewport(viewport).w);
   const boost=Math.max(compact?.82:0,1-T.MathUtils.smoothstep(height,748,1068));
   raster.set(Math.max(.00089,(1.66/height)*boost),boost);
 };
 const jets=attach(root,uniforms,'月华 · 水弦',rows.map(r=>[r]),jetVertex,jetFragment,strip,2);
 const droplets=[];
 for(const r of rows){
   for(let kind=0;kind<3;kind++){
     const budget=[r.kind===2?488:r.kind===1?231:62,r.kind?52:31,r.kind?12:6][kind];
     const n=compact?Math.ceil(budget*.49):budget;
     for(let i=0;i<n;i++)droplets.push([r,random(),random(),random(),random(),kind,random()]);
   }
 }
 // Shuffle once so a reduced instance count never drops a whole ring of jets.
 for(let i=droplets.length-1;i>0;i--){
   const j=Math.floor(random()*(i+1));
   [droplets[i],droplets[j]]=[droplets[j],droplets[i]];
 }
 const spray=attach(root,uniforms,'月华 · 飞沫与散雾',droplets,sprayVertex,sprayFragment,new T.PlaneGeometry(2,2),3);
 jets.onBeforeRender=spray.onBeforeRender=before;
 return (dist,quality)=>{
   jets.visible=dist<311;
   spray.visible=dist<(compact?119:160);
   spray.geometry.instanceCount=Math.ceil(droplets.length*[.31,.69,1][quality]);
 };
}
