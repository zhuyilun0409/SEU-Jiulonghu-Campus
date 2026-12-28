import {layup} from './basket-moves.js';

// Existing contact samples, without the repetitive floor and foot thumps.
const sounds={
  glass:[.34,[[153,.77,.055],[273,.34,.065],[592,.17,.044]],.37,.019],
  rim:[.54,[[286,.36,.108],[531,.41,.09],[847,.265,.134],[1441,.16,.087]],.36,.025],
  slam:[.55,[[104,1,.079],[175,.61,.11],[312,.47,.151],[692,.26,.145]],.98,.09],
  block:[.22,[[154,.81,.035],[205,.29,.03]],.68,.035],
  steal:[.18,[[177,.55,.031],[220,.15,.036]],.49,.026],
  net:[.38,[],.97,.111],
  squeak:[.154,[],.24,.073]
};
export function basketSample(kind,rate){
  const [length,partials,dry,fall]=sounds[kind];
  const data=new Float32Array(Math.ceil(length*rate));
  let seed=137,low=0,high=0,phase=0;
  const {exp,sin,PI}=Math;
  for(let i=0;i<data.length;i++){
    const t=i/rate;
    seed=Math.imul(seed,1664525)+1013904223>>>0;
    const noise=seed/2147483648-1;
    low+=(noise-low)*.46;high+=(low-high)*.116;
    let sample=dry*(low-high)*exp(-t/fall);
    if(kind==='net'){
      const brush=Math.min(1,t*43)*(.73+.181*sin(116*t)+.097*sin(297*t));
      sample*=brush*1.92;
    }else if(kind==='squeak'){
      const hz=804+412*sin(t*23)+73*sin(t*116);
      phase+=2*PI*hz/rate;
      sample+=.196*(sin(phase)+.38*sin(phase*2.017))*(.67+.3*noise)*sin(PI*t/length)**2;
    }else{
      const time=kind==='rim'?t:t+.008*(1-exp(-t*58));
      for(const [hz,amp,decay] of partials)sample+=amp*exp(-t/decay)*sin(2*PI*hz*time);
    }
    data[i]=Math.tanh(sample)*Math.min(1,i/36,(data.length-i)/76);
  }
  return data;
}
// An older LAN host can still send a bounce. Accept the position update,
// but never turn that legacy event into a sound.
export const validImpact=kind=>kind===''||kind==='bounce'||typeof kind==='string'&&Object.hasOwn(sounds,kind);
const levels={net:.81,rim:.43,glass:.35,slam:.56,block:.49,steal:.36};
export const courtReflections=[[.028,.092],[.049,.057],[.083,.033]];
// Gates are based on simulation time so a repeated LAN snapshot or pause
// cannot play the same contact twice. Sample only while the court is visible.
export function courtSounds(sounds){
  let last={},at=-1,shoe=-1;
  return (g,me,first)=>{
    if(first){last={};at=shoe=-1}
    if(g.phase!=='live')return;
    const play=(kind,volume,pitch=1)=>sounds.basket(kind,volume,pitch,g.court==='gym');
    if(g.impactAt>at&&g.impact){
      at=g.impactAt;
      if(Object.hasOwn(levels,g.impact))play(g.impact,levels[g.impact]);
    }
    for(const p of g.players){
      const {motion:m,mt:t}=p,prev=last[p.index];
      const level=p===me?1:.68;
      if(prev){
        const start=m!==prev.m,from=start?0:prev.t;
        const cutting=start&&['slide','cross','spin','back'].includes(m);
        if(g.elapsed-shoe>.43&&(cutting||m==='layup'&&from<layup.plant&&t>=layup.plant||prev.fast&&!p.boost&&p.speed<4)){
          shoe=g.elapsed;play('squeak',level*(g.court==='gym'?.225:.082),.87+Math.abs(p.x%1)*.22);
        }
      }
      last[p.index]={m,t,fast:p.boost};
    }
  };
}
