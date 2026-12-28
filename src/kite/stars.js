import {field,flightY} from './model.js';

// A formation is specified in the local flight plane of each reel. Sort
// stations across the lawn, independently of arrival order or room leader.
export const patterns=['展翼','湖光','拱桥','雁行','星河'];
export const holdRadius=1.82,holdMs=600;
export const reelX=slot=>(slot%2?1:-1)*(3.32+(slot>>1)*5.9);
export const reelZ=slot=>[-.65,.7,1.88,-2.1,-3.5,3.3][slot];
export function mark(stage,i,n){
  const u=i*2/(n-1)-1,even=i%2===0;
  switch(stage){
    case 0:return {x:.5+u*.135,y:.67-.255*Math.abs(u)};
    case 1:return {x:.33+.045*u,y:even?.62:.255};
    case 2:return {x:.675+.041*u,y:.69-.29*u*u};
    case 3:return {x:.30+.112*u,y:.46-.23*u};
    default:return {x:.535+.061*u,y:even?.297:.655};
  }
}
export function gap(x,y,goal){
  return Math.hypot((x-goal.x)*field.width,(y-goal.y)*field.height);
}
export const inPlace=(k,goal)=>gap(k[5]*.001,k[6]*.001,goal)<=holdRadius&&Math.hypot(k[7],k[8])<100;
export function validFormation(data){
  const a=data?.slots;
  return data?.t==='stars'&&Array.isArray(a)&&a.length<=6&&
    a.every((n,i)=>Number.isInteger(n)&&n>=0&&n<6&&(!i||reelX(a[i-1])<reelX(n)))&&
    Number.isInteger(data.round)&&data.round>=0&&data.round<patterns.length&&
    Number.isInteger(data.lit)&&data.lit>=0&&data.lit<1<<a.length;
}

// Release the stick inside the target to ease into position. A high speed
// pass never scores. Once the server confirms a light, the sail stays
// tethered there while the other players catch up.
export function settleFlight(g,control,goal,locked,dt){
  if(!locked&&(Math.abs(control.x)>.08||Math.abs(control.y)>.08||control.boost||control.reel||
    gap(g.x,g.y,goal)>holdRadius))return false;
  const t=1-Math.exp(-dt*6.2);
  g.x+=(goal.x-g.x)*t;g.y+=(goal.y-g.y)*t;g.vx*=1-t;g.vy*=1-t;
  g.altitude=flightY(g.y);
  g.line=Math.hypot(field.depth,(g.x-.5)*field.width,g.altitude-1.2);
  return true;
}
