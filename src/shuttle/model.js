import {flight,sample,validLine,court,forward,limit} from './flight.js';
import {decide} from './opponent.js';
const {max,min,hypot,abs,round,sign}=Math;
const snap=x=>round(x*1e6)/1e6;
export const modes=['抢五','十一分','默契接力'];
export const ranks=['初试','进阶','校队'];
export const shots=['高远球','吊球','扣杀','平抽','挑球'];
export const pointNames={floor:'落地',net:'挂网',out:'出界',relay:'接力完成'};
export const legal=m=>Number.isInteger(m?.mode)&&m.mode>=0&&m.mode<3;
export const validAction=k=>Number.isInteger(k)&&k>=1&&k<=5;
export const relayTarget=18;
export const pointLimit=280;
export const stats=()=>({hits:0,returns:0,perfect:0,smash:0,saves:0,late:0,aces:0});
function seat(i){
 return {i,x:0,z:0,vx:0,vz:0,stride:0,stamina:100,pulse:0,cool:0,load:0,
   swing:null,plan:null,ai:null,cross:false,stats:stats()};
}
export function random(g){
 g.rng=(Math.imul(g.rng,1664525)+1013904223)>>>0;
 return g.rng/4294967296;
}
export function match({mode=0,rank=0,first=0,seed=91,players=1}={}){
 const relay=mode===2;
 const g={mode,rank,seed,rng:seed>>>0,cpu:players===1,localPair:players===2,
   t:0,age:0,stage:'serve',over:false,freeze:0,serve:first,first,winner:-1,point:-1,reason:'',
   target:relay?relayTarget:mode?11:5,cap:mode===0?7:15,relay,lives:3,total:0,streak:0,link:0,
   seats:[seat(0),seat(1)],score:[0,0],count:0,longest:0,points:0,history:[],
   shuttle:{x:0,y:0,z:0},ball:null,receiver:first,events:[],serial:0};
 serve(g);return g;
}
function event(g,kind,i,data={}){
 g.events.push({id:++g.serial,t:g.t,kind,i,...g.shuttle,...data});
}
function phase(g,s){
 g.age=0;g.stage=s;
}
function serve(g){
 phase(g,'serve');g.point=-1;g.count=g.streak=0;g.ball=null;g.receiver=g.serve;g.reason='';
 const d=forward(g.serve),right=(g.relay?g.points:g.score[g.serve])%2?-1:1;
 const z=right*d*.86;
 for(const p of g.seats){
   const serving=p.i===g.serve;
   Object.assign(p,{x:-forward(p.i)*(serving?2.74:3.79),z:serving?z:-z,
     vx:0,vz:0,pulse:0,load:0,stride:0,cool:0,ai:null,plan:null,cross:false,swing:null});
   p.stamina=min(100,p.stamina+43);
 }
 g.shuttle={x:-d*2.26,y:1.01,z:z+.16*d};
}
export function windowNow(g){
 return g.ball?g.ball.contact-g.ball.age:0;
}
export const sweet=(g,left=windowNow(g))=>left>=3&&left<=(g.cpu&&g.rank===0?24:18);
function queue(g,p,key){
 if(p.plan||g.stage==='toss')return false;
 const serve=g.stage==='serve',b=g.ball;
 if(serve){
   phase(g,'toss');
   p.plan={kind:key-1,clean:false,press:g.t,at:15};
 }else{
   const left=windowNow(g),clean=sweet(g,left);
   p.plan={kind:key-1,clean,press:g.t,at:max(b.contact,b.age+3)};
 }
 return true;
}
// Q/W/E (or U/I/O) reserve one stroke. A change of lane remains possible
// until contact. Holding the same key cannot keep returning the shuttle.
export function press(g,i,key){
 if(!validAction(key)||g.over||i!==g.receiver||!g.seats[i]||g.stage==='point'||g.stage==='toss')return false;
 const p=g.seats[i];
 if(key<=3)return queue(g,p,key);
 if(g.stage!=='play')return false;
 if(key===4){p.cross=!p.cross;return true}
 if(p.cool||p.pulse||p.stamina<19)return false;
 p.pulse=38;p.cool=133;p.stamina-=19;
 event(g,'rush',i,{x:p.x,y:.14,z:p.z});return true;
}


export function footwork(g,p,out={}){
 const d=forward(p.i),b=g.ball;
 if(g.stage!=='play'){out.x=p.x;out.z=p.z;return out}
 if(p.i!==g.receiver||!b){
   out.x=-d*3.05;out.z=g.shuttle.z*.14;return out;
 }
 const track=b.age>=b.contact;
 const x=track?g.shuttle.x:b.cx,z=track?g.shuttle.z:b.cz;
 // Set up just behind the future contact, with room on the racket side.
 const hand=(p.z-z)*d>.64?-1:1;
 out.x=-d*limit(abs(x)+.52,.76,6.62);
 out.z=limit(z-.305*d*hand,-2.42,2.42);
 return out;
}
const dest={};
function move(g,p){
 const target=footwork(g,p,dest),active=p.i===g.receiver;
 const dx=target.x-p.x,dz=target.z-p.z,len=hypot(dx,dz);
 const fast=p.pulse>0,speed=fast?8.33:(active?4.93:3.28)*(p.stamina<17?.79:1);
 const accel=(fast?47:active?31:22)/60;
 const brake=Math.min(speed,Math.sqrt(len*accel*89),len*52);
 const read=active&&!fast&&g.ball.age<=(g.ball.sharp?11:8);
 const scale=p.load>0||read?0:len<.001?0:brake/len;
 const ax=dx*scale-p.vx,az=dz*scale-p.vz,weight=min(1,accel/max(.001,hypot(ax,az)));
 p.vx=snap(p.vx+ax*weight);p.vz=snap(p.vz+az*weight);
 const d=forward(p.i);
 p.x=snap(-d*limit(-d*(p.x+p.vx/60),.33,7.03));
 p.z=snap(limit(p.z+p.vz/60,-2.96,2.96));
 const pace=hypot(p.vx,p.vz);
 p.stride+=pace/60;
 p.stamina=snap(min(100,p.stamina+(pace<2.41?.209:.061)));
 if(p.load>0)p.load--;if(p.cool>0)p.cool--;if(p.pulse>0)p.pulse--;
}
export function toward(g,p,plan=p.plan||{kind:0},out={}){
 const serve=!g.ball,d=forward(p.i),s=g.shuttle;
 const lane=(serve?-sign(s.z):p.cross?-1:1)*(serve?1:(abs(s.z)>.3?sign(s.z):d));
 out.z=lane*(serve?1.32:plan.clean?2.33:1.54);
 out.x=d*(plan.kind===1?(serve?2.31:plan.clean?.94:1.34):plan.kind===2?(serve?5.22:3.95):plan.clean?6.34:5.96);
 return out;
}
export function reach(g,p){
 const s=g.shuttle,lead=(s.x-p.x)*forward(p.i);
 const wide=hypot(s.x-p.x,s.z-p.z);
 const extra=p.pulse?.46:p.plan?.clean?.14:0;
 return s.y>=.17&&s.y<2.65&&lead>=-.4&&wide<=(g.cpu&&g.rank===0&&p.i===0?1.16:1.01)+extra;
}
function strike(g,p){
 const serve=!g.ball,plan=p.plan,s=g.shuttle,goal=toward(g,p,plan);
 const wide=hypot(s.x-p.x,s.z-p.z);
 const low=!serve&&(s.y<.69||wide>1.10),under=!serve&&s.y<1.88;
 const clean=!serve&&plan.clean&&!low,stats=p.stats;
 const drive=plan.kind===2&&(under||serve||p.stamina<21);
 let kind=low?4:drive?3:plan.kind;
 if(serve&&kind===3)kind=0;
 if(low){
   // A desperate low recovery buys time but leaves a high ball near midcourt.
   goal.x=forward(p.i)*4.23;goal.z*=.55;
   stats.saves++;
 }else if(kind===3){
   goal.x=forward(p.i)*(clean?5.24:4.57);
 }
 if(g.ball&&plan.at>g.ball.contact+1)stats.late++;
 if(!serve)stats.returns++;
 if(clean)stats.perfect++;
 g.streak=clean?g.streak+1:0;g.link=max(g.link,g.streak);
 if(kind===2)stats.smash++;
 stats.hits++;g.count++;
 g.longest=max(g.longest,g.count);
 if(!serve)g.total++;
 const crossed=p.cross;
 const b=flight(s,snap(goal.x),snap(goal.z),kind===4?0:kind,clean,serve?sign(s.z):0);
 b.hit=p.i;b.shot=kind;b.crossed=crossed;
 p.swing={...s,at:g.t,kind,clean,serve,wide,low,crossed};
 p.plan=null;p.cross=false;p.pulse=0;p.load=kind===2?21:low?20:serve?11:13;
 p.stamina=max(0,p.stamina-(kind===2?22:low?6:2));
 g.receiver=1-p.i;
 const other=g.seats[g.receiver];other.plan=null;other.ai=null;other.cross=false;
 phase(g,'play');g.ball=b;
 event(g,'hit',p.i,{shot:kind,clean,crossed,serve});
 if(kind===2&&clean)g.freeze=3;
}


function award(g,side,reason){
 if(g.stage!=='play')return;
 const aim=g.ball;
 g.point=side;g.points++;g.reason=reason;
 if(g.count===1&&side===aim.hit)g.seats[side].stats.aces++;
 if(g.relay){
   if(g.total>=g.target)g.winner=2;
   else if(--g.lives<=0)g.winner=-2;
   g.serve=1-g.serve;
 }else{
   const a=++g.score[side],b=g.score[1-side];
   if((a>=g.target&&a-b>=2)||a===g.cap)g.winner=side;
   g.serve=side;
 }
 g.history.push({side,count:g.count,reason,shot:aim.shot,clean:aim.sharp,x:g.shuttle.x,z:g.shuttle.z});
 phase(g,'point');event(g,'point',side,{reason});
 for(const p of g.seats){p.vx=p.vz=0;p.plan=null;p.pulse=0;p.ai=null}
}
function active(g){
 const b=g.ball,p=g.seats[g.receiver];
 b.age++;sample(b,b.age,g.shuttle);
 for(const key of ['x','y','z'])g.shuttle[key]=snap(g.shuttle[key]);
 for(const a of g.seats)move(g,a);
 if(b.fault&&b.age>=b.crossing){award(g,g.receiver,'net');return}
 if(b.age===b.frames){
   const inside=validLine(b.tx,b.tz,b.hit,b.serve);
   award(g,inside?b.hit:g.receiver,inside?'floor':'out');return;
 }
 if(p.plan&&b.age>=p.plan.at&&reach(g,p)){
   strike(g,p);
   if(g.relay&&g.total>=g.target)award(g,1-g.receiver,'relay');
 }
}
export function tick(g){
 if(g.over)return;
 if(g.freeze>0){g.freeze--;return}
 g.t++;g.age++;
 while(g.events.length&&g.t-g.events[0].t>107)g.events.shift();
 if(g.stage==='point'){
   if(g.age>=80){
     if(g.winner!==-1){g.over=true;phase(g,'end')}
     else serve(g);
   }
   return;
 }
 if(g.cpu&&g.receiver===1){
   const action=decide(g,random);
   if(action)press(g,1,action);
 }
 if(g.stage==='serve'){
   if(g.age>=pointLimit)press(g,g.serve,1);
   return;
 }
 if(g.stage==='toss'){
   if(g.age>=15)strike(g,g.seats[g.serve]);
   return;
 }
 active(g);
}
