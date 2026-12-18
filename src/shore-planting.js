import {clearStoneTrees} from './stone-court-plan.js';
import {inletWater} from './cove-line.js';
import {onPeachLawn} from './peach-lawn.js';

// The cross street separates two breaks in the woods west of the pavilion.
// The clearings in frame 1987 have different bearings and an irregular fringe.
export function openGround(x,z){
  if(inletWater(x,z)||clearStoneTrees(x,z))return true;
  if(x< -161||x> -58||z> -128||z< -318)return false;
  const r=1+.158*Math.sin(.32*x+.08*z)+.099*Math.cos(.561*z-.115*x);
  return ((x+93)/29.7)**2+((z+156-.18*(x+93))/20.3)**2<r ||
    ((x+111)/40.6)**2+((z+289-.207*(x+111))/16.48)**2<r ||
    ((x+79)/10.6)**2+((z+272)/14.9)**2<r;
}

// Treat stands, not individual random leaves, as turning colour. Reuse
// survey positions. None of the cherry, maple or willow plantings pass here.
export function goldenBank(x,z){
  if(x< -315||x> -112||z< -86||z>134)return false;
  if(z>92&&x< -145&&x> -238)
    return z<116+.19*(x+182)&&!(x> -227&&x< -220)||z<124&&x> -212&&x< -202;
  if(z> -35&&z<=97&&x> -158&&x< -126)
    return (z<25?x< -137:x< -131)&&!(z>43&&z<56);
  if(x<= -231&&x>= -262&&z>17&&z<99)
    return (z>59||z<46)&&x> -254;
  if(z< -35&&x>= -244&&x< -135)
    return z< -35&&z> -60-.19*(x+209)&&(x< -211||x> -203&&x< -186||x> -173);
  return x<=-244&&x> -306&&z< -23&&z> -36;
}

// The exported grove has one 39-vertex block per trunk and crown. Keep its
// anchor for the survey exclusion test and for the high-detail bark layer.
// A shoreline replacement keeps its trunk anchor for the real ginkgo.
// The open lawn also releases that anchor, its shade and the HD bark.
export const clearedTrunk=2;
export function replacementMask(p,ids,materials){
  if(ids.length%39)return;
  let mask;
  for(let j=0;j<ids.length;j+=39){
    if(materials[ids[j]][0]!=='Wood'||materials[ids[j+9]][0]!=='Wood')continue;
    let x=0,z=0;
    for(let i=j;i<j+5;i++){x+=p[i*3]/5;z+=p[i*3+2]/5}
    const mode=onPeachLawn(x,z)||openGround(x,z)?clearedTrunk:goldenBank(x,z)?1:0;
    if(!mode)continue;
    mask??=new Uint8Array(ids.length);
    mask.fill(mode,j,j+39);
  }
  return mask;
}
export function keepOtherTrees(index,mask){
  if(!mask)return index;
  let n=0;
  for(let i=0;i<index.length;i+=3){
    if(mask[index[i]])continue;
    index[n++]=index[i];index[n++]=index[i+1];index[n++]=index[i+2];
  }
  return index.subarray(0,n);
}
