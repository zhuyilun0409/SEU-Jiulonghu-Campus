import {cats} from './guide.js';
const {max,min,cos,sin,PI,abs,exp,round}=Math;
export const clamp=(x,a,b)=>min(max(x,a),b);
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const span=(t,a,b,r)=>smooth((t-a)/r)*smooth((b-t)/r);
const wrap=v=>Math.atan2(sin(v),cos(v));
export const waiting=[2,3,5];
export function shootGame(index,objective=cats[index].wish){
 const dir=index%2?-1:1;
 const g={index,objective,dir,t:0,u:-dir*.52,v:0,phase:0,angle:dir*1.43,pose:0,
   watching:0,elapsed:0,choice:0,cd:0,zoom:1,low:false,eye:0,offset:0,lift:.89,x:0,y:.31,
   still:0,flap:0,aim:0,p:{},focus:null,shot:null};
 look(g);
 return g;
}
export function cue(g,n){
 if(!(n===1||n===4)||g.cd>0)return false;
 g.choice=n;g.elapsed=0;g.cd=n===1?3.35:3.92;g.still=0;
 return true;
}
export function pan(g,h,v){
 g.x=clamp(g.x+h,-2.88,2.88);g.y=clamp(g.y+v,.045,1.05);
}
export function zoom(g,k){
 g.zoom=clamp(g.zoom*k,.64,2.86);
}
export function home(g){
 const f=g.focus;
 g.zoom=f?clamp(.38/(f.h/g.zoom),1,2.15):1;
 g.x=f?.pointX??g.u;g.y=f?.pointY??.302+(g.p.leap||0)*.29;
 pan(g,0,0);
}
function look(g){
 const cat=cats[g.index],a=g.elapsed,natural=g.choice===0;
 const action=natural?g.objective:g.choice;
 const rest=natural&&waiting.includes(action);
 const start=action===5?2.94:1.82;
 const p=g.p;
 p.stretch=p.rest=p.wash=p.press=p.leap=p.sleep=p.alert=p.tilt=p.pitch=0;
 let power=0;
 g.flap=0;g.pose=0;
 if(!natural&&action===1){
   power=span(a,0,3.18,.44);p.alert=power;
   p.tilt=power*(.223*cos(2.2*a-.64));p.pitch=-.08*power;
   if(power>.74)g.pose=1;
 }else if(!natural&&action===4){
   g.flap=span(a,0,3.26,.26);
   p.alert=span(a,.1,2.72,.4);
   p.press=span(a,.54,1.58,.34);
   const u=clamp((a-1.38)/1.04,0,1);
   p.leap=u*(1-u)*4;
   p.pitch=-.18*p.alert+.29*p.press;
   if(p.leap>.55)g.pose=4;
   power=span(a,0,3.18,.43);
 }else if(rest){
   const t=g.watching%8.68;
   power=span(t,start,7.52,.67);
   if(action===2)p.stretch=power*(.93+.07*sin(2*t));
   if(action===3){
     p.rest=span(t,start-.57,8.04,.72);
     p.wash=power*(.9+.1*sin(5.11*t));
   }
   if(action===5)p.sleep=power;
   if(power>.74)g.pose=action;
 }
 const turn=Math.atan2(g.offset-g.u,4.35-g.v);
 const intent=natural?.43*g.dir+.28*sin(g.t*1.43):turn;
 const angle=wrap(intent-g.angle);
 p.yaw=clamp(angle,-1.03,1.03);
 if(g.pose===3)p.yaw*=.4;
 if(g.pose===5)p.yaw*=.56;
 p.phase=g.phase;
 g.aim=turn;g.power=power;
}

export function step(g,dt){
 const c=cats[g.index];g.t+=dt;g.elapsed+=dt;g.cd=max(0,g.cd-dt);
 if(g.choice&&g.elapsed>3.29){g.choice=0;g.elapsed=0;g.watching=0}
 if(!g.choice)g.watching+=dt;
 g.offset+=(g.eye-g.offset)*(1-exp(-8*dt));
 g.lift+=((g.low?.39:.89)-g.lift)*(1-exp(-9*dt));
 look(g);
 const run=g.choice?0:1-max(g.power,g.p.rest);
 const move=run*dt*.429*g.dir;
 g.u+=move;
 if(abs(g.u)>c.lane){g.dir=-g.dir;g.u=clamp(g.u,-c.lane,c.lane)}
 g.v=.108*sin(g.u*2.04);
 const target=(1-g.power)*g.dir*1.395+g.power*(g.choice?g.aim:g.dir*.627);
 g.angle+=wrap(target-g.angle)*(1-exp(-dt*5.22));
 g.phase+=abs(move)*16.9;
 g.p.run=run;
 look(g);
}

// x and y are fractions of the active viewport. Use the projected face,
// not the mesh origin. Tall screens also need room for both ears.
export function grade(g,{x,y,h,aspect,blocked=false}){
 const pose=g.pose,goal=g.objective===pose;
 const r=h*.283,rx=r/aspect;
 let hint='',valid=true;
 if(blocked)hint='前景遮挡，换个角度';
 else if(x<rx||x>1-rx||y<r||y>1-r)hint='让整张猫脸入镜';
 else if(h<.14)hint='放大一点，靠近猫咪';
 if(hint)valid=false;
 const aim=clamp(1-(Math.hypot((x-.5)*min(1.45,aspect),y-.445)-.081)*2.43,0,1);
 const fill=clamp(1-max(0,.355-h,h-.68)*2.85,0,1);
 const frame=valid?round(40*aim):0,size=valid?round(30*fill):0,timing=valid?(goal?30:pose?14:8):0;
 const score=valid?max(1,frame+size+timing):0;
 const stars=score<=0?0:score<60?1:score<82||!goal?2:3;
 if(!hint)hint=aim<.59?'把猫脸移到取景框内':h<.303?'再放大一点':h>.731?'缩小一点，留出空间':
   !goal?'构图就绪，等待动作':'就是现在！';
 return {pose,score,stars,hint,frame,size,timing,goal};
}
