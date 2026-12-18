// Metres per second. Analogue input feathers the walk, never a third gear.
export const walkSpeed=1.6,runSpeed=6.6;
export function stickRun(radius,running){
  // A little travel between engagement and release prevents chatter at the rim.
  return radius>(running?.76:.85);
}
export function footTarget(amount,running){
  if(!amount)return 0;
  return running?runSpeed:walkSpeed*Math.min(1,amount/.74);
}
