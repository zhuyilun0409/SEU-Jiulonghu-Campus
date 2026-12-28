import {openContest,settleBasket,spotTempo,runToRack,bounceSpent,rackFeed,balls,spotLabels,spotIndex} from './three-point.js';
import {duration,dribbleMoves,dribbleChoice,moveName,layup,layupTravel,jumpHeight,
  releaseAt,pocket,positionBall,ease,timing,dunk,dunkTravel} from './basket-moves.js';
export {releaseTime} from './basket-moves.js';

const {abs,atan2,max,min,hypot}=Math;
export const basketTick=1/60;
export const basketDuration=90;
export const basketTarget=11;
// FIBA Official Basketball Rules 2024, Art. 2.5 and diagrams 2–4. Distances
// are in metres from the inside of the endline. Positive Z faces midcourt.
const width=15,depth=14,baseline=-depth/2,hoopZ=baseline+1.575;
const three=6.75,cornerX=width/2-.90;
export const basketCourt=Object.freeze({
  width,depth,baseline,midcourt:depth/2,line:.05,
  boardZ:baseline+1.20,boardWidth:1.80,boardBottom:2.90,boardHeight:1.05,boardDepth:.04,
  hoopZ,rimHeight:3.05,rimRadius:.225,ballRadius:.12,
  laneWidth:4.90,freeZ:baseline+5.80,freeWidth:3.60,circle:1.80,noCharge:1.30,
  three,cornerX,joinZ:hoopZ+Math.sqrt(three*three-cornerX*cornerX)
});
// The painted line belongs to the two-point area. Below the join the
// boundary is straight, including the part behind the basket.
export function basketPoints(x,z){
  const outside=z<=basketCourt.joinZ?abs(x)>cornerX+1e-9:hypot(x,z-hoopZ)>three+1e-9;
  return outside?3:2;
}
export const basketVenues=Object.freeze({
  outdoor:Object.freeze({id:'outdoor',label:'桃园球场',detail:'桃园场地 · 室外灯光',origin:[1200,.16,1200]}),
  // The indoor match is an instanced court. Keeping the art instance away
  // from the outdoor campus meshes prevents the main-world road, vegetation
  // and exterior building shells from bleeding into the interior camera.
  gym:Object.freeze({id:'gym',label:'体育馆主馆',detail:'九龙湖体育馆 · 室内木地板',origin:[1500,.16,1500]})
});
export const basketVenueIds=Object.freeze(Object.keys(basketVenues));
export const validBasketVenue=v=>typeof v==='string'&&basketVenueIds.includes(v);
export const normalizeBasketVenue=v=>validBasketVenue(v)?v:'outdoor';
export const freshBasketInput=()=>({x:0,y:0,yaw:0,act:0,fast:false,brake:false,aim:false});
const clamp=(v,a,b)=>max(a,min(b,v));
const random=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z);

const spots=[[-2.3,2.2],[1.55,.65]];
const {rimHeight,ballRadius,rimRadius}=basketCourt;
function held(p){
  const b={mode:'held',owner:p.index,t:0};
  positionBall(b,p);return b;
}
const gravity=9.81;
function player(p,index){
  const [x,z]=spots[index];
  return {index,name:p.name,id:p.id,bot:!!p.bot,female:!!p.female,outfit:p.outfit||'campus',
    x,z,yaw:index?atan2(x-spots[0][0],z-spots[0][1]):atan2(x,z-hoopZ),speed:0,
    points:0,shots:0,made:0,steals:0,blocks:0,rebounds:0,hasBall:index===0,
    vx:0,vz:0,energy:100,tired:false,boost:false,recover:0,beat:.43,
    motion:'',mt:0,side:1,hand:1,load:0,fromX:0,fromY:1,fromZ:0,travelX:0,travelZ:0,
    skill:0,cooldown:0,stun:0,queued:false,stride:0,caught:0,
    results:[],out:false};
}

export function createBasketMatch({players,practice=false,seed=Math.floor(Math.random()*65536),court='outdoor'}){
  if(!players||players.length<1||players.length>2||practice&&players.length!==1||!practice&&players.length!==2)
    throw Error('无效的篮球比赛设置');
  const seats=players.map(player);
  const g={mode:'basket',kind:'basket',court:normalizeBasketVenue(court),practice,target:practice?0:basketTarget,seed,random:random(seed),players:seats,
    inputs:players.map(freshBasketInput),phase:'ready',left:3,elapsed:0,duration:practice?60:basketDuration,
    ball:held(seats[0]),signal:'',signalAt:0,impact:'',impactAt:-1};
  return g;
}

export function basketSolo({type='practice',student,seed,court='outdoor',first=0}){
  if(type==='pair'){
    const players=[{...student,name:'1P',bot:false},{id:'local-2',name:'2P',female:!student.female,outfit:'team'}];
    const g=createBasketMatch({players,seed,court});
    g.localPair=true;g.charts=[[],[]];g.first=first===1?1:0;
    resetPositions(g,g.first);
    for(const p of g.players)p.cooldown=0;
    return g;
  }
  const bot={id:'cpu-basket',name:'场边同学',bot:true,female:false,outfit:'team'};
  const practice=type==='practice'||type==='three';
  const g=createBasketMatch({practice,seed,court,players:practice?[student]:[student,bot]});
  if(type==='three')openContest(g,hoopZ);
  g.botStyle=type;
  // Solo only. Keep the shot chart out of both the save and live room packets.
  g.attempts=[];
  return g;
}

function signal(g,text){g.signal=text;g.signalAt=g.elapsed}
function impact(g,kind){g.impact=kind;g.impactAt=g.elapsed}
const rival=(g,p)=>g.players[1-p.index]?.out?null:g.players[1-p.index];
const range=p=>hypot(p.x,p.z-hoopZ);
const faceHoop=p=>atan2(p.x,p.z-hoopZ);
const towards=(p,x,z)=>atan2(p.x-x,p.z-z);
const turn=(yaw,angle,weight)=>yaw+atan2(Math.sin(angle-yaw),Math.cos(angle-yaw))*weight;
const cost={cross:13,spin:19,back:14,fake:0,slide:13,block:16,board:8,dunk:dunk.cost};
export function canDunk(p){
  return p.hasBall&&!p.motion&&!p.cooldown&&p.boost&&p.energy>=dunk.cost&&p.speed>=4.18&&
    p.z>hoopZ+.53&&range(p)<=3.95&&basketShot(p)==='layup';
}
export function basketShot(p){
  const d=range(p),inward=-(p.x*p.vx+(p.z-hoopZ)*p.vz)/max(.01,d);
  if(d>1.12&&p.z>=hoopZ+.28&&inward>1.15&&inward>p.speed*.34){
    if(d<=4.52)return 'layup';
    if(d<=5.62&&inward>3.3)return 'float';
  }
  return 'jump';
}
export function basketMove(p,input){
  const key=p.hasBall?dribbleChoice(input):'slide';
  return {key,cost:cost[key]};
}
function resetMotion(p){
  p.motion='';p.mt=0;p.queued=false;
}
function resetPositions(g,owner){
  for(const p of g.players){
    const [x,z]=spots[p.index===owner?0:1];p.x=owner?-x:x;p.z=z;
    p.yaw=p.index===owner?faceHoop(p):atan2(p.x-(owner?-1:1)*spots[0][0],z-spots[0][1]);
    p.speed=p.vx=p.vz=p.stun=p.skill=0;p.cooldown=.32;p.hasBall=p.index===owner;
    p.energy=min(100,p.energy+22);p.boost=p.tired=false;p.recover=0;p.recoverGuard=0;resetMotion(p);
  }
  g.ball=held(g.players[owner]);
}
function spend(p,n){
  p.energy=max(0,p.energy-n);p.recover=.5;
  if(p.energy===0)p.tired=true;
}
function begin(p,m,side=p.hand){
  const start=pocket(p);
  p.load=p.motion==='set'&&m==='jump'?ease(p.mt,0,.22):0;
  p.fromX=start.x;p.fromY=start.y;p.fromZ=start.z;
  p.motion=m;p.mt=0;p.side=side;p.queued=false;p.boost=false;
  if(cost[m])spend(p,cost[m]);
}
// Reject only the component that would penetrate a defender. Tangential
// movement still works when a drive or a crossover meets a body in the lane.
function displace(g,p,dx,dz,dt){
  const other=rival(g,p),gap=.89;
  if(other){
    const rx=p.x-other.x,rz=p.z-other.z,d=hypot(rx,rz);
    if(d>0&&hypot(rx+dx,rz+dz)<gap){
      const push=min(0,(dx*rx+dz*rz)/d+max(0,d-gap));
      dx-=push*rx/d;dz-=push*rz/d;
    }
  }
  let x=clamp(p.x+dx,-width/2+.34,width/2-.34);
  let z=clamp(p.z+dz,baseline+.34,basketCourt.midcourt-.34);
  // A sideline can remove part of a tangential slide. Stop at the first
  // contact on the remaining segment instead of pushing through a corner.
  if(other&&hypot(x-other.x,z-other.z)<gap-1e-9){
    const rx=p.x-other.x,rz=p.z-other.z;
    const sx=x-p.x,sz=z-p.z,a=sx*sx+sz*sz,dot=rx*sx+rz*sz;
    const separation=max(0,rx*rx+rz*rz-gap*gap);
    if(a>0&&dot<0){
      const t=clamp((-dot-Math.sqrt(max(0,dot*dot-a*separation)))/a,0,1);
      x=p.x+sx*t;z=p.z+sz*t;
    }
  }
  p.vx=(x-p.x)/dt;p.vz=(z-p.z)/dt;p.speed=hypot(p.vx,p.vz);
  p.x=x;p.z=z;
}
function run(g,p,input,dt){
  const len=hypot(input.x,input.y),other=rival(g,p);
  const moving=len>.07&&!input.brake&&!p.stun;
  const guard=!p.hasBall&&g.ball.mode==='held'&&other;
  const sprint=moving&&input.fast&&!p.tired;
  const top=(sprint?(p.hasBall?5.96:6.25):(guard?3.61:3.44))*min(1,len);
  const vx=moving?input.x*top/len:0,vz=moving?-input.y*top/len:0;
  // A sprinter needs a few strides before top speed, but can still plant
  // quickly. Normalise acceleration so diagonal input has no speed advantage.
  const accel=input.brake?48:!moving?30:sprint?18.4:22;
  const mix=min(1,accel*dt/max(.001,hypot(vx-p.vx,vz-p.vz)));
  displace(g,p,(p.vx+(vx-p.vx)*mix)*dt,(p.vz+(vz-p.vz)*mix)*dt,dt);
  p.boost=!!sprint&&p.speed>3.5;
  if(sprint&&p.speed>.25)spend(p,dt*(p.boost?19.5:10.5));
  let face=faceHoop(p);
  if(guard&&distance(p,guard)<3.75&&!p.boost)face=towards(p,guard.x,guard.z);
  else if(p.speed>.4)face=atan2(-p.vx,-p.vz);
  else if(!p.hasBall)face=towards(p,g.ball.x,g.ball.z);
  p.yaw=turn(p.yaw,face,1-Math.exp(-dt*16));
  if(p.hasBall)p.beat+=dt*(1.67+.117*p.speed);
}
function handle(g,p,input,forceFake=false){
  const other=rival(g,p);
  if(p.skill>0||p.stun||p.motion||!p.hasBall&&(!other||!other.hasBall))return;
  const m=forceFake?'fake':basketMove(p,input).key;
  if(p.energy<cost[m])return;
  const side=abs(input.x)>.3?Math.sign(input.x):m==='slide'?(other.x>p.x?1:-1):-p.hand;
  begin(p,m,side);
  p.skill=duration[m]+(m==='fake'?.121:m==='slide'?.52:.31);
  const dir=faceHoop(p);
  // A retreat follows the line to the basket even in a corner.
  if(m==='back'){
    p.travelX=1.56*Math.sin(dir);p.travelZ=1.56*Math.cos(dir);
  }else if(m==='spin'){
    p.travelX=-1.72*Math.sin(dir)+side*.66*Math.cos(dir);
    p.travelZ=-1.72*Math.cos(dir)-side*.66*Math.sin(dir);
    p.spinYaw=p.yaw;
  }else if(m==='slide'||m==='cross'){
    p.travelX=(m==='cross'?1.58:1.41)*side;
    p.travelZ=m==='cross'?-.36-.43*max(0,input.y):-.62*input.y;
  }else p.travelX=p.travelZ=0;
}
function progress(g,p,input,dt){
  const m=p.motion,prev=p.mt,t=p.mt=min(duration[m],prev+dt);
  const u=t/duration[m],before=prev/duration[m];
  if(m==='layup'||m==='float'||m==='dunk'){
    const step=m==='layup'?layupTravel:m==='dunk'?dunkTravel:t=>ease(t,0,.69);
    const fraction=step(t)-step(prev);
    displace(g,p,p.travelX*fraction,p.travelZ*fraction,dt);
  }else if(m==='slide'||dribbleMoves.includes(m)){
    const travel=v=>m==='cross'?1.09*ease(v,.14,1)-.09*ease(v,0,.195):ease(v,.02,.976);
    const fraction=travel(u)-travel(before);
    displace(g,p,p.travelX*fraction,p.travelZ*fraction,dt);
    if(m==='spin')p.yaw=p.spinYaw-2*Math.PI*p.side*ease(u,.055,.962);
    if(p.hasBall&&input.act===1&&duration[m]-t<=.23)p.queued=true;
  }else if(m==='board'||m==='block'){
    displace(g,p,p.vx*dt*.909,p.vz*dt*.909,dt);
  }else p.speed=p.vx=p.vz=0;
  if(m!=='spin'&&!(m==='layup'&&t>layup.lift&&t<layup.land)){
    const foe=rival(g,p);
    const face=(m==='reach'||m==='slide'||m==='block')&&foe?towards(p,foe.x,foe.z):faceHoop(p);
    p.yaw=turn(p.yaw,face,1-Math.exp(-dt*24));
  }
  if(t<duration[m]-1e-8)return;
  if(m==='cross'||m==='spin'||m==='layup'||m==='float')p.hand=p.side;
  if(dribbleMoves.includes(m)||m==='board'&&p.hasBall)p.beat=Math.floor(p.beat)+.49;
  const queue=p.queued;
  resetMotion(p);
  if(queue&&g.left>0)shoot(g,p,input.aim);
}
export const coverLabels=['空位','轻微干扰','贴身干扰','封盖干扰'];
export const timingLabels={green:'时机完美',early:'出手偏早',late:'出手偏晚'};
// Re-evaluate pressure at release, after the defender has had time to react.
// No client is told the random roll or the prospective landing point.
function aim(g,b,p){
  const d=range(p),defender=rival(g,p);
  let pressure=0;
  if(defender){
    const gap=distance(p,defender);
    const front=((p.x-defender.x)*p.x+(p.z-defender.z)*(p.z-hoopZ))/max(d*gap,.01);
    const contest=defender.stun||defender.motion==='reach'?.23:
      defender.motion==='block'&&jumpHeight('block',defender.mt)>.15?1.68:1;
    pressure=clamp((2.24-gap)/1.37,0,1)*clamp(.6+front*.57,.14,1)*contest;
  }
  const base=b.kind==='dunk'?1:b.kind==='layup'?.965:b.kind==='float'?.78:clamp(1.015-d*.068,.23,.93);
  const boost=b.grade==='green'?.42:b.grade?-.175:0;
  const accuracy=clamp((base+boost)*(1-.365*pressure)-(p.tired?.07:0),.12,1);
  b.cover=pressure<.08?0:pressure<.62?1:pressure>1?3:2;
  b.made=g.contest?b.grade==='green':b.kind==='dunk'?d<.64:b.roll<accuracy;
  const side=b.side;
  b.targetX=b.made?0:rimRadius*Math.sin(side);
  b.targetZ=b.made?hoopZ:hoopZ+rimRadius*Math.cos(side);
  b.targetY=rimHeight+(b.made?0:ballRadius);
}
function shoot(g,p,aiming,slam=false){
  const set=p.motion==='set';
  if(!p.hasBall||p.cooldown>0||p.stun>0||p.motion&&!set||g.ball.mode!=='held')return;
  const kind=slam?'dunk':set?'jump':basketShot(p),d=range(p),side=abs(p.x)>.24?Math.sign(p.x):p.hand;
  if(!set&&aiming&&kind==='jump'){
    begin(p,'set');p.vx=p.vz=p.speed=0;return;
  }
  const grade=(set?timing(p.mt):'')||(g.contest?'early':'');
  begin(p,kind,side);
  const driven=kind==='layup';
  if(slam){
    p.travelX=-(d-dunk.reach)*p.x/d;p.travelZ=-(d-dunk.reach)*(p.z-hoopZ)/d;
    p.recover=duration.dunk;
  }else if(driven){
    // Leave room for the outstretched hand and carry momentum past release.
    const travel=p.stride=clamp(d-1.23,.18,3.19),angle=faceHoop(p);
    const bias=side*.35*clamp((d-1.3)/1.2,0,1);
    p.travelX=-travel*Math.sin(angle)+bias*Math.cos(angle);
    p.travelZ=-travel*Math.cos(angle)-bias*Math.sin(angle);
  }else if(kind==='float'){
    p.travelX=-.915*p.x/d;p.travelZ=-.915*(p.z-hoopZ)/d;
  }else p.vx=p.vz=p.speed=0;
  p.hasBall=false;p.shots++;p.cooldown=duration[kind]+.048;
  const b=g.ball={mode:'shot',kind,grade,owner:p.index,x:g.ball.x,y:g.ball.y,z:g.ball.z,t:0,
    release:releaseAt[kind],flight:slam?.098:driven?.657:kind==='float'?.903:.72+.055*min(d,12),
    points:kind==='jump'?basketPoints(p.x,p.z):2,roll:g.random(),side:(g.random()-.5)*2.48,bank:0};
  aim(g,b,p);
  const chart=g.localPair?g.charts[p.index]:p.index===0?g.attempts:null;
  if(chart){
    b.attempt={x:p.x,z:p.z,kind,grade,cover:b.cover,points:b.points,made:false};
    chart.push(b.attempt);
  }
  signal(g,timingLabels[grade]||(slam?'双手扣篮':driven?(side<0?'左手':'右手')+'三步上篮':kind==='float'?'跑动抛投':b.points===3?'三分出手':'跳投出手'));
}
function launch(g,b,p){
  positionBall(b,p);
  b.startX=b.x;b.startY=b.y;b.startZ=b.z;
  // On either side of the rim the layup hits the glass before dropping in.
  // A drive down the middle goes straight in off the fingers.
  if(b.kind==='layup'&&abs(b.startX)>.52&&b.startZ>hoopZ+.12){
    b.bank=.39;b.glassX=p.side*.336;
  }
  aim(g,b,p);
  if(b.attempt)b.attempt.cover=b.cover;
  if(b.kind==='jump'){
    const label=timingLabels[b.grade]||(b.points===3?'三分出手':'跳投出手');
    signal(g,label+' · '+coverLabels[b.cover]+(p.tired?' · 体力低':''));
  }
}
function steal(g,p){
  if(p.cooldown>0||p.stun>0||p.motion||g.players.length<2||g.ball.mode!=='held'||p.hasBall)return;
  const other=rival(g,p);
  p.cooldown=1.04;begin(p,'reach');
  if(!other||!other.hasBall||distance(p,other)>1.72)return;
  const protectedBall=other.motion==='spin'||other.motion==='cross';
  const closing=((p.x-other.x)*other.vx+(p.z-other.z)*other.vz)/max(distance(p,other),.01);
  const chance=(protectedBall?.13:distance(p,g.ball)<1.41?.72:.43)*(closing<-1.28?.55:1);
  if(g.random()<chance){
    other.hasBall=false;other.stun=.31;resetMotion(other);
    resetMotion(p);p.hasBall=true;p.steals++;p.cooldown=.23;
    g.ball=held(p);signal(g,p.name+' 完成抢断');impact(g,'steal');
  }else{p.stun=.41;signal(g,'抢断失位')}
}
function contest(g,p){
  const b=g.ball;
  if(p.cooldown||p.stun||p.motion||p.hasBall||b.scored||b.owner===p.index)return;
  const m=b.mode==='loose'?'board':'block';
  if(p.energy<cost[m])return;
  begin(p,m);p.cooldown=duration[m]+(m==='block'?.43:.17);
}
function tryBlock(g,b){
  const p=g.players[1-b.owner];
  if(!p||p.motion!=='block'||p.mt<.13||p.mt>.482||b.t>b.release+.118)return false;
  const reach=jumpHeight('block',p.mt)+2.19;
  if(b.y>reach+ballRadius||distance(b,p)>.984)return false;
  const dx=b.x-p.x,dz=b.z-p.z;
  const forward=-dx*Math.sin(p.yaw)-dz*Math.cos(p.yaw);
  if(forward<-.18)return false;
  p.blocks++;
  if(b.attempt)b.attempt.cover=3;
  g.ball={mode:'loose',owner:-1,x:b.x,y:b.y,z:b.z,t:0,vx:dx*3.34,vy:.77,vz:dz*3.34};
  signal(g,p.name+' 封盖！');impact(g,'block');
  return true;
}
function pickup(g,p){
  const b=g.ball;
  if(b.mode!=='loose'||p.stun||p.motion&&p.motion!=='board')return;
  const leap=p.motion==='board'?jumpHeight('board',p.mt):0;
  if(b.y>(leap>.071?2.165+leap:1.71)||distance(p,b)>1.06+leap*.41)return;
  if(p.motion==='board'){
    const dx=b.x-p.x,dz=b.z-p.z;
    p.caught=p.mt;
    p.fromX=dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw);
    p.fromZ=dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw);
    p.fromY=b.y;
  }
  p.hasBall=true;p.rebounds++;
  g.ball=held(p);signal(g,p.name+' 抢到篮板');
}
function resolveShot(g,b){
  const shooter=g.players[b.owner];
  const award=g.contest?settleBasket(g,b):b.points;
  if(b.made){
    if(b.attempt)b.attempt.made=true;
    b.scored=true;shooter.made++;shooter.points+=award;
    signal(g,g.contest?(award===2?'金球  +2':'命中  +1')+(g.contest.chain>1?'  ·  '+g.contest.chain+' 连中':''):b.points===3?'三分命中！':b.bank?'擦板命中！  +2':moveName[b.kind]+'命中！  +2');
    impact(g,b.kind==='dunk'?'slam':'net');return;
  }
  signal(g,g.contest?timingLabels[b.grade]+' · 未中':'弹框 · 抢篮板');impact(g,'rim');
  g.ball={mode:'loose',owner:-1,x:b.targetX,y:b.targetY,z:b.targetZ,t:0,
    vx:b.targetX*7,vy:1.35,vz:1.2+(b.targetZ-hoopZ)*4};
}
function hitsBoard(b){
  const {boardZ,boardWidth,boardDepth,boardBottom,boardHeight}=basketCourt;
  return hypot(max(0,abs(b.x)-boardWidth/2),
    b.y-clamp(b.y,boardBottom,boardBottom+boardHeight),
    b.z-clamp(b.z,boardZ-boardDepth,boardZ))<=ballRadius;
}
function updateBall(g,dt){
  const b=g.ball;
  b.t+=dt;
  if(b.mode==='held'){
    positionBall(b,g.players[b.owner]);return;
  }
  if(b.mode==='loose'){
    b.x+=b.vx*dt;b.z+=b.vz*dt;b.vy-=gravity*dt;b.y+=b.vy*dt;
    if(b.y<=ballRadius){
      b.y=ballRadius;b.vy=b.vy<-.7?-b.vy*.53:0;
      b.vx*=.69;b.vz*=.69;
    }
    b.x=clamp(b.x,-width/2+.2,width/2-.2);
    b.z=clamp(b.z,baseline+.2,basketCourt.midcourt-.2);
    return;
  }
  const p=g.players[b.owner],t=b.t-b.release;
  if(t<-1e-8){
    positionBall(b,p);
    if(b.kind==='dunk'&&b.t>dunk.lift)tryBlock(g,b);
    return;
  }
  if(b.startY===undefined)launch(g,b,p);
  if(b.kind==='dunk'&&!b.made){
    // A defender who boxes out the gather can keep the attacker away from
    // the ring. Drop a live ball there instead of pulling it through a body.
    g.ball={mode:'loose',owner:-1,x:b.x,y:b.y,z:b.z,t:0,vx:p.side*.91,vy:-1.44,vz:1.32};
    signal(g,'扣篮受阻 · 抢篮板');return;
  }
  const u=clamp(t/b.flight,0,1);
  if(b.bank){
    const w=clamp(t/b.bank,0,1),v=clamp((t-b.bank)/(b.flight-b.bank),0,1);
    const plate=basketCourt.boardZ+ballRadius;
    b.x=b.startX+(b.glassX-b.startX)*w+(b.targetX-b.glassX)*v;
    b.z=b.startZ+(plate-b.startZ)*w+(b.targetZ-plate)*v;
    if(t>=b.bank&&t-dt<b.bank)impact(g,'glass');
  }else{
    b.x=b.startX+(b.targetX-b.startX)*u;
    b.z=b.startZ+(b.targetZ-b.startZ)*u;
  }
  b.y=b.startY+(b.targetY-b.startY)*(t/b.flight)+gravity*.5*t*(b.flight-t);
  if(tryBlock(g,b))return;
  if(!b.scored&&!b.bank&&hitsBoard(b)){
    const back=b.z<basketCourt.boardZ;
    g.ball={mode:'loose',owner:-1,x:b.x,y:b.y,z:b.z,t:0,
      vx:Math.sign(b.x)*1.6,vy:-1.7,vz:back?-.92:1.8};
    signal(g,'碰板弹出 · 抢篮板');impact(g,'glass');return;
  }
  if(t>=b.flight&&!b.scored)resolveShot(g,b);
  if(b.scored&&t>=b.flight+(b.kind==='dunk'?.55:.34)){
    if(g.target&&p.points>=g.target){signal(g,p.name+' 赢下街篮');result(g);return}
    if(g.contest)return;
    if(g.practice){p.hasBall=true;g.ball=held(p)}
    else resetPositions(g,1-b.owner);
  }
}
// Delayed reads keep the CPU beatable. It responds to a visible gather or
// pump fake, never to the planned result or the human player's input.
function botInput(g,p){
  const b=g.ball,other=g.players[0],gap=distance(p,other),d=range(p);
  const plan=(g.seed+p.shots*7+other.shots*11+p.steals*3)%5;
  const drive=g.botStyle==='drive',shooter=g.botStyle==='shooter';
  const go=(dx,dz,act=0,fast=false)=>{
    const l=max(1,hypot(dx,dz));return {x:dx/l,y:-dz/l,act,fast};
  };
  if(p.hasBall){
    const direction=p.x>=other.x?1:-1;
    // Both profiles use ordinary movement, stamina and release timing. A
    // shooter takes room behind the arc, but will finish an open rebound.
    if(shooter&&p.motion==='set'){
      const hold=[.49,.62,.69,.81,.66][plan];
      return {...go(0,0),aim:p.mt<hold};
    }
    if(shooter&&d>4.75&&b.t<3.35){
      if(d>=6.88&&(gap>1.94||b.t>2.42)&&b.t>.42)
        return {...go(0,0,1),aim:true};
      if(!p.motion&&p.skill<=0&&p.energy>=14&&b.t>.48&&gap<1.72)
        return go(direction,1.5,3);
      const wing=(p.x>=0?1:-1)*(plan%2===0?4.78:3.6);
      return go(wing-p.x,hoopZ+Math.sqrt(7.14**2-wing**2)-p.z,0,gap<2.1);
    }
    if(drive){
      if(canDunk(p)&&d<3.48&&plan!==1)return go(0,-1,2);
      if(d<3.06||b.t>3.96)return go(0,-1,b.t>.29?1:0);
      if(gap<2.28&&b.t>.29&&!p.motion&&!p.skill&&p.energy>20)
        return plan%2?go(0,-1,3):go(direction,-.24,3);
      return go(-p.x+(gap<2.44?direction*3.45:0),hoopZ-p.z,0,p.energy>14);
    }
    if(!p.motion&&p.skill<=0&&b.t>.38&&b.t<1.45&&gap<2.05&&p.energy>=19){
      if(plan===1&&b.t<.87)return go(0,0,2);
      if(plan===2)return go(0,-1,3);
      if(plan===3)return go(0,1,3);
      return go(direction,-.34,3);
    }
    if(plan>=3&&canDunk(p))return go(0,-1,2);
    const stop=d<3.86||d<5.46&&gap>2.65&&plan===4||b.t>3.6;
    const offset=gap<1.99&&d>4.3?direction*3.3:0;
    return go(-p.x+offset,hoopZ-p.z,stop&&b.t>.34?1:0,d>3.1&&p.energy>16);
  }
  if(b.mode==='held'){
    const dist=max(1,range(other));
    const bait=other.motion==='fake'&&other.mt>.135&&plan!==2&&gap<2.38&&!p.motion&&!p.cooldown&&!p.stun;
    // Once a fake draws a jump, the defender must land and turn before
    // closing again. A ball handler can use that time to step out or drive.
    if(bait)p.recoverGuard=g.elapsed+1.55;
    const recovering=g.elapsed<(p.recoverGuard||0);
    const reach=b.t>(drive?1.64:2.85)||gap<1.2&&b.t>1.31;
    const space=recovering?2.36:reach?.76:drive?1.09:1.56;
    return go(other.x*(1-space/dist)-p.x,other.z-p.z-(other.z-hoopZ)*space/dist,
      bait?1:!recovering&&reach&&gap<1.46&&!other.motion?2:0,!recovering&&gap>3.65);
  }
  if(b.mode==='loose')return go(b.x-p.x,b.z-p.z,b.y<3.22&&b.vy<0&&distance(p,b)<1.58?1:0,true);
  if(b.owner!==p.index&&b.t<b.release+.04){
    if(b.kind==='jump'){
      // Decide from the visible gather and the defender's position. Never
      // consult the roll, release grade, shot destination or future score.
      const read=(g.seed*13+p.shots*29+other.shots*31+p.steals*7)%100;
      const reacting=b.t>=.102+(read%9)*.012;
      const chase=reacting&&g.elapsed>=(p.recoverGuard||0)&&!p.tired&&
        read<(drive?33:shooter?15:21)&&gap<1.9;
      const space=chase?0:g.elapsed<(p.recoverGuard||0)?2.36:drive?1.18:1.45+.085*(read%5);
      const dist=max(1,range(other));
      return go(other.x*(1-space/dist)-p.x,other.z-p.z-(other.z-hoopZ)*space/dist,
        chase&&gap<1.66?1:0,chase);
    }
    const close=b.t>(b.kind==='dunk'?.294:max(.115,b.release-.255))&&gap<1.68&&plan!==3;
    return go(other.x-p.x,other.z-p.z,close?1:0,true);
  }
  return go(.56-p.x,hoopZ+1.08-p.z);
}
function result(g){
  if(g.phase==='end')return;
  for(const p of g.players){
    const summary=g.contest?'命中 '+p.made+' / '+p.shots+' 球 · 最长 '+g.contest.best+' 连中':g.practice?'投中 '+p.made+' / '+p.shots+' 球':
      p.made+' / '+p.shots+' 命中 · '+p.rebounds+' 篮板 · '+p.steals+' 抢断 · '+p.blocks+' 盖帽';
    p.results.push({summary,pts:p.points});
  }
  g.phase='end';g.left=0;
}

// This is a solo timing challenge. Reuse the ordinary jump pose, release,
// ball flight and rim. No hidden probability, defenders or loose-ball race.
function stepContest(g,dt){
  const p=g.players[0],input=g.inputs[0],c=g.contest;
  const fire=input.act===1;
  input.act=0;
  bounceSpent(c,dt);
  p.cooldown=max(0,p.cooldown-dt);
  if(g.ball.mode==='rack'){
    const b=g.ball;
    if(fire&&b.t>b.wait+.07)b.queued=true;
    if(runToRack(g,p,dt)){
      g.ball=held(p);signal(g,spotLabels[spotIndex(c.index)]);
      if(b.queued&&input.aim&&g.left>0)shoot(g,p,true);
    }
    if(!g.left)result(g);
    return;
  }
  const speed=spotTempo(c.index);
  if(p.motion==='set'&&g.left>0&&(!input.aim||p.mt+dt*speed>=duration.set))shoot(g,p,false);
  else if(!p.motion&&g.left>0&&fire&&p.hasBall)shoot(g,p,input.aim);
  if(p.motion)progress(g,p,input,p.motion==='set'?dt*speed:dt);
  else if(p.hasBall)p.beat+=dt*1.69;
  updateBall(g,dt);
  const b=g.ball;
  const settled=b.mode==='loose'?b.t>=.34:b.scored&&b.t>=b.release+b.flight+.34;
  if(settled){
    if(!g.left||c.completed>=balls){result(g);return}
    rackFeed(g);
  }else if(!g.left&&b.mode==='held')result(g);
}
export function stepBasket(g,dt=basketTick){
  if(g.phase==='end')return;
  g.left=max(0,g.left-dt);
  if(g.phase==='ready'){
    if(g.left<=0){g.phase='live';g.left=g.duration;g.elapsed=0;signal(g,'开始！')}
    return;
  }
  g.elapsed+=dt;
  if(g.contest){stepContest(g,dt);return}
  const commands=g.players.map(p=>p.bot?botInput(g,p):g.inputs[p.index]);
  for(const p of g.players){
    p.cooldown=max(0,p.cooldown-dt);p.skill=max(0,p.skill-dt);p.stun=max(0,p.stun-dt);
    p.recover=max(0,p.recover-dt);
    if(!p.recover)p.energy=min(100,p.energy+dt*(p.speed<.7?29:19));
    if(p.tired&&p.energy>=24)p.tired=false;
    const input=commands[p.index];
    if(p.motion==='set'&&g.left>0&&(!input.aim||p.mt+dt>=duration.set)){
      shoot(g,p,false);
    }else if(!p.motion&&!p.stun){
      if(g.left>0&&input.act===1&&p.hasBall)shoot(g,p,input.aim);
      else if(g.left>0&&input.act===2&&canDunk(p))shoot(g,p,false,true);
      else if(input.act===1&&!p.hasBall)contest(g,p);
      else if(input.act===2&&!p.hasBall)steal(g,p);
      else if(input.act===3||input.act===2&&p.hasBall)handle(g,p,input,input.act===2);
    }
    if(p.motion)progress(g,p,input,dt);
    else run(g,p,input,dt);
    pickup(g,p);
  }
  updateBall(g,dt);
  for(const input of g.inputs)input.act=0;
  if(g.left<=0&&g.ball.mode!=='shot')result(g);
}
export function validBasketInput(v){
  return v&&[v.x,v.y,v.yaw].every(Number.isFinite)&&abs(v.x)<=1&&abs(v.y)<=1&&abs(v.yaw)<=3.142&&
    typeof v.fast==='boolean'&&typeof v.brake==='boolean'&&(v.aim===undefined||typeof v.aim==='boolean')&&
    Number.isInteger(v.act)&&v.act>=0&&v.act<=3;
}
export function setBasketInput(g,i,input){
  if(!g.players[i]||g.players[i].out||!validBasketInput(input))return false;
  const act=g.phase==='live'?(input.act||g.inputs[i].act):0;
  const dir=act===3&&!input.act?g.inputs[i]:input;
  g.inputs[i]={x:dir.x,y:dir.y,yaw:input.yaw,fast:input.fast,brake:input.brake,aim:!!input.aim,act};return true;
}
const round=n=>Math.round(n*1000)/1000;
// Publish the visible motion and ball, keeping skill paths, shot plans,
// collision decisions and queue state on the host.
export function snapshotBasket(g){
  const b=g.ball;
  return {kind:'basket',mode:'basket',court:normalizeBasketVenue(g.court),practice:g.practice,target:g.target,phase:g.phase,seed:g.seed,elapsed:round(g.elapsed),
    duration:g.duration,left:round(g.left),signal:g.signal,signalAt:round(g.signalAt),impact:g.impact,impactAt:round(g.impactAt),
    ball:{mode:b.mode,owner:b.owner,x:round(b.x),y:round(b.y),z:round(b.z),t:round(b.t),
      kind:b.kind||'',grade:b.grade||'',release:round(b.release||0),flight:round(b.flight||0),scored:!!b.scored},
    players:g.players.map(p=>({index:p.index,name:p.name,id:p.id,bot:p.bot,female:p.female,outfit:p.outfit,x:round(p.x),z:round(p.z),
      yaw:round(p.yaw),speed:round(p.speed),points:p.points,shots:p.shots,made:p.made,steals:p.steals,hasBall:p.hasBall,
      blocks:p.blocks,rebounds:p.rebounds,energy:round(p.energy),boost:p.boost,tired:p.tired,vx:round(p.vx),vz:round(p.vz),
      motion:p.motion,mt:round(p.mt),load:round(p.load),stride:round(p.stride),hand:p.hand,side:p.side,beat:round(p.beat),skill:round(p.skill),
      cooldown:round(p.cooldown),stun:round(p.stun),out:p.out,results:p.results}))};
}
