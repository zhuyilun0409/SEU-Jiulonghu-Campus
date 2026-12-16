// One frame for the platform geometry, the water exclusion and its shadows.
export const zone=Object.freeze({x:-204.845,z:-45.138,a:.265});
export const lanterns=[[-18.21,1.207],[-10.69,-.85],[-3.615,-.86],[3.615,-.86],[8.21,1.207]];
const c=Math.cos(zone.a),s=Math.sin(zone.a);
// A swimmer on the sloping shore should climb onto the deck above the lake.
export function onLanding(x,z){
 const dx=x-zone.x,dz=z-zone.z;
 if(Math.abs(dx)>21||Math.abs(dz)>12)return false;
 const u=c*dx-s*dz,v=s*dx+c*dz;
 return v>=-1.1&&((Math.abs(u)<3.74&&v<4.32)||(u> -18.7&&u<8.7&&v<1.49));
}
// Contact shadows survive off-screen occluders and skim angles that defeat
// depth-buffer AO. Local coordinates agree with the bench feet in shore.py.
const lampCoords=lanterns.map(([u,v])=>`vec2(${u},${v})`).join(',');
export const landingGLSL=`
 vec3 onBoards(vec3 lit,vec2 wp,vec3 viewRay,vec3 normalRay,float grain){
   const vec2 lights[5]=vec2[5](${lampCoords});
   vec2 p=mat2(${c},${s},-${s},${c})*(wp-vec2(${zone.x},${zone.z}));
   float x=abs(p.x),y=p.y;
   if(x>19.||y< -1.16||y>4.44)return lit;
   vec2 b=abs(vec2(x-1.45,y-1.75));
   float seat=length(max(b-vec2(.892,.102),0.));
   float leg=length(max(vec2(abs(b.x-.807),b.y)-vec2(.069,.258),0.));
   float post=length(max(vec2(abs(x-3.608),abs(y-clamp(round((y-1.787)/1.166),0.,2.)*1.166-1.787))-vec2(.089,.101),0.));
   float shade=(1.-.367*exp2(-6.9*seat*seat))*(1.-.66*exp2(-59.*leg*leg))*(1.-.7*exp2(-54.*post*post));
   vec2 view=mat2(${c},${s},-${s},${c})*viewRay.xz;
   vec3 v=vec3(view.x,viewRay.y,view.y);
   float sparkle=0.;
   for(int i=0;i<5;i++){
     vec2 d=lights[i]-p;
     float r2=dot(d,d);
     if(r2>=45.)continue;
     shade*=1.-.83*exp2(-max(0.,r2-.023)*25.);
     vec3 l=normalize(vec3(d.x,2.37,d.y));
     vec3 h=normalize(l+v);
     float n=max(0.,h.y);
     // Soft and broad on dry timber, sharper along a wet board.
     sparkle+=(.067*pow(n,52.)+.116*pow(n,203.))*(1.-smoothstep(14.,45.,r2));
   }
   lit+=vec3(1.,.688,.389)*sparkle*(1.-day)*(.43+wet+.91*grain)*max(.0,normalRay.y);
   return lit*shade;
 }
`;
