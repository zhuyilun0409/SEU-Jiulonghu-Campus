// Control points in the flight plane. Distinct silhouettes remain
// readable with only two participants. Curves grow only in proportion
// to the gap between reels, not the entire width of a six-person team.
const pi=Math.PI;
export const lights=[0xffe583,0x95fff8,0xffce74,0xaefce0,0xf7defe];
export const edges=[0x714113,0x0b587b,0xb5482f,0x176357,0x6451ad];
export function trace(out,a,b,round,t,strand=0){
  const span=Math.min(17,b.x-a.x),arc=Math.sin(t*pi),v=t-.5;
  const r=Math.min(1,span/13);
  let dy=0;
  switch(round){
    case 0:{
      const wings=Math.abs(Math.sin(t*2*pi))**.79;
      dy=r*(wings*(strand?1.35:2.52)-arc*.71);
      break;
    }
    case 1:dy=r*(strand?-1.1:1.51)*Math.sin(t*3*pi)*arc;break;
    case 2:dy=r*(strand?.43:3.17)*Math.sqrt(Math.max(0,1-4*v*v));break;
    case 3:dy=r*(strand?-1.36:1.41)*(1-Math.abs(v)*2);break;
    case 4:dy=r*(strand?-1.96:1.92)*Math.sin(t*2*pi);break;
  }
  out.lerpVectors(a,b,t);out.y+=dy;out.z-=.28;
  return out;
}
