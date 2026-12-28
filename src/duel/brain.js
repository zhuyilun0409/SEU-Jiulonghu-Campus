import {quick,evadeTicks,canFollowUp} from './powers.js';
import {canShed} from './trials/relics.js';

// The CPU sees gestures, released projectiles and visible effects. It never
// reads queued inputs or the player's cooldowns. Difficulty affects reaction
// time, initiative and mistakes, never damage, ammunition or invulnerability.
const profiles=[
  {delay:29,interval:12,respond:.28,interrupt:.18,wait:70,pursuit:.31,counter:0},
  {delay:20,interval:8,respond:.57,interrupt:.47,wait:41,pursuit:.71,counter:.36},
  {delay:13,interval:6,respond:.81,interrupt:.74,wait:20,pursuit:.94,counter:.82}
];
export function rivalPlan(seed,rank){
  return {seed:seed>>>0,level:profiles[rank],think:0,seen:-1,respond:-1,next:43-10*rank,
    plan:0,attempts:0,reactions:0,follow:0,lastStep:-200};
}
function roll(b){
  b.seed=(Math.imul(b.seed,1664525)+1013904223)>>>0;
  return b.seed/4294967296;
}
export function decide(game){
  const b=game.bot,p=b.level,t=game.tick,[them,me]=game.fighters;
  if(t<b.think||me.out)return;
  b.think=t+p.interval;
  const can=i=>!me.cd[i]&&!me.step&&!(i===3&&me.jam)&&!(i===4&&me.anchor)&&(!me.action||i===4&&!me.action.slot)&&
    (!me.recovery||i===4||me.kit[i].escape)&&(!me.lock||me.kit[i].escape);
  function reaction(slot){
    b.respond=-1;b.reactions++;b.next=t+(slot===4?32:22);
    return {slot,side:slot===4?(roll(b)<.5?-1:1):0};
  }
  if(them.step&&t-b.lastStep>36){
    b.lastStep=t;
    if(roll(b)<p.counter)b.follow=t+p.delay+4;
  }
  if(me.lock){
    if(canShed(me)&&!me.step&&!me.cd[4]&&roll(b)<p.pursuit)return reaction(4);
    if(me.kit[3].escape&&can(3)&&roll(b)<p.pursuit)return reaction(3);
    return;
  }
  const incoming=game.bolts.find(s=>s.from===0);
  const threat=incoming||them.action;
  if(threat&&threat.serial!==b.seen){
    b.seen=threat.serial;
    const chance=p.respond*(threat.slot===0 ? .26 : threat.move.damage>=20 ? 1.14 : 1);
    b.respond=threat.move.damage&&roll(b)<chance?threat.start+p.delay+Math.floor(roll(b)*6):-1;
    b.plan=roll(b);
  }
  if(threat&&b.respond>=0&&t>=b.respond&&t<=threat.due&&!me.phase){
    const remaining=threat.due-t;
    const clear=threat.slot&&threat.at-t>quick.wind+quick.reach&&!them.shield&&!them.phase;
    if(clear&&b.plan<p.interrupt&&can(0))return reaction(0);
    if(!me.shield){
      if(me.kit[3].kind==='ward'&&can(3)&&remaining>=10&&remaining<=26&&(me.cd[4]||b.plan<.55))return reaction(3);
      if(me.kit[3].escape&&can(3)&&remaining<=22&&(me.cd[4]||b.plan<.36))return reaction(3);
      if(me.kit[3].kind==='push'&&can(3)&&incoming&&remaining>=14)return reaction(3);
      if(remaining<=evadeTicks&&can(4))return reaction(4);
      if(can(4)&&remaining<=36)return;
    }
  }
  if(me.action||me.step||me.recovery)return;
  const caught=them.lock&&roll(b)<p.pursuit;
  if(b.follow&&t>=b.follow){
    if(t-b.follow<25)b.next=t;
    b.follow=0;
  }
  if(t<b.next&&!caught)return;
  const trait=me.kit[3].kind;
  let slot=-1;
  if(caught){
    const link=i=>can(i)&&canFollowUp(me.kit[i],them.lock,0);
    if(link(3)&&['nova','storm'].includes(me.kit[3].kind))slot=3;
    else if(link(2))slot=2;
    else if(link(3))slot=3;
    else if(can(2))slot=2;
    else if(can(0))slot=0;
  }
  if(slot<0){
    if(can(3)&&(
      trait==='ward'&&me.hp<65||trait==='boost'&&me.hp<85||
      trait==='push'&&incoming||
      trait==='reflect'&&incoming&&incoming.slot>0||
      trait==='recharge'&&(me.palms<2||me.cd[1]>35||me.cd[2]>35)||
      trait==='jam'&&them.cd[3]<30||
      trait==='anchor'&&!them.phase&&!them.step||
      trait==='pierce'&&(them.shield||caught)||
      me.kit[3].damage>0&&b.attempts>2&&!them.phase))slot=3;
    else if(can(1)&&!them.resist&&!them.shield&&roll(b)<.83)slot=1;
    else if(can(2)&&them.phase<24)slot=2;
    else if(can(0))slot=0;
  }
  if(slot<0)return;
  b.attempts++;
  b.next=t+p.wait+me.kit[slot].wind+Math.floor(roll(b)*25);
  return {slot};
}
