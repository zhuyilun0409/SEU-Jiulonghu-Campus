import {duel,skipIntro,stepDuel} from './battle.js';
import {hz,followUp,quick} from './powers.js';

// Training uses the live combat simulation, including recovery, the input
// buffer, hit stop and projectile travel. All coaching is read-only.
const seconds=ticks=>(ticks/hz).toFixed(2)+' 秒';
const idle={};
export function drill(prefs,kind='chain',previous){
  const g=duel(prefs);
  skipIntro(g);
  const old=previous?.kind===kind?previous:null;
  const options=[2,3].filter(i=>followUp(g.fighters[0].kit[i],1));
  g.drill={kind,options,tries:old?.tries||0,success:old?.success||0,
    result:'',resetAt:0,release:0,expiry:0,started:0,
    // A repeating, irregular cadence prevents an always-on palm from working.
    attackAt:[84,61,108,72,94][(old?.tries||0)%5]};
  return g;
}
function finish(g,ok,message){
  const d=g.drill;
  if(d.result)return;
  d.tries++;if(ok)d.success++;
  d.result=message;d.ok=ok;d.resetAt=g.clock+Math.round(hz*2.3);
}
function readChain(g,e){
  const d=g.drill;
  if((e.tag==='cast'||e.tag==='step')&&e.n===0&&!d.started)d.started=g.tick;
  if(e.tag!=='impact'||e.source!==0)return;
  if(e.slot===1){d.expiry=g.tick+g.fighters[1].lock;return}
  if(!d.options.includes(e.slot))return;
  if(e.follow)finish(g,true,'连招成功 · 额外伤害 +'+e.bonus);
  else if(d.expiry)finish(g,false,'晚了 '+seconds(g.tick-d.expiry+1)+' · 试试提前出手');
  else finish(g,false,'先用 1 控制，再接 '+d.options.join(' 或 '));
}
function readCounter(g,e){
  const d=g.drill;
  if(e.tag==='cast'&&e.n===1)d.release=g.tick+g.fighters[1].kit[e.slot].wind;
  if(e.tag==='impact'&&e.source===0&&e.interrupted){
    finish(g,true,'掌击打断 · 提前 '+seconds(d.release-g.tick));
  }else if(e.tag==='evade'&&e.n===0){
    finish(g,true,'成功避开来招');
  }else if(e.tag==='reflect'&&e.n===0){
    finish(g,true,'反制成功 · 返伤 '+e.damage);
  }else if(e.tag==='impact'&&e.n===0){
    if(!e.damage&&e.absorbed)finish(g,true,'完全格挡 · 吸收 '+e.absorbed);
    else finish(g,false,d.late?'掌击晚了 '+seconds(d.late)+' · 可改用闪身':'没躲开 · 看提示再闪身');
  }else if(e.tag==='impact'&&e.source===0&&e.slot===0&&d.release&&g.tick>=d.release){
    d.late=g.tick-d.release+1;
  }else if(e.tag==='impact'&&e.source===0&&e.slot===1&&d.release){
    if(g.tick<d.release)finish(g,true,'控制命中 · 成功截招');
  }else if(e.tag==='repel'&&e.n===0)finish(g,true,'成功弹开来招');
}
export function stepDrill(g){
  const d=g.drill;
  if(d.kind==='chain'&&!d.started&&!g.fighters[0].queue)return false;
  // The training partner uses exactly one normal attack, with no free
  // cooldowns. An early control hit can delay its release.
  const strike=d.kind==='counter'&&!d.release&&g.tick+1>=d.attackAt;
  stepDuel(g,strike?{slot:2}:idle);
  if(!d.result){
    for(const e of g.events)if(e.t===g.clock){
      if(d.kind==='chain')readChain(g,e);
      else readCounter(g,e);
    }
    if(d.kind==='chain'&&d.expiry&&g.tick>=d.expiry+hz&&!chainAttack(g))
      finish(g,false,'控制已结束 · 金边亮起就能接招');
    else if(d.kind==='chain'&&d.started&&g.tick-d.started>hz*5&&!d.expiry)
      finish(g,false,'先用 1 控制，再接金边技能');
    else if(g.tick>hz*9)finish(g,false,'再试一次');
  }
  return !!d.resetAt&&g.clock>=d.resetAt;
}
function chainAttack(g){
  const live=s=>s?.from===0&&g.drill.options.includes(s.slot);
  const action=g.fighters[0].action;
  return live(action)?action:g.bolts.find(live);
}
export function lesson(g){
  const d=g.drill,[me,rival]=g.fighters;
  if(d.result)return [d.result,d.ok?'win':'miss',1-(d.resetAt-g.clock)/(hz*2.3)];
  if(d.kind==='counter'){
    if(!d.release)return ['等对手蓄力 · 掌击打断或左右闪身','practice',Math.min(1,g.tick/d.attackAt)];
    const strike=rival.action??g.bolts.find(s=>s.from===1);
    if(!strike)return ['观察对手动作','practice',0];
    const palm=d.release-g.tick-quick.wind-quick.reach-1;
    if(palm>0&&!me.cd[0]&&me.palms&&!me.action&&!me.step&&!me.recovery)
      return ['现在掌击打断 · '+seconds(palm),'palm',palm/(strike.move.wind-quick.wind-quick.reach-1)];
    return null; // The usual dodge prompt is exact even for a delayed attack.
  }
  const choices=d.options.join(' 或 '),active=chainAttack(g);
  if(active&&d.expiry)return [active.due<d.expiry?'时机正确 · 等待命中':'接招稍晚 · 等待命中','practice',1];
  if(!d.expiry){
    if(me.action?.slot===1||g.bolts.some(s=>s.from===0&&s.slot===1))
      return ['准备接 '+choices+' · 可提前按键','practice',1];
    return ['按 1 '+me.kit[1].name+' → '+choices+' · 不计战绩','practice',0];
  }
  const windows=d.options.map(i=>{
    const move=me.kit[i];
    // Include the final eligible input tick. Freeze affects wall time,
    // never the remaining number of combat ticks required to land a hit.
    const left=rival.lock-move.wind-move.reach-1;
    return {i,left:left>0?left+g.freeze:0,max:rival.lockDuration-move.wind-move.reach-1};
  }).filter(w=>w.left>0);
  if(!windows.length)return ['接招窗口已过 · 下次更早出手','miss',0];
  return ['接 '+windows.map(w=>w.i+' 余 '+seconds(w.left)).join('　或 '),'follow',Math.min(1,windows[0].left/windows[0].max)];
}
