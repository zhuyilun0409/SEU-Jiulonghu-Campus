// Campus x points east, z south. The centre line between the carriageways of
// 两江东路 alongside Taobei runs south-southeast. The entrance looks towards
// 桃园田径场, across the bike plaza in aerials 1727, 1730 and 1887.
const road=Math.atan2((496.171+488.696)-(478.084+470.939),(-219.066-216.937)-(-286.427-284.331));
const cs=Math.cos(road),sn=Math.sin(road);
const baked=[580.41,-227.11,.249],bc=Math.cos(baked[2]),bs=Math.sin(baked[2]);
// Pivot the outline about its centre, preserving the service side, southern
// annex, photovoltaic banks and skylights. The entrance uses its own frame.
const ox=baked[0]+5*(bc-cs)-34*(bs-sn),oz=baked[1]-5*(bs-sn)-34*(bc-cs);
export const taobeiRoof=[ox,oz,road];
const axis=42.84,along=-36.13;
export const taobei=[ox+cs*axis+sn*along,oz-sn*axis+cs*along,road+Math.PI/2];
const [x,z,yaw]=taobei,c=Math.cos(yaw),s=Math.sin(yaw);
// Facing the sign from the track, +u is north (right), +v is out into the plaza.
export const diningPoint=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
export const diningView=(u,v,angle=0)=>[...diningPoint(u,v),yaw+angle];
// Stand on the paving by the south end of the sign. Even a portrait
// camera can see all five characters and both flights from this angle.
const plazaU=-14.2;
export const diningPlaza=['桃园北食堂',...diningView(plazaU,19.55,-.787)];
export const diningRideStop=diningPoint(plazaU,20.71);
export const diningFrame=(u,y,v)=>{
  const [px,pz]=diningPoint(u,v);return [px,y,pz];
};
// The first release stored the height only on the former two-level stair.
// Carry those saves across with the same local position and viewing angle.
export function restoreTerrace(state,height){
  if(!Number.isFinite(height))return;
  const dx=state.pos[0]-baked[0],dz=state.pos[1]-baked[1];
  const u=bc*dx-bs*dz,v=bs*dx+bc*dz;
  if(!inStair(u,v))return;
  state.pos=diningPoint(u,v);
  state.yaw+=yaw-baked[2];state.angle+=yaw-baked[2];
}
export const stairs={foot:9.24,base:.168,level:4.915,tread:.317,count:14,landing:1.68,mid:2.43,width:4.05};
const {foot,base,level,tread,count,landing}=stairs;
const run=tread*count,rise=(level-base)/2;
export const profile=[[foot,base],[foot-run,base+rise],[foot-run-landing,base+rise],[foot-run*2-landing,level]];
export const diningDoor=['桃园北食堂正门',...diningPoint(-19.71,.09),yaw];
export const diningUpper=['桃园北食堂二楼平台',...diningPoint(-4.56,2.43),yaw-Math.PI/2];
export const diningSteps=['桃园北食堂外楼梯',...diningPoint(13.78,2.43),yaw+Math.PI/2];
function inStair(u,v){return u> -10.27&&u<13.59&&v>.17&&v<4.65}
export function atTaobei(x1,z1){
  const dx=x1-x,dz=z1-z,u=c*dx-s*dz,v=s*dx+c*dz;
  return inStair(u,v);
}
// The old simplified map fills the covered walk solid. Let the collision
// mesh decide where one can stand under this part of the overhang.
export function diningArcade(px,pz){
  const dx=px-x,dz=pz-z,u=c*dx-s*dz,v=s*dx+c*dz;
  return u> -24.5&&u<15.15&&v> -4.15&&v<5.4&&!inStair(u,v);
}
// The upper gallery and the sheltered walk below share x,z. Omit the height
// elsewhere, including in old saves. Both paths still raycast and check headroom.
export function stairRay(x,z,savedY){
  if(!atTaobei(x,z))return 11;
  return Number.isFinite(savedY)&&savedY>=0&&savedY<5.2?savedY+.54:7.22;
}
// Follow the stair pitch only when looking along the steps. Looking at the
// facade from the plaza, or walking below the landing, keeps the usual orbit.
export function stairView(foot,angle){
  if(!atTaobei(foot.x,foot.z))return 0;
  const u=c*(foot.x-x)-s*(foot.z-z);
  if(u< -4.86||u>10.28||foot.y>5.4||foot.y<.42&&u<8.51)return 0;
  const forward=Math.sin(angle-yaw);
  const weight=Math.min(1,(u+4.86)*.56,(10.28-u)*.76);
  return forward*weight*(forward>0?.092:.428);
}
export function diningArea(label,distance,height,small){
  if(label===diningUpper[0]){
    if(height<4.65||distance>5)return '桃园北食堂';
    if(small)return '桃北二楼平台';
  }
  if(label===diningSteps[0]){
    if(distance>6)return '桃园北食堂';
    if(small)return '桃北外楼梯';
  }
  return label;
}
export function replacedTaobeiFace(p,indices,i,material){
  if(material===75)return true; // block lettering in the old elevation
  if(material===63&&p[indices[i]*3+1]>10.25)return true;
  if(material!==76)return false;
  for(let k=0;k<3;k++){
    const j=indices[i+k]*3,dx=p[j]-baked[0],dz=p[j+2]-baked[1],u=bc*dx-bs*dz,v=bs*dx+bc*dz;
    if(u< -11.55||u> -6.45||v< -1.79||v>6.13||p[j+1]>4.53)return false;
  }
  return true;
}

// Cut back the wall below the east eaves for the glazed lobby and stair.
// Both the rendered shell and the Rapier triangle mesh consume this array.
// Keep the roof deck, west service court, and southern connection in place.
export function setBackDining(p,ids){
  for(let i=0;i<ids.length;i++){
    const j=i*3,dx=p[j]-baked[0],dz=p[j+2]-baked[1];
    let u=bc*dx-bs*dz;
    const v=bs*dx+bc*dz;
    // The original roof covered the glass canopy above the first-floor entrance.
    if(ids[i]===56)u=Math.min(u,axis-.25);
    else u-=8.49*Math.min(1,Math.max(0,(u-25)/19));
    p[j]=ox+cs*u+sn*v;
    p[j+2]=oz-sn*u+cs*v;
  }
}
