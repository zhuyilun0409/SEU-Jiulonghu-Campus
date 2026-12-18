// Landscape lighting occupies the upper rows of the same texture as the street
// lamps. This keeps the number of fragment samplers within the WebGL 2 limit.
const fixtures=new WeakMap();
export function accent(light,p,code=1){
 if(!fixtures.has(light))fixtures.set(light,[]);
 fixtures.get(light).push([p.x,p.y,p.z,code]);
}
export function landscapeGrid(light,pixels){
 const sources=fixtures.get(light)||[],tiles=new Map();
 for(const item of sources){
   const [x,,z,kind]=item;
   const reach=kind===4?7:kind===6?2.5:6;
   const u=Math.floor((x+872)/8),v=Math.floor((z+880)/8);
   for(let i=u-1;i<=u+1;i++)for(let j=v-1;j<=v+1;j++){
     if(i<0||i>=256||j<0||j>=256)continue;
     const key=j*256+i;
     const dx=i*8-868-x,dz=j*8-876-z;
     const cost=Math.hypot(dx,dz);
     if(cost>reach+5.657)continue;
     if(!tiles.has(key))tiles.set(key,[]);
     tiles.get(key).push([cost,item]);
   }
 }
 for(const [index,entries] of tiles){
   entries.sort((a,b)=>a[0]-b[0]);
   // Up to eight fixtures per cell, indexed independently from roads.
   entries.slice(0,8).forEach(([,row],i)=>{
     const offset=(1+(i>>2))*256*256+index;
     pixels.set(row,offset*16+(i%4)*4);
   });
 }
 return sources;
}
export const landscapeGLSL=`
 uniform sampler2D lampGrid;
 // 1–3 are recessed uplights aimed at different crowns. 4 and 5 are
 // lanterns, 6 is the much lower warm line under the edge of a boardwalk.
 vec3 gardenLux(vec3 p){
   vec3 result=vec3(0.);
   if(p.y>12.||p.y< -1.2)return result;
   ivec2 cell=ivec2(floor((p.xz+vec2(872.,880.))*.125));
   if(any(lessThan(cell,ivec2(0)))||any(greaterThanEqual(cell,ivec2(256))))return result;
   for(int i=0;i<8;i++){
     vec4 lamp=texelFetch(lampGrid,ivec2(cell.x*4+(i%4),cell.y+(1+i/4)*256),0);
     if(lamp.w==0.)break;
     vec3 d=p-lamp.xyz;
     float r2=dot(d.xz,d.xz);
     if(r2>49.)continue;
     if(lamp.w<3.5){
       float h=max(0.,d.y);
       float width=.73+.46*h;
       float cone=exp2(-r2*2.07/(width*width));
       float inner=exp2(-r2*.61);
       float upward=(cone*2.24+.39*inner)/(1.+.257*h+.053*h*h);
       float base=(.66*inner+.094*exp2(-r2*.15))/(1.+h*h);
       float energy=(upward*smoothstep(-.02,.85,d.y)+base)*(1.-smoothstep(5.7,11.,h));
       energy*=smoothstep(-.69,-.21,d.y)*(1.-smoothstep(21.,36.,r2));
       vec3 hue=lamp.w<1.5?vec3(1.,.69,.318):lamp.w<2.5?vec3(1.55,.416,.089):vec3(1.12,.972,.641);
       result+=hue*energy;
     }else if(lamp.w<5.5){
       float reach=lamp.w<4.5?49.:27.;
       float u=clamp(-d.y*inversesqrt(dot(d,d)+.001),0.,1.);
       float glow=(.73+u*1.29)/(1.+.375*dot(d,d));
       float shade=1.-smoothstep(.41*reach,reach,r2);
       result+=vec3(1.,.674,.362)*glow*shade*(lamp.w<4.5?.819:.617);
     }else{
       float glow=max(0.,1.-r2*.16)*exp2(-r2*1.74-abs(d.y)*3.64);
       result+=vec3(1.,.531,.211)*glow*.28;
     }
   }
   return result;
 }
 vec3 accentLight(vec3 p,vec3 base,float day){
   if(day>.999||distance(p,cameraPosition)>203.)return vec3(0.);
   return gardenLux(p)*(base+.031)*(1.-day)*(1.-smoothstep(154.,203.,distance(p,cameraPosition)));
 }
`;
