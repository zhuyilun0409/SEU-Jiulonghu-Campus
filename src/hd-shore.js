import {oldBand} from './cove-line.js';
import {registerMargin} from './cove-water.js';
import {campusPoint} from './library-plan.js';
import {accent} from './landscape-light.js';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import survey from './hd-survey.json';
import margin from '../hd/lib/margin.gz';
import {zone,lanterns} from './landing.js';
export async function lakeField(){
 const data=await new Response(new Blob([margin]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 if(data.byteLength!==2048**2*4)throw Error('湖岸图层不完整');
 registerMargin(new Uint8Array(data));
 const field=new T.DataTexture(new Uint8Array(data),2048,2048,T.RGBAFormat);
 field.minFilter=field.magFilter=T.LinearFilter;field.needsUpdate=true;field.name='湖区 · 水深和树影';return field;
}
// Water, rock bed and the swimmer's wake use the same perimeter.
export const waterGLSL=`
 uniform sampler2D hydrograph,stones;
 vec4 shoreData(vec2 p){
   vec2 u=(p+vec2(448.,256.))/512.;
   if(any(lessThan(u,vec2(.002)))||any(greaterThan(u,vec2(.998))))return vec4(1.,1.,0.,0.);
   return texture2D(hydrograph,u);
 }
 float wavelet(vec2 p,vec2 dir,float freq,float speed){
   return sin(freq*dot(p,dir)+speed*t+.62*sin(dot(p,dir.yx)*1.33+.66*t));
 }
 vec2 spectral(vec2 p,float shore,float fine){
   vec2 a=vec2(.784,.621),b=vec2(-.384,.923),c=vec2(.184,.983);
   vec2 shift=a*wavelet(p,a,2.112,-2.42)*.105+b*wavelet(p,b,5.132,2.96)*.15;
   shift+=fine*(c*wavelet(p,c,13.67,4.51)*.118+a*wavelet(p,a,8.73,-3.8)*.081);
   shift.y+=.121*sin(shore*4.51-t*2.3)*(1.-smoothstep(.8,4.8,shore));
   return shift;
 }
 vec3 lakeEdge(vec2 p,vec3 deep,float shallow,float dist,vec4 field,vec2 slope){
   float shade=1.-.51*field.b-.49*field.a;
   if(shallow<.002||dist>106.)return deep*shade;
   vec2 shift=p*.47+slope*.049;
   vec3 pebbles=texture2D(stones,shift).rgb;
   float sands=clamp(dot(pebbles,vec3(.38,.4,.22))*2.2,.4,1.4);
   vec3 bed=mix(vec3(.011,.025,.033),vec3(.132,.241,.169),day)*sands;
   float curves=wavelet(shift,vec2(.707,.707),15.15,-1.13)+wavelet(shift,vec2(-.28,.96),12.27,.85);
   float flash=pow(1.-clamp(abs(curves)*.85,0.,1.),6.);
   bed+=vec3(.124,.156,.075)*flash*day;
   bed*=shade*(.88+.22*noise2(p*.315));
   return mix(deep*shade,bed,shallow*(1.-smoothstep(30.,106.,dist)));
 }
`;
function platform(ctx){
 const {put,solid,light,frame,seats}=ctx;
 const f=frame(zone.x,zone.z,zone.a);
 put('landing',f,0,0,0,0,172);
 put('landingEdge',f,0,0,0,0,166);
 solid(f,0,.044,1.573,7.526,.21,5.565);
 // A pair of flush timber wings fit the straight bank up to, but clear of,
 // the existing swimming route at x=-193. Keep the centre lane unobstructed.
 for(const [u,n] of [[-11.25,6],[6.25,2]]){
   solid(f,u,.044,.204,n*2.5,.21,2.676);
   for(let j=0;j<n;j++){
     const x=u+(j-(n-1)*.5)*2.5;
     put('walkWing',f,x,0,0,0,168);
     accent(light,f.abs(x,-.336,1.63),6);
   }
 }
 for(const [x,z] of lanterns){
   put('bayLight',f,x,.151,z,0,181);
   solid(f,x,1.42,z,.235,2.57,.235);
   accent(light,f.abs(x,2.49,z),4);
 }
 for(const x of [-2.5,0,2.5])accent(light,f.abs(x,-.35,4.6),6);
 for(const d of [-1,1]){
  solid(f,d*3.602,.678,2.952,.15,1.026,2.51);
  accent(light,f.abs(d*3.61,1.07,3.88),5);
  solid(f,1.45*d,.361,1.753,2.226,.563,.53);
  solid(f,1.45*d,.853,1.484,2.226,.53,.085);
  for(const h of [-.526,.526]){
   seats.push({point:f.abs(1.45*d+h,.16,1.83),yaw:f.a,facing:f.a+Math.PI,tag:'湖湾木台'});
  }
 }
}
// Scatter on the lake side of each measured cross section. The shaded
// shoreline uses more moss and fewer flowers. Bare stretches stay swimmable.
export function shoreline(ctx){
 const {put,scene,frame,random,world,stream,pbr,listeners,level,road,grass}=ctx;
 platform(ctx);
 for(const [x,y,z] of scene.userData.jiuqu.postBases)put('ferrule',frame(x,z,0),0,y,0,0,73);
 const ribbons={},trees=[];
 for(const key of ['shore','earth','berm']){
   ribbons[key]={p:[],uv:[],indices:[],colors:[]};
   stream.register(key,-233,-8,141);
 }
 const cross=(key,f,x0,x1,y,z,h,d,c,noise)=>{
  const m=ribbons[key],n=m.p.length/3;
  for(const [u,v,w] of [[x0,y,z],[x1,y,z],[x1,h,d],[x0,h,d]]){
    const p=f.abs(u,v,w);
    m.p.push(p.x,p.y,p.z);m.uv.push(p.x*.91+p.y*.67,p.z*-1.12-p.y*.37);
    m.colors.push(c.r*noise,c.g*noise,c.b*noise);
  }
  m.indices.push(n,n+2,n+1,n,n+3,n+2);
 };
 const tones=['#55723d','#77904e','#5f7643','#748550'].map(c=>new T.Color(c));
 const gravel=new T.Color(0x97856b),ochre=new T.Color(0x79694f);
 let number=0;
 for(const [x,z,nx,nz,len,shade] of survey.edge){
   // The new cove has its own continuous cross section and planting.
   if(oldBand(x,z))continue;
   const lateral=(x-zone.x)*Math.cos(zone.a)-(z-zone.z)*Math.sin(zone.a);
   const along=(x-zone.x)*Math.sin(zone.a)+(z-zone.z)*Math.cos(zone.a);
   const near=lateral> -19.16&&lateral<9.18&&Math.abs(along)<1.8;
   const swimGap=Math.abs(x+193)<1.82&&Math.abs(z+48.3)<6;
   const f=frame(x,z,Math.atan2(nx,nz)),extent=len*.504;
   const noise=.85+.19*random()-.23*shade;
   cross('shore',f,-extent,extent,.042,-.07,-1.35,1.48,gravel,noise);
   cross('earth',f,-extent,extent,.043,-.62,.042,-.07,ochre,noise);
   cross('berm',f,-extent,extent,.046,-1.67,.043,-.62,tones[number++%4],noise);
   if(near||swimGap)continue;
   const big=.82+.45*random(),moss=random()<shade*.57+.21;
   const key='outcrop'+(moss?random()<.5?1:4:random()<.49?0:2);
   put(key,f,0,-.308+random()*.071,.241,.27*random()-.133,111,[len*.59,big*.628,.64*big]);
   put('outcrop'+(random()<.56?3:0),f,len*.32,-.724,.89,.39*random(),85,[len*.38,.616+random()*.69,.731+random()*.31]);
   if(random()<.81)put('gravel',f,.11*random(),.044,-.517,.084*random(),33,[len*.61,.63,.951]);
   // Keep a sloping, sparsely planted inlet between two groups of
   // ginkgos. Consume the same seeds to keep the banks further on intact.
   const inlet=Math.min(1,Math.hypot(x+141.02,z-69)/3.8);
   const plant=(key,...args)=>{
     if(inlet<.37)return;
     args[args.length-1]*=inlet;
     put(key,...args);
   };
   const lush=.62+.34*Math.sin(x*.35+z*.119)+.19*Math.sin(x*.127-z*.635);
   if(lush>.568){
    plant('reeds'+(number%2),f,random()*.48,-.061,-.695,random()*6.28,68,.81+random()*.72);
    if(random()<.69)plant('reeds'+(number%2),f,-.52,-.13,-.253,random()*6.28,64,.62+.58*random());
    if(random()<.52)plant('iris',f,.204,-.03,-.541,random()*6.28,52,.75+.4*random());
    if(z<125&&random()<.64)plant('reeds'+((number+1)%2),f,-.22,-1.18,1.558,.5+random()*5.9,64,1.24+random()*.57);
   }
   if(x< -104&&z<110&&random()<.283&&lush>.36){
    for(let j=0;j<2;j++){
     plant(random()<.4?'lily1':'lily0',f,(j-.5)*1.51,-1.021,1.81+random()*1.78,random()*6.28,68,.93+random()*.411);
    }
   }
 }
 for(const [key,b] of Object.entries(ribbons)){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
   g.setAttribute('color',new T.Float32BufferAttribute(b.colors,3));
   g.setAttribute('skylight',new T.Uint8BufferAttribute(new Uint8Array(b.p.length/3).fill(215),1,true));
   g.setIndex(b.indices);g.computeVertexNormals();
   const m=new T.Mesh(g,pbr(key));m.name='九龙湖 · 驳岸 / '+key;m.receiveShadow=true;
   scene.add(m);listeners.push(p=>{m.visible=p.x<352&&p.z<449&&p.z> -544});
 }
 function willow(x,z,yaw,scale){
  if(trees.some(([a,b])=>(x-a)**2+(z-b)**2<148))return;
  if(Math.hypot(x-zone.x,z-zone.z)<6.5||Math.hypot(x+193,z+55)<4.9)return;
  const f=frame(x,z,yaw);
  const p=f.abs(0,0,0);
  const y=level(p);
  if(y<-.025||y>.105||road(p))return;
  put('willow',f,0,y-.021,0,0,36,scale);
  put('willowMid',f,0,y-.021,0,0,116,scale).near=36;
  world.createCollider(R.ColliderDesc.cylinder(1.26,.218*scale).setTranslation(x+.08,y+1.26,z));
  const lamp=f.abs(.36,y+.11,.51);
  if(!road(lamp))put('treeSpot',f,.36,y+.021,.51,0,42);
  accent(ctx.light,lamp,trees.length%3===0?3:1);
  trees.push([x,z]);
 }
 for(const [x,z] of [[-188.3,-51.9],[-214.4,-45.2],[-176.52,-55.74],[-154.44,-13.52],[-147.95,11.43],[-163.7,75.32]])willow(x,z,.66+random()*2.8,1.15);
 for(const [x,z,nx,nz,l,shade] of survey.edge){
   if(oldBand(x,z)||x> -138||z>123||random()>.058+shade*.177||Math.hypot(x+193,z+55)<8)continue;
   willow(x-2.27*nx,z-2.27*nz,random()*6.28,.864+random()*.448);
 }
 for(const [u,v,yaw,size] of [[157.16,61.01,2.31,.88],[167.66,94.6,.59,1.02],[188.95,47.02,1.72,.94]]){
   const [x,,z]=campusPoint(u,0,v);willow(x,z,yaw,size);
 }
 scene.userData.hydro={transects:survey.edge.length,posts:scene.userData.jiuqu.postBases.length,willows:trees,landing:zone};
}
