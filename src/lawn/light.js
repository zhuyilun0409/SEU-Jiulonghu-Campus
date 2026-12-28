import {discPin} from '../library-plan.js';

// Portable floodlights beside the receiving lanes. Register them in the
// campus light atlas so the grass and clothing see the same illumination.
// No additional real-time lights or shadow maps are needed.
export const stands=[[-6.13,1.9],[6.13,1.9],[-6.13,-13.8],[6.13,-13.8]];
export const height=5.07;
export function addPitchLights(lamps){
  const [,x,z,yaw]=discPin,s=Math.sin(yaw),c=Math.cos(yaw);
  for(const [u,v] of stands)lamps.push(x+c*u+s*v,.079+height,z+c*v-s*u,1.06);
}
