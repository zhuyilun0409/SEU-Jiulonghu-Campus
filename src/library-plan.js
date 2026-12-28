// Coordinates in metres relative to the library. u runs across the façade,
// v increases towards the fan lawn. The water steps remain centred at v=145.
export const axis=.063,cos=Math.cos(axis),sin=Math.sin(axis);
export const inlay={v:134.28,r:20.46,edge:124.53,y:.478};
export const landingV=115.72;
export const signV=246.16;
export const frameV=374.8;
export const benchU=[27.35,37.91,59.3,67.29],benchV=141.47;
// The bridge axes are offset with respect to the library. Continue each
// bridge's clear width through all four rows, including the hidden plinths.
export const bridgeU=side=>side<0?-53.42:48.48;
export function terraces(side,lower=false){
  const span=Math.abs(bridgeU(side)),clearance=lower?4.54:4.16;
  const range=(start,end)=>[(start+end)*.5,end-start];
  return [range(lower?22.83:19.42,span-clearance),range(span+clearance,lower?71.37:72.19)];
}
// Paired crowns run from the western end of the plaza to the foot of
// the service drive in image 1973. Leave the lateral footway at u=-203.
export const westTrees=[-130,-137,-144,-151,-158,-165,-172,-179,-186,-193,-199,-207,-214,-221];
export const promenade={u:-157.64,v:132.15,w:130.52,d:18.86,h:.163};
export const aisleTrees=westTrees.flatMap((x,i)=>[
  [x,125.51,9.21+Math.sin(11*i)*.95,9.58],
  [x-.35,138.16,6.89+Math.cos(17*i)*.71,7.91]
]);
export function campusPoint(u,h,v){
  return [cos*u+sin*v,h,cos*v-sin*u];
}
export function besideTree(x,z){
  const v=x*sin+z*cos;
  if(v<124||v>140)return false;
  const u=x*cos-z*sin;
  return aisleTrees.some(([p,q])=>(p-u)**2+(q-v)**2<2.15);
}
export function courtPin(label,u,v,heading=0){
  const [x,,z]=campusPoint(u,0,v);
  return [label,x,z,axis+heading];
}

export const fountainPin=courtPin('南广场喷泉',-3.25,inlay.v+14.5,-.018);
// A clear open patch on the fan lawn, away from the library steps and the
// water edge, for the first campus kite activity.
export const kitePin=courtPin('中央大草坪 · 风筝区',0,302,.0);
export const discPin=courtPin('中央大草坪 · 飞盘接力',18.5,301.4);
// Keep the opening night shot on the rim as the plaza is surveyed.
const fromPool=(u,h,dv)=>campusPoint(u,h,inlay.v+dv);
export const fountainShot=['月华 · 南广场喷泉',18.96,
  fromPool(7.22,2.15,12.78),fromPool(3.58,1.71,11.44),
  fromPool(-2.15,3.46,-25.12),fromPool(-.54,3.21,-25.12),43,0,19.24];
export function courtDistrict(x,z){
  const u=cos*x-sin*z,v=sin*x+cos*z;
  if(u> -183&&u< -73&&v>610&&v<720)return '行政办公楼';
  if(u>185&&u<220&&v>40&&v<91.4)return '图书馆东 · 临水廊';
  if(u>119&&u<240&&v>117&&v<147)return '月牙湾 · 林荫路';
  if(v>663.1&&v<714.1&&Math.abs(u+2)<33.3)return '南门圆庭';
  if(v>110&&v<145&&u<-82&&u>-198)return '月牙湾 · 林荫路';
  if(v>124.6&&v<186.34&&Math.abs(u)<75)return '月牙湾';
  if(v>220&&v<383.1&&Math.hypot(u+2.3,v-142)<242)return '中央大草坪';
}

// Re-cut the baked mesh BEFORE rendering, sampling or collider generation.
// Do not trim the underlying stair discs, lights, door stairs or foundations.
export function reshapeCourt(name,p,indices){
  if(name!=='图书馆 · 南广场与横向绿篱')return indices;
  const remove=new Uint8Array(p.length/3);
  for(let i=0,j=0;i<p.length;i+=3,j++){
    const x=p[i],h=p[i+1],z=p[i+2],u=Math.abs(cos*x-sin*z),v=sin*x+cos*z;
    if(h>.455&&h<.564&&u<19.1&&v>125.95&&v<164.1)remove[j]=1; // old spokes & rosette
    if(h>=.82&&h<1.08&&u<72.9&&v>105.68&&v<128.82)remove[j]=2; // old hedge plinths
    if(h>=1.35&&h<1.61&&u>18.6&&v>55&&v<100.95)remove[j]=3; // overlaid tile lines
    let dz=0;
    if(u>72.94&&u<73.06&&v>128.46&&v<133.9&&h<.835)dz=-9.25;
    if(u>73.96&&v>139&&v<139.16&&h<.4)dz=5.91;
    if(dz){p[i]+=sin*dz;p[i+2]+=cos*dz}
  }
  let end=0;
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2];
    if(remove[a]&&remove[a]===remove[b]&&remove[b]===remove[c])continue;
    indices[end++]=a;indices[end++]=b;indices[end++]=c;
  }
  return indices.subarray(0,end);
}
