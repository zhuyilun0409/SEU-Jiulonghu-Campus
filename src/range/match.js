// The arcade simulation only knows the paper target plane. It has no campus
// raycaster, world objects, character IDs, or networking dependencies.
export const radius=1,roundSize=10;
export const distances=[10,18,25];
export const equipment={bow:'反曲弓',pistol:'运动手枪'};
export const events={
  fixed:{name:'定点靶',hint:'对准中央圆靶，越靠近靶心，得分越高。'},
  track:{name:'移动靶',hint:'跟随左右移动的圆靶，弓箭飞到时才结算。'},
  signal:{name:'亮靶速射',hint:'只打亮起的金标靶。第一发开始计时，限时 30 秒。'}
};
// Open in the centre, then show each lane once in every three-shot group.
// Do not repeat the previous lane at a group boundary.
function signals(){
  const order=[0];
  while(order.length<roundSize){
    const last=order.at(-1),pair=[-4,0,4].filter(x=>x!==last);
    if(Math.random()<.5)pair.reverse();
    order.push(pair[0],...(Math.random()<.5?[last,pair[1]]:[pair[1],last]));
  }
  return order;
}
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const markKey=({tool,mode,distance})=>tool+'-'+mode+'-'+distance;
export function restoreBests(raw){
  const data={};
  for(const tool in equipment)for(const mode in events)for(const distance of distances){
    const key=markKey({tool,mode,distance}),n=raw?.[key];
    if(Number.isInteger(n)&&n>=0&&n<=100)data[key]=n;
  }
  return data;
}
export function rings(x,y){
  const r=Math.hypot(x,y)/radius;
  return r>1?0:Math.min(10,11-Math.ceil(r*10-1e-8));
}
export function trial({tool='bow',mode='fixed',distance=18}={}){
  return {tool,mode,distance,elapsed:0,left:mode==='signal'?30:null,order:mode==='signal'?signals():null,
    x:-.82,y:.36,side:0,back:0,draw:0,held:false,flight:null,ready:0,shots:[],
    score:0,done:false,last:null,kick:0,flash:0,feedback:0,streak:0,bestStreak:0};
}
export function faceAt(game,t=game.elapsed){
  if(game.mode==='track')return 3.8*Math.sin(.95*t);
  if(game.mode==='signal')return game.order[Math.min(game.shots.length,roundSize-1)];
  return 0;
}
export function aim(game,x,y){
  game.x=clamp(x,-8.42,8.42);
  game.y=clamp(y,-1.45,2.57);
}
// Keep the direction of view when stepping, rather than auto-aiming at the
// old point on the paper. The whole shooting box is behind the front rail.
export function walk(g,right,forward){
  if(g.done||!(right||forward))return 0;
  const depth=g.distance+g.back,dx=g.x-g.side,r=Math.hypot(depth,dx);
  const side=clamp(g.side+(right*depth+forward*dx)/r,-3.24,3.24);
  const back=clamp(g.back+(right*dx-forward*depth)/r,0,2.48);
  const moved=Math.hypot(side-g.side,back-g.back);
  const factor=(g.distance+back)/depth;
  aim(g,side+dx*factor,g.y*factor);
  g.side=side;g.back=back;
  return moved;
}
export function begin(game){
  if(game.done||game.held||game.flight||game.ready>0)return false;
  game.draw=0;
  game.held=true;
  return true;
}
export function cancel(game){game.draw=0;game.held=false}
export function release(game){
  if(!game.held||game.done)return false;
  const {tool,x,y,side,back,draw}=game,distance=game.distance+back;
  // A full draw zeroes the reticle for the chosen game distance. A shorter
  // draw produces a visibly lower arc. Evaluate the target at impact time.
  const bow=tool==='bow',weak=bow?1-draw:0;
  const duration=bow?(.13+.009*distance)*(1+weak*.86):0;
  game.flight={x,y:y-weak*(1.18+.052*distance),side,back,draw,age:0,duration,
    arc:bow?(.12+.013*distance)*(1+weak):0};
  game.kick=1;
  game.ready=bow?duration+.22:.225;
  cancel(game);
  return true;
}
export function trajectory(shot){
  const t=shot.duration?clamp(shot.age/shot.duration,0,1):1;
  return {t,x:t*shot.x+(shot.side-.084)*(1-t),y:t*shot.y+4*t*(1-t)*shot.arc-.1*(1-t)};
}
function impact(g){
  const f=g.flight,face=faceAt(g),x=f.x-face,y=f.y,points=rings(x,y);
  const wrong=g.mode==='signal'&&!points&&[-4,0,4].some(u=>u!==face&&rings(f.x-u,y));
  g.last={x,y,face,points,wrong,short:g.tool==='bow'&&f.draw<.8&&y< -1};
  g.shots.push(g.last);g.score+=points;g.streak=points?g.streak+1:0;
  g.bestStreak=Math.max(g.bestStreak,g.streak);
  g.flight=null;g.flash=.19;g.feedback=.88;
  // Small, repeatable recovery motion. No random spread at the point of aim.
  const power=(g.tool==='bow'?.107:.17)*g.distance/18;
  aim(g,g.x+power*Math.sin(2.24*g.shots.length),g.y+power);
}
export function advance(g,dt){
  if(!Number.isFinite(dt)||dt<0)return;
  g.ready=Math.max(0,g.ready-dt);g.kick=Math.max(0,g.kick-5*dt);
  g.flash=Math.max(0,g.flash-dt);g.feedback=Math.max(0,g.feedback-dt);
  if(g.done)return;
  const timed=g.left!==null&&(g.flight||g.shots.length);
  if(timed)g.left=Math.max(0,g.left-dt);
  if(g.held)g.draw=Math.min(1,g.draw+dt/.78);
  const f=g.flight;
  if(f&&f.age+dt>=f.duration){
    const until=f.duration-f.age;
    g.elapsed+=until;impact(g);g.elapsed+=dt-until;
  }else{
    if(f)f.age+=dt;
    g.elapsed+=dt;
  }
  // A shot released before the buzzer counts, even if the arrow is in flight.
  if(g.shots.length===roundSize||g.left===0&&!g.flight){cancel(g);g.done=true}
}
