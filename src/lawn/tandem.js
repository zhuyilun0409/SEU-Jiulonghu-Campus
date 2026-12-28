import {limits,solveFlight,moveReceiver} from './model.js';

// Both players look down the same lane from opposite ends. x is local
// to the person facing the partner. The disk path is always integrated
// in the thrower's frame, and mirrored only for the other camera.
const {abs,min,max}=Math;
export const laneLength=13.4;
const gate=[0,1.85,2.65,-1.62,.64,-2.8,-2.1,.98,3.12,-.46,2.24,2.55,-3.08,1.18,-.9,-1.7];
const breeze=[.54,-1,1.17,1.48,-1.79,-1.38,1.17,-1.8,1.57,-.77,1.31,-2.06];
export const targetFor=n=>gate[n%gate.length];
export const windFor=n=>breeze[n%breeze.length];
const phases=['ready','throw','out','catch','miss','end'];
const events=['','throw','caught','bonus','low','high','wide'];
const runner=()=>({x:0,vx:0});
const rest=()=>({axis:0});
const between=(n,lo,hi)=>Number.isFinite(n)&&n>=lo&&n<=hi;
const integer=(n,hi)=>Number.isSafeInteger(n)&&n>=0&&n<=hi;
const validThrow=(aim,power)=>between(aim,-limits.target,limits.target)&&between(power,.08,.981);
function phase(s,p){
  s.age=0;s.phase=p;
}
function event(s,tag,points=0){
  s.event++;s.tag=tag;s.at=s.elapsed;s.points=points;s.score+=points;
}
export function newTandem(first=0){
  return {first,turn:first,tries:0,elapsed:0,playTime:0,started:false,phase:'ready',age:0,
    event:0,tag:'',points:0,at:0,players:[runner(),runner()],controls:[rest(),rest()],armed:false,
    caught:0,score:0,perfect:0,best:0,chain:0,shot:null,remainder:0};
}
export function steer(s,i,m){
  if(i!==0&&i!==1||m.leg!==s.tries||s.phase==='end')return false;
  if(i===s.turn){
    if(s.phase!=='ready'||typeof m.armed!=='boolean')return false;
    s.armed=m.armed;
    if(s.armed)s.started=true;
    return true;
  }
  if(![-1,0,1].includes(m.axis)||m.move!=null&&!between(m.move,-limits.lane,limits.lane))return false;
  s.controls[i]={axis:m.axis,move:m.move};return true;
}
export function toss(s,i,m){
  if(i!==s.turn||m.leg!==s.tries||s.phase!=='ready'||!validThrow(m.aim,m.power))return false;
  s.started=true;s.armed=false;
  s.shot=solveFlight(laneLength,m.power,windFor(s.tries),s.players[i].x,m.aim);
  phase(s,'throw');return true;
}
function arrive(s){
  const {x,y}=s.shot.end;
  const dx=x+s.players[1-s.turn].x,dy=y-1.17;
  const hit=dx*dx/(1.06*1.06)+dy*dy/(.745*.745);
  if(hit>1){
    s.chain=0;
    event(s,dy<-.745?'low':dy>.745?'high':'wide');
    phase(s,'miss');
  }else{
    s.caught++;s.chain++;
    s.best=max(s.best,s.chain);
    const goal=x-targetFor(s.tries);
    const bonus=goal*goal/(.91*.91)+dy*dy/(.665*.665)<=1;
    if(bonus)s.perfect++;
    event(s,bonus?'bonus':'caught',90+(bonus?60:0)+min(s.chain-1,8)*15+(hit<=.18?20:0));
    phase(s,'catch');
  }
  for(const p of s.players)p.vx=0;
  s.controls=[rest(),rest()];
}
function step(s,dt){
  s.elapsed+=dt;s.age+=dt;
  if(s.started)s.playTime=min(limits.seconds,s.playTime+dt);
  if(s.phase==='ready'||s.phase==='throw'||s.phase==='out'){
    const j=1-s.turn;
    moveReceiver(s.players[j],s.controls[j],dt);
  }
  switch(s.phase){
    case 'ready':
      if(s.playTime>=limits.seconds){s.armed=false;phase(s,'end')}
      break;
    case 'throw':
      if(s.age>=limits.toss){event(s,'throw');phase(s,'out')}
      break;
    case 'out':
      if(s.age>=s.shot.travel)arrive(s);
      break;
    case 'catch':
    case 'miss':
      if(s.age>=(s.phase==='catch'?.56:.88)){
        s.tries++;s.turn=1-s.turn;s.shot=null;
        phase(s,s.playTime>=limits.seconds?'end':'ready');
      }
      break;
  }
}
export function advanceTandem(s,seconds){
  s.remainder+=min(.32,max(0,seconds));
  while(s.remainder>=limits.step-1e-10&&s.phase!=='end'){
    s.remainder-=limits.step;step(s,limits.step);
  }
}
// A client may send controls, never a score, a new position, a target,
// or a catch verdict. Rebuild the serializable shot from four scalars.
const fix=n=>Math.round(n*10000)/10000;
export function snapshot(s){
  const [a,b]=s.players;
  return {phase:s.phase,age:fix(s.age),elapsed:fix(s.elapsed),playTime:fix(s.playTime),turn:s.turn,
    started:s.started,armed:s.armed,tries:s.tries,score:s.score,caught:s.caught,
    perfect:s.perfect,best:s.best,chain:s.chain,
    event:s.event,tag:s.tag,at:fix(s.at),points:s.points,
    xy:[fix(a.x),fix(a.vx),fix(b.x),fix(b.vx)],
    shot:s.shot?[s.shot.target,s.shot.power]:null};
}
export function validSnapshot(s){
  return !!s&&phases.includes(s.phase)&&events.includes(s.tag)&&integer(s.turn,1)&&
    typeof s.started==='boolean'&&typeof s.armed==='boolean'&&between(s.age,0,160)&&
    between(s.playTime,0,limits.seconds)&&between(s.elapsed,0,160)&&between(s.at,0,s.elapsed)&&
    integer(s.tries,60)&&integer(s.caught,60)&&integer(s.best,60)&&integer(s.chain,60)&&integer(s.perfect,60)&&
    integer(s.score,30000)&&integer(s.event,128)&&integer(s.points,400)&&
    Array.isArray(s.xy)&&s.xy.length===4&&s.xy.every((x,j)=>between(x,j%2?-5.25:-4.16,j%2?5.25:4.16))&&
    (s.phase==='ready'||s.phase==='end'?s.shot===null:Array.isArray(s.shot)&&s.shot.length===2&&validThrow(...s.shot));
}
