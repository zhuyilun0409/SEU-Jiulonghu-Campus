// Speeds in metres per second. A temporary sprint leaves the chosen pace alone.
export const walkSpeed=1.6,runSpeed=3.05,sprintSpeed=6.6;
export const dashDuration=.24;

// Separate entry and exit thresholds keep the stick stable near each ring.
export function stickGait(radius,previous){
  if(radius>(previous==='sprint'?.83:.91))return 'sprint';
  if(radius>(previous==='walk'?.56:.46))return 'run';
  return 'walk';
}

export function footTarget(amount,walking,sprinting,stick){
  if(!amount)return 0;
  if(sprinting||stick==='sprint')return sprintSpeed;
  if(stick==='walk')return walkSpeed*Math.min(1,amount/.42);
  return walking&&!stick?walkSpeed:runSpeed;
}
