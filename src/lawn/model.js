// Positions in metres on the fan lawn. x points right and -z points
// towards the library. Simulation does not depend on the display rate.
const {abs,min,max,log1p,expm1,exp,sin,cos,PI}=Math;
const clamp=(x,a,b)=>max(a,min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>(t=clamp(t,0,1),t*t*(3-2*t));
export const limits={seconds:60,lane:4.15,target:6.3,toss:.188,reach:.60,step:1/90};
const drag=.018;
const distances=[10.6,11.8,13.4,12.5,14.8,15.7,14.3,17.2,18.1,16.7,18.6,17.5];
const directions=[1,-1,1,1,-1,1,-1,-1,1,-1,-1,1];
const change=(g,phase)=>{g.phase=phase;g.age=0};
const announce=(g,tag,text,points=0)=>{
  g.event++;g.last={tag,text,points,at:g.elapsed};g.score+=points;
};
export const receiving=g=>g.phase==='turn'&&!g.mateCaught||g.phase==='back';
export const canThrow=g=>g.phase==='ready';
export function initializeStats(raw){
  const clean=n=>Number.isInteger(n)&&n>=0&&n<1e8?n:0;
  return {score:clean(raw?.score),chain:clean(raw?.chain),passes:clean(raw?.passes),games:clean(raw?.games),
    practice:!!raw?.practice,skin:[0,1,2].includes(raw?.skin)?raw.skin:0};
}
export function recordGame(g,stats){
  if(g.phase!=='end'||g.counted||g.practice)return false;
  g.counted=true;
  const record=g.score>stats.score;
  stats.score=max(g.score,stats.score);stats.chain=max(g.best,stats.chain);
  stats.passes+=g.caught;stats.games++;
  return record;
}

// Analytically integrate dv/dt = -k v² and lift proportional to v².
// The aiming beads and the real throw use this same flight solution.
// Spin induces a small lateral arc. A crosswind drifts the disc over time.
export function launch(dist,power,wind){
  const v=6.9+13*power,b=drag*v;
  const time=expm1(drag*dist)/b;
  return {dist,v,b,time,power,wind,lift:5.72+3.2*power};
}
function height(shot,t){
  const {v,b,lift}=shot;
  return 1.12+.151*v*t-4.905*t*t+lift*(b*t-log1p(b*t))/(b*b);
}
export function drift(t,w){return w*(t+expm1(-1.28*t)/1.28)}
export function atDistance(dist,y){
  let lo=.03,hi=1;
  for(let i=0;i<15;i++){
    const p=(lo+hi)*.5,s=launch(dist,p,0);
    if(height(s,s.time)<y)lo=p;else hi=p;
  }
  return (lo+hi)*.5;
}
export function pointOf(s,t,p={}){
  if(s.back){
    const u=t/s.time;
    p.x=mix(s.start,s.target,u)+s.arc*sin(PI*u);
    p.y=1.15+u*(1-u)*s.lift;
    p.z=-(s.dist*(1-u)+limits.reach);
  }else{
    const d=log1p(s.b*t)/drag,u=d/s.dist;
    p.x=mix(s.start,s.target,u)+drift(t,s.wind)+s.arc*sin(PI*u);
    p.y=height(s,t);
    p.z=-(d+limits.reach);
  }
  if(s.reverse){
    p.x=-p.x;p.z=-(s.dist+2*limits.reach)-p.z;
  }
  return p;
}

function setup(g){
  const j=g.tries,n=g.practice?0:min(11,g.caught+Math.floor((j-g.caught)*.21));
  g.difficulty=n;
  g.dist=g.practice?[10.6,11.5,12,11.8][j%4]:distances[n];
  g.side=directions[j%directions.length];
  g.wind=g.practice?0:g.side*(n===0?.45:min(3.7,.89+n*.28+.23*cos(j*2.11)));
  g.speed=g.practice?.39:.53+min(n,8)*.055;
  g.radius=g.practice?1.18:max(.79,1.11-.036*n);
  g.height=g.practice?.81:max(.56,.75-n*.021);
  g.ideal=atDistance(g.dist,1.17);g.lo=atDistance(g.dist,1.17-g.height);g.hi=atDistance(g.dist,1.17+g.height);
  g.power=.08;g.charge=false;g.hold=0;g.aim=g.practice&&j===0?0:clamp(g.x*.24,-1.12,1.12);
  g.trajectory=launch(g.dist,g.ideal,g.wind);g.trajectory.arc=.20;
  g.targetX=0;g.bias=0;g.shot=null;
  // A return takes the runner out of play for a few seconds. Pick up
  // their lateral run where they stopped, without a jump across the lane.
  g.amplitude=g.practice?min(j,2)*.66:n===0?0:min(3.72,1.25+.35*n);
  const theta=g.amplitude?Math.asin(clamp(g.runner/g.amplitude,-1,1)):0;
  g.phaseX=g.side<0?PI-theta:theta;
  g.legStart=g.elapsed;
}
export function newRelay(mode='relay'){
  const practice=mode==='practice';
  const g={practice,phase:'ready',elapsed:0,playTime:0,age:0,limit:limits.seconds,started:false,counted:false,
    tries:0,thrown:0,passed:0,caught:0,perfect:0,score:0,chain:0,best:0,missed:0,event:0,last:null,
    aim:0,x:0,vx:0,runner:0,runnerVel:0,distance:0,disc:{x:.28,y:1.12,z:-limits.reach},
    receiveX:0,sign:1,discAt:'you',perfectPass:false,returnTime:0,remainder:0,grade:0};
  setup(g);g.distance=g.dist;
  preview(g);
  return g;
}
export function partnerAt(g,t){
  const local=t-g.legStart;
  return g.amplitude*sin(g.phaseX+local*g.speed+.15*sin(local*1.26));
}
function preview(g){
  const s=g.trajectory;
  s.start=g.x+.29;s.target=g.aim;
  g.targetX=g.relay?g.gate:partnerAt(g,g.elapsed+limits.toss+s.time);
  g.bias=drift(s.time,s.wind);
}
export function setAim(g,v){
  if(canThrow(g)&&Number.isFinite(v)){
    g.aim=clamp(v,-limits.target,limits.target);preview(g);
  }
}
export function begin(g){
  if(!canThrow(g)||g.charge)return false;
  g.started=true;g.charge=true;g.hold=0;g.power=.08;return true;
}
export function cancel(g){
  if(!g.charge)return;
  g.charge=false;g.power=.08;g.hold=0;
}
export function release(g){
  if(!canThrow(g)||!g.charge)return false;
  g.shot=solveFlight(g.dist,g.power,g.wind,g.x,g.aim);
  g.charge=false;g.thrown++;change(g,'throw');return true;
}
export function solveFlight(dist,power,wind,x,aim){
  const shot=launch(dist,power,wind);
  shot.start=x+.29;shot.target=aim;shot.arc=.20;
  shot.end=pointOf(shot,shot.time);
  shot.travel=shot.time;
  if(shot.end.y<.07){
    let a=0,b=shot.time;
    for(let i=0;i<12;i++){
      const c=(a+b)*.5;if(height(shot,c)<.07)b=c;else a=c;
    }
    shot.travel=b;
  }
  return shot;
}
function end(g){g.charge=false;g.vx=0;g.discAt='you';change(g,'end')}
function fresh(g){
  if(!g.practice&&g.playTime>=g.limit){end(g);return}
  g.tries++;g.fromRunner=g.runner;g.fromDistance=g.distance;
  g.discAt='you';setup(g);change(g,'recover');preview(g);
}
function miss(g,why,back){
  g.chain=0;g.missed++;g.vx=0;g.lost={...g.disc};
  g.lostSpeed=back?1:-1;g.discAt='grass';
  announce(g,'miss',why);change(g,'miss');
}
function pass(g){
  const p=g.disc;
  const dx=p.x-g.runner,dy=p.y-1.17;
  if(dy< -g.height)return miss(g,'飞低了 · 多蓄一点力');
  if(dy>g.height)return miss(g,'飞高了 · 提早松手');
  const distance=dx*dx/(g.radius*g.radius)+dy*dy/(g.height*g.height);
  if(distance>1)return miss(g,dx<0?'偏左了 · 向右调整':'偏右了 · 向左调整');
  g.saved={...p};g.freeze=g.runner;g.discAt='mate';g.passed++;
  g.perfectPass=distance<=.21;
  if(g.perfectPass)g.perfect++;
  g.receiveX=clamp(g.x+(g.x>1.48?-1:g.x< -1.48?1:g.side)*(g.practice?1.41:1.53+.18*(g.tries%4)+.12*min(8,g.difficulty)),-limits.lane+.22,limits.lane-.22);
  g.returnTime=g.practice?2.14:max(1.34,1.88-.064*g.difficulty);
  g.sign=g.receiveX>g.x?1:-1;
  announce(g,'pass',g.perfectPass?'正中掌心':'传到了',g.perfectPass?130:85);
  change(g,'turn');
}
function catchDisc(g){
  const delta=g.receiveX-g.x;
  const span=g.practice?1.12:max(.76,1.01-g.difficulty*.029);
  if(abs(delta)>span)return miss(g,delta>0?'没接住 · 往右追一点':'没接住 · 往左追一点',true);
  g.saved={...g.disc};g.discAt='you';g.vx=0;g.caught++;g.chain++;
  g.best=max(g.best,g.chain);
  const extra=abs(delta)<.32?35:0;
  announce(g,'catch',extra?'稳稳接住':'接住了',75+extra+min(g.chain-1,7)*20);
  change(g,'catch');
}
function fly(g,back){
  const s=g.shot,dt=min(g.age,s.travel);
  pointOf(s,dt,g.disc);
  if(g.age>=s.travel)(back?catchDisc:pass)(g);
}
export function moveReceiver(g,input,dt){
  const target=Number.isFinite(input.move)?clamp((input.move-g.x)*6.6,-5.24,5.24):clamp(input.axis||0,-1,1)*5.24;
  const a=min(1,dt*(abs(target)<.15?18:11));
  g.vx+=(target-g.vx)*a;
  g.x=clamp(g.x+g.vx*dt,-limits.lane,limits.lane);
}
export function aimThrow(g,input,dt){
  const steer=clamp(input.axis||0,-1,1);
  if(Number.isFinite(input.aim))setAim(g,input.aim);
  else setAim(g,g.aim+steer*dt*(input.fine?2.05:g.charge?4.65:6.35));
  if(g.charge){
    g.hold+=dt;
    const phase=(g.hold/(g.practice?1.62:1.28))%2;
    g.power=.08+.90*(phase<1?phase:2-phase);
  }
}
function step(g,input,dt){
  g.elapsed+=dt;g.age+=dt;
  if(!g.practice&&g.started)g.playTime=min(g.limit,g.playTime+dt);
  if(g.phase==='recover'||g.phase==='ready'||g.phase==='throw'||g.phase==='out'){
    const u=g.phase==='recover'?ease(g.age/.52):1;
    const x=mix(g.fromRunner??0,partnerAt(g,g.elapsed),u);
    g.runnerVel=(x-g.runner)/dt;g.runner=x;
    const distance=mix(g.fromDistance??g.dist,g.dist,u);
    g.runnerDepth=(distance-g.distance)/dt;g.distance=distance;
  }else g.runnerVel=g.runnerDepth=0;
  if(receiving(g)){
    moveReceiver(g,input,dt);
  }
  switch(g.phase){
    case 'recover':
      preview(g);
      if(g.age>=.52){g.runner=partnerAt(g,g.elapsed);g.distance=g.dist;change(g,'ready')}
      break;
    case 'ready':
      if(!g.practice&&g.playTime===g.limit){end(g);break}
      aimThrow(g,input,dt);
      break;
    case 'throw':
      if(g.age>=limits.toss){
        g.discAt='flight';pointOf(g.shot,0,g.disc);
        announce(g,'throw','出手');change(g,'out');
      }
      break;
    case 'out':fly(g,false);break;
    case 'turn':
      if(g.age>=.86){
        g.shot={back:true,dist:g.dist,start:g.runner-.29,target:g.receiveX,
          time:g.returnTime,travel:g.returnTime,arc:-g.sign*(.38+.06*g.difficulty),lift:2.35+.054*g.difficulty};
        pointOf(g.shot,0,g.disc);g.discAt='flight';change(g,'back');
        announce(g,'return','回传');
      }
      break;
    case 'back':fly(g,true);break;
    case 'catch':
      if(g.age>=.61)fresh(g);
      break;
    case 'miss':
      g.disc.z=g.lost.z+g.lostSpeed*(1-exp(-3.8*g.age))*2.05;
      g.disc.y=max(.049,g.lost.y-g.age*(g.lost.y*1.98+g.age*3));
      if(g.age>=.86)fresh(g);
      break;
  }
}
export function advance(g,input={},seconds=0){
  if(g.phase==='end')return;
  g.remainder+=clamp(seconds,0,.16);
  while(g.remainder>=limits.step-1e-10&&g.phase!=='end'){
    g.remainder-=limits.step;step(g,input,limits.step);
  }
}
