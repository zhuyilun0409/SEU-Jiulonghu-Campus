import {tick,input,reset} from './model.js';
import {clamp} from './field.js';

// Keep a rolling window of one checkpoint per second and input edges. Frames for slow
// motion are reconstructed when the replay is actually opened.
export function highlights(g){
 const checkpoints=[],inputs=[];
 const clips=[],queue=[[],[]];
 let restart=g.t;
 function step(){
   if(g.t%60===0){
     checkpoints.push(structuredClone(g));
     if(checkpoints.length>7)checkpoints.shift();
     while(inputs.length&&inputs[0][0]<checkpoints[0].t)inputs.shift();
   }
   for(let i=0;i<2;i++)if(queue[i].length){
     const bits=queue[i].shift();
     if(g.held[i]!==bits){inputs.push([g.t,i,bits]);input(g,i,bits)}
   }
   const live=g.stage==='play';
   tick(g);
   if(!live&&g.stage==='play')restart=g.t;
   if(g.t===g.lastGoal?.t){
     const start=Math.max(restart,checkpoints[0].t,g.t-276);
     const base=checkpoints.filter(c=>c.t<=start).at(-1);
     const candidate={base,start,end:g.t+68,goal:{...g.lastGoal},inputs:inputs.filter(e=>e[0]>=base.t),score:g.score.slice()};
     clips.push(candidate);if(clips.length>8)clips.shift();
   }
 }
 function key(i,bits){if(queue[i].length<12)queue[i].push(bits)}
 function stop(){queue.forEach(q=>q.length=0);if(!g.over)inputs.push([g.t,-1,0])}
 return {clips,key,step,stop};
}
export function rebuild(clip){
 const g=structuredClone(clip.base),frames=[];
 let i=0;
 while(g.t<=clip.end&&!g.over){
   if(g.t>=clip.start)frames.push({t:g.t,replayTeam:clip.goal.team,stage:g.stage,pause:g.pause,score:g.score.slice(),localPair:g.localPair,control:g.control.slice(),
     sounds:g.events.filter(e=>e.t===g.t),line:g.line.map(p=>({...p})),ball:{...g.ball},lastGoal:g.lastGoal});
   while(clip.inputs[i]?.[0]===g.t){const [,j,v]=clip.inputs[i++];if(j===-1)reset(g);else input(g,j,v)}
   tick(g);
 }
 return frames;
}
const smooth=['x','z','y','vx','vz','stride','roll','swirl','boot','slide','cut','dive','save'];
function blend(a,b,t){
 const r={...a};for(const k of smooth)if(a[k]!==undefined)r[k]=a[k]+t*(b[k]-a[k]);return r;
}
export function replayPose(frames,age){
 const i=Math.floor(clamp(age,0,frames.length-1)),a=frames[i],b=frames[i+1],t=age-i;
 if(!b||t<.001||a.stage!==b.stage)return a;
 return {...a,t:a.t+t,ball:blend(a.ball,b.ball,t),line:a.line.map((p,k)=>blend(p,b.line[k],t))};
}
