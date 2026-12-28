import {icon,esc,btn,group,hint,tile} from './ui.js';
import {total as nookStars} from '../study-nook/model.js';
import {countCats} from '../cats/album.js';
import {stamps,stampStats} from '../activity-stamps.js';
import {collection} from './stamp-page.js';
import {titles,activityTerms} from '../party/catalog.js';
import {compactHand} from '../dorm-games/series.js';

// Shared routes keep searches, favourites and one-tap resume in sync.
const match=(mode,summary,glyph,tone)=>['party:'+mode,titles[mode],activityTerms[mode],summary,glyph,tone];
const sections=[
  ['中央大草坪',[
    ['putting','九曲推杆','高尔夫 迷你 推杆 进洞 九曲桥 草坪 球场 银杏','微缩球场 · 三洞赛与九洞巡游','Flag',2],
    ['fair','百团大战','社团 招新 草坪 放置 卡牌 组牌 托管 牌组 对战 人机 单机 双人 牌桌 百团杯 残局 好友 联机','组牌抢占大草坪 · 支持双人','CreditCard',1],
    ['disc','飞盘接力','飞盘 草坪 大草坪 传接 接力 飞盘游戏','限时接力与自由练习','Disc3',0],
    ['kite','风起九龙湖','风筝 放飞 纸鸢 三维放飞 草坪','画风筝、自由放飞、穿圈','Wind',1]
  ]],
  ['图书馆与湖畔',[
    ['cats','寻猫手账','猫咪 小猫 拍猫 相机 摄影 拍照 宠物 朋友 随行 委托 橘猫','拍下八只校园猫 · 今日委托','Camera',0],
    ['dispatch','接驳值班室','拼车 值班 车站 调度 校车 发车 线路 双人 同屏 教八 早八','六座校车 · 安排拼车与换乘','BusFront',0],
    ['mailRide','湖畔邮差','骑行 自行车 信件 纸飞机 快递 送信 投递 邮差 邮路 邮戳 桃园 九曲桥','骑车送信 · 收集三条邮路的邮戳','Send',4],
    ['gala','机巧派对','金工实习台 机器人 机械 狂欢 派对 捣蛋三项 弹簧 泡泡糖 同屏 好友 拉力 喷泉抢位 磁吸快递 电容接力 钟楼扫针 九曲拉力 电路涂装','六项短赛 · 抢位、传电、拉力和涂装','Trophy',1],
    ['ascent','云上书梯','文具枪战 乱斗 平台 射击 击飞 换枪 单挑 空投 组队 打枪 汽水 粉笔 登顶 上升 跳跃 书架 翅膀 纸翼 登山 攀登 书签 滑翔 同屏 救援','文具枪战 · 把对手打下书梯','BookOpen',4],
    ['lantern','湖心守灯','纸鳐 守灯 生存 割草 躲避 冲刺 异能 选课 随机 强化 纸灵','收集灯火 · 选课强化与纸鳐决战','Zap',2],
    ['nightwatch','图书馆夜巡','李文正 观察 找不同 侦探 异常 对照 巡查 档案 B303','比对交接照 · 寻找 32 种变化','ScanSearch',1],
    ['angling','湖畔垂钓','钓鱼 垂钓 鱼竿 游鱼志 九龙湖 鱼群 图鉴 锦鲤','四处钓位 · 鱼种收集与限时赛','Fish',0],
    ['canteenRush','桃北午高峰','桃园北食堂 做饭 炒菜 厨房 帮厨 烹饪 出餐 午高峰','双锅配菜 · 挑战与练习','Utensils',4]
  ]],
  ['桃园八舍 · C310',[
    ['ink','九龙湖画猜社','你画我猜 涂鸦 画板 同机接力 猜图 画画 手绘 画猜社','看笔迹猜校园 · 可轮流出题','PenLine',4],
    ['nook','宿舍一角','寝室 收纳 整理 装扮 布置 摆放 纪念品 学习 书桌 电脑 桃园 八舍 C310','布置书桌 · 整理挑战与每日任务','Armchair',3],
    ['tableTile','国标麻将','麻将 国标 麻将牌 宿舍 打牌 桃园八舍 C310','8 番起和 · 四圈十六盘','Dice5',2],
    ['tablePoker','斗地主','宿舍 纸牌 打牌 斗地主 桃园八舍 C310','三人一桌 · 叫分抢地主','Spade',4]
  ]],
  ['场上过招',[
    ['football','桃园三人足球','足球 桃园田径场 校超 传球 射门 三人 同队 挑射 进球 回放 同屏 球场','三人制 · 抢三球、计时与同队挑战','Volleyball',3],
    ['shuttle','三号馆飞羽','羽毛球 三号馆 球馆 副馆 体育馆 单挑 挥拍 扣杀 高远 对决 单打 双人 同屏','自动追球 · 高远、吊球和跳杀','Feather',0],
    match('basket','体育馆或室外半场 · 对战、练习与三分赛','Volleyball',3),
    match('duel','经典与校园异能 · 三局两胜','Zap',2),
    ['trial','至善试炼','异能对战 试炼 四场连战 强化 三选一 挑战码 过关 至善','异能四连战 · 每场三选一','Trophy',1],
    ['site:range','桃园射箭场','射击 打靶 弓箭 反曲弓 运动手枪 靶场','标记或前往 · 反曲弓与运动手枪','Target',4],
    match('hide','伪装成物件，或把大家找出来','ScanSearch',1)
  ]],
  ['穿行校园',[
    match('rush','赶上早八，沿路收集银杏章','Footprints',3),
    match('race','计时竞速 · 单圈或双圈','CarFront',1),
    match('cup','躲猫猫与赛车双项连赛','Trophy',2),
    ['photoQuiz','看图猜校园','照片 猜图 猜地点 认图 挑战 实景猜测 校园定向 指路 方位 地图 找位置 方向 路线码','五张照片或实景定向','Camera',0]
  ]]
];
export const activities=sections.flatMap(([,games])=>games);
const table={tableTile:'mahjong',tablePoker:'landlord'};
export const validActivity=id=>activities.some(a=>a[0]===id);

// Read the score that each game actually records. Do not invent a single
// total across sports, ranks, distances, or the different card games.
export function recordBook(s){
  const r=s.partyRecords||{},d=s.dormStats||{},f=s.discStats||{};
  const {games=0,high=0,matches=0,firsts=0}=d.mahjong||{};
  const records={};
  if(s.kitchen?.shifts)records.canteenRush='最高 '+s.kitchen.best+' 分 · 最多 '+s.kitchen.bestServed+' 份';
  const trial=s.trials;
  if(s.post?.played)records.mailRide='已送 '+s.post.sent+' 封　邮戳 '+s.post.done.reduce((a,b)=>a+b,0)+' / 9';
  if(s.fair?.held||s.fair?.played?.some(Boolean)||s.fair?.pairs||s.fair?.solved){
    const total=values=>values.reduce((a,n)=>a+n,0);
    records.fair=(s.fair.held?'可续局 · ':'')+total(s.fair.won)+' 胜　百团杯 '+total(s.fair.cups)+' 冠　残局 '+s.fair.solved.toString(2).replaceAll('0','').length+' / 6';
  }
  if(s.sketch?.best)records.ink='最高 '+s.sketch.best+' 分 · 认出 '+s.sketch.learned.length+' 张';
  if(nookStars(s.nook))records.nook='整理挑战　'+nookStars(s.nook)+' / 18 ★';
  const cats=countCats(s.catBook);
  if(cats.found)records.cats='遇见 '+cats.found+' / 8　共 '+cats.stars+' 星';
  if(s.dispatch?.completed)records.dispatch='送达 '+s.dispatch.carried+' 人　最高 '+s.dispatch.stars+' 星';
  if(s.football?.played)records.football='人机 '+s.football.won+' 胜　累计 '+s.football.goals+' 球';
  if(s.shuttle?.played)records.shuttle='人机 '+s.shuttle.won+' 胜　最长 '+s.shuttle.best+' 拍';
  if(s.gala?.plays?.some(Boolean)||s.gala?.parts||s.gala?.pairs)records.gala='单项首胜 '+s.gala.wins.filter(Boolean).length+' / 6　锦标赛 '+s.gala.titles+' 冠'+(s.gala.parts?'　抢到零件 '+s.gala.parts+' 枚':'');
  if(s.ascent?.played)records.ascent='登顶 '+s.ascent.played+' 次　通关路线 '+s.ascent.clear.slice(0,3).filter(Boolean).length+' / 3';
  if(s.ascent?.arena?.played){
    const a=s.ascent.arena;
    records.ascent='枪战 '+a.won+' 胜　击飞 '+a.kos+' 次　'+(s.ascent.played?'登顶 '+s.ascent.played+' 次':'最长 '+a.chain+' 连击');
  }
  if(s.lantern?.played)records.lantern='守灯 '+s.lantern.wins+' 胜　通关专业 '+s.lantern.won.filter(Boolean).length+' / 3';
  if(s.nightwatch?.seen?.length)records.nightwatch='收录 '+s.nightwatch.seen.length+' / 32　最佳 '+s.nightwatch.best+' 分';
  if(s.putting?.played)records.putting='已进 '+s.putting.best.filter(Boolean).length+' / 9 洞　银杏 '+s.putting.leaves.filter(Boolean).length;
  if(trial?.pending||trial?.runs)records.trial=(trial.pending?'可继续 · ':'')+'最远 '+trial.depth+'/4 · 通关 '+trial.clears+' 次';
  const fish=s.angling;
  if(fish?.total||fish?.tournaments)records.angling='收录 '+Object.keys(fish.catches).length+' / 12 种'+(fish.tournaments?' · 最高 '+fish.best+' 分':'');
  if(f.games)records.disc='最高 '+f.score+' 分 · 最长 '+f.chain+' 连击';
  if(s.kiteBest>0)records.kite='穿圈最高 '+s.kiteBest+' 分';
  if(games)records.tableTile=[games+' 盘',high?'最高 '+high+' 番':'',matches?'首位 '+firsts+' / '+matches+' 局':''].filter(Boolean).join(' · ');
  if(d.landlord?.games)records.tablePoker=d.landlord.won+' 胜 / '+d.landlord.games+' 局';
  const gym=r.shootGym?'馆内 '+r.shootGym+' 球':'',park=r.shootOutdoor?'室外 '+r.shootOutdoor+' 球':'';
  if(gym||park)records['party:basket']='练习 · '+[gym,park].filter(Boolean).join(' / ');
  const contest=[r.threeGym?'馆内 '+r.threeGym+' 分':'',r.threeOutdoor?'室外 '+r.threeOutdoor+' 分':''].filter(Boolean);
  if(contest.length)records['party:basket']=[records['party:basket'],'三分赛 · '+contest.join(' / ')].filter(Boolean).join('　');
  const [wins,count]=Object.values(s.duel?.record||{}).reduce(([a,b],[c,d])=>[a+c,b+d],[0,0]);
  if(count)records['party:duel']='人机对决 '+wins+' 胜 / '+count+' 场';
  if(r.hideBest)records['party:hide']='最高 '+r.hideBest+' 分';
  if(r.cupBest)records['party:cup']='双项合计最高 '+r.cupBest+' 分';
  const best=Object.entries(s.rangeBests||{}).sort((a,b)=>b[1]-a[1])[0];
  if(best){
    const [tool,mode,distance]=best[0].split('-');
    records['site:range']=(tool==='bow'?'弓':'手枪')+' · '+distance+' 米 '+
      ({fixed:'定点',track:'移动',signal:'速射'}[mode])+' · '+best[1]+' 环';
  }
  const time=(key,name)=>r[key]?name+' '+r[key].toFixed(2)+' 秒':'';
  const runs=[time('rushNormal','日常'),time('rushLate','赶铃')].filter(Boolean);
  const laps=[time('lap1','单圈'),time('lap2','双圈')].filter(Boolean);
  if(runs.length)records['party:rush']=runs.join(' / ');
  if(laps.length)records['party:race']=laps.join(' / ');
  if(s.orient?.rounds)records.photoQuiz='校园定向最高 '+s.orient.best+' 分';
  else if(s.photoBest>0)records.photoQuiz='最高 '+s.photoBest+' 分 · 最多答对 '+(s.photoCorrect||0)+' 题';
  return records;
}
function illustration(){
  return `<svg class="h-recess-art" aria-hidden="true" viewBox="0 0 190 104" fill="none" stroke="none">
    <circle cx="134" cy="55" r="41" fill="#ffeeb3" opacity=".97"/>
    <path d="M53 87q38-40 91-21t46 4v34H58z" fill="#79c2af"/>
    <path d="M44 97q37-55 77-20t69 9v18H30z" fill="#4c9d88"/>
    <g fill="#164e4d"><path d="M75 83h98v10H75zM89 77h71v12H89zM102 72h46v13h-46z"/>
      <path d="M72 81h104v3H72zM86 76h78v3H86zM98 70h54v3H98z"/></g>
    <path d="M78 86h94M94 81h62M106 76h39" stroke="#ffe6a6" stroke-width="4" stroke-dasharray="3 4"/>
    <path d="M6 104q66-28 184-5v5H6z" fill="#e4cc75"/>
    <path d="M21 97Q81 74 87 31" stroke="#fffcdd"/><g transform="translate(87 31) rotate(16)">
      <path d="M-22 -2 0-23 22-2 0 26Z" fill="#e76948"/>
      <path d="M0-23v21h-22ZM0-2v28L22-2Z" fill="#ffde85"/>
      <path d="M0 26c-6 17 21 5 13 26M0 26c0 17 22 2 22 16" stroke="#f4b14e" stroke-width="2.3"/>
    </g><path d="M112 21q6-2 11 3 2-6 9-7m6 19q4-2 9 2 2-5 8-6" stroke="#236961" stroke-width="1.6"/>
  </svg>`;
}
export function activityScreen(s,tab){
  const liked=s.handset.starredGames,records=recordBook(s),held=s.dormStats?.held||{};
  const resume=activities.filter(([id])=>held[table[id]]);
  const row=([id,name,,message,glyph,tone],active=false)=>{
    const selected=liked.includes(id),save=held[table[id]];
    const sub=active?(id==='tableTile'?compactHand((save.num-1)%16)+' · ':'')+
      (save.moves.length?'从上次的手牌继续':save.num>1?'下一盘已就绪':'回到起手牌'):tab==='best'?records[id]:message;
    return `<div class="h-play-row">${btn(id,tile(glyph,tone)+
      `<span class="h-grow"><b>${esc(name)}</b><small>${esc(sub)}</small></span>`+
      (active?'<em>继续</em>':''),'h-play-start')}${active?'':btn('likeGame:'+id,icon('Star'),'h-like-game',
      `aria-label="${selected?'取消收藏':'收藏'}${name}" aria-pressed="${selected}"`)}</div>`;
  };
  const tabs=[['all','全部'],['liked','常玩'],['best','成绩'],['album','集章']];
  const marks=tab==='album'?stamps(s):null;
  const content=marks?'校园集章册':tab==='best'?'个人纪录':tab==='liked'?'常玩项目':'课余活动';
  const count=marks?stampStats(marks).collected+' / '+marks.length:tab==='liked'?liked.length:tab==='best'?Object.keys(records).length:activities.length;
  const head=`<div class="h-play-hero">${illustration()}<small>九龙湖　/　${count} 项</small><strong>${content}</strong>${tab==='all'?btn('browseGallery',icon('LayoutGrid')+'大图','h-gallery-link','aria-label="打开活动画册"'):''}</div>`+
    `<div class="h-play-tabs">${tabs.map(([choice,text])=>btn('selectGames:'+choice,text,'',`aria-pressed="${choice===tab}"`)).join('')}</div>`;
  if(marks)return head+collection(marks);
  let body='';
  if(resume.length&&tab==='all')body+=group('上次的牌局',...resume.map(a=>row(a,true)));
  for(const [name,options] of sections){
    const rows=options.filter(([id])=>tab==='liked'?liked.includes(id):tab==='best'?records[id]:!held[table[id]]);
    if(rows.length)body+=group(name,...rows.map(a=>row(a)));
  }
  if(!body)body=`<div class="h-play-empty">${icon(tab==='best'?'Trophy':'Star')}<b>${tab==='best'?'还没有个人纪录':'把喜欢的活动收在这里'}</b>
    <small>${tab==='best'?'试试飞盘接力，完成挑战后再来看看。':'点活动右侧的星标，下次就能直接找到。'}</small>
    ${btn('selectGames:all','看看全部活动')}</div>`;
  return head+body+(tab==='best'&&count?hint('只统计这个存档里的单人成绩。点活动可再次挑战。'):'');
}
