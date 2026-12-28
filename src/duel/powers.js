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
// 校园专业异能。它们共用同一套三招战斗规则，视觉主题来自专业中常见的
// 符号和材料。visual 只描述表现方式，伤害、控制和冷却仍由战斗模型统一处理。
export const campusSchools=[
  {id:'math',name:'数学',color:'#f3d36b',tone:'#d26bff',type:'演算',faculty:'数学公式',moves:[
    art('解析域','bind',8,5.4,33,20,1.34,'展开递推公式，锁定对手的下一步。',{stun:86,visual:'formula',role:'定身',brief:'让目标失去动作节拍，留下追击窗口。'}),
    art('级数坠落','fall',20,4.1,48,25,1.78,'让收敛的数列在目标脚下突然发散。',{visual:'formula',role:'爆发',brief:'把目标脚下的收敛轨迹变成坠落冲击。'}),
    art('公理重置','recharge',0,10.2,10,0,0,'回到上一条公理，补满掌击并缩短两项技能冷却。',{visual:'formula',role:'重置',brief:'补满掌击，并压低两项技能的剩余冷却。'})]},
  {id:'computer',name:'计算机',color:'#62f6c4',tone:'#2778ff',type:'干扰',faculty:'计算机科学',moves:[
    art('二进制锁','bind',7,5.2,32,20,1.32,'用 0 与 1 的指令流冻结对手。',{stun:82,visual:'binary',role:'控制',brief:'用指令流冻结目标，打断它的下一次动作。'}),
    art('递归溢出','nova',22,4.3,51,24,1.72,'递归复制的光标在目标位置连续爆开。',{visual:'binary',role:'连爆',brief:'让同一段指令连续复制，在落点叠加爆炸。'}),
    art('进程占用','jam',0,10.4,10,0,0,'占用对手的专属进程，短暂锁住其第三招。',{visual:'binary',role:'干扰',brief:'占用对手的专属槽，让它短暂无法释放第三招。'})]},
  {id:'information',name:'信息',color:'#a7c7ff',tone:'#5b5cff',type:'数据流',faculty:'信息科学',moves:[
    art('信息迷雾','bind',8,5.5,34,20,1.37,'把多路信号折叠成迷雾，短暂遮断对手。',{stun:86,visual:'data',role:'遮断',brief:'折叠多路信号，让目标短暂失去行动反馈。'}),
    art('数据洪流','fan',19,3.9,45,22,1.7,'多路数据包从不同角度同时命中。',{visual:'data',role:'范围',brief:'从三条数据通道同时压入目标区域。'}),
    art('缓存回写','phase',0,10.3,9,0,0,'回写上一帧状态，解除控制并短暂避开攻击。',{escape:true,visual:'data',role:'回溯',brief:'回到上一帧位置，解除控制并短暂避开命中。'})]},
  {id:'electronics',name:'电子',color:'#ffe27a',tone:'#ff8a39',type:'谐振',faculty:'电子信息工程',moves:[
    art('谐振锁','bind',8,5.6,33,21,1.4,'用共振频率锁住对手的动作。',{stun:88,visual:'circuit',role:'锁定',brief:'让目标失去动作节拍，短时间无法移动或施法。'}),
    art('脉冲放电','line',20,4.0,44,21,1.76,'释放一束沿电路纹路跳跃的高压脉冲。',{visual:'circuit',role:'穿透',brief:'沿地面电路劈出高压脉冲，贯穿整条线路。'}),
    art('反相回路','reflect',0,10.5,10,0,0,'接通反相回路，下一次命中的技能会被折返并反伤。',{visual:'circuit',role:'反制',brief:'捕捉下一次技能弹道，把伤害原路折返。'})]},
  {id:'physics',name:'物理',color:'#8ad7ff',tone:'#ffcb61',type:'向量',faculty:'物理学',moves:[
    art('向量禁锢','bind',8,5.5,34,21,1.38,'改变对手的运动方向，使其短暂失去自由。',{stun:88,visual:'vector',role:'牵引',brief:'重写目标的运动方向，让它暂时无法调整姿态。'}),
    art('动量脉冲','push',19,4.0,43,23,1.88,'把积累的动量压成一圈高速冲击波。',{visual:'vector',role:'破防',brief:'把积累的速度压成冲击环，震散来招并造成伤害。'}),
    art('相位屏障','phase',0,10.1,9,0,0,'切换相位，解除控制并短暂避开攻击。',{escape:true,visual:'vector',role:'闪避',brief:'切换到错开的相位，解除控制并穿过命中窗口。'})]},
  {id:'architecture',name:'建筑',color:'#ffc08a',tone:'#ff6c57',type:'封路',faculty:'建筑学',moves:[
    art('结构网','bind',9,5.8,36,21,1.44,'升起一张由梁柱组成的空间网格。',{stun:91,visual:'structure',role:'封锁',brief:'把梁柱拼成封锁网，限制目标并延长追击时间。'}),
    art('模块坍塌','line',21,4.2,48,20,1.74,'让悬浮模块按结构顺序坍缩，贯穿目标。',{visual:'structure',role:'贯穿',brief:'让模块按受力顺序坍落，穿过目标的防线。'}),
    art('地基锁定','anchor',0,10.7,11,0,0,'把地面坐标固定，暂时封住对手的闪身。',{visual:'structure',role:'封路',brief:'锁定对手脚下坐标，短时间无法左右闪身。'})]},
  {id:'biology',name:'生物',color:'#9dff9a',tone:'#39b86a',type:'共生',faculty:'生命科学',moves:[
    art('藤蔓缚','bind',8,5.6,34,21,1.42,'藤蔓从地面生长，缠住对手的行动。',{stun:87,visual:'biology',role:'缠绕',brief:'让藤蔓从地面长出，拖慢目标并锁住行动。'}),
    art('荧光孢子','spread',18,4.0,45,21,1.66,'一簇荧光孢子在目标周围绽开。',{visual:'biology',role:'扩散',brief:'把孢子散入目标周围，连续点亮三处爆发点。'}),
    art('共生甲','boost',0,10.2,13,0,0,'激活共生组织，五秒内每次命中额外造成 5 点伤害。',{visual:'biology',role:'强化',brief:'激活共生组织，接下来每次命中都会获得额外伤害。'})]},
  {id:'materials',name:'材料',color:'#ffd08a',tone:'#b76dff',type:'破防',faculty:'材料科学',moves:[
    art('晶格锁','bind',8,5.7,35,21,1.4,'把晶格缺陷投射到对手身上，形成定身场。',{stun:89,visual:'lattice',role:'缺陷',brief:'把晶格缺陷压进目标动作，形成短暂定身场。'}),
    art('熔铸矢','sphere',21,4.0,45,23,1.76,'熔融晶体沿轨迹铸成一枚高能矢。',{visual:'lattice',role:'穿刺',brief:'沿飞行轨迹现场铸成高能晶矢，撞穿目标。'}),
    art('晶格断裂','pierce',0,10.6,10,0,0,'预置一次晶格断裂，下一击破坏护盾并追加伤害。',{visual:'lattice',role:'破防',brief:'预置下一次攻击，命中时击碎护盾并追加破防伤害。'})]}
];
export const allSchools=[...schools,...campusSchools];
export const quick=art('掌心波','quick',5,.55,7,10,1.06,'点按发射，命中可打断蓄力。');
export const dodge=art('闪身','dodge',0,1.25,0,0,0,'向左或向右闪身，自动回位。');
export const names=['掌击','控制','伤害','专属','闪身'];
export const getSchool=id=>allSchools.find(s=>s.id===id)??schools[0];
export function kit(id){
  return [quick,...getSchool(id).moves,dodge];
}
export const defaultPrefs=()=>({category:'classic',hero:'volt',rival:'ember',rank:0,record:{}});
export function restorePrefs(raw){
  const prefs=defaultPrefs();
  for(const k of ['hero','rival'])if(allSchools.some(s=>s.id===raw?.[k]))prefs[k]=raw[k];
  if(raw?.category==='campus'||raw?.category==='classic')prefs.category=raw.category;
  if(Number.isInteger(raw?.rank)&&ranks[raw.rank])prefs.rank=raw.rank;
  for(const {id} of allSchools)for(let i=0;i<ranks.length;i++){
    const key=id+i,rec=raw?.record?.[key];
    if(Array.isArray(rec)&&rec.length===2&&rec.every(v=>Number.isSafeInteger(v)&&v>=0&&v<=1e8)&&rec[0]<=rec[1])
      prefs.record[key]=rec.slice();
  }
  return prefs;
}
