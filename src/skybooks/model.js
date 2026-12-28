import {volumes,pages,at} from './course.js';
const {abs,min,max,round,sign}=Math;
export const keys={left:1,right:2,jump:4,line:8,return:16};
export const allowed=v=>Number.isInteger(v)&&v>=0&&v<32&&(v&3)!==3;
export const legal=opts=>Number.isInteger(opts?.mode)&&opts.mode>=0&&opts.mode<3;
export const gravity=7,leap=196,boost=287,glider=80;
export const ropeLife=215,ropeTravel=39,ropeRest=420;
export const vanish=99,reopen=100;
const backTicks=38;
function climber(side){
 return {side,x:0,y:0,dx:0,dy:0,face:-1,on:0,high:0,go:0,buffer:0,grace:0,book:0,
   air:0,wings:glider,flying:false,link:0,line:0,haul:0,fromX:0,fromY:0,toX:0,
   return:0,falls:0,saved:0,found:0,jumps:0,landing:0,ask:0};
}
function restart(g,p){
 const a=g.pages[g.camp];
 p.x=a.x+(g.team?(p.side===0?-587:587):0);p.y=a.y;p.on=p.book=g.camp;
 p.dx=p.dy=p.air=p.grace=p.buffer=p.link=p.line=p.haul=p.return=p.ask=0;
 p.face=sign(g.pages[g.camp+1]?.base-a.x)||1;p.flying=false;p.wings=glider;
}
export function ascent(mode=0,seed=1,team=false,checkpoint){
 const all=pages(mode,seed);
 const g={mode,seed,team,t:0,live:team,over:false,camp:0,peak:0,stamps:0,
    score:0,penalty:0,last:all.length-1,finish:0,pages:all,event:0,fx:[],cool:0,
    seats:team?[climber(0),climber(1)]:[climber(0)],reason:''};
 for(const a of all)a.x=at(a,0);
 if(!team&&checkpoint&&checkpoint.mode===mode&&checkpoint.seed===seed){
   g.camp=g.peak=checkpoint.camp;g.t=checkpoint.t;
   const p=g.seats[0];p.falls=checkpoint.falls;p.high=g.camp;
   for(const a of all){
     a.x=at(a,g.t);
     if(a.stamp&&a.i<g.camp&&checkpoint.pages.includes(a.i)){
       a.taken=true;g.stamps++;p.found++;
     }
   }
   g.penalty=p.falls*90;
 }
 for(const p of g.seats)restart(g,p);
 g.score=points(g);
 return g;
}
function note(g,p,kind,i=p.on){
 g.fx.push({id:++g.event,side:p.side,type:kind,t:g.t,x:p.x,y:p.y,i});
 if(g.fx.length>18)g.fx.shift();
}
export function resetHeld(g){
 for(const p of g.seats){
   p.go=p.buffer=p.link=p.ask=0;
   if(!p.haul)p.line=0;
 }
}
export function steer(g,i,code){
 const p=g.seats[i];
 if(!p||g.over||!allowed(code))return;
 if(code)g.live=true;
 const rising=code&~p.go;
 if(rising&4&&!p.haul&&!p.return)p.buffer=10;
 if(rising&8&&g.team&&!p.haul&&!p.return&&!g.cool)p.link=ropeLife;
 if(rising&16&&!p.return&&!p.haul&&p.on!==g.camp)rewind(g,p);
 p.go=code;
}
function rewind(g,p){
 p.line=p.link=p.haul=p.buffer=p.grace=p.ask=p.dx=p.dy=0;
 p.return=backTicks;p.flying=false;p.on=-1;p.falls++;g.penalty+=90;
 note(g,p,'back');
}
function launch(g,p){
 const page=g.pages[p.book],spring=page.kind==='spring';
 p.on=-1;p.dy=spring?boost:leap;p.buffer=p.grace=p.air=p.line=0;
 p.wings=glider;p.jumps++;
 note(g,p,spring?'spring':'jump',page.i);
}
export function solid(a,t){return !a.opens||a.opens<=t}
// Predict just the next book if all keys are released on this tick. This is
// an aid, never an input correction. No allocation or RNG in the simulation.
export function landing(g,p){
 const a=g.pages[p.book+1];
 if(!a||a.i>g.camp+4||p.on>=0||p.return||p.haul||p.grace&&p.buffer||p.link)return null;
 let x=p.x,y=p.y,dx=p.dx,dy=p.dy;
 for(let n=1;n<=89;n++){
   dx+=min(16,max(-16,-dx));x=min(8130,max(-8130,x+dx));
   dy=max(-292,dy-gravity);
   if(dy<=0&&y+dy<=a.y){
     if(y<a.y)return null;
     const tick=g.t+n;
     const folded=a.kind==='fold'&&a.pressed>=0&&tick>=a.pressed+vanish&&tick<a.pressed+vanish+reopen;
     if(folded)return null;
     const centre=at(a,tick);
     return {x,y:a.y,tick,centre,fits:abs(centre-x)<=a.w*.5+89};
   }
   y+=dy;
 }
 return null;
}
function land(g,p,a){
 p.on=p.book=a.i;p.y=a.y;p.dy=p.air=0;p.grace=7;p.wings=glider;p.flying=false;
 p.landing=g.t;p.high=max(p.high,a.i);g.peak=max(g.peak,a.i);
 if(a.kind==='fold'&&a.pressed<0)a.pressed=g.t;
 note(g,p,'land');
}
function discover(g,p,a){
 if(!a.stamp||a.taken||abs(a.x+a.stamp-p.x)>448)return;
 a.taken=true;p.found++;g.stamps++;note(g,p,'feather');
}
function winch(g,p){
 const a=g.pages[p.line],u=1-(--p.haul)/ropeTravel;
 const smooth=u*u*(3-2*u);
 p.x=round(p.fromX+(a.x+p.toX-p.fromX)*smooth);
 p.y=round(p.fromY+(a.y-p.fromY)*smooth+1900*u*(1-u));
 if(!p.haul){land(g,p,a);p.line=0}
}
function tackle(g){
 if(g.cool){g.cool--;return}
 const [a,b]=g.seats;
 if(!a.link&&!b.link)return;
 const top=a.y>=b.y?a:b,low=top===b?a:b;
 if(a.link)a.link--;if(b.link)b.link--;
 if(!a.link||!b.link||low.return||top.return||top.on<=g.camp||top.y-low.y<600)return;
 if(g.pages[top.on].kind==='fold')return;
 top.link=low.link=low.ask=top.ask=0;top.saved++;
 low.haul=ropeTravel;low.line=top.on;low.on=-1;low.flying=false;
 low.dx=low.dy=low.buffer=low.grace=0;low.fromX=low.x;low.fromY=low.y;
 // Leave the helper and the rescued player two distinct silhouettes. Use a
 // fixed offset on the moving page so walking away can't drag the arrival.
 const page=g.pages[top.on];
 low.toX=(top.x>page.x||(top.x===page.x&&low.side===0)?-1:1)*min(825,round(page.w*.31));
 g.cool=ropeRest;note(g,top,'rope',top.on);
}
function move(g,p,stop){
 if(p.return){
   if(!--p.return){restart(g,p);note(g,p,'resume')}
   return;
 }
 if(p.haul){winch(g,p);return}
 const direction=(p.go&2?1:0)-(p.go&1?1:0);
 if(direction)p.face=direction;
 if(p.on>=0){
   const floor=g.pages[p.on];
   if(solid(floor,g.t)){
     p.x+=floor.x-at(floor,g.t-1);p.grace=7;
   }else{p.on=-1;p.grace=5}
 }
 if(p.buffer>0&&(p.on>=0||p.grace>0))launch(g,p);
 const before=p.flying;
 // A fresh tap just above a landing is a buffered jump, not a request to
 // brake. Opening the wing for one frame there can push the landing past
 // the input buffer and eat the jump. A wing already in flight stays open.
 let landingSoon=false;
 if(!before&&p.buffer>0&&p.dy<0)for(let k=min(stop,p.high+1);k>=g.camp;k--){
   const b=g.pages[k],height=p.y-b.y;
   if(height>max(325,-p.dy*5))break;
   if(height>=0&&solid(b,g.t)&&abs(p.x-b.x)<=b.w*.5+125){landingSoon=true;break}
 }
 p.flying=p.on<0&&!landingSoon&&p.dy<=0&&!!(p.go&4)&&p.wings>0;
 if(p.flying){p.wings--;if(!before)note(g,p,'glide',p.book)}
 const speed=p.flying?122:109;
 const target=direction*speed;
 const accel=p.on>=0?32:direction?18:16;
 p.dx+=min(accel,max(-accel,target-p.dx));
 p.x=min(8130,max(-8130,p.x+p.dx));
 if(p.on>=0){
   const a=g.pages[p.on];
   if(abs(a.x-p.x)>a.w*.5+89){p.on=-1;p.grace=7}
   else discover(g,p,a);
 }
 if(p.on<0){
   p.air++;p.dy=max(p.flying?-31:-292,p.dy-gravity);
   const y=p.y+p.dy;
   let landed=false;
   if(p.dy<=0){
     // One-way pages. The upper shelf unlocks only after both readers
     // reach the current spread. Crossing a top at speed cannot tunnel.
     for(let i=min(stop,p.high+1);i>=g.camp;i--){
       const a=g.pages[i];
       if(a.y<y)break;
       if(a.y>p.y||!solid(a,g.t)||abs(a.x-p.x)>a.w*.5+89)continue;
       land(g,p,a);discover(g,p,a);landed=true;break;
     }
   }
   if(!landed){
     p.y=y;
     if(y<max(g.pages[g.camp].y-1850,g.pages[p.book].y-6450))rewind(g,p);
   }
 }
 if(p.grace&&p.on<0)p.grace--;
 if(p.buffer)p.buffer--;
 // Local reminders use the lower climber's view of the same paired input.
 p.ask=p.link&&p.on<0?1:0;
}
export function points(g){
 const reached=g.peak,par=volumes[g.mode].par*60;
 const bonus=g.reason==='top'?700+max(0,round((par*2-g.t-g.penalty)/9)):0;
 return max(0,reached*100+g.stamps*210+bonus);
}
export function advance(g){
 if(g.over||!g.live)return;
 g.t++;
 for(const a of g.pages){
   if(a.amp)a.x=at(a,g.t);
   if(a.kind==='fold'){
     if(a.opens&&g.t>=a.opens){a.opens=0;a.pressed=-1}
     if(a.pressed>=0&&!a.opens&&g.t-a.pressed>=vanish){
       a.opens=g.t+reopen;
       note(g,g.seats[0],'fold',a.i);
     }
   }
 }
 const stop=min(g.last,g.camp+4);
 if(g.team)tackle(g);
 for(const p of g.seats)move(g,p,stop);
 if(g.seats.every(p=>p.on===stop)){
   g.camp=stop;
   if(stop===g.last){
     g.reason='top';g.finish=g.t;g.over=true;note(g,g.seats[0],'top',stop);
   }else note(g,g.seats[0],'camp',stop);
 }
 if(g.team&&g.t>=60*420&&!g.over){g.over=true;g.reason='time'}
 g.score=points(g);
 while(g.fx.length&&g.t-g.fx[0].t>75)g.fx.shift();
}
