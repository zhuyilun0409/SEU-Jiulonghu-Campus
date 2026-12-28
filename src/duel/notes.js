import {hz,canFollowUp,controlBonus} from './powers.js';

// The move sheet has no game state. Derive all timing and base damage
// from the same definitions the browser, bots and server use.
const seconds=ticks=>Number((ticks/hz).toFixed(2))+' 秒';
const tactic={
  bind:'先手定身。看对方血条下的倒计时，结束前让下一招命中。',
  ward:'护盾持续 4 秒，挡住 26 点伤害。护盾未破时免控。',
  boost:'接下来 5 秒每次命中多打 5 点。先强化，再接掌击或技能。',
  phase:'受控时也能立刻脱身。切换相位后有 1 秒能避开攻击。',
  recharge:'补满两次掌击，前两招各返还 1.5 秒冷却。两招都用过再开。',
  reflect:'2 秒内挡住一次技能并反弹其基础伤害的 80%。挡不住掌击。',
  jam:'封住对手的第三招 1.75 秒。先封住对方的解控或反击，再定身。',
  anchor:'封住对方闪身 1.75 秒。赶在解封前打出重击。',
  pierce:'2 秒内打出的下一击能击碎护盾，伤害另加 35%。别用掌击消耗它。',
  push:'震散对手已出手的飞弹，再发出斥力波。等对手出手再反击。',
  nova:'蓄力较久，容易被掌击打断。等定身命中后立即出手。'
};
export function moveFacts(m){
  return [m.damage&&'基础伤害 '+m.damage,m.stun&&'定身 '+seconds(m.stun),'冷却 '+seconds(m.cd)].filter(Boolean).join('　');
}
export function moveTip(m){
  return tactic[m.kind]||m.brief||m.tip;
}
export function comboRoute(s){
  const [opener,...rest]=s.moves;
  const hits=rest.filter(m=>canFollowUp(m,opener.stun));
  if(!hits.length)return '';
  const hit=hits.reduce((a,b)=>a.damage>=b.damage?a:b);
  const bonus=Math.round(hit.damage*controlBonus/100);
  return `${opener.name}命中后立刻接${hit.name}，在定身结束前命中可多打 ${bonus} 点。`;
}
export function moveSheet(s){
  return `<summary><span>${s.moves.map((m,i)=>'<b>'+(i+1)+'</b>'+m.name).join('')}</span>
     <em>招式表</em></summary>
    <div class="cupMovePage" style="--move-ink:${s.color}">
    ${s.moves.map((m,i)=>`<div><strong>${i+1}　${m.name}</strong>
      <small>${moveFacts(m)}</small><p>${moveTip(m)}</p></div>`).join('')}
    <aside>${comboRoute(s)}</aside></div>`;
}
