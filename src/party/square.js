// The level portion of the library forecourt, in local metres. The steps
// and raised hedges start just outside the rim. Keep the two real lamps.
const {hypot,abs,min,max,atan2,sin,cos}=Math;
export const plaza={width:46,depth:16,v:88.8,y:1.36};
export const forms=['共享单车','长椅','盆栽','分类箱'];
export const screens=[[-10,-2],[-3,3],[4,-3],[11,2]];
export const poles=[[-15,3.2],[15,3.2]];
export const height=[1.12,.91,1.25,1.05];
const sizes=[[.31,.91],[.94,.36],[.51,.51],[.59,.34]];
const half=(form,turn)=>turn%2?[sizes[form][1],sizes[form][0]]:sizes[form];
export function field(seed){
  const props=[];
  function prop(x,z,form,turn=0){
    const [w,h]=half(form,turn);
    props.push({x,z,w,h,form,turn});
  }
  // Keep several plausible gaps in each bike rack. Rotate a few positions
  // each round, so the extra bike isn't obvious to returning seekers.
  for(const s of [-1,1]){
    for(let i=0;i<6;i++)if(i!==(seed+(s+1)*2)%6)prop(s*(14.6+i*1.22),-5.85,0);
    for(const x of [3.4,10.65,19.8])prop(x*s,6.72,1,2);
    prop(8*s,-6.65,1);prop(21.8*s,-.9,1,s===1?1:3);
    prop(12.25*s,6.55,2);prop(5.25*s,6.55,2);
    prop(21.55*s,4.44,3,1);prop(6*s,-6.56,3);
    prop(12.2*s,-5.54,2);prop(17.62*s,1.39,2);
    prop(1.88*s,-6.54,2);
  }
  const cover=screens.map(([x,z])=>({x,z,w:1.49,h:.31,tall:true}));
  for(const [x,z] of poles)cover.push({x,z,w:.26,h:.26,tall:true});
  return {props,cover,blocks:[...props,...cover]};
}
export function spawn(i,seeker){
  const positions=[[-4.3,-1.58],[-6,.1],[6,.1],[-13,-1],[13,-1],[0,4.9]];
  const [x,z]=seeker?[0,1.8]:positions[i];
  return {x,z,yaw:0,form:i%4,turn:0,speed:0,found:0,wait:0,scan:0,
    locked:false,signal:'',signalTime:0,marks:0,misses:0};
}
function shape(p){
  if(p.seeker)return [.32,.32];
  return half(p.form,p.turn);
}
function open(g,p,x,z){
  const [w,h]=shape(p);
  if(abs(x)>23-w||abs(z)>8-h)return false;
  for(const b of g.field.blocks){
    if(abs(b.x-x)<b.w+w+.025&&abs(b.z-z)<b.h+h+.025)return false;
  }
  for(const b of g.players){
    if(b===p||b.out||b.found)continue;
    const [u,v]=shape(b);
    if(abs(b.x-x)<u+w+.025&&abs(b.z-z)<v+h+.025)return false;
  }
  return true;
}
function free(g,p,x,z){
  if(open(g,p,x,z)){p.x=x;p.z=z;return true}
  return false;
}
function step(g,p,dx,dz,dt){
  const x=p.x,z=p.z;
  if(dx)free(g,p,p.x+dx,p.z);
  if(dz)free(g,p,p.x,p.z+dz);
  const actual=hypot(p.x-x,p.z-z);
  p.speed=actual/dt;
  if(actual>.0001&&p.seeker){
    const a=atan2(x-p.x,z-p.z)-p.yaw;
    p.yaw+=atan2(sin(a),cos(a))*(1-Math.exp(-dt*17));
  }
}
function occluded(from,to,cover){
  const dx=to.x-from.x,dz=to.z-from.z;
  for(const b of cover){
    const x=b.x-from.x,z=b.z-from.z;
    const u=dx||1e-8,v=dz||1e-8;
    const ax=(x-b.w)/u,bx=(x+b.w)/u,az=(z-b.h)/v,bz=(z+b.h)/v;
    if(max(min(ax,bx),min(az,bz),0)<min(max(ax,bx),max(az,bz),1))return true;
  }
  return false;
}
const active=p=>!p.found&&!p.out&&!p.seeker;
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
export function pick(g,p,yaw){
  let best=null,score=Infinity;
  function check(target){
    const dx=target.x-p.x,dz=target.z-p.z,d=hypot(dx,dz);
    if(d>3.9)return;
    const dot=(-sin(yaw)*dx-cos(yaw)*dz)/max(d,.001);
    if(d>.65&&dot<.59||occluded(p,target,g.field.cover))return;
    const value=d*.24+1-dot;
    if(value<score){score=value;best=target}
  }
  g.field.props.forEach(check);
  for(const target of g.players)if(active(target))check(target);
  return best;
}
function signal(p,text,sec=1.6){
  p.signal=text;p.signalTime=sec;
}
function check(p,target,g){
  if(p.wait>0||g.phase!=='live')return;
  if(!target){signal(p,'走近物件，再对准检查');p.wait=.29;return}
  if(target.index===undefined){
    p.wait=2.5;p.misses++;signal(p,'普通'+forms[target.form]+' · 等一等');return;
  }
  target.found=max(.001,g.elapsed);target.speed=0;
  p.wait=.54;p.marks++;
  signal(p,'找到 '+target.name+' 了！');
  signal(target,'被发现了 · 正在观战',3);
}
function hint(p,g,yaw){
  const remaining=g.players.filter(active).sort((a,b)=>dist(p,a)-dist(p,b));
  if(!remaining.length)return;
  const a=remaining[0];
  const section=a.x< -7?'西侧':a.x>7?'东侧':'中间';
  p.echo=((a.x-p.x)*cos(yaw)-(a.z-p.z)*sin(yaw))/max(.01,dist(a,p));
  signal(p,section+(a.z<0?'靠台阶':'靠草坪')+' · '+(dist(p,a)<6?'很近了':'有动静'),3.2);
  p.scan=13;
}
function act(g,p,ctrl){
  if(p.seeker){
    if(ctrl.act===1)check(p,pick(g,p,ctrl.yaw),g);
    if(ctrl.act===2&&!p.scan&&g.phase==='live')hint(p,g,ctrl.yaw);
    return;
  }
  if(!ctrl.act)return;
  if(ctrl.act===3){
    p.locked=!p.locked;signal(p,p.locked?'已定住 · 再按一次解除':'可以移动了');return;
  }
  if(p.wait)return;
  const old=p.form,turn=p.turn;
  if(ctrl.act===1)p.form=(p.form+1)%forms.length;
  if(ctrl.act===2)p.turn=(p.turn+1)%4;
  if(!open(g,p,p.x,p.z)){
    p.form=old;p.turn=turn;signal(p,'这里太挤，挪开一点');return;
  }
  p.wait=.23;signal(p,forms[p.form],.7);
}

// The computer seeker tests ordinary props too. It can notice a moving
// silhouette, but it has to reach it and see it before making a catch.
function seekBot(g,p,dt){
  const ai=p.ai;
  if(p.wait){p.speed=0;return}
  ai.seen??=new Set();
  const available=[...g.field.props,...g.players.filter(active)];
  const visible=t=>!occluded(p,t,g.field.cover);
  const moving=available.find(t=>t.speed>.4&&dist(p,t)<8.5&&visible(t));
  if(moving)ai.goal=moving;
  if(!available.includes(ai.goal)||ai.age>6){
    if(ai.age>6)ai.seen.add(ai.goal);
    ai.age=0;
    let options=available.filter(t=>!ai.seen.has(t));
    if(!options.length){options=available;ai.seen.clear()}
    ai.goal=options.map(t=>[t,dist(p,t)+g.random()*8+(visible(t)?0:4)])
      .sort((a,b)=>a[1]-b[1])[0][0];
  }
  ai.age+=dt;
  const t=ai.goal,dx=t.x-p.x,dz=t.z-p.z,d=hypot(dx,dz);
  if(d<2.36&&visible(t)){
    p.yaw=atan2(-dx,-dz);p.speed=0;
    if(ai.think>0){ai.think-=dt;return}
    check(p,t,g);p.wait=t.index===undefined?1.45:.8;
    ai.think=.53;ai.seen.add(t);ai.goal=null;return;
  }
  steerBot(g,p,t,4.35,dt);
}
function steerBot(g,p,t,speed,dt){
  const dx=t.x-p.x,dz=t.z-p.z,a=atan2(dz,dx);
  for(const turn of [0,.52,-.52,1,-1,1.56,-1.56]){
    const x=cos(a+turn),z=sin(a+turn);
    if(!open(g,p,p.x+x*.23,p.z+z*.23))continue;
    step(g,p,x*speed*dt,z*speed*dt,dt);return;
  }
  p.speed=0;
}
function hideBot(g,p,dt){
  const ai=p.ai;
  if(!ai.goal||ai.age<=0){
    ai.age=7+g.random()*10;
    const side=g.random()>.5?1:-1;
    const places=[[20.4,-4.37],[7,6.66],[10.05,-6.4],[16,2.98],[2.8,-3.79],[13.27,4.4],[5.87,-1.8],[21,2.47]];
    const [x,z]=places[Math.floor(g.random()*places.length)];
    ai.goal={x:x*side,z};ai.move=3.5+g.random()*1.65;
    const old=p.form;p.form=Math.floor(g.random()*4);
    if(!open(g,p,p.x,p.z))p.form=old;
  }
  ai.move-=dt;ai.age-=dt;
  if(ai.move>0&&dist(ai.goal,p)>.13)steerBot(g,p,ai.goal,3.57,dt);
  else p.speed=0;
}

export function hideStep(g,inputs,dt){
  for(const p of g.players){
    if(p.out||p.found)continue;
    p.signalTime=max(0,p.signalTime-dt);
    p.wait=max(0,p.wait-dt);p.scan=max(0,p.scan-dt);
    if(p.seeker&&g.phase!=='live')continue;
    if(p.bot){if(p.seeker)seekBot(g,p,dt);else hideBot(g,p,dt);continue}
    const input=inputs[p.index];
    act(g,p,input);
    const {x,y,yaw}=input;
    const speed=p.locked?0:p.seeker?input.fast?6.8:4.62:input.fast?4.25:3.15;
    const scale=speed*dt/max(1,hypot(x,y));
    step(g,p,(x*cos(yaw)-y*sin(yaw))*scale,(-x*sin(yaw)-y*cos(yaw))*scale,dt);
  }
  return !g.players.some(active);
}
