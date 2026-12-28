// Metres. Along the sideline x increases from seat 0 to seat 1.
// The singles lines and the centre of the sagging net share one model
// between line calls, the indoor court and the landing preview.
export const court=Object.freeze({back:6.70,side:2.59,post:3.05,short:1.98,long:5.94,tape:1.524});
export const headings=['高远','吊球','扣杀'];
const {min,max,abs,exp,log1p,expm1,round,ceil,hypot}=Math;
export const limit=(x,lo,hi)=>min(hi,max(lo,x));
export const forward=i=>i?-1:1;
export const net=z=>court.tape+.026*(z/court.post)**2;
const k=1.63,terminal=7.38;
const height=(y,t,a)=>y-a*expm1(-k*t)-terminal*t;
const coefficient=(y,T)=>(y-terminal*T)/expm1(-k*T);
// Horizontal speed loses most of its momentum immediately after a strike.
// Vertical speed tends to terminal velocity. Solve the launch velocity for
// the selected floor point and duration once per shot, never every frame.
function factor(q,u){return log1p(q*u)/log1p(q)}
function inverse(q,f){return expm1(log1p(q)*f)/q}
export function sample(b,frame,out={}){
 const u=limit(frame/b.frames,0,1),t=u*b.frames/60;
 const s=factor(b.q,u);
 out.x=b.ox+(b.tx-b.ox)*s;
 out.z=b.oz+(b.tz-b.oz)*s;
 out.y=u===1?0:max(0,height(b.oy,t,b.a));
 return out;
}
export function velocity(b,t,out={}){
 const u=limit(t/b.frames,0,1),d=b.q/((1+b.q*u)*log1p(b.q))*60/b.frames;
 out.x=(b.tx-b.ox)*d;out.z=(b.tz-b.oz)*d;
 out.y=k*b.a*exp(-k*u*b.frames/60)-terminal;
 return out;
}
export function validLine(x,z,seat,serve=0){
 return x*forward(seat)>0&&abs(x)<=court.back&&abs(z)<=court.side&&
   (!serve||abs(x)>=court.short&&z*serve<=0);
}
export function flight(from,tx,tz,kind,sharp=false,serve=0){
 const {x:ox,y:oy,z:oz}=from;
 const near=abs(ox)/(abs(ox)+abs(tx)),distance=hypot(tx-ox,tz-oz);
 const q=[2.55,2.14,3.28,1.62][kind];
 const mark=inverse(q,near);
 const nz=oz+(tz-oz)*near,ny=net(nz);
 const fast=kind===2;
 let ticks=round(kind===0?101+distance*1.22:kind===1?42+distance*2.43:
   fast?(sharp?17:23)+distance*1.76:37+2.18*distance);
 let a,y;
 const margin=kind===0?.36:kind===1?sharp?.083:.172:fast?.077:.118;
 // Raise a flat drive only enough to clear the cord. Low, rushed returns
 // become lifts in the rules engine before reaching this function.
 for(;ticks<=165;ticks++){
   a=coefficient(oy,ticks/60);
   y=height(oy,ticks/60*mark,a);
   if(y>=ny+margin||ticks===165)break;
 }
 const b={ox,oy,oz,tx,tz,q,a,kind,serve,sharp,frames:ticks,age:0,
   crossing:mark*ticks,netY:y,netZ:nz,fault:y<ny+.02};
 const goal=kind===2?1.19:kind===0?2.37:1.79;
 const p={};
 let best=Infinity;
 for(let t=max(16,ceil(b.crossing)+2);t<=ticks-4;t++){
   sample(b,t,p);
   if(abs(p.x)<.34||p.y>2.56)continue;
   const cost=abs(p.y-goal)+(t<26?(26-t)*.073:0);
   if(cost<best){b.contact=t;best=cost}
 }
 b.contact??=ticks-5;
 const c=sample(b,b.contact);
 b.cx=c.x;b.cy=c.y;b.cz=c.z;
 return b;
}
