// Aerials 1727, 1730 and 1733. The open lawn east of Taoyuan North
// tapers between the curved west walk and the straight dormitory path.
// Use the same boundary for surveyed trunks, added trees and leaf sprites.
export function onPeachLawn(x,z){
  if(x<644||x>701||z< -317||z> -202)return false;
  const west=645+Math.max(0,z+299)*.277+Math.max(0,-304-z)*.655;
  const east=699+Math.min(0,z+252)*.028-Math.max(0,-302-z)*.41;
  return x>west&&x<east;
}
