import {ease,positionBall,greenWindow} from './basket-moves.js';

// The same five spots drive running, the painted markers and the 3-D racks.
export const spotLabels=['左底角','左翼','弧顶','右翼','右底角'];
export const perSpot=3,balls=spotLabels.length*perSpot,ceiling=20;
export const goldBall=index=>index%perSpot===perSpot-1;
export const spotIndex=index=>Math.min(spotLabels.length-1,Math.floor(index/perSpot));
export const spotKey=court=>court==='gym'?'threeGym':'threeOutdoor';
export const spotTempo=index=>[.94,1.04,1.09,1.13,1.18][spotIndex(index)]*(goldBall(index)?1.14:1);
export const angleFor=spot=>(spot-2)*.705;
const radius=7.04;
export const position=(spot,hoopZ)=>{
  const yaw=angleFor(spot);
  return {x:Math.sin(yaw)*radius,z:Math.cos(yaw)*radius+hoopZ,yaw};
};
export function rackPosition(index,hoopZ){
  // Offset racks towards the sideline. With a low camera, a rack
  // directly behind the feet makes the shooter look stuck inside it.
  const j=spotIndex(index),a=angleFor(j),side=j<2?-1:1;
  const offset=side*(1.19+(index%perSpot-1)*.307);
  const sn=Math.sin(a),cs=Math.cos(a);
  return {x:(radius+1.19)*sn+offset*cs,y:1.006,z:hoopZ+(radius+1.19)*cs-offset*sn};
}
export function openContest(g,hoopZ){
  Object.assign(g.players[0],position(0,hoopZ),{beat:.48});
  positionBall(g.ball,g.players[0]);
  g.contest={index:0,completed:0,chain:0,best:0,values:[],spent:null,hoopZ};
  g.duration=60;
}
export function settleBasket(g,b){
  const c=g.contest;
  const value=b.made?(goldBall(c.index)?2:1):0;
  c.completed++;c.values.push(value);
  c.chain=value?c.chain+1:0;c.best=Math.max(c.best,c.chain);
  return value;
}

// The previous ball continues bouncing while the player changes spots.
// The next one travels in a short arc from the rack to the right hand.
export function rackFeed(g){
  const c=g.contest,b=g.ball;
  c.spent={x:b.x,y:b.y,z:b.z,age:0,vx:b.vx??.31,vy:b.vy??-5.9,vz:b.vz??.69,gold:goldBall(c.index)};
  const previous=spotIndex(c.index),next=spotIndex(++c.index);
  g.ball={mode:'rack',owner:0,t:0,wait:next===previous?0:1.33,
    prev:previous,next,...rackPosition(c.index,c.hoopZ)};
}
export function bounceSpent(c,dt){
  const s=c.spent;
  if(!s)return;
  s.age+=dt;
  if(s.age>=1.75){c.spent=null;return}
  s.vy-=9.81*dt;s.x+=s.vx*dt;s.z+=s.vz*dt;s.y+=s.vy*dt;
  if(s.y<.12){s.y=.12;s.vy=Math.abs(s.vy)*.51;s.vx*=.74;s.vz*=.74}
}
export function runToRack(g,p,dt){
  const b=g.ball,c=g.contest;
  b.t+=dt;
  const t=b.t-b.wait;
  if(t<0){
    const u=ease(b.t,0,b.wait);
    const dest=position(b.prev+u,c.hoopZ),oldX=p.x,oldZ=p.z;
    p.x=dest.x;p.z=dest.z;p.vx=(p.x-oldX)/dt;p.vz=(p.z-oldZ)/dt;
    p.speed=Math.hypot(p.vx,p.vz);
    const turn=ease(b.t,0,.19)*(1-ease(b.t,b.wait-.29,b.wait));
    p.yaw=dest.yaw-turn*Math.PI*.5;p.boost=p.speed>4;
    return false;
  }
  const end=position(b.next,c.hoopZ);
  Object.assign(p,end,{speed:0,vx:0,vz:0,boost:false,beat:.48});
  const start=rackPosition(c.index,c.hoopZ),u=Math.min(1,t/.31);
  positionBall(b,p);
  b.x=start.x+(b.x-start.x)*u;b.z=start.z+(b.z-start.z)*u;
  b.y=start.y+(b.y-start.y)*u+.28*Math.sin(u*Math.PI);
  if(u<1)return false;
  p.hasBall=true;
  return true;
}
export function recapContest(g){
  const c=g.contest,a=g.attempts;
  const hitGold=c.values.filter(v=>v===2).length;
  const left=a.filter(s=>s.grade==='early').length,late=a.filter(s=>s.grade==='late').length;
  const tip=c.completed<balls?'时间到了。等球入手后就能蓄力，不用等计分提示消失。':
    hitGold===5&&c.best===balls?'十五球全中。两侧底角和弧顶都守住了。':
    left>late?'出手偏早的球更多。等白线进入绿区再松开。':
    late>left?'出手偏晚。越往右投篮条走得越快，金球尤其要提早准备。':hitGold===5?'五颗金球全中。普通球的投篮条稍慢，保持节奏再试一次。':'每个点的第三球是金球。注意白线加速，进入绿区就松开。';
  return {hitGold,tip,left,late,streak:c.best,results:spotLabels.map((label,spot)=>{
    const start=spot*perSpot;
    const marks=Array.from({length:perSpot},(_,i)=>c.values[start+i]??null);
    return {label,marks,score:marks.reduce((sum,x)=>sum+(x||0),0)};
  })};
}
export const perfectCharge=(greenWindow.start+greenWindow.end)/2;
