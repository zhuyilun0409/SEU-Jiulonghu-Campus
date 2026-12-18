// Gate-local +v is the avenue going into campus. New players and the map face
// the same way so walking straight reaches the welcome desk between the bollards.
export const northGate=['北门',381.1,-639,.245,'NORTH GATE',26];
const [,x,z,a]=northGate,c=Math.cos(a),s=Math.sin(a);
const point=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
// Both feet of the canopy stand on the eastern walk, outside the traffic lane.
const start=[-5.84,-10.21],desk=[9.56,10.44];
const approach=Math.atan2(desk[0]-start[0],desk[1]-start[1]);
const yaw=a-Math.PI+approach;
export const northEntry=['北门',...point(...start),yaw];
export const welcomeTent=[...point(...desk),yaw];
export const welcomeStop=['迎新引导处',...point(desk[0]-2.68*Math.sin(approach),desk[1]-2.68*Math.cos(approach)),yaw];
export function arriving(){
  return {pos:northEntry.slice(1,3),yaw,angle:yaw,pitch:.177};
}
export function underNorthGate(px,pz){
  const dx=px-x,dz=pz-z;
  return Math.abs(c*dx-s*dz)<8.69&&Math.abs(s*dx+c*dz)<2.54;
}
