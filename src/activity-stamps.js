import {total as nookStars} from './study-nook/model.js';
import {countCats} from './cats/album.js';
import {awards} from './shuttle/record.js';
import {earned as galaStars} from './gala/record.js';
import {countWins} from './fair/record.js';
import {medals} from './skybooks/ledger.js';
// Derive ranks from the same records the player sees in 课余活动. No
// parallel achievement save, and no polling or extra work in the game loop.
const whole=n=>Number.isSafeInteger(n)&&n>0?n:0;
const lap=t=>Number.isFinite(t)&&t>0?t:Infinity;
export const stampIds=Object.freeze(['kite','disc','camera','tiles','cards','hide','basket','duel','target','rush','race','cup','angling','canteen','trial','putting','nightwatch','lantern','post','ascent','shuttle','dispatch','cats','nook','ink','football','gala','fair']);
export const stampTiers=['待收集','初章','进阶','金章'];
export const validStamp=id=>stampIds.includes(id);
export function stamps(state){
  const rec=state.partyRecords||{},card=state.dormStats||{};
  const skills=new Set();
  for(const [id,row] of Object.entries(state.duel?.record||{})){
    if(whole(row?.[0]))skills.add(id.replace(/[012]$/,''));
  }
  const basket=Math.max(whole(rec.threeGym),whole(rec.threeOutdoor));
  const best=Math.max(0,...Object.values(state.rangeBests||{}).map(whole));
  const speed=Math.min(lap(rec.lap1),lap(rec.lap2)/2);
  const rush=Math.max(whole(rec.rushNormalScore),whole(rec.rushLateScore));
  const entries=[];
  function entry(route,title,game,score,goals,tier,tip){
    const index=entries.length;
    entries.push({id:stampIds[index],index,title,game,score,goals,tier,tip,route});
  }
  function scaled(route,title,game,value,unit,targets,tip){
    const n=whole(value);
    entry(route,title,game,n+' '+unit,targets.map(t=>t+' '+unit),targets.filter(t=>n>=t).length,tip);
  }
  scaled('kite','纸鸢乘风','风筝穿圈',state.kiteBest,'分',[250,750,1500],
    '在草坪穿圈或平面练习中刷新最高分。连穿的间隔控制在 4 秒内，每圈会多得分。');
  scaled('disc','凌空接盘','飞盘接力',state.discStats?.chain,'连击',[1,4,8],
    '参加限时接力。把盘传到同伴手上，再跑进光圈接回传，算一次完整接力。');
  scaled('photoQuiz','定格校园','看图猜校园',state.photoCorrect,'题',[1,3,5],
    '看一局里答对了几题。先找建筑的轮廓，再对照照片里的路口和水岸。');
  scaled('tableTile','妙手成和','国标麻将',card.mahjong?.high,'番',[8,16,32],
    '记录本家和牌的最高总番数。先够 8 番才能和，花牌只在达到起和标准后计入总番。');
  scaled('tablePoker','桃园牌友','斗地主',card.landlord?.won,'胜',[1,3,6],
    '累计赢下的单局，地主和农民都算。明牌残局和复盘试打不计入胜场。');
  scaled('party:hide','隐入人群','校园躲猫猫',rec.hideBest,'分',[30,65,100],
    '单场或双项中的躲猫猫都算。做躲藏者坚持到最后，或做寻找者找出所有同学，都能拿 100 分。');
  scaled('party:basket','弧顶星光','五点三分赛',basket,'分',[1,12,20],
    '打开篮球，选择三分赛。取体育馆和室外球场的较高分。每处第三球是金球，投篮条也走得更快。');
  scaled('party:duel','掌心万象','异能对决',skills.size,'种',[1,3,6],
    '用不同异能打赢人机对战。经典和校园专业都算，同一种异能在不同难度下只计一次。');
  scaled('site:range','正中靶心','桃园射箭场',best,'环',[10,60,90],
    '选择靶场并前往，任一项目打满十发。保留单轮最高环数，弓和运动手枪都可以。');
  scaled('party:rush','赶上早八','早八冲刺',rush,'分',[400,2000,4000],
    '日常和赶铃取较高的单局分数。收集银杏章、绕开障碍，早点到教室也有加分。');
  const time=Number.isFinite(speed)?Math.round(speed*100)/100:null;
  entry('party:race','中央大道','中央大道赛车',time===null?'待完赛':time.toFixed(2)+' 秒/圈',
    ['冲过终点','≤ 50 秒/圈','≤ 42 秒/圈'],time===null?0:time<=42?3:time<=50?2:1,
    '比较单圈用时和双圈的平均圈速，取更快的一项。弯前减速，出弯后在直道用加速带。');
  scaled('party:cup','双项桂冠','双项大乱斗',rec.cupBest,'分',[50,120,180],
    '连打躲猫猫和赛车，完成第二项后才记总分。每项最高 100 分。');
  scaled('angling','水中拾光','湖畔垂钓',Object.keys(state.angling?.catches||{}).length,'种',[1,6,12],
    '收集不同的鱼种。用游鱼志追踪未见过的鱼，按提示把浮漂投进对应的鱼群。');
  scaled('canteenRush','桃北掌勺','桃北午高峰',state.kitchen?.bestServed,'份',[1,10,19],
    '在一场单人午高峰里出餐。两口锅轮流下料，橙区颠锅，绿区出餐。');
  scaled('trial','止于至善','至善试炼',state.trials?.depth,'关',[1,3,4],
    '在同一轮至善试炼中击败四名对手。每场选一项强化，第一次失利可以原阵重试。');
  scaled('putting','曲桥拾秋','九曲推杆',state.putting?.leaves?.filter(Boolean).length||0,'片',[1,4,9],
    '推杆时碰到银杏叶并完成本洞。每条球道各有一片，「练一洞」也能收集。');
  scaled('nightwatch','灯下寻踪','图书馆夜巡',state.nightwatch?.seen?.length||0,'条',[1,12,32],
    '收录不同的变化。单人每次发现都会记录，「档案」回访时优先遇到没收录的变化。');
  scaled('lantern','流光满湖','湖心守灯',state.lantern?.won?.filter(Boolean).length||0,'门',[1,2,3],
    '分别用电子、数学、生物通关。初灯、巡夜、风暴和每日的单人挑战都计入。');
  scaled('mailRide','风过信至','湖畔邮差',state.post?.done?.reduce((a,b)=>a+b,0)||0,'枚',[1,4,9],
    '每条邮路送达七成、九成、全部可各得一枚邮戳。环湖长邮会按各段分别记。');
  scaled('ascent','云端拾羽','云上书梯',medals(state.ascent),'处',[1,2,3],
    '单人枪战在不同场地获胜，或独自登顶经典攀登的三条路线。按较高进度授章。');
  scaled('shuttle','风过羽弦','三号馆飞羽',awards(state.shuttle),'档',[1,2,3],
    '在抢五或十一分单打中分别战胜初试、进阶、校队三种难度的人机对手。');
  scaled('dispatch','满载而归','接驳值班室',state.dispatch?.stars,'星',[1,2,3],
    '单人值班达到一、二、三星。到站后下车腾座，接上下一批同学。');
  scaled('cats','爪印成册','寻猫手账',countCats(state.catBook).stars,'星',[1,8,20],
    '八只猫分别保留最高星级，拍到指定动作且满 82 分可得三星。');
  scaled('nook','小小天地','宿舍一角',nookStars(state.nook),'星',[1,8,18],
    '在六个整理挑战中累计星星。收齐物件、达成摆放要求，最后留出斜线区。每日整理单独记录。');
  scaled('ink','一笔猜中','九龙湖画猜社',state.sketch?.correct,'题',[1,4,6],
    '单人速猜或每日六题，单局猜对 1、4、6 题。每张图可以猜两次。');
  scaled('football','一脚破门','桃园三人足球',state.football?.goals,'球',[1,5,15],
    '单人正式比赛累计进球，传给队友也能完成配合。射门练习、同屏和好友房单独结算。');
  scaled('gala','机巧工匠','机巧派对',galaStars(state.gala),'项',[1,3,6],
    '在单人派对里拿到不同项目的第一名。指定单项和多项赛都可以，同屏和好友房单独计分。');
  scaled('fair','招新能手','百团大战',countWins(state.fair),'个社团',[1,2,4],
    '使用不同社团赢下单人自由对战或百团杯比赛。同机、好友房和残局不计入。');
  return entries;
}
export const stampStats=list=>({
  collected:list.filter(e=>e.tier>0).length,gold:list.filter(e=>e.tier===3).length,
  points:list.reduce((n,e)=>n+e.tier,0)
});
export function stampFor(state,id){
  return validStamp(id)?stamps(state)[stampIds.indexOf(id)]:null;
}
