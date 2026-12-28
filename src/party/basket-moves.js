// The room, the local simulation and the skeleton all use the same action
// clock. Lengths are seconds, offsets are metres in a player-facing frame.
export const layup=Object.freeze({first:.17,plant:.4,lift:.49,release:.75,land:1.10});
export const dunk=Object.freeze({plant:.333,lift:.417,release:55/60,land:1.35,reach:.352,cost:32});
export const jumper=Object.freeze({lift:.159,setPoint:.216,release:20/60,land:.61,hold:.578});
export const releaseTime=jumper.release;
export const greenWindow=Object.freeze({start:.58,end:.765});
export function timing(t){
  if(t<.17)return '';
  return t<greenWindow.start?'early':t>greenWindow.end?'late':'green';
}
export const releaseAt=Object.freeze({jump:releaseTime,layup:layup.release,float:.38,dunk:dunk.release});
export const duration=Object.freeze({
  set:1.08,jump:.87,layup:1.23,float:.76,dunk:1.53,cross:.4,spin:.59,back:.43,fake:.44,
  block:.72,board:.63,reach:.34,slide:.33
});
export const dribbleMoves=['cross','spin','back','fake'];
export const moveName=Object.freeze({
  layup:'三步上篮',float:'抛投',jump:'跳投',cross:'变向',spin:'转身',back:'后撤步',
  set:'绿区松手',dunk:'双手扣篮',fake:'假投',block:'封盖',board:'篮板',reach:'抢断',slide:'滑步'
});
const {min,max,sin,PI}=Math;
export const mix=(a,b,u)=>a+(b-a)*u;
export function ease(t,a,b){
  const u=min(1,max(0,(t-a)/(b-a)));
  return u*u*(3-2*u);
}
export function jumpHeight(move,t){
  const arc=(begin,end,h)=>{
    const u=min(1,max(0,(t-begin)/(end-begin)));
    return h*4*u*(1-u);
  };
  switch(move){
    case 'layup':return arc(layup.lift,layup.land,.495);
    case 'dunk':return arc(dunk.lift,dunk.land,1.245);
    case 'float':return arc(.145,.664,.336);
    case 'jump':return arc(jumper.lift,jumper.land,.321);
    case 'block':return arc(.085,.654,.514);
    case 'board':return arc(.063,.536,.409);
    case 'back':return arc(.092,.351,.104);
    default:return 0;
  }
}
// The long first step, the shorter plant and a nearly constant horizontal
// velocity in the air. Travel is normalised to 1 at the release frame.
export function layupTravel(t){
  const {first,plant,lift,release,land}=layup;
  if(t<first)return .334*t/first;
  if(t<plant)return mix(.334,.681,(t-first)/(plant-first));
  if(t<lift)return mix(.681,.762,(t-plant)/(lift-plant));
  return .762+.238*(min(t,land)-lift)/(release-lift);
}
export function dunkTravel(t){
  const u=min(t/dunk.release,1);
  return u*(1.548-.548*u);
}
export function dribbleChoice(input){
  if(input.y<-.48)return 'back';
  if(input.y>.48&&Math.abs(input.x)<.45)return 'spin';
  return 'cross';
}
export function shootingHand(p){return p.motion==='layup'||p.motion==='float'?p.side:1}
export function bounceHeight(beat){
  return 1-(2*(beat%1)-1)**2;
}
export const fakeRise=t=>ease(t,0,.185)*(1-ease(t,.22,duration.fake));

// The ball remains attached to the original dribble when a move begins.
// The cached local point means a tap on a low bounce cannot snap to the chest.
export function pocket(p){
  const {motion:m,mt:t,hand:h,side:s}=p;
  const high=bounceHeight(p.beat),run=min(1,p.speed/5.8);
  let x=h*(.414+.038*run),y=.122+(.88-.145*run)*high,z=-.226-run*.202;
  if(!m)return {x,y,z};
  const u=t/duration[m];
  if(m==='board'&&p.hasBall){
    const catchBall=ease(t,p.caught,p.caught+.12),down=ease(t,.312,duration.board);
    return {
      x:mix(p.fromX,.409*h*down,catchBall),
      y:mix(p.fromY,mix(2.003+jumpHeight(m,t),1,down),catchBall),
      z:mix(p.fromZ,-.264-.122*sin(down*PI),catchBall)
    };
  }
  if(m==='dunk'){
    const gather=ease(t,0,.24),stretch=ease(t,.312,.734),slam=ease(t,.735,dunk.release);
    x=mix(p.fromX,0,gather);
    z=mix(p.fromZ,-.406,gather)+.244*stretch-.19*slam;
    y=mix(p.fromY,.992,gather)+1.075*stretch-.123*slam+jumpHeight(m,t);
    return {x,y,z};
  }
  if(m==='jump'){
    // Pick up a low dribble before raising it. A charged shot is already
    // in the shooting pocket and must never dip back into the gather.
    const gather=ease(t,0,.138);
    const up=ease(t,.073-.058*p.load,jumper.setPoint+.025);
    const extend=ease(t,jumper.setPoint-.02,jumper.release+.041);
    x=mix(mix(p.fromX,.128,gather),.139,up)-.018*extend;
    y=mix(mix(p.fromY,max(1.153,p.fromY),gather),1.64,up)+.347*extend+jumpHeight(m,t);
    z=mix(mix(p.fromZ,-.399,gather),-.33,up)-.079*extend;
    return {x,y,z};
  }
  if(m==='layup'||m==='float'){
    const driven=m==='layup',reach=shootingHand(p);
    const gather=ease(t,0,driven?.18:.15);
    const lift=ease(t,driven?.305:.103,releaseAt[m]);
    const close=driven?ease(t,.21,.412):0;
    x=mix(mix(p.fromX,reach*(driven?.254:.104),gather),reach*(driven?.295:.202),lift);
    y=mix(mix(p.fromY,1.213-.129*close,gather),driven?2.003:1.995,lift)+jumpHeight(m,t);
    z=mix(mix(p.fromZ,driven?-.39:-.443,gather),driven?-.291:-.329,lift);
    return {x,y,z};
  }
  if(m==='set'){
    x=.128;y=1.086+.248*ease(u,.112,.612);z=-.399;
  }else if(m==='fake'){
    const rise=fakeRise(t);
    x=mix(.411*h,.1*h,rise);y=mix(.987,1.735,rise);z=mix(-.29,-.444,rise);
  }else if(m==='cross'){
    // Throw the ball low across the toes, receiving it with the opposite hand.
    const offset=h===s?.062*s:h*.47;
    x=mix(offset,.49*s,ease(u,.198,.765));
    y=.122+.731*(1-sin(PI*u));z=-.36-.195*sin(PI*u);
  }else if(m==='spin'){
    x=mix(h*.389,s*.427,ease(u,.223,.711));
    y=.122+.816*(1-sin(PI*u));z=-.238-.157*sin(PI*u);
  }else if(m==='back'){
    x=h*.409;y=.122+.85*(1-sin(PI*min(1,u*1.7)));z=-.326;
  }else return {x,y,z};
  const attach=ease(u,0,.22);
  return {x:mix(p.fromX,x,attach),y:mix(p.fromY,y,attach),z:mix(p.fromZ,z,attach)};
}
export function positionBall(b,p){
  const hand=pocket(p),sin=Math.sin(p.yaw),cos=Math.cos(p.yaw);
  b.x=p.x+hand.x*cos+hand.z*sin;
  b.z=p.z+hand.z*cos-hand.x*sin;
  b.y=hand.y;
}
