// All decisions use integer ticks. The screen, animation speed, touch device,
// campus physics and connection quality never decide a hit.
import {hz,roundSeconds,kit,restorePrefs,palms,restoreTicks,stepTicks,evadeTicks,stepRecovery,quick,controlBonus,followUp} from './powers.js';
import {rivalPlan,decide} from './brain.js';
import {canShed,onEvade,onTrait,edgeActive,empower,extraHit,onHit,recover,onDodge} from './trials/relics.js';

export const disc=7.25,intro=104,intermission=116,post=3.25;
const counters=['lock','phase','boost','ward','reflect','reset','jam','anchor','pierce','resist','recovery','flinch','comboTime','step','flash','slip'];
const body=(id,n)=>({
  id,n,kit:kit(id),x:0,z:n?-post:post,hp:100,
  dodgeSign:1,step:0,flash:0,slip:0,palms,refill:0,hand:0,
  cd:[0,0,0,0,0],queue:null,action:null,motion:null,lock:0,lockDuration:0,boundBy:'',phase:0,boost:0,
  ward:0,reflect:0,reset:0,jam:0,anchor:0,pierce:0,shield:0,resist:0,recovery:0,flinch:0,combo:0,comboTime:0,out:false
});
const stats=()=>({hits:0,dodges:0,absorbed:0,best:0,damage:0,interrupts:0,followUps:0,bonusDamage:0});
function nextRound(g){
  g.fighters=[body(g.hero,0),body(g.rival,1)];
  g.tick=0;g.stage='ready';g.wait=intro;g.freeze=0;g.winner=-1;
  g.bolts=[];g.events=[];
  g.bot=rivalPlan(g.seed+g.round*11957,g.rank);
}
export function duel(prefs={},seed=142){
  const {hero,rival,rank}=restorePrefs(prefs);
  const g={hero,rival,rank,seed:seed>>>0,clock:0,round:1,wins:[0,0],stats:[stats(),stats()],serial:0};
  nextRound(g);return g;
}
export function recordWin(prefs,g){
  if(g.peer||g.localPair||g.drill||g.trial||g.stage!=='done'||g.stored)return;
  const key=g.hero+g.rank,[wins,total]=prefs.record[key]||[0,0];
  prefs.record[key]=[wins+Number(g.winner===0),total+1];g.stored=true;
}
export function facing(a,b){
  const d=Math.hypot(a.x-b.x,a.z-b.z);
  return {x:(b.x-a.x)/d,z:(b.z-a.z)/d,d};
}
function event(g,tag,f,fields={}){
  g.events.push({tag,n:f.n,id:f.id,t:g.clock,x:f.x,z:f.z,...fields});
}
export function skipIntro(g){
  if(g.stage!=='ready')return;
  g.stage='live';g.wait=0;event(g,'begin',g.fighters[0]);
}
// The viewer sees the completed tick. A press now can first be executed
// NEXT tick. Compare that strike to release, not to the later impact.
export function counterCue(g,incoming,seat=0){
  const a=g.fighters[seat],b=g.fighters[1-seat];
  if(a.lock||a.cd[0]&&a.cd[4])return '';
  const start=g.tick+1;
  if(incoming.at>start+quick.wind+quick.reach&&!b.shield&&!b.phase&&
      !a.cd[0]&&a.palms&&!a.action&&!a.step&&!a.recovery)return 'palm';
  if(incoming.due>=start&&incoming.due<start+evadeTicks&&!a.cd[4]&&!a.anchor&&!a.action?.slot)return 'slip';
  return '';
}
export function press(g,slot,side=0,index=0){
  if(!Number.isInteger(slot)||slot<0||slot>4||slot===4&&side!==1&&side!==-1)return false;
  if(!g.peer&&!g.localPair&&g.stage==='ready'&&g.wait<intro-22)skipIntro(g);
  if(g.stage!=='live')return false;
  const f=g.fighters[index];
  if(!f)return false;
  if(slot===3&&f.jam||slot===4&&f.anchor)return false;
  // Only skills can be buffered through the last few frames of recovery.
  // A second dodge or a spent palm never fires later on its own.
  if(slot===0||slot===4){
    if(f.cd[slot]||f.lock&&!(slot===4&&canShed(f))||f.step||f.action&&!(slot===4&&f.action.slot===0)||
      slot===0&&(f.recovery||!f.palms))return false;
    if(f.queue?.slot===4)return false;
    f.queue={slot,side,until:g.tick+1};return true;
  }
  if(f.cd[slot]>10||f.lock>10&&!f.kit[slot].escape||f.queue?.slot===4)return false;
  f.queue={slot,until:g.tick+13};return true;
}
function cast(g,f,cmd){
  if(!cmd)return false;
  const i=cmd.slot;
  if(!(i>=0&&i<5)||f.out||f.cd[i]||i===0&&!f.palms)return false;
  if(i===3&&f.jam||i===4&&f.anchor)return false;
  if(f.step>stepRecovery||f.action&&!(i===4&&f.action.slot===0))return false;
  const move=f.kit[i];
  if((f.lock||f.recovery&&i!==4)&&!move.escape&&!(i===4&&canShed(f)))return false;
  if(i===4){
    if(Math.abs(cmd.side)!==1)return false;
    if(g.trial)onDodge(g,f);
    f.cd[4]=move.cd;f.dodgeSign=cmd.side;
    f.step=stepTicks;f.slip=evadeTicks;f.action=f.motion=null;f.recovery=0;
    event(g,'step',f,{dx:f.dodgeSign*(f.n?-1:1)});return true;
  }
  f.cd[i]=move.cd;
  if(move.escape)f.lock=0;
  if(i===0){
    f.hand=1-f.hand;f.refill=restoreTicks;
    if(--f.palms===0)f.cd[0]=restoreTicks;
  }
  const recovery=i===0?14:['phase','recharge','jam','anchor','pierce'].includes(move.kind)?7:18;
  f.action=f.motion={serial:++g.serial,from:f.n,id:f.id,slot:i,move,hand:f.hand,
    start:g.tick,at:g.tick+move.wind,due:g.tick+move.wind+move.reach,recovery};
  event(g,'cast',f,{slot:i,kind:move.kind});return true;
}
function fire(g,f,b){
  const a=f.action;
  if(!a||a.at>g.tick)return;
  f.action=null;f.recovery=a.recovery;
  const {kind}=a.move;
  if(kind==='ward'){f.shield=a.move.shield??26;f.ward=240}
  else if(kind==='boost')f.boost=300;
  else if(kind==='phase'){f.phase=60;f.lock=0}
  else if(kind==='recharge'){
    // A reset is a tempo tool. It refreshes the palm magazine and gives
    // back part of both combat skills, while leaving the reset itself on CD.
    f.palms=palms;f.refill=0;f.cd[0]=0;
    f.cd[1]=Math.max(0,f.cd[1]-90);f.cd[2]=Math.max(0,f.cd[2]-90);f.reset=120;
  }
  else if(kind==='reflect')f.reflect=120;
  else if(kind==='jam'){
    b.jam=105;
    b.cd[3]=Math.max(b.cd[3],45);
  }
  else if(kind==='anchor')b.anchor=105;
  else if(kind==='pierce')f.pierce=120;
  else if(kind==='push'){
    const before=g.bolts.length;
    g.bolts=g.bolts.filter(s=>s.from===f.n);
    if(g.bolts.length<before)event(g,'repel',f);
  }
  if(g.trial&&a.slot===3)onTrait(g,f);
  if(!a.move.damage){event(g,'trait',f);return}
  // The target is the opponent's fixed post. Its lateral sidestep is the
  // visible evasion, never a way to drift closer or out of the arena.
  const pierce=f.pierce>0&&a.move.damage>0;
  const edge=g.trial&&edgeActive(g,f,a.slot);
  if(pierce&&!edge)f.pierce=0;
  const shot={...a,pierce,x:f.x,z:f.z,toX:0,toZ:b.z,dx:0,dz:f.n?1:-1,damage:a.move.damage+(f.boost?5:0)};
  if(g.trial)empower(g,f,shot,edge);
  g.bolts.push(shot);
  event(g,'release',f,{slot:a.slot,kind});
}
function impact(g,s){
  const f=g.fighters[s.from],b=g.fighters[1-s.from],move=s.move;
  if(b.phase||b.slip){
    g.stats[b.n].dodges++;
    if(g.trial)onEvade(g,b);
    event(g,'evade',b,{x:s.toX,z:s.toZ,id:f.id,kind:move.kind});return;
  }
  // Electronics can catch one skill projectile and send its energy back.
  // Palm shots remain the universal interrupt and cannot be reflected.
  if(s.slot>0&&b.reflect){
    b.reflect=0;
    const returned=Math.min(f.hp,Math.max(1,Math.round(s.damage*.8)));
    f.hp-=returned;b.flash=12;
    const report=g.stats[b.n];report.hits++;report.damage+=returned;
    if(g.trial)recover(g,f);
    event(g,'reflect',b,{toX:f.x,toZ:f.z,source:b.n,damage:returned,slot:3,kind:'reflect'});
    event(g,'impact',f,{id:b.id,source:b.n,damage:returned,absorbed:0,slot:3,kind:'reflect',
      combo:0,follow:false,bonus:0,interrupted:'',dx:0,dz:0});
    return;
  }
  // Test the defender's state on contact, before applying a new bind.
  // A control opener, a palm or a projectile arriving on the expiry tick
  // never earns a follow-up. Keep the existing rapid-hit bonus separate.
  const follow=!s.echo&&followUp(move,b.lock);
  // The small rapid-hit bonus cycles through +0, +1 and +2 as before.
  // Continue counting the chain even if its third hit was the bind.
  const combo=f.combo+1;
  const normal=s.damage+(s.echo?0:(combo-1)%3);
  const pierceBonus=s.pierce?Math.ceil(s.damage*.35):0;
  const base=normal+pierceBonus+(follow?Math.round(s.damage*controlBonus/100):0);
  const barrier=b.shield;
  const amount=base+(g.trial?extraHit(g,f,s,s.pierce?0:barrier,base):0);
  const shattered=!!s.pierce&&barrier>0;
  if(s.pierce){
    b.shield=0;b.ward=0;
    if(shattered)event(g,'shatter',b,{source:s.from,id:f.id,damage:barrier,slot:s.slot,kind:move.kind});
  }
  const absorbed=s.pierce?0:Math.min(barrier,amount);
  const unboosted=Math.min(b.hp,Math.max(0,normal-(s.pierce?0:barrier)));
  b.shield-=absorbed;
  if(!b.shield)b.ward=0;
  g.stats[b.n].absorbed+=absorbed;
  const damage=Math.min(b.hp,amount-absorbed);
  const bonus=damage-unboosted;
  let interrupted='';
  if(damage){
    b.hp-=damage;f.combo=combo;f.comboTime=102;
    const report=g.stats[f.n];
    report.best=Math.max(report.best,combo);report.hits++;report.damage+=damage;
    if(follow){report.followUps++;report.bonusDamage+=bonus}
    const held=move.stun&&!b.resist;
    if(held){
      b.lock=b.lockDuration=move.stun;b.resist=b.lock+108;b.boundBy=f.id;b.step=b.slip=0;b.x=0;
    }
    // Both players release before impacts are resolved. A palm hitting
    // on the release tick cannot retroactively erase a projectile.
    const cut=s.slot===0&&b.action?.slot>0;
    if(held||cut){
      if(cut){
        const {slot,move}=b.action;
        interrupted=move.name;report.interrupts++;
        b.cd[slot]=Math.min(b.cd[slot],Math.round(1.6*hz));
      }
      b.action=b.motion=null;b.recovery=cut?13:0;
      b.queue=null;
    }
    b.flinch=cut?16:s.slot===0?9:15;
    if(g.trial)onHit(g,f,b,s,{damage,follow,cut,held});
    g.freeze=Math.max(g.freeze,cut?4:s.slot===0?1:damage>=18?5:3);
  }
  b.flash=12;
  event(g,'impact',b,{id:f.id,source:f.n,damage,absorbed,slot:s.slot,kind:move.kind,pierce:!!s.pierce,shattered,
    combo:damage?combo:0,follow:follow&&damage>0,bonus,interrupted,dx:s.dx,dz:s.dz});
}
function finishRound(g,winner){
  g.winner=winner;g.wins[winner]++;g.wait=intermission;g.stage='break';
  g.fighters[1-winner].out=true;g.bolts=[];
  for(const f of g.fighters){
    f.action=f.motion=f.queue=null;f.x=0;
    f.lock=f.step=f.phase=f.slip=f.ward=f.reflect=f.reset=f.jam=f.anchor=f.pierce=f.shield=f.boost=0;
  }
  event(g,'round',g.fighters[winner]);
}
function age(f){
  for(const key of counters)if(f[key]>0)f[key]--;
  for(let i=0;i<5;i++)if(f.cd[i]>0)f.cd[i]--;
  if(f.refill>0&&--f.refill===0)f.palms=palms;
  if(!f.comboTime)f.combo=0;
  if(!f.ward)f.shield=0;
  if(f.step>stepRecovery){
    const elapsed=stepTicks-f.step;
    // Cross back through the edge of the original stance as evasion ends.
    // By the time a follow-up can start the fighter is back on their post.
    const t=Math.min(1,elapsed/8,(f.step-stepRecovery)/14);
    f.x=f.dodgeSign*(f.n?-1:1)*.84*t*t*(3-2*t);
  }else f.x=0;
}
function queued(g,f){
  if(f.queue&&f.queue.until<g.tick)f.queue=null;
  if(cast(g,f,f.queue))f.queue=null;
}
// Online, both fighters use the same input buffer. Simultaneous releases
// resolve in room order, including on the guest's mirrored display.
export function stepDuel(g,opponent){
  if(g.stage==='done')return;
  g.clock++;
  while(g.events.length&&g.clock-g.events[0].t>100)g.events.shift();
  if(g.stage==='ready'){if(--g.wait<=0)skipIntro(g);return}
  if(g.stage==='break'){
    if(--g.wait<=0){
      if(g.trial||g.wins.includes(2)){g.stage='done';return}
      g.round++;nextRound(g);
    }
    return;
  }
  if(g.freeze>0){g.freeze--;return}
  g.tick++;
  const a=g.fighters[g.peer?.seat||0],b=g.fighters[1-a.n];
  age(a);age(b);
  const two=g.peer||g.localPair;
  const rival=two?null:opponent??decide(g);
  queued(g,a);
  if(two)queued(g,b);else cast(g,b,rival);
  fire(g,a,b);fire(g,b,a);
  for(let i=0;i<g.bolts.length;){
    const s=g.bolts[i];
    if(g.tick<s.due){i++;continue}
    g.bolts.splice(i,1);impact(g,s);
  }
  if(a.hp===0&&b.hp===0){
    a.hp=b.hp=1;g.tick=Math.max(g.tick,hz*roundSeconds);
    a.action=b.action=a.motion=b.motion=null;g.bolts=[];
  }else if((!a.hp||!b.hp||g.tick>=hz*roundSeconds)&&a.hp!==b.hp)finishRound(g,a.hp>b.hp?a.n:b.n);
}
