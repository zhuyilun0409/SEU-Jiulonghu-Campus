import {species,byId,rank,weight} from './guide.js';
const {min,max,abs,sin,cos,PI,round}=Math;
const clamp=(v,a=0,b=1)=>min(b,max(a,v));
const int=(v,max)=>Number.isInteger(v)?clamp(v,0,max):0;
export const duration=90, castNear=6.4,castFar=21.4, arc=.52;
export const stepSeconds=1/60;
export const control={left:1,right:2,action:4,reset:8};
export function newCast({bank=0,bait=0,slot=1,assist=false,race=false,seed,focus=''}={}){
 const g={bank:int(bank,3),bait:int(bait,2),slot:int(slot,3),assist:!!assist&&!race,race,focus:byId[focus]?.id||'',
   seed:Number.isInteger(seed)?seed>>>0:Math.floor(Math.random()*4294967296),
   phase:'ready',age:0,elapsed:0,remaining:duration,live:false,over:false,
   count:0,score:0,distinct:0,combo:0,chain:0,casts:0,miss:0,perfect:0,top:null,recent:[],found:{},
   aim:0,distance:0,power:0,shoals:[],button:false,lean:0,last:0,fish:null,hit:-1,
   x:0,y:0,d:0,tension:.4,line:0,open:0,net:0,flank:0,direct:0,pull:0,rush:0,warning:0,runTime:0,runIndex:0,
   kick:0,slack:0,red:0,nibble:0,escape:'',event:0,tip:'',record:null,lastCatch:null,
   guarded:-1,blocks:0,bonus:0,showGuard:0};
 reset(g,true);
 return g;
}
function die(g){return (g.seed=(Math.imul(g.seed,1664525)+1013904223)>>>0)/4294967296}
function ping(g,text){g.event++;g.tip=text}
function enter(g,to){
 g.phase=to;g.age=0;
}
function plan(g,first){
 const sign=die(g)<.5?1:-1;
 const short=first?12:8.7+die(g)*4.8;
 const i=first?0:(die(g)*.48-.24);
 const mid=first?0:clamp(i,-.2,.2);
 const deep=17.1+die(g)*2.4;
 g.shoals=[
  {a:mid,r:short,size:2.36},
  {a:sign*(.315+die(g)*.105),r:deep,size:2.12}
 ];
 g.guide=first?0:g.focus&&byId[g.focus].power<3?0:1;
}
function reset(g,first=false){
 enter(g,'ready');
 g.fish=null;g.power=0;g.hit=-1;g.escape='';g.distance=0;
 g.lean=g.direct=g.flank=g.rush=g.warning=g.red=g.slack=g.kick=g.pull=0;
 g.tension=.41;g.line=g.open=0;g.nibble=g.runIndex=0;
 g.guarded=-1;g.blocks=g.bonus=g.showGuard=0;
 g.x=0;g.y=0;g.d=0;g.lastCatch=null;g.record=null;
 plan(g,first);g.aim=first?0:g.aim;
}
export function targetIndex(g,angle=g.aim,distance=g.distance){
 for(let i=0;i<g.shoals.length;i++){
  const r=g.shoals[i],hit=r.size*(g.assist?1.4:1);
  if((r.r-distance)**2+2*r.r*distance*(1-cos(angle-r.a))<=hit*hit)return i;
 }
 return -1;
}
export const targetPower=spot=>clamp((spot.r-castNear)/(castFar-castNear));
export function setBearing(g,a){
 if(Number.isFinite(a)&&(g.phase==='ready'||g.phase==='load'))g.aim=clamp(a,-arc,arc);
}
export function nearest(g){
 const [a,b]=g.shoals;
 return abs(g.aim-a.a)*a.r<=abs(g.aim-b.a)*b.r?0:1;
}
export function retackle(g,i){
 if(g.race||g.phase!=='ready'||!Number.isInteger(i)||i<0||i>2)return false;
 g.bait=i;
 if(g.focus&&byId[g.focus].bait!==i)g.focus='';
 return true;
}
// Four local families and a few migrating visitors. A targeted observation
// always works if the chosen habitat, time, lure and casting zone line up.
export function gradeCast(g){
 const hit=targetIndex(g);g.hit=hit;
 const r=hit<0?null:g.shoals[hit];
 const quality=r?1-Math.sqrt((r.r-g.distance)**2+2*r.r*g.distance*(1-cos(r.a-g.aim)))/r.size:0;
 g.precision=clamp(quality);g.bull=!!r&&g.precision>=.58;
 const preference=byId[g.focus];
 let f;
 if(preference&&preference.bank===g.bank&&preference.slot===g.slot&&preference.bait===g.bait&&
    hit===(preference.power===3?1:0)&&!g.race)f=preference;
 if(!f&&g.casts===1&&g.assist)f=species[g.bank];
 if(!f){
   const options=species.map(s=>{
     const local=s.bank===g.bank;
     const rare=s.power===3;
     if(!local&&rare||rare&&hit!==1||rare&&g.assist&&!g.count)return 0;
     const conditions=(s.bait===g.bait?3.2:1)*(s.slot===g.slot?2.45:1);
     const depth=hit===1?[0,.31,1.48,1.64]:[0,1.6,.87,0];
     return (local?6:1)*conditions*depth[s.power]*(rare?.65:1);
   });
   let draw=die(g)*options.reduce((a,b)=>a+b,0);
   f=species.find((s,i)=>(draw-=options[i])<0)||species[g.bank];
 }
 const factor=clamp(.04+die(g)*.69+g.precision*.2+(hit===1?.08:0));
 const length=round((f.min+(f.max-f.min)*factor)*10)/10;
 g.fish={id:f.id,power:f.power,bank:g.bank,slot:g.slot,length,mass:weight(f,length),grade:rank(f,length),
   pattern:Math.floor(die(g)*65536),shimmer:g.bull&&die(g)<.105};
 g.nibble=0;
 g.tease=.77+die(g)*.54;
 g.bites=die(g)<.51?1:2;
 g.strikeAt=g.tease+.88*g.bites+.36*die(g)+(hit===-1?1.33:0);
 g.window=g.assist?2.01:g.race?1.14:1.4;
 g.flight=.58+g.distance*.013;
 g.x=sin(g.aim)*g.distance;g.d=cos(g.aim)*g.distance;
 g.originX=g.x;g.originD=g.d;
}
function lost(g,why){
 g.escape=why;g.combo=0;g.miss++;enter(g,'lost');ping(g,'miss');
}
function finish(g){
 g.over=true;enter(g,'done');ping(g,'end');
}
function take(g){
 const f=g.fish;
 if(!g.found[f.id]){g.distinct++;g.found[f.id]=0}
 g.found[f.id]++;
 g.combo++;g.chain=max(g.combo,g.chain);g.count++;
 const points=[0,80,123,202][f.power]+f.grade*18+(g.bull?22:0)+(g.accurate?14:0)+min(60,(g.combo-1)*12)+(f.shimmer?42:0)+g.bonus+
   (g.hit===1?56:0);
 g.score+=points;
 if(g.bull)g.perfect++;
 g.lastCatch={...f,points,hit:g.hit,bull:g.bull,accurate:g.accurate,blocks:g.blocks,bonus:g.bonus};
 if(!g.top||g.top.mass<f.mass)g.top=g.lastCatch;
 g.recent.unshift(g.lastCatch);g.recent.length=min(12,g.recent.length);
 g.tension=.38;g.rush=g.kick=g.direct=g.lean=g.pull=0;
 enter(g,'land');ping(g,'land');
}
function strike(g){
 g.accurate=g.age<.45;
 g.tension=.39;g.open=g.line=Math.max(g.distance,8);
 g.red=g.slack=g.kick=0;
 g.direct=die(g)>.5?1:-1;
 g.runTime=1.52+die(g)*.72;g.runIndex=0;
 // Readable swimming styles. Fast turners leave less time to re-position
 // the rod, bottom feeders pull steadily and silver carp break the surface.
 const id=g.fish.id;
 g.dart=id==='snake'||id==='white'||id==='redfin'||id==='perch';
 g.heavy=id==='carp'||id==='black'||id==='grass';
 g.leaper=id==='silver'||id==='brocade';
 g.flank=0;g.pull=0;g.rush=0;
 g.strength=1+.14*(g.fish.power-1)+.06*g.fish.grade;
 g.runAt=.69+die(g)*.35;g.runLength=.62+die(g)*.31;
 enter(g,'fight');ping(g,'strike');
}
function battle(g,dt,axis,down){
 const power=g.fish.power,run=g.runTime;
 g.runTime-=dt;
 if(g.runTime<=0){
  g.runIndex++;
  g.direct=-g.direct;
  g.runAt=1.04+die(g)*.34;
  g.runLength=.53+.12*power+die(g)*.13+(g.heavy?.08:g.dart?-.13:0);
  g.runTime=g.runAt+1.18+die(g)*.61+(g.heavy?.12:g.dart?-.29:0);
 }
 g.warning=g.runTime<=g.runAt+.47&&g.runTime>g.runAt?.01+clamp((g.runAt+.47-g.runTime)/.47):0;
 const progress=(g.runAt-g.runTime)/g.runLength;
 if(run>g.runAt&&g.runTime<=g.runAt){ping(g,'burst');g.kick=1}
 g.rush=progress>=0&&progress<1?sin(progress*PI):0;
 g.lean+=((g.assist?-g.direct*.81:axis)-g.lean)*min(1,dt*9);
 g.pull+=((down?1:0)-g.pull)*min(1,dt*14);
 const control=clamp(-g.direct*g.lean);
 const powerUp=(g.assist?.22:.54)*g.rush*g.strength*(1-.55*control);
 const effort=g.assist?.26:.42;
 const load=down?effort*g.strength*(1-.4*control):-.61-.13*control;
 g.tension=clamp(g.tension+(load+powerUp-(g.tension-.51)*.24)*dt);
 g.red=g.tension>.94?g.red+dt:max(0,g.red-dt*2.8);
 g.slack=g.tension<.1?g.slack+dt:max(0,g.slack-dt*2);
 if(g.red>(g.assist?1.04:.41)){lost(g,'线绷得太紧了，红区要松手');return}
 if(g.slack>(g.assist?2.65:1.74)){lost(g,'线松太久了，按住再收线');return}
 g.net=g.tension>.23&&g.tension<.805;
 g.showGuard=max(0,g.showGuard-dt);
 // Reward counter-steering only once per rush and cap scoring to prevent
 // farming points by keeping a fish on the line.
 if(!g.assist&&g.guarded!==g.runIndex&&control>.74&&g.net&&g.rush>.76){
   g.guarded=g.runIndex;g.showGuard=.66;
   g.blocks++;g.bonus=min(4,g.blocks)*12;
   g.line=max(0,g.line-.52);
   ping(g,'guard');
 }
 const reel=(g.net?5.45:2.18)*(1+.24*control+(g.assist?.29:0))*(g.accurate?1.09:1)/g.strength;
 const back=(down?0:.17)+g.rush*(1.06+.26*power)*(1-.46*control);
 g.line=clamp(g.line+(back-(down?reel:0))*dt,0,g.open+3.5);
 const progressLine=clamp(g.line/g.open,0,1.22);
 g.flank+=(g.direct*(1.05+1.44*g.rush)-g.flank)*min(1,dt*2.7);
 g.x=g.originX*progressLine+g.flank*clamp(progressLine*2.4)+.17*sin(g.age*6);
 g.d=1.78+(g.originD-1.78)*progressLine;
 g.kick=max(0,g.kick-1.19*dt);
 if(g.line<=0){take(g);return}
 if(g.age>(g.assist?37:27))lost(g,'鱼游进了芦苇，试着在绿区收线');
}
export function stepCast(g,mask){
 if(g.over)return;
 const dt=stepSeconds;
 const down=!!(mask&control.action),pressed=down&&!g.button,released=!down&&g.button;
 const axis=+(!!(mask&control.right))-(!!(mask&control.left));
 const cancel=(mask&control.reset)&&!(g.last&control.reset);
 g.button=down;g.last=mask;g.age+=dt;g.elapsed+=dt;
 if(g.race&&g.live){
   g.remaining=Math.max(0,g.remaining-dt);
   if(g.remaining<.0001&&g.phase!=='land'&&g.phase!=='catch'){finish(g);return}
 }
 if(g.phase==='ready'||g.phase==='load'){
  setBearing(g,g.aim+axis*dt*(g.phase==='load'?.425:.69));
  if(g.phase==='ready'&&pressed){
   enter(g,'load');g.live=true;g.distance=castNear;ping(g,'load');
  }
  if(g.phase==='load'){
    if(cancel){enter(g,'ready');g.power=0;return}
    const travel=g.age/(g.assist?1.84:1.36);
    g.power=1-abs(1-travel%2);
    g.distance=castNear+g.power*(castFar-castNear);
    if(released){
      g.casts++;gradeCast(g);enter(g,'cast');ping(g,'cast');
    }
  }
  return;
 }
 switch(g.phase){
 case 'cast':
  if(g.age>=g.flight){enter(g,'wait');ping(g,'splash')}
  break;
 case 'wait':{
  if(pressed||cancel){lost(g,'提早了！等鱼漂下沉、出现金色提示');break}
  const from=g.age-g.tease;
  g.nibble=from<0||from>=g.bites*.88?0:max(0,sin(2*PI*(from%.88)/.62))*(from%.88<.31?1:0);
  if(g.age>=g.strikeAt){enter(g,'bite');g.nibble=0;ping(g,'bite')}
  break;
 }
 case 'bite':
  if(pressed)strike(g);
  else if(g.age>=g.window)lost(g,'错过了，金圈出现时按下提竿');
  break;
 case 'fight':battle(g,dt,axis,down);break;
 case 'lost':
  if(g.age>1.75||pressed&&g.age>.21)reset(g);
  break;
 case 'land':
  if(g.age>1.02){enter(g,'catch');ping(g,'show')}
  break;
 case 'catch':
  if(pressed&&g.age>.12||g.race&&g.age>=2.24){
    if(g.race&&g.remaining<=.0001)finish(g);else reset(g);
  }
  break;
 }
}
