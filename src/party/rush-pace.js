import {rushKey} from './rush.js';

export const rushScoreKey=course=>rushKey(course)+'Score';
export function finishRun(g,record){
  const p=g.players[0],key=rushKey(g.course),score=rushScoreKey(g.course);
  const faster=p.finish<(record[key]??Infinity),higher=p.points>(record[score]??-1);
  if(faster)record[key]=p.finish;
  if(higher)record[score]=p.points;
  return {faster,higher,time:record[key],score:record[score]};
}

// Keep one completed attempt in memory only. Sample in game time so that
// watches, collision penalties and variable render rates use the same clock.
const fields=['d','lane','y','vy','side','speed','glide','air','slide','land','brake'];
function sample(p,t){
  const frame={t,boost:p.boost,jumps:p.jumps};
  for(const k of fields)frame[k]=p[k];
  return frame;
}
const ratio=(v,a,b)=>b>a?Math.max(0,Math.min(1,(v-a)/(b-a))):0;
export function runningPace(g,previous,visible=true){
  const p=g.players[0],samples=[sample(p,0)];
  const ref=previous?.seed===g.seed&&previous.course===g.course?previous:null;
  const prior=ref?.samples;
  const ghost={};
  let ti=0,di=0,next=.05,lastPenalty=0;
  g.paceEnabled=visible;
  g.hasPace=!!ref;
  function step(){
    if(g.phase!=='live'&&g.phase!=='arrival')return;
    const t=g.elapsed+g.penalty;
    if(g.penalty!==lastPenalty){
      // Hold the previous runner still for the elapsed penalty.
      samples.push(sample(p,g.elapsed+lastPenalty));lastPenalty=g.penalty;
    }
    if(t>=next||g.phase==='arrival'){
      samples.push(sample(p,t));next=t+.05;
    }
    if(!prior||!g.paceEnabled){g.ghost=null;return}
    while(ti<prior.length-2&&prior[ti+1].t<t)ti++;
    while(di<prior.length-2&&prior[di+1].d<p.d)di++;
    const a=prior[ti],b=prior[ti+1],x=prior[di],y=prior[di+1];
    const u=ratio(t,a.t,b.t);
    for(const field of fields)ghost[field]=a[field]+(b[field]-a[field])*u;
    ghost.jumps=a.jumps;ghost.boost=a.boost;
    g.ghost=t<ref.finish?ghost:null;
    g.paceGap=t-(x.t+ratio(p.d,x.d,y.d)*(y.t-x.t));
  }
  return {step,reference(){
    if(!p.finish)return ref;
    return {seed:g.seed,course:g.course,samples,finish:p.finish,score:p.points};
  },get previous(){return ref}};
}
