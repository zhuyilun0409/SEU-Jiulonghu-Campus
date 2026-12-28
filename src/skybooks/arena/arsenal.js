import {lessons} from './challenge.js';
import {library,ladder,alive,enemy,inside,clamp,emit,roll,wall,floor,maxInk,canTime} from './rules.js';
const {abs,min,max,sign,round,trunc,sqrt}=Math;
export function equip(p,item,unlimited=false){
 p.item=item;p.ammo=unlimited?-1:library[item].size;
 p.charge=0;p.recoil=0;p.spent=false;
}
export function initial(g,p){
 const wins=g.rule===1&&g.mode===2?g.seats.reduce((n,q)=>n+(q.team===p.team?q.kos:0),0):p.kos;
 equip(p,g.rule===1?ladder[min(ladder.length-1,wins)]:lessons[g.lesson]?.gun??0,true);
}
const dodge=p=>p.dash>6;
function push(g,p,b,direction,impact,pop,ink){
 const attacker=g.seats[b.owner],self=p===attacker;
 if(!alive(p)||p.safe||dodge(p)||(!self&&!enemy(attacker,p)))return false;
 if(p.shield){
   p.shield=0;p.safe=19;
   emit(g,'block',p.x,p.y+900,p.id);return true;
 }
 if(p.volley===b.volley&&g.t-p.hitAt<10)return true;
 if(!self){
   // Both the last hit and the preceding assist expire, including across stocks.
   if(p.source!==b.owner){p.help=p.source;p.helpAt=p.hitAt}
   p.source=b.owner;p.hitAt=g.t;
   if(attacker.lastHit!==b.volley){
     attacker.lastHit=b.volley;attacker.hits++;
   }
 }
 p.volley=b.volley;
 const hard=g.rule===2||g.overtime>0;
 const force=(hard?2.7:g.rule===1?1.32:1)*(1+p.ink*.009)*(g.overtime?1.18:1);
 const power=round(impact*force);
 p.ink=min(maxInk,p.ink+ink);
 p.push=clamp(trunc(p.push*.39)+direction*power,-898,898);
 p.vx=trunc(p.vx*.39);
 p.vy=clamp(max(trunc(p.vy*.33),round(pop*min(force,1.64))),50,229);
 if(p.on>=0){p.jumps=1;p.grace=0}
 p.on=-1;p.dash=0;p.gliding=false;p.flash=10;
 p.stun=clamp(round(impact*.029)+(hard?5:0),2,14);
 p.charge=0;
 emit(g,'hit',p.x,p.y+986,p.id,b.item,direction,power);
 return true;
}
function burst(g,b,soda=false,direct=null){
 const range=soda?3660:2520,w=library[4];
 emit(g,soda?'pop':'burst',b.x,b.y,b.owner,b.item);
 for(const p of g.seats){
   if(!alive(p))continue;
   const dx=p.x-b.x,dy=p.y+763-b.y,d=sqrt(dx*dx+dy*dy);
   if(d>=range)continue;
   const f=1-.64*d/range,self=b.owner===p.id;
   if(!soda&&self)continue;
   // A direct hit travels through the target during a 60 Hz sweep. Use
   // its incoming direction, even if the jet has crossed the centreline.
   const dir=p===direct?b.face:sign(dx)||sign(b.vx)||p.face;
   push(g,p,b,dir,(soda?354:w.push)*f*(self?.62:1),(soda?179:w.lift)*(.57+.43*f),round((soda?32:w.ink)*f*(self?.5:1)));
 }
}
function aim(g,p,speed){
 let target,near=Infinity;
 for(const q of g.seats){
   if(!alive(q)||!enemy(p,q)||q.safe)continue;
   const d=(q.x-p.x)*p.face;
   if(d>0&&d<near&&abs(q.y-p.y)<min(1660,816+d*.094)){target=q;near=d}
 }
 // Only a small vertical correction. Aiming still depends on the facing
 // direction; a player on a different shelf must be approached by jumping.
 return target?round(speed*clamp((target.y-p.y)/max(1000,near),-.111,.111)):0;
}
function launch(g,p){
 const item=p.item,w=library[item],face=p.face;
 const v=w.v,dy=item===5?83:item===4?1:aim(g,p,v);
 const volley=++g.seq,count=item===2?5:1;
 p.cd=w.cool;p.recoil=item===1?5:10;p.shot=item;p.shots++;p.aim=dy;
 p.lastFire=g.t;p.charge=0;
 if(p.ammo>0&&!--p.ammo)p.spent=true;
 p.safe=0;
 const ox=p.x+face*824,y=p.y+1190;
 for(let i=0;i<count;i++){
   const tilt=i-(count-1)*.5;
   g.shots.push({id:++g.seq,volley,item,owner:p.id,face,x:ox,y,
     vx:face*(v-abs(tilt)*16),vy:dy+tilt*68+(item===1?(p.shots%3-1)*14:0),
     at:0,hits:0,life:w.life,bounce:0,first:p.x});
 }
 const kick=[14,8,79,78,96,24,16][item];
 // The practice bench absorbs horizontal recoil while planted. A player
 // can compare all seven tools without walking back after every shot.
 if(!g.practice||p.on<0||p.vx)p.push=clamp(p.push-face*kick,-900,900);
 emit(g,'shot',ox,y,p.id,item,face,dy);
}
export function trigger(g,p,press,tap){
 const cooldown=lessons[g.lesson]?.fizz?120:canTime;
 if(p.canPose)p.canPose--;
 if(p.cd)p.cd--;
 if(p.spent&&p.cd<=0){initial(g,p);emit(g,'reload',p.x,p.y+1710,p.id,p.item)}
 if(p.fizz&&--p.fizz===0&&p.cans<2){
   p.cans++;if(p.cans<2)p.fizz=cooldown;
   emit(g,'ready',p.x,p.y+1324,p.id);
 }
 if(p.stun||p.dash>3)return;
 if(tap){
   const last=g.cans.find(c=>c.owner===p.id);
   if(last){
     if(last.age>=12)last.fuse=1;
   }else if(p.cans){
     p.cans--;p.safe=0;p.fizz||=cooldown;p.canPose=18;p.tossed++;
     g.cans.push({id:++g.seq,volley:g.seq,owner:p.id,item:7,x:p.x+p.face*385,y:p.y+1370,
       vx:p.face*127+trunc(p.vx*.36),vy:164,age:0,fuse:78,on:-1});
     emit(g,'throw',p.x,p.y+1460,p.id,7,p.face);
   }
 }
 if(p.charge){
   if(!--p.charge)launch(g,p);
   return;
 }
 if(press&&!p.cd){
   if(p.item===3){
     p.charge=16;p.safe=0;
     emit(g,'charge',p.x,p.y+1280,p.id,p.item,p.face);
   }else launch(g,p);
 }
}
// Downward sweeps respect one-way pages. A soft can slows and settles,
// a practice ball bounces and a paper jet unfolds when it reaches a book.
function touchPage(g,b,y,r){
 if(b.vy>0)return;
 let highest;
 for(const a of g.pages){
   if(y-r>=a.y&&b.y-r<=a.y&&inside(a,b.x,0)&&(!highest||highest.y<a.y))highest=a;
 }
 return highest;
}
function cans(g){
 for(let i=g.cans.length-1;i>=0;i--){
   const b=g.cans[i];
   b.age++;
   if(b.on>=0){
     const a=g.pages[b.on];b.x+=a.dx;
     if(a.away)b.on=-1;
   }
   if(b.on===-1){
     const y=b.y;
     b.vy-=8;b.x+=b.vx;b.y+=b.vy;
     const a=touchPage(g,b,y,161);
     if(a){
       b.y=a.y+161;
       b.vx=trunc(b.vx*.55);b.vy=trunc(abs(b.vy)*.48);
       if(b.vy<42){b.on=a.i;b.vx=b.vy=0}
       else emit(g,'clink',b.x,b.y,b.owner);
     }
   }
   if(--b.fuse<=0||b.y<floor||abs(b.x)>wall+2400){
     if(b.fuse<=0)burst(g,b,true);
     g.cans.splice(i,1);
   }
 }
}
function move(g,b){
 const k=b.item,w=library[k],p=g.seats[b.owner];
 const lastX=b.at===0?b.first:b.x,lastY=b.y;
 b.at++;
 if(k===6){
   b.vx=b.face*(w.v-b.at*18);
   if(b.at===26){b.hits=0;b.volley=++g.seq}
   if(b.at>26&&alive(p))b.vy=clamp(round((p.y+1160-b.y)/8),-154,154);
 }else if(k===5)b.vy-=7;
 else if(k===4)b.vy-=2;
 b.x+=b.vx;b.y+=b.vy;
 if(k===4||k===5){
   const a=touchPage(g,b,lastY,k===4?136:83);
   if(a){
     if(k===4){burst(g,b);return true}
     b.vy=clamp(round(-b.vy*.88),109,187);b.y=a.y+83;
     emit(g,'skip',b.x,b.y,b.owner,k);
   }
   if(k===5&&!b.bounce&&abs(b.x)>=9360){
     b.bounce=1;b.vx*=-1;b.hits=0;b.volley=++g.seq;
     emit(g,'skip',b.x,b.y,b.owner,k);
   }
 }
 const radius=k===4?242:k===6?214:k===3?114:81;
 // Sweep rather than checking just the endpoint of a fast bullet.
 let nearest=Infinity,victim=null;
 for(const q of g.seats){
   if((b.hits&(1<<q.id))||!alive(q)||!enemy(p,q)||q.safe||dodge(q))continue;
   const offset=clamp((q.x-lastX)/(b.x-lastX||1),0,1);
   const dx=lastX+offset*(b.x-lastX)-q.x,dy=lastY+offset*(b.y-lastY)-q.y;
   if(abs(dx)>344+radius||dy<2-radius||dy>1700+radius)continue;
   if(k===3||k===6){
     b.hits|=1<<q.id;push(g,q,b,sign(b.vx)||b.face,w.push,w.lift,w.ink);
   }else if(offset<nearest){nearest=offset;victim=q}
 }
 if(victim){
   if(k===4){burst(g,b,false,victim);return true}
   if(k===2){
     const power=clamp(1.97-b.at*.076,.89,1.92);
     push(g,victim,b,b.face,w.push*power,w.lift,round(w.ink*power));
   }else push(g,victim,b,sign(b.vx),w.push,w.lift,w.ink);
   return true;
 }
 if(b.at>=b.life||abs(b.x)>wall+1100||b.y<floor-240||b.y>16500){
   if(k===4&&abs(b.x)<wall+1080&&b.y>floor)burst(g,b);
   return true;
 }
 return false;
}
export function projectiles(g){
 cans(g);
 let j=0;
 for(let i=0;i<g.shots.length;i++){
   const b=g.shots[i];
   if(!move(g,b))g.shots[j++]=b;
 }
 g.shots.length=j;
}
export function nextBox(g,first=false){
 const list=g.pages.filter(a=>!a.away&&!a.warn&&a.kind!=='fold'&&!g.crates.some(b=>b.page===a.i));
 if(!list.length)return;
 const a=first?g.pages.find(a=>a.kind==='safe'&&a.y>0)||g.pages.find(a=>a.kind==='home'):list[roll(g)%list.length];
 if(!a)return;
 const gear=g.lesson===-1&&g.rule!==1&&(first||g.dropNumber%3!==2);
 const item=gear?1+(g.bag[g.gearNumber++%g.bag.length]):7+roll(g)%4;
 const shift=first?0:round((roll(g)%2001-1000)*(a.half-700)/1150);
 g.crates.push({id:++g.seq,item,page:a.i,x:a.x+shift,y:a.y+(first?510:6210),shift,age:first?83:0,live:first,life:678});
 g.dropNumber++;
 if(!first)emit(g,'supply',a.x+shift,a.y+365,-1,item);
}
export function loot(g){
 if(--g.nextDrop<=0){
   if(g.crates.length<3)nextBox(g);
   g.nextDrop=169+roll(g)%77;
 }
 for(let i=g.crates.length-1;i>=0;i--){
   const b=g.crates[i],a=g.pages[b.page];
   b.age++;b.x=a.x+b.shift;
   b.y=max(a.y+510,b.y-81);
   if(!b.live&&b.y===a.y+510){
     b.live=true;emit(g,'landBox',b.x,b.y,b.page,b.item);
   }
   if(--b.life<=0||a.away){
     g.crates.splice(i,1);continue;
   }
   if(!b.live)continue;
   let winner=null,near=Infinity;
   for(let n=0;n<g.seats.length;n++){
     const p=g.seats[(n+g.t)%g.seats.length],d=abs(p.x-b.x);
     if(!alive(p)||p.stun||p.safe>40||d>594||b.y-p.y<108||b.y-p.y>1400||d>=near)continue;
     if(b.item===7&&p.cans>=2)continue;
     winner=p;near=d;
   }
   if(!winner)continue;
   const p=winner;
   if(b.item<7){equip(p,b.item);p.cd=min(p.cd,7)}
   if(b.item===7){p.cans=min(p.cans+1,2);if(p.cans===2)p.fizz=0}
   if(b.item===8)p.wings=max(p.wings,720);
   if(b.item===9)p.shield=480;
   if(b.item===10){p.skates=max(p.skates,600);p.dashCd=min(41,p.dashCd)}
   p.picked++;p.got=b.item;p.pickAt=g.t;
   emit(g,'pick',p.x,p.y+1450,p.id,b.item);
   g.crates.splice(i,1);
 }
}
