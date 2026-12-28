import {MathUtils} from 'three';
import {stepTicks,stepRecovery} from './powers.js';

const {smoothstep,lerp}=MathUtils;
const {sin,cos,PI}=Math;
// Solve in character space, facing -Z. Each gesture has an anticipation,
// acceleration, contact and return, timed to the same tick as its projectile.
// A pose contains two wrist targets, the torso twist and the open-hand amount.
const forms={
  guard:[-.14,1.34,-.44, .16,1.39,-.27, -.34,.05],
  rest:[-.28,1.12,-.18, .31,1.24,-.28, -.21,.54],
  charge:[-.19,1.28,-.41, .36,1.12,-.02, -.85,.62],
  palm:[-.32,1.14,-.14, .13,1.37,-.72, .59,1],
  cup:[-.11,1.25,-.32, .12,1.29,-.33, .02,.96],
  beam:[-.12,1.34,-.71, .13,1.38,-.69, .04,1],
  wide:[-.68,1.28,-.05, .68,1.29,-.06, -.02,.94],
  cross:[.04,1.22,-.29, -.06,1.43,-.36, .12,.01],
  sweep:[-.41,1.19,-.08, -.28,1.33,-.54, .91,.93],
  swing:[-.08,1.33,-.4, .61,1.41,.09, -.64,.78],
  lift:[-.23,1.69,-.18, .26,1.71,-.21, -.08,.99],
  high:[-.16,1.88,-.06, .17,1.88,-.09, .08,.99],
  slam:[-.27,1.02,-.62, .26,1.02,-.62, .02,1],
  hurt:[-.43,1.19,.12, .35,1.16,-.1, .42,.64],
  bound:[-.34,1.13,-.15, .32,1.1,-.08, -.24,.08],
  dash:[-.31,1.12,.16, .12,1.28,-.32, -.43,.44],
  win:[-.29,1.01,-.21, .34,1.51,-.02, -.37,.07],
  down:[-.26,1.05,-.28, .27,.76,-.47, .13,.81]
};
const attacks={
  quick:['charge','palm'],storm:['lift','high'],
  bind:['swing','palm'],line:['cup','beam'],sphere:['cup','beam'],fan:['cross','wide'],
  arc:['swing','sweep'],fall:['high','slam'],nova:['high','beam'],spread:['wide','beam'],
  push:['cross','beam'],boost:['cross','wide'],ward:['lift','cross'],phase:['cross','dash'],
  recharge:['cross','lift'],reflect:['guard','cross'],
  jam:['cross','lift'],anchor:['lift','slam'],pierce:['swing','beam']
};
function blend(pose,name,w,mirror=false){
  if(!w)return;
  const form=forms[name];
  for(let i=0;i<8;i++){
    const value=mirror&&i<6?form[(i+3)%6]:form[i];
    pose[i]=lerp(pose[i],mirror&&i%3===0?-value:value,w);
  }
}
export function gesture(f,tick){
  const a=f.motion;
  if(!a||tick>a.at+a.recovery)return null;
  const kind=a.move.kind;
  const progress=(tick-a.start)/a.move.wind;
  const gather=smoothstep(progress,0,.62),release=smoothstep(progress,.55,1.02);
  const power=1-smoothstep(tick-a.at,a.recovery*.18,a.recovery);
  const mirror=a.slot===0&&a.hand===0;
  const [charge,fire]=attacks[kind];
  const heavy=kind==='fall'||kind==='nova';
  return {gather,release,power,charge,fire,mirror,heavy,kind,both:['cup','high','wide','cross','lift'].includes(charge)};
}
export function stance(f,t,gesture,preview,end){
  const pose=forms.guard.slice();
  const breath=sin(t*2.89+f.n*1.32);
  const dash=sin(PI*Math.max(0,f.step-stepRecovery)/(stepTicks-stepRecovery));
  const hit=smoothstep(f.flinch,0,10),held=Math.min(1,f.lock/7);
  const win=f.out?0:end,down=f.out?end:0;
  let wind=0,thrust=0,rise=0;
  blend(pose,'rest',preview);
  if(gesture){
    const {charge,fire,mirror,gather,release,heavy,power,kind}=gesture;
    wind=power*gather*(1-release);
    thrust=release*power;
    blend(pose,charge,gather*power,mirror);
    blend(pose,fire,thrust,mirror);
    rise=(heavy?.121*wind:0)-(kind==='fall'?.11*thrust:0);
  }
  blend(pose,'dash',dash,f.dodgeSign<0);
  blend(pose,'bound',held);
  blend(pose,'hurt',hit*.9);
  blend(pose,'win',win);blend(pose,'down',down);
  const lean=-.087+hit*.259-.212*thrust-.21*dash-.18*held-.52*down+.06*win;
  const shift=-.024*breath+dash*.128*f.dodgeSign;
  const tilt=-.37*dash*f.dodgeSign-.037*breath+.12*hit-.14*down;
  const y=.919+.011*breath-.068*wind-.021*thrust-.135*dash
    -.064*held-.024*hit+.021*win-.396*down+.038*preview;
  const z=.038*wind-.086*thrust+.066*hit-.074*down;
  const yaw=pose[6]-.12*dash*f.dodgeSign;
  const floating=f.boundBy==='tide'?held*(.29+.037*cos(t*7)):0;
  const lift=.063*dash+floating+.056*Math.max(0,rise);
  const palm=gesture&&['palm','beam'].includes(gesture.fire)?thrust:0;
  return {pose,shift,y,z,yaw,tilt,lean,win,down,hit,held,dash,thrust,wind,rise,lift,breath,palm};
}
