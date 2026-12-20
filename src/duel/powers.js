// One discipline per fighter for the entire match. Times in the combat
// model use 60 Hz ticks. The UI reads the same numbers as the simulation.
export const hz=60,roundSeconds=60;
// Defensive inputs share one cooldown. Palm shots consume a two-charge
// magazine that refills together after a short break, never on key repeat.
export const palms=2,restoreTicks=150,stepTicks=34,evadeTicks=19,stepRecovery=9;
// A skill must land before control expires. The command from the HUD is
// executed on the next tick, the CPU is already inside the current tick.
export const controlBonus=25;
export const followUp=(move,remaining)=>remaining>0&&move.damage>0&&!move.stun&&move.kind!=='quick';
export function canFollowUp(move,remaining,delay=1){
  return followUp(move,remaining-delay-move.wind-move.reach);
}
export const tenths=ticks=>(Math.ceil(ticks*10/hz)/10).toFixed(1);
export const ranks=['初试','进阶','高手'];
const art=(name,kind,damage,cd,wind,reach,range,tip,extra={})=>({
  name,kind,damage,cd:Math.round(cd*hz),wind,reach,range,tip,...extra
});
export const schools=[
  {id:'volt',name:'雷电',color:'#61ecff',tone:'#367bff',type:'迅击',moves:[
    art('锁电','bind',8,5.2,32,18,1.2,'电弧麻痹对手，接下一击。',{stun:83}),
    art('贯雷','line',17,3.6,39,15,1.36,'聚雷成束，贯穿对手的防线。'),
    art('天雷','storm',22,8.6,46,18,1.67,'举掌引雷，数道闪电从上方劈落。')]},
  {id:'ember',name:'烈焰',color:'#ffae60',tone:'#ff4536',type:'灼烧',moves:[
    art('焰牢','bind',9,5.7,36,22,1.57,'升起火柱困住对手。',{stun:79}),
    art('燎原','sphere',17,3.8,44,23,1.75,'掷出火球，在落点爆燃。'),
    art('炽心','boost',0,10,13,0,0,'点燃双手，五秒内每击增加 5 点伤害。')]},
  {id:'frost',name:'寒冰',color:'#a7efff',tone:'#658bff',type:'守御',moves:[
    art('霜缚','bind',6,5.7,34,21,1.35,'冻结对手，留下较长追击时间。',{stun:99}),
    art('碎晶','fan',18,3.9,43,20,1.52,'多枚冰棱齐射，集中在一处碎裂。'),
    art('冰壁','ward',0,10.5,10,0,0,'四秒内抵挡 26 点伤害，护盾未碎时免控。')]},
  {id:'veil',name:'暗影',color:'#dd9aff',tone:'#8650ff',type:'反制',moves:[
    art('缚影','bind',7,5.4,31,20,1.23,'沿地面缠住对手的影子。',{stun:78}),
    art('弦月','arc',18,3.6,39,17,1.42,'挥出月牙形的暗影刃。'),
    art('潜行','phase',0,10,1,0,0,'立刻解控并隐入暗影一秒，趁机反击。',{escape:true})]},
  {id:'tide',name:'重力',color:'#77ffcb',tone:'#0abbad',type:'牵引',moves:[
    art('引星','bind',7,5.8,35,22,1.43,'使对手浮空，短暂定身。',{stun:87}),
    art('星落','fall',20,4,49,25,1.85,'让陨星在标记处坠落。'),
    art('逆场','push',13,8.4,13,16,2.35,'震散飞来的攻击，向对手发出斥力波。')]},
  {id:'flare',name:'爆破',color:'#ff93ae',tone:'#fa365d',type:'爆发',moves:[
    art('黏弹','bind',7,5.8,34,21,1.46,'定住对手 1.7 秒，立即接超新星。',{stun:102}),
    art('星火','spread',16,3.6,39,20,1.62,'三束火星在目标周围同时引爆。'),
    art('超新星','nova',31,10.5,62,24,2.12,'长时间蓄力后引爆大范围能量。')]}
];
export const quick=art('掌心波','quick',5,.55,7,10,1.06,'点按发射，命中可打断蓄力。');
export const dodge=art('闪身','dodge',0,1.25,0,0,0,'向左或向右闪身，自动回位。');
export const names=['掌击','控制','伤害','专属','闪身'];
export const getSchool=id=>schools.find(s=>s.id===id)??schools[0];
export function kit(id){
  return [quick,...getSchool(id).moves,dodge];
}
export const defaultPrefs=()=>({hero:'volt',rival:'ember',rank:0,record:{}});
export function restorePrefs(raw){
  const prefs=defaultPrefs();
  for(const k of ['hero','rival'])if(schools.some(s=>s.id===raw?.[k]))prefs[k]=raw[k];
  if(Number.isInteger(raw?.rank)&&ranks[raw.rank])prefs.rank=raw.rank;
  for(const {id} of schools)for(let i=0;i<ranks.length;i++){
    const key=id+i,rec=raw?.record?.[key];
    if(Array.isArray(rec)&&rec.length===2&&rec.every(v=>Number.isSafeInteger(v)&&v>=0&&v<=1e8)&&rec[0]<=rec[1])
      prefs.record[key]=rec.slice();
  }
  return prefs;
}
