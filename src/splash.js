import * as T from 'three';

// Metres, seconds. The curved sheet breaks up into strands as it rises.
// Droplets start out moving with the rim, then follow ballistic arcs.
const crownVertex=`
 uniform vec4 impact;
 uniform vec2 impulse;
 varying vec3 streak;
 varying float fall;
 void main(){
   float a=6.2831853*uv.x;
   float h=uv.y;
   vec2 dir=vec2(cos(a),sin(a));
   float phase=dot(impact.xy,vec2(.217,.641));
   float whorl=sin(9.*a+phase)*.11+sin(15.*a)*.09+cos(33.*a)*.052;
   float jet=pow(.5+.5*cos(11.*a+1.42*sin(a*4.)+phase),3.);
   float scale=.34+.71*impact.w;
   float life=.465+.18*impact.w+.063*sin(13.*a)+.096*jet;
   float time=impact.z;
   float f=min(1.,time/life);
   float arc=4.*f*(1.-f);
   float front=dot(dir,impulse)*.048;
   float height=arc*(.644+.78*whorl+jet*.41+front*.36)*scale;
   float r=.265+(.84+.28*impact.w)*f+.63*h*h*f+whorl*(.33+h)*arc;
   vec2 xz=vec2(-dir.y,dir.x)*(.057*sin(a*5.+1.5)*h*h*arc)+dir*r*(.63+impact.w*.48)+impulse*min(time*.44,.16);
   float y=h*height-.052*(1.-h);
   vec3 point=vec3(xz.x,y,xz.y);
   streak=vec3(dir*vec2(2.4,3.1)*(1.+h*.31),h);
   fall=arc*(1.-smoothstep(.54,.96,f));
   gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
 }`;
const crownFragment=`
 uniform vec4 impact;
 uniform float day;
 varying vec3 streak;
 varying float fall;
 float hash(vec2 p){
   vec3 m=fract(p.xyx*vec3(.103,.113,.121));m+=dot(m,m.yxz+11.62);
   return fract((m.x+m.y)*m.z);
 }
 float grains(vec2 p){
   vec2 i=floor(p),v=fract(p);v=v*v*(3.-2.*v);
   return mix(mix(hash(i),hash(i+vec2(1,0)),v.x),mix(hash(i+vec2(0,1)),hash(i+1.),v.x),v.y);
 }
 void main(){
   float h=streak.z;
   vec2 q=streak.xy+vec2(-streak.y,streak.x)*.041*sin(h*4.+impact.z*6.);
   float b=grains(q*2.3+impact.z);
   float rip=grains(q*7.21+vec2(5.*h,1.-3.*h)-.25*impact.z);
   float mist=grains(q*21.+vec2(-11.*h,7.*h));
   float grains2=grains(q*32.+vec2(8.*h,-19.*h));
   float cover=b*.33+rip*.36+mist*.225+grains2*.085-.37*h*h-.21*(1.-fall);
   float crest=smoothstep(.82,.95,h)*(.21+.79*rip);
   float alpha=smoothstep(.18,.39,cover)*(.22+.47*grains2+.15*mist+crest*.22)*smoothstep(0.,.53,fall);
   alpha*=1.-smoothstep(.89,1.,h);
   if(alpha<.024)discard;
   float sheen=smoothstep(.39,.87,rip+.23*mist)+crest*.45;
   vec3 c=mix(vec3(.095,.416,.575),vec3(.94,1.15,1.22),sheen);
   c*=mix(vec3(.084,.15,.216),vec3(1.),day);
   gl_FragColor=vec4(c,min(.96,alpha));
   #include <colorspace_fragment>
 }`;

const sprayVertex=`
 attribute vec4 seed;
 attribute vec2 sizes;
 uniform vec4 impact;
 uniform vec2 impulse;
 varying vec2 disc;
 varying float lightness,opacity;
 void main(){
   float age=max(0.,impact.z-seed.w);
   float theta=seed.x;
   vec2 ray=vec2(cos(theta),sin(theta));
   float power=.38+.68*impact.w;
   float rise=(3.45+4.1*seed.z)*power;
   float radial=(1.21+3.4*seed.y)*sqrt(power);
   float travel=age/(1.+.5*age);
   float h=.043+rise*age-5.61*age*age;
   vec2 xz=ray*(.24+radial*travel)+impulse*(.50*age/(1.+age*2.06));
   vec4 v=modelViewMatrix*vec4(xz.x,h,xz.y,1.);
   vec2 horizontal=ray*radial/(1.+age)+.46*impulse/(1.+age*3.4);
   vec2 speed=(modelViewMatrix*vec4(horizontal.x,rise-11.22*age,horizontal.y,0.)).xy;
   float sigma=sizes.x*(.62+.42*power)*(.85+.26*age);
   vec2 axis=normalize(speed+vec2(.0001));
   disc=uv*2.-1.;
   vec2 longSide=axis*(sigma+min(.044,length(speed)*.0052))*disc.y;
   v.xy+=longSide+vec2(axis.y,-axis.x)*sigma*disc.x;
   opacity=smoothstep(0.,.024,age)*smoothstep(-.01,.06,h)*(1.-smoothstep(.84,1.48,age));
   lightness=sizes.y;
   gl_Position=projectionMatrix*v;
 }`;
const sprayFragment=`
 varying vec2 disc;
 varying float lightness,opacity;
 uniform float day;
 void main(){
   float d=dot(disc,disc);
   if(d>1.||opacity<.024)discard;
   float edge=smoothstep(.39,.85,d);
   float flash=1.-smoothstep(.0,.32,length(disc-vec2(.21,.32)));
   vec3 c=mix(vec3(.35,.716,.852),vec3(1.19,1.32,1.35),lightness*.56+.32*edge+.58*flash);
   c*=mix(vec3(.106,.176,.27),vec3(1.),day);
   float alpha=(1.-smoothstep(.58,1.,d))*(.34+.28*lightness+.26*edge+.56*flash);
   gl_FragColor=vec4(c,opacity*min(1.,alpha));
   #include <colorspace_fragment>
 }`;

export function waterSpray(scene,motion,level){
  const day={value:1},root=new T.Group();
  root.name='九龙湖 · 入水飞沫';
  const material=(vertexShader,fragmentShader)=>new T.ShaderMaterial({
    vertexShader,fragmentShader,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{day,impact:motion.impact,impulse:motion.impulse}
  });
  const sheet=new T.Mesh(new T.PlaneGeometry(1,1,192,9),material(crownVertex,crownFragment));
  const droplets=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry();
  droplets.setIndex(quad.index);
  for(const a of ['position','uv'])droplets.setAttribute(a,quad.attributes[a]);
  const seeds=[],sizes=[];
  let n=78197;
  const rand=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
  // Coherent sprays, then a wider scattering of droplets.
  for(let i=0;i<92;i++){
    const angle=i*2.399963,radial=rand(),rise=rand()**1.6;
    for(let j=0;j<9;j++){
      const fine=j>4;
      seeds.push(angle+(rand()-.5)*(fine?.6:.084),
        fine?rand():radial*.79+rand()*.21,fine?rand()*.73:.77*rise+.23*rand(),
        .006+rand()*(fine?.142:.065));
      sizes.push(fine?.005+rand()*.014:.009+.026*rand()**2,.26+.72*rand());
    }
  }
  droplets.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seeds),4));
  droplets.setAttribute('sizes',new T.InstancedBufferAttribute(new Float32Array(sizes),2));
  droplets.instanceCount=seeds.length/4;
  const spray=new T.Mesh(droplets,material(sprayVertex,sprayFragment));
  sheet.frustumCulled=spray.frustumCulled=false;
  sheet.renderOrder=5;spray.renderOrder=6;
  root.add(sheet,spray);root.visible=false;scene.add(root);
  return (luminosity,parent=scene,surface=level)=>{
    if(root.parent!==parent)parent.add(root);
    const {x,y,z:age,w:energy}=motion.impact.value;
    root.visible=energy>0&&age<1.61;
    if(!root.visible)return;
    day.value=luminosity;
    root.position.set(x,surface,y);
    sheet.visible=age<.86;
    droplets.instanceCount=Math.min(seeds.length/4,Math.round(214+energy*566));
  };
}
