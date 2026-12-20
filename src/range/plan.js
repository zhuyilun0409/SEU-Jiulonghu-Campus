// Aerial #1810: the narrow striped surface at the east edge of the skating
// rink, just north of the sand courts. All shooting coordinates are LOCAL.
// Centre of the white canopy's front bay, facing along -z.
export const blueCourt=[949.516,-477.312,.02];
const [ox,oz,a]=blueCourt,c=Math.cos(a),s=Math.sin(a);
export const canopy=52.605,line=10.3,floor=.284,eye=1.57;
const x=ox+canopy*c+line*s,z=oz-canopy*s+line*c;
export const rangeOrigin=[x,z,a];
export const rangePin=['桃园射箭场',x+12.18*s,z+12.18*c,a];
export function inBooth(px,pz){
  const dx=px-x,dz=pz-z;
  if(Math.abs(dx)>10||Math.abs(dz)>15)return false;
  const lateral=Math.abs(c*dx-s*dz),back=s*dx+c*dz;
  return back>=-.55&&back<(lateral<4.15?14.4:9.45)&&lateral<9.1;
}
export function inRange(px,pz){
  const dx=px-x,dz=pz-z;
  if(Math.abs(dx)>11||Math.abs(dz)>31)return false;
  const back=s*dx+c*dz;
  return (Math.abs(c*dx-s*dz)<9.84&&back> -30.28&&back<10.15)||inBooth(px,pz);
}
// The moving targets only exist while the player is standing at the line.
// Beyond the line is a fixed, fenced target court in the walkable world.
export function rangeColliders({frame,solidBox}){
  const f=frame(...rangeOrigin);
  const solid=(u,h,v,w,b,d)=>solidBox(f,u,h+floor,v,w,b,d);
  for(const side of [-1,1]){
    solid(9.82*side,2,-15.13,.13,4,30.4);
    solid(7.96*side,.61,3.96,1.26,1.22,5.5);
    solid(5.7*side,.48,7.67,3.47,.97,.76);
    solid(4.45*side,1.97,0,.14,4,.16);
  }
  solid(0,2.19,-29.88,19.54,4.4,.52);
  solid(0,.46,-.68,19.59,.92,.107);
  for(const u of [-4,0,4])solid(u,1.28,-18,2.22,2.56,.68);
}
