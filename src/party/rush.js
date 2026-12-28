import {rushLength,laneWidth,stageAt} from './rush-route.js';
import {collectPose,rushBody,touchesPickup,magnetRange,slideTime} from './rush-contact.js';

const {min,max,abs,exp,sin}=Math;
const clamp=(x,a,b)=>max(a,min(x,b));
export const rushTick=1/60;
export const rushLimits=Object.freeze({normal:104,late:87});
export {slideTime};
export const bikeTime=7.5,coffeeTime=6,windTime=1.35,chain=12;
export const creditTime=8,watchTime=4,wingTime=3.85,wingHeight=3.22;
export const powerNames=Object.freeze({bike:'单车加速',coffee:'早八咖啡',card:'双倍学分',watch:'慢时怀表',wing:'折纸飞翼'});
export const isPower=kind=>Object.hasOwn(powerNames,kind);
const gifts={66:'card',289:'watch',396:'wing',554:'card',636:'watch',845:'wing',1036:'card'};
const gravity=23,leap=7.92;
const clearance={hurdle:.68,stack:1.63,student:1.84};
const depth={student:.44,stack:.54,hurdle:.31,banner:.31};
const random=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
export const rushKey=course=>course==='late'?'rushLate':'rushNormal';
export function classClock(g){
  const seconds=max(0,8*3600+Math.floor(g.elapsed+g.penalty-g.duration+1e-7));
  return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(x=>String(x).padStart(2,'0')).join(':');
}
// Every beat describes all three lanes. The entrance teaches one gesture at
// a time. Later rows are mirrored/varied per run and keep a ground exit or
// provide one clear action across the whole width. No obstacles on turns.
const patterns=[
  ['.SS','SS.','S.S'], ['.BS','SB.','.SB','BS.'], ['S.H','H.S','.HS','SH.'],
  ['HHH','BBB'], ['.TS','ST.','.ST','TS.'], ['.BH','HB.','B.H','H.B'],
  ['HSH','BSB','SHB','BHS'], ['.SS','SS.','S.S']
];
const kinds={S:'student',H:'hurdle',B:'banner',T:'stack'};
const beats=[
  [32,'.S.'],[66,'HHH'],[99,'BBB'],[137,'ST.'],[169,'bike'],[201,'.SS'],[226,'SH.'],
  [289,'coffee'],[316],[343],[370],[396],[422],[448],[474,'bike'],[502],[528],[554],[580],[606],
  [636,'coffee'],[660],[685],[710],[735],[758,'bike'],[845],[893],[920],[944],
  [965,'coffee'],[988],[1012],[1036,'bike'],[1063],[1089]
];
// Secondary crossings go on the *second* stride after the previous
// encounter. Keep the sharp turns, the fountain and the choice of gifts
// unobstructed. The extra random stream must not reroll the main course.
const crossings=new Set([66,99,137,201,289,316,370,448,528,580,636,710,944,1012,1089]);
const peakCrossings=new Set([169,226,343,396,422,474,502,554,606,685,735,965,1036,1063]);
export const rushSwatch=(style,outfit)=>(style+outfit*5)%12;
function classmates(flow,objects,lines,d,gap,late){
  const blocked=[-1,0,1].filter(l=>l!==gap);
  const first=d<=32;
  const pair=first||flow()<(late?.56:.28)?blocked[flow()<.5?0:1]:null;
  const looks=new Set(),colors=new Set();
  const nextLook=n=>{
    let look=Math.floor(flow()*n);
    while(looks.has(look))look=(look+1)%n;
    looks.add(look);return look;
  };
  for(const lane of blocked){
    const paired=lane===pair,same=d===11||!first&&flow()<.34;
    for(const offset of paired?[-.19,.19]:[0]){
      const style=nextLook(paired||first?6:10);
      const entering=!paired&&lane!==0&&!first&&!same&&style<8&&flow()<.5;
      let outfit=Math.floor(flow()*4);
      while(colors.has(rushSwatch(style,outfit)))outfit=(outfit+1)%4;
      colors.add(rushSwatch(style,outfit));
      objects.push({kind:'student',wave:true,d,lane,trail:gap,style,offset,same,entering,outfit});
    }
  }
  lines.push({d,code:['.SS','S.S','SS.'][gap+1],lane:gap,action:'clear',wave:true});
}
function routeItems(seed,course){
  const rng=random(seed),objects=[],lines=[],pick=list=>list[Math.floor(rng()*list.length)];
  const flow=random(seed^0x72ab43d9),late=course==='late';
  const mirror=rng()<.5;
  let from=0,previous=0,pattern=0;
  // At peak hour, overtake the first walkers on the starting rail.
  // No input is needed until the first turn at 32 m.
  if(late)classmates(flow,objects,lines,11,0,late);
  for(const [i,[d,fixed]] of beats.entries()){
    let code=fixed;
    const item=code==='bike'||code==='coffee';
    if(!code){
      const options=patterns[(pattern+Math.floor(rng()*3))%patterns.length];
      pattern++;code=pick(options);
      if(course==='late'&&i%4===2)code=pick(patterns[6]);
    }
    if(d===422||course==='late'&&d===920)code='STS';
    if(!item&&mirror)code=code.split('').reverse().join('');
    const lanes=[-1,0,1];
    const exits=item?lanes:lanes.filter(l=>code[l+1]==='.');
    let safe=item?i===4?0:pick(lanes.filter(l=>l!==from)):
      i===3?0:exits.length?pick(exits):pick(lanes.filter(l=>code[l+1]!=='S'));
    const wave=crossings.has(d)||late&&peakCrossings.has(d);
    // Never demand two swipes followed by a third gesture on adjacent
    // beats. A compulsory vertical action has a nearer valid approach.
    if(wave&&!item&&!exits.length&&abs(safe-from)===2)safe=code[from+1]==='S'?0:from;
    const action=item?code:kinds[code[safe+1]]||'clear';
    if(!i){
      rng(); // The original first row drew one outfit from the main stream.
      classmates(flow,objects,lines,d,safe,late);
    }else if(item)objects.push({kind:code,d,lane:safe});
    else if(code==='BBB')objects.push({kind:'banner',d,lane:0,wide:true});
    else{
      const seen=new Set();
      for(const lane of lanes){
        const kind=kinds[code[lane+1]];
        if(!kind)continue;
        let style=Math.floor(rng()*8);
        while(seen.has(style))style=(style+1)%8;
        if(kind==='student')seen.add(style);
        objects.push({kind,d,lane,style,trail:safe});
      }
    }
    // Badges draw a readable line through the gap or an arc above a hurdle.
    const fork=d===893;
    const start=d===845||fork?previous+5:max(previous+5,d-21),n=Math.floor((d-start)/3.65);
    // A turn between two groups is at most one lane. Line up early for
    // jumps and ducks. On a straight, step out and back around a group.
    let via=safe;
    if(wave){
      if(abs(from-safe)===2)via=0;
      else if(item||action==='clear'){
        if(from===safe)via=from===0?(flow()<.5?-1:1):0;
        else if(flow()<.5)via=from;
      }
    }
    for(let j=0;j<=n;j++){
      if(item&&j===n)break;
      // Leave a whole beat for each lane change. No medals suspended
      // between two rails: a player can stay centered on every pickup.
      const t=j/n,x=d===845||fork?(j<2?from:j>n-3?safe:0):
        j<=2?from+clamp(via-from,-j,j):via+clamp(safe-via,2-j,j-2);
      const delta=(d-start)*(1-t);
      if(wave&&j===2)classmates(flow,objects,lines,d-delta,via,late);
      if(gifts[d]&&j===(gifts[d]==='wing'?1:0)){
        objects.push({kind:gifts[d],d:d-delta,lane:x});continue;
      }
      if(fork&&j>=4&&j<=6){
        // One open stretch after the fountain. No barrier can mask a
        // branch, and even a bicycle has time to return to the middle.
        if(j===5)objects.push({kind:'watch',d:d-delta,lane:-1},{kind:'wing',d:d-delta,lane:1});
        continue;
      }
      const h=action==='stack'?2.08*max(0,1-(delta/10)**2):
        action==='hurdle'?1.14*max(0,1-(delta/6)**2):action==='banner'?-.35*max(0,1-delta/6):0;
      objects.push({kind:'badge',d:d-delta,lane:x,y:.88+h});
    }
    if(i)lines.push({d,code,lane:safe,action});
    previous=d;from=safe;
  }
  // One last pass before the turn. The approach to the entrance is clear.
  const last=from===0?(flow()<.5?-1:1):0;
  classmates(flow,objects,lines,1104,last,late);
  for(let d=1096;d<rushLength-5;d+=4)
    objects.push({kind:'badge',d,lane:d<1100?from:d<=1104?last:0,y:.88});
  objects.sort((a,b)=>a.d-b.d);
  return {objects,lines};
}
export function rushSolo({student,course='normal',seed=Math.floor(Math.random()*65536)}){
  if(!Object.hasOwn(rushLimits,course))throw Error('未知早八时段');
  const p={...student,index:0,results:[],points:0,d:0,speed:0,lane:0,target:0,side:0,
    y:0,vy:0,jumps:0,air:0,land:0,slide:0,drop:false,repeat:false,boost:0,magnet:0,wind:0,
    pocket:'',credit:0,focus:0,glide:0,glideStart:0,glideTotal:0,airBadges:0,extra:0,magnetic:0,
    cards:0,creditGain:0,flights:0,watches:0,
    hurt:0,brake:0,hits:0,saves:0,bikes:0,badges:0,clears:0,streak:0,best:0,finish:0};
  return {mode:'rush',kind:'rush',course,seed,phase:'ready',round:0,left:3,duration:rushLimits[course],
    players:[p],elapsed:0,penalty:0,queue:[],stage:0,first:0,arrival:0,
    signal:'',signalTime:0,pickup:0,power:'',powerTime:-1,...routeItems(seed,course)};
}
export function rushInput(g,actions){
  if(g.phase!=='live')return;
  for(const action of actions){
    if(g.queue.length<6&&['left','right','jump','duck','use'].includes(action))g.queue.push(action);
  }
}
function play(g,text,seconds=.77){g.signal=text;g.signalTime=seconds}
function startJump(p){
  if(p.jumps>=2||p.drop)return;
  // Store a very quick double tap until the first leg has gained height.
  // A duration that is decremented here can expire one tick too early.
  if(p.jumps===1&&p.air<.14){p.repeat=true;return}
  // Quick taps should reach the same stack as a deliberately spaced pair.
  // The compensated launch never beats a well-timed jump at the apex.
  p.vy=p.jumps?7.65+1.15*clamp((.265-p.air)/.115,0,1):leap;
  p.jumps++;p.slide=p.land=0;p.repeat=false;p.air=0;
}
function runningSpeed(course,d,bike,wind){
  return (9.35+3.65*d/rushLength+(course==='late'?.6:0))*(bike?1.52:1)*(wind?1.075:1);
}
// Lay a second, steerable line in the air. Measure spacing in seconds so
// the glider still works when the last seconds of a bike boost run out.
function unfold(g,p){
  p.glideStart=p.y;p.glideTotal=wingTime;p.flights++;
  p.slide=p.land=p.vy=p.air=0;p.jumps=1;p.drop=p.repeat=false;
  const lane=p.target,other=lane?0:g.seed%2?-1:1;
  let d=p.d,v=p.speed,j=0;
  const gain=1-exp(-5.5*rushTick);
  for(let i=1;j<9&&i*rushTick<=wingTime;i++){
    const t=i*rushTick;
    v+=(runningSpeed(g.course,d,p.boost>t,p.wind>t)-v)*gain;
    d+=v*rushTick;
    if(d>=rushLength-2)break;
    if(t>=.55+.31*j){
      g.objects.push({kind:'badge',d,lane:j>=3&&j<=5?other:lane,y:wingHeight+.88,air:true});j++;
    }
  }
  p.glide=p.glideTotal;
  g.objects.sort((a,b)=>a.d-b.d);
  play(g,'折纸飞翼 · 空中银杏章 +'+(p.credit?40:20),1.35);
}
function landingTime(g,p){
  // The last aerial medal may have just triggered a tailwind. Predict
  // from the actual speed now, not from the speed at takeoff.
  let d=p.d,v=p.speed;
  const arrivals=[],gain=1-exp(-5.5*rushTick);
  for(let i=1;p.air+i*rushTick<=wingTime+1.75;i++){
    const t=i*rushTick,previous=d;
    v+=(runningSpeed(g.course,d,p.boost>t,p.wind>t)-v)*gain;
    d+=v*rushTick;
    const row=g.lines.find(row=>row.d>previous&&row.d<=d&&!isPower(row.action));
    if(row)arrivals.push(p.air+t-(d-row.d)/v);
  }
  // Prefer a clear half second on both sides of touchdown. At bicycle
  // speed multiple groups can fit in that window. Choose the widest
  // available gap instead of blindly extending onto the following group.
  let best=-Infinity,land=wingTime,result=land;
  for(const t of [...arrivals,Infinity]){
    const room=t-land;
    if(room>best){best=room;result=land}
    if(room>=.55)break;
    land=max(wingTime,t+.47);
    if(land>wingTime+1.15)break;
  }
  return result;
}
function activate(g,p){
  if(!p.pocket||p.glide||p.focus||p.brake)return;
  if(p.pocket==='wing')unfold(g,p);
  else{
    p.focus=watchTime;p.watches++;
    play(g,'慢时怀表 · 全场半速',1.32);
  }
  p.pocket='';
}
function fold(g,p){
  p.glide=0;
  for(let i=g.first;i<g.objects.length;i++){
    const o=g.objects[i];
    if(o.air&&!o.done)o.done=o.missed=true;
  }
}
function fly(g,p,dt){
  if(p.air<3.18&&p.air+dt>=3.18){
    p.glideTotal=landingTime(g,p);p.glide=p.glideTotal-p.air;
  }
  p.glide=max(0,p.glide-dt);p.air+=dt;
  const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
  const height=(p.glideStart+(wingHeight-p.glideStart)*ease(p.air/.41))*ease(p.glide/.58);
  p.vy=(height-p.y)/dt;p.y=height;
  if(!p.glide){fold(g,p);p.vy=p.jumps=p.air=0;p.land=.19}
}
function move(g,p,dt){
  for(const action of g.queue){
    if(action==='left'||action==='right')p.target=clamp(p.target+(action==='left'?-1:1),-1,1);
    if(action==='jump'&&!p.glide)startJump(p);
    if(action==='duck'){
      if(p.glide)fold(g,p);
      p.repeat=false;
      if(p.jumps){p.vy=min(-12,p.vy);p.drop=true}
      else p.slide=slideTime;
    }
  }
  g.queue.length=0;
  if(p.repeat&&p.air>=.14)startJump(p);
  for(const k of ['slide','land','brake','hurt','boost','magnet','wind','credit'])p[k]=max(0,p[k]-dt);
  if(p.glide)fly(g,p,dt);
  else if(p.jumps){
    p.air+=dt;
    p.y+=(p.vy-.5*gravity*dt)*dt;p.vy-=gravity*dt;
    if(p.y<=0){
      if(p.drop)p.slide=slideTime;
      p.vy=p.jumps=p.y=p.air=0;p.land=.19;p.drop=p.repeat=false;
    }
  }
  const before=p.lane;
  p.lane+=clamp((p.target-p.lane)*(1-exp(-dt*17)),-dt*7.1,dt*7.1);
  if(abs(p.lane-p.target)<.002)p.lane=p.target;
  p.side+=((p.lane-before)/dt-p.side)*(1-exp(-dt*13));
  const speed=runningSpeed(g.course,p.d,p.boost,p.wind)*(p.brake?.27:1);
  p.speed+=(speed-p.speed)*(1-exp(-dt*(p.brake?14:5.5)));
  p.d=min(rushLength,p.d+p.speed*dt);
}
// Walkers approach along their own lanes. The exact same trajectory drives
// drawing, warnings and collision. They never cut across the last free lane.
export function rushDistance(o,p){
  const d=o.d-p.d;
  if(o.kind!=='student')return d;
  // Distant groups stay in their own block even on a long straight.
  // Both directions meet the runner at the exact mark on the trail.
  const rate=o.style>=8?.32:o.style>=6?.217:.116;
  return d+(o.same?-1:1)*rate*16*Math.tanh(d/16)+(o.offset||0)*1.25;
}
export function rushLane(o,p){
  if(o.kind!=='student')return o.lane;
  const d=o.d-p.d,near=clamp((3.3-d)/3.3,0,1);
  if(o.offset)return o.lane+o.offset+.023*sin(d*.31+o.style);
  const side=o.lane||Math.sign(sin(o.style+1));
  const t=o.entering?clamp((d-8)/15,0,1):0;
  return o.lane+.057*sin(d*.31+o.style)+side*(.115*near*near+.64*t*t*(3-2*t));
}
const reach=o=>o.kind==='student'&&o.style>=8?.84:depth[o.kind];
export function hazard(o){
  return ['student','hurdle','stack','banner'].includes(o.kind);
}
function nextCueObject(g,p){
  for(let i=g.first;i<g.objects.length;i++){
    const o=g.objects[i];
    if(o.d>p.d+max(19,p.speed*1.53))break;
    if(o.done||o.d<p.d||o.kind==='badge')continue;
    if(isPower(o.kind)&&o.kind!=='bike'&&o.kind!=='coffee')continue;
    if(o.kind==='bike'||o.kind==='coffee'||o.wide||abs(o.lane-p.target)<.5)return o;
  }
}
// On a bike the player can slow from 18 to 12 m/s between the jump
// prompt and the boxes. Preview the same acceleration up to that row,
// including the remaining duration of existing boosts.
function timeToRow(g,p,row){
  let d=p.d,v=p.speed;
  const gain=1-exp(-5.5*rushTick);
  for(let i=1;i<=120;i++){
    const t=i*rushTick;
    v+=(runningSpeed(g.course,d,p.boost>t,p.wind>t)-v)*gain;
    d+=v*rushTick;
    if(d>=row)return t-(d-row)/v;
  }
  return 2;
}
// Use the line of badges for directions when there is more than one
// possible exit. Stop prompting as soon as the whole obstacle is cleared
// by the current arc. A queued second tap should not ask for a third.
export function rushCue(g,p){
  if(g.phase!=='live'||p.brake)return;
  const h=nextCueObject(g,p);
  if(!h)return;
  const speed=max(6,p.speed),eta=timeToRow(g,p,h.d),kind=h.kind;
  if(p.glide>eta+.34)return;
  const item=kind==='bike'||kind==='coffee';
  // With a group right behind a mixed row, use the open lane instead
  // of asking for a jump followed by two very fast swipes.
  const align=!item&&kind!=='student'&&!h.wide&&h.trail!==p.target&&
    g.lines.some(row=>row.wave&&row.d>h.d&&row.d-h.d<16&&abs(row.lane-p.target)===2);
  if(item||kind==='student'||align){
    if(!item&&(p.repeat||p.jumps===2)&&eta<.45&&
      (p.repeat||p.y+p.vy*eta-.5*gravity*eta*eta>clearance.student))return;
    const lane=(item?h.lane:h.trail)-p.target;
    if(!lane)return;
    // Don't send the player back into the previous group while they're
    // still threading the gap, even if the next row is already in sight.
    for(let i=g.first;g.objects[i]?.d<h.d;i++){
      const o=g.objects[i];
      if(!o.done&&hazard(o)&&(o.wide||o.lane===p.target+Math.sign(lane)))return;
    }
    const cue=abs(lane)>1?1.26:1.04;
    return {action:lane<0?'left':'right',steps:abs(lane),item:item?kind:null,crowd:h.wave,
      now:eta<=cue,progress:clamp(1-(eta-cue)/1.15,0,1)};
  }
  const margin=depth[kind]/speed;
  const height=t=>p.y+p.vy*t-.5*gravity*t*t;
  if(kind==='banner'){
    if(p.slide>=eta+margin||p.drop)return;
  }else if(p.repeat||p.jumps===2||
      p.jumps&&min(height(max(0,eta-margin)),height(eta+margin))>clearance[kind])return;
  const action=kind==='stack'&&p.jumps===1?'second':kind;
  const cue=kind==='stack'?(p.jumps?.47:.755):kind==='banner'?.57:.51;
  return {action,now:eta<=cue,progress:clamp(1-(eta-cue)/1.15,0,1)};
}
function collide(g,p,o){
  if(p.hurt)return;
  p.streak=p.wind=0;
  if(p.boost>0){
    p.boost=0;p.saves++;p.hurt=1;
    play(g,'单车挡了一次 · 继续跑',1);
  }else{
    p.hits++;p.brake=.72;p.hurt=1.12;g.penalty+=1.5;
    play(g,(o.kind==='student'?'急刹让行':'绊了一下')+'   +1.5 秒',1.12);
  }
}
function collectPower(g,p,o){
  switch(o.kind){
    case 'bike':
      p.boost=bikeTime;p.bikes++;play(g,'单车加速 · 抵挡一次碰撞',1.2);break;
    case 'coffee':
      p.magnet=coffeeTime;play(g,'早八咖啡 · 吸附附近的银杏章',1.3);break;
    case 'card':
      p.credit=creditTime;p.creditGain=0;p.cards++;play(g,'双倍学分 · 银杏章积分 ×2',1.4);break;
    default:
      if(p.pocket){
        o.missed=true;play(g,'已携带'+powerNames[p.pocket]+' · 先用再捡',1.15);return;
      }
      p.pocket=o.kind;play(g,o.kind==='wing'?'收好纸翼 · 可飞过障碍':'收好怀表 · 可放慢时间',1.48);
  }
  g.power=o.kind;g.powerTime=g.elapsed;
}
function resolve(g,p,before,dt){
  const list=g.objects,body=rushBody(p);
  while(g.first<list.length&&list[g.first].d<p.d-4)g.first++;
  for(let i=g.first;i<list.length;i++){
    const o=list[i];
    if(o.d>p.d+magnetRange+.64)break;
    if(o.done)continue;
    const dist=rushDistance(o,p);
    if(!hazard(o)){
      const badge=o.kind==='badge';
      if(!o.pull&&dist<-.8){
        o.done=o.missed=true;
        if(badge&&(!p.glide||o.air))p.streak=0;
        continue;
      }
      if(dist>1.05&&!(badge&&p.magnet))continue;
      const to=collectPose(o,g.elapsed,body),from=collectPose(o,g.elapsed-dt,before);
      if(!touchesPickup(before,body,from,to,!badge)){
        // Coffee draws a nearby medal to the torso. Start only ahead of
        // the player, never through a floor. Award it on actual contact.
        if(badge&&!o.pull&&p.magnet&&dist>0&&!!o.air===!!p.glide&&
            abs(to.y-body.y)<1.26&&Math.hypot(to.x-body.x,to.z-body.z,to.y-body.y)<=magnetRange){
          o.pull={start:g.elapsed,duration:clamp((dist+.36)/max(1,p.speed),.066,.18)};
        }
        continue;
      }
      if(badge){
        if(o.pull)p.magnetic++;
        if(o.air)p.airBadges++;
        const value=o.air?20:10;
        if(p.credit)p.creditGain+=value;
        p.extra+=value*(p.credit?2:1)-10;
        p.badges++;p.streak++;p.best=max(p.best,p.streak);g.pickup=.23;
        if(p.streak%chain===0)p.wind=windTime;
      }else collectPower(g,p,o);
    }else{
      const side=abs(rushLane(o,p)-p.lane)*laneWidth;
      // Take the closest crossing once. A small slab gives every obstacle
      // depth, even on the fastest bike and at a low display frame rate.
      const margin=reach(o);
      if(dist>margin)continue;
      const near=o.wide||side<(o.kind==='student'?.7:1.12);
      const clear=o.kind==='banner'?p.slide>0&&p.y===0||p.glide&&p.y>2.42:p.y>clearance[o.kind];
      if(near&&!clear&&dist>=-margin){o.hit=true;collide(g,p,o)}
      else if(dist>-margin)continue;
      else if(near&&clear&&!p.hurt)p.clears++;
    }
    o.done=true;o.time=g.elapsed;
  }
}
export const collectedScore=p=>p.badges*10+p.extra+p.clears*40+min(p.best,60)*3;
function finish(g,p){
  g.phase='arrival';p.finish=g.elapsed+g.penalty;
  g.onTime=p.finish<=g.duration;
  const early=max(0,g.duration-p.finish);
  p.points=collectedScore(p)+Math.round(early*45)+(g.onTime?500:0);
  p.results.push({pts:p.points,summary:'收集 '+p.badges+' 枚银杏章　·　避障 '+p.clears+' 次'});
}
export function stepRush(g,dt=rushTick){
  const p=g.players[0];
  if(g.phase==='end')return;
  if(g.phase==='ready'){
    g.left=max(0,g.left-dt);
    if(g.left<1e-7){g.phase='live';g.left=g.duration}
    return;
  }
  if(g.phase==='arrival'){
    g.arrival+=dt;p.speed*=exp(-dt*5);p.side*=exp(-dt*8);
    p.y=max(0,p.y-dt*8);p.slide=p.magnet=p.wind=p.hurt=p.brake=p.glide=p.focus=p.credit=0;
    if(!p.y)p.vy=p.jumps=p.air=0;
    if(g.arrival>1.45)g.phase='end';
    return;
  }
  if(g.queue.includes('use'))activate(g,p);
  // Pocket-watch seconds are real seconds. The bell, jumps, boosts and
  // obstacles share the same slower clock, so no race time is lost.
  if(p.focus>0){
    const slow=min(p.focus,dt);p.focus-=slow;
    if(p.focus<1e-8)p.focus=0;
    dt-=slow*.5;
  }
  const before=rushBody(p);
  g.elapsed+=dt;g.signalTime=max(0,g.signalTime-dt);g.pickup=max(0,g.pickup-dt);
  move(g,p,dt);resolve(g,p,before,dt);g.stage=stageAt(p.d);
  g.left=max(0,g.duration-g.elapsed-g.penalty);
  if(p.d>=rushLength)finish(g,p);
}
