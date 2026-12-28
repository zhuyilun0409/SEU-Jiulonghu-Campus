import {alive,clean,defaults,key,clamp,wall,floor,gravity,jumpSpeed,bootSpeed,feetAt,inside,emit,roll,ladder,rules,
  teamId,movePages,home,pagesFor,dashTime,validKeys} from './rules.js';
import {equip,initial,loot,nextBox,projectiles,trigger} from './arsenal.js';
import {challenge,lessons} from './challenge.js';
import {think} from './opponent.js';
const {abs,sign,max,min,trunc,round}=Math;
const step=(v,target,speed)=>v+clamp(target-v,-speed,speed);
function readyPlayer(g,p,start){
 let [index,x]=home(g,g.mode===2?[0,3,1,2][p.id]:p.id);
 if(g.overtime&&abs(x)>wall-min(6740,g.overtime*5)-1200){
   index=g.pages.findIndex(a=>a.kind==='home');
   x=sign(x)*(p.id<2?1780:885);
 }
 const shelf=g.pages[index];
 Object.assign(p,{x,y:shelf.y,on:index,dx:0,vx:0,vy:0,push:0,face:-sign(x)||1,grace:0,jumps:0,
   air:0,landing:0,step:0,gliding:false,down:0,buffer:0,wait:0,spawn:start?0:27,
   cd:0,stun:0,dash:0,dashCd:0,direction:0,dashAir:0,fizz:0,cans:1,canPose:0,
   flash:0,safe:start?0:98,wings:0,shield:0,skates:0,ink:0,hitAt:-300,volley:-1,
   help:-1,helpAt:-300,source:-1,streak:0,shot:0,aim:0,got:0,pickAt:-420,lastFire:-120,
   edge:0,wake:0,saved:false,risk:0});
 p.brain.plan=p.brain.tactic=p.brain.lock=0;
 if(g.practice&&!p.bot&&!start)equip(p,p.item,true);else initial(g,p);
 const lesson=lessons[g.lesson];
 if(lesson?.wings)p.wings=g.time+1650;
 if(lesson?.skates)p.skates=g.time+1650;
 if(lesson?.fizz)p.cans=2;
 if(!start)emit(g,'spawn',p.x,p.y+875,p.id);
}
export function match(v=defaults(),seed=1,people=1,practice=false,lesson=-1){
 const opts=lesson===-1?clean(v):people===1&&!practice&&challenge(lesson);
 if(!opts||!Number.isInteger(seed)||seed<0||seed>4294967295||!Number.isInteger(people)||people<0||people>(opts.mode&&!practice?4:2))throw Error('无效的云上书梯对局');
 if(practice)Object.assign(opts,{mode:0,rule:0,lives:5});
 const g={...opts,seed,rng:seed,people,practice,lesson,t:0,no:0,seq:0,over:false,live:true,winner:-2,
   dummy:0,time:rules[opts.rule].seconds*60,overtime:0,finish:0,why:'',pages:pagesFor(opts.stage),
   seats:[],shots:[],cans:[],fx:[],crates:[],log:[],dropNumber:0,gearNumber:0,nextDrop:147,bag:[0,1,2,3,4,5]};
 for(let n=5;n>0;n--){
   const j=roll(g)%(n+1);[g.bag[n],g.bag[j]]=[g.bag[j],g.bag[n]];
 }
 movePages(g);
 for(let id=0;id<(g.mode===0?2:4);id++){
   const p={id,team:teamId(g.mode,id),bot:id>=people,go:0,lives:g.lives,kos:0,losses:0,
    picked:0,shots:0,hits:0,assists:0,escaped:0,tossed:0,spree:0,out:false,brain:{plan:0,rng:roll(g)}};
   readyPlayer(g,p,true);g.seats.push(p);
 }
 if(!practice)nextBox(g,true);
 return g;
}
export function input(g,side,keys){
 if(g.over||g.finish||!Number.isInteger(side)||side<0||side>=g.people||!validKeys(keys))return false;
 return hold(g.seats[side],keys);
}
function hold(p,bits){
 if(!p)return false;
 p.edge|=bits&~p.go;p.go=bits;return true;
}
export function reset(g){
 for(const p of g.seats){
   p.edge=p.go=p.buffer=0;
   if(p.bot)p.brain.plan=0;
 }
}
export function dummyMode(g){
 if(!g?.practice||g.over)return false;
 g.dummy=(g.dummy+1)%3;
 return true;
}
export function practiceGun(g,item){
 if(g.practice&&!g.over&&!g.seats[0].wait&&Number.isInteger(item)&&item>=0&&item<=6){
   const p=g.seats[0];equip(p,item,true);p.cd=0;
   emit(g,'pick',p.x,p.y+1287,0,item);return true;
 }
 return false;
}
function countdown(p){
 if(p.stun)p.stun--;
 if(p.landing)p.landing--;
 if(p.dashCd)p.dashCd--;
 if(p.flash)p.flash--;
 if(p.safe)p.safe--;
 if(p.down)p.down--;
 if(p.spawn)p.spawn--;
 if(p.wings)p.wings--;
 if(p.skates)p.skates--;
 if(p.shield)p.shield--;
 if(p.wake)p.wake--;
}
function jump(g,p,extra){
 p.vy=extra?jumpSpeed-7:jumpSpeed;
 p.jumps=extra?p.jumps+1:1;p.grace=p.buffer=0;
 p.on=-1;p.air=0;p.dash=0;p.down=0;p.gliding=false;
 if(extra)p.push=trunc(p.push*.58);
 emit(g,extra?'double':'jump',p.x,p.y,p.id,p.jumps,p.face);
}
function move(g,p){
 if(p.out)return;
 if(p.wait){
   if(!--p.wait)readyPlayer(g,p,false);
   p.edge=0;return;
 }
 countdown(p);
 let was=p.on;
 const origin=p.x;
 if(p.on>=0){
   const a=g.pages[p.on];p.x+=a.dx;
   if(a.away){p.on=-1;p.grace=6;p.jumps=1}
 }
 const bits=p.go,edge=p.edge,dir=+!!(bits&key.right)-!!(bits&key.left);
 p.edge=0;
 const hurry=!!p.skates;
 const held=!!(bits&key.jump);
 if(edge&key.jump)p.buffer=8;
 if(!p.stun){
   if(dir&&!p.dash)p.face=dir;
   if((edge&key.dash)&&!p.dashCd&&!p.dashAir){
     p.dash=13;p.direction=dir||p.face;p.dashCd=hurry?42:dashTime;p.charge=0;
     p.dashAir=+(p.on<0);p.push=0;p.vy=max(-15,p.vy*.28|0);
     emit(g,'dash',p.x,p.y+890,p.id,0,p.direction);
   }
   if((edge&key.drop)&&p.on>=0&&!p.dash){
     const below=g.pages.some(a=>a.y<p.y&&inside(a,p.x,450));
     if(below){
       p.on=-1;p.down=12;p.grace=0;p.jumps=1;p.vy=-114;p.y-=28;
       emit(g,'drop',p.x,p.y,p.id);
     }else if(g.pages[p.on].kind!=='fold')p.wake=12;
   }
   if(p.buffer&&p.dash<9){
     if(p.on>=0||p.grace)jump(g,p,false);
     else if(p.jumps<(p.wings?3:2))jump(g,p,true);
   }
 }
 if(p.buffer)p.buffer--;
 if(p.dash){
   p.vx=p.direction*(212+min(120,p.dash*15));p.dash--;
   if(!p.dash)p.vx=trunc(p.vx*.6);
 }else{
   const target=p.stun?0:(p.charge?76:hurry?174:bootSpeed)*dir;
   p.vx=step(p.vx,target,p.on>=0?29:17);
 }
 if(p.ink&&g.t-p.hitAt>193&&g.t%23===0)p.ink--;
 trigger(g,p,(bits|edge)&key.fire,edge&key.can);
 p.x+=p.vx+p.push;
 p.push=trunc(p.push*(p.on>=0?.905:.962));
 p.dx=p.x-origin;
 if(p.on>=0&&!inside(g.pages[p.on],p.x)){
   p.on=-1;p.grace=6;p.air=0;p.jumps=1;
 }
 if(p.on>=0){
   p.vy=p.air=0;p.step+=abs(p.vx);p.dashAir=0;
   if(p.risk){
     if(g.t-p.risk<161&&g.t-p.hitAt<204){
       p.escaped++;emit(g,'save',p.x,p.y+950,p.id);
     }
     p.risk=0;
   }
 }else{
   const y=p.y;
   if(p.grace&&!--p.grace)p.jumps=max(1,p.jumps);
   p.air++;
   p.gliding=!!p.wings&&held&&!p.stun&&p.vy<0;
   const fast=!p.down&&!!(bits&key.drop)&&!p.stun&&!p.dash&&p.vy<0;
   const grav=p.dash>4?1:fast?14:gravity;
   p.vy=max(p.gliding?-48:fast?-343:-289,p.vy-grav);
   p.y+=p.vy;
   if(p.y>14200){p.y=14200;p.vy=min(0,p.vy)}
   const a=p.vy<=0&&!p.down&&feetAt(g,p.x,p.y,y);
   if(a){
     p.on=a.i;p.y=a.y;p.vy=p.air=p.jumps=p.grace=p.dashAir=0;p.gliding=false;
     p.landing=10;
     if(was!==p.on||y-p.y>142)emit(g,'land',p.x,p.y,p.id);
   }
   if(!p.risk&&(p.y<(g.stage===1?-1680:-470)||abs(p.x)>9230)&&g.t-p.hitAt<98)p.risk=g.t;
 }
}
// Knock-outs are resolved after every projectile. Last-stock trades can draw;
// the first seat never wins a trade by being visited earlier in the array.
function ringOut(g,p){
 const recent=g.t-p.hitAt<227&&p.source>=0;
 const q=recent?g.seats[p.source]:null;
 let streak=0;
 if(q){
   q.kos++;q.streak++;q.spree=max(q.spree,q.streak);streak=q.streak;
   if(p.help>=0&&p.help!==q.id&&g.t-p.helpAt<184)g.seats[p.help].assists++;
   if(g.rule===1)for(const r of g.seats)if(q.team===r.team){
     initial(g,r);r.cd=0;
     if(alive(r))emit(g,'reload',r.x,r.y+1600,r.id,r.item);
   }
 }
 p.losses++;
 if(!g.practice&&g.rule!==1)p.lives=max(0,p.lives-1);
 p.out=p.lives===0;
 p.wait=p.out?0:g.practice?46:70;
 p.streak=0;p.stun=p.push=p.vx=p.vy=p.dash=p.gliding=p.safe=0;
 p.on=-1;p.edge=p.charge=0;
 const edge=abs(p.x)>wall-300?sign(p.x):0;
 emit(g,'ko',clamp(p.x,-wall,wall),max(floor,p.y),p.id,q?.id??-1,edge,streak);
 g.log.push({t:g.t,id:p.id,by:q?.id??-1,streak});
 if(g.log.length>10)g.log.shift();
}
export function standings(g){
 const teams=[];
 for(const p of g.seats){
   const r=teams[p.team]??={team:p.team,stars:0,kos:0,losses:0,ink:0,live:0};
   r.stars+=p.lives;r.kos+=p.kos;r.losses+=p.losses;r.ink+=p.ink;r.live+=+!p.out;
 }
 return teams;
}
function finish(g,winner,why){
 g.winner=winner;g.why=why;g.finish=77;
 emit(g,'victory',0,3220,winner);
}
function check(g){
 if(g.practice)return;
 const teams=standings(g);
 const limit=ladder.length;
 if(g.rule===1){
   const done=teams.filter(a=>a.kos>=limit);
   if(done.length)return finish(g,done.length===1?done[0].team:-1,'ladder');
 }else{
   const left=teams.filter(a=>a.live);
   if(left.length<=1)return finish(g,left[0]?.team??-1,'out');
 }
 if(g.t<g.time)return;
 const ranks=teams.map(t=>g.rule===1?t.kos:t.stars);
 const best=max(...ranks);
 if(ranks.filter(v=>v===best).length===1)return finish(g,ranks.indexOf(best),'time');
 if(!g.overtime)emit(g,'overtime',0,6100);
 if(++g.overtime>=25*60)finish(g,-1,'draw');
}
export function tick(g){
 if(g.over)return;
 g.t++;
 if(g.finish){
   if(!--g.finish){g.over=true;g.live=false}
   return;
 }
 movePages(g);
 for(const p of g.seats)if(p.bot&&alive(p))hold(p,think(g,p));
 for(const p of g.seats)move(g,p);
 if(!g.practice)loot(g);
 projectiles(g);
 const boundary=wall-min(6740,g.overtime*5);
 for(const p of g.seats){
   if(alive(p)&&(abs(p.x)>boundary||p.y<floor))ringOut(g,p);
 }
 check(g);
}
export function leading(g,side){
 const p=g.seats[side];
 return g.winner===-1?'draw':g.winner===p.team?'win':'loss';
}
