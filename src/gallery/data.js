// This order is also the initial keyboard focus order. Use the same route
// IDs as the handset and album so a save never has three favourite lists.
import {today} from '../skybooks/course.js';
import {localGames} from '../together.js';
export const library=[
 ['lantern','lantern','挑战','单人 · 双人合作','捡起灯火送回中央，每盏灯选修一门课，守到纸鳐出现。','回车 → 守灯'],
 ['gala','gala','挑战','单人 · 双人同屏 · 好友房 2～4 人','在微缩校园里开小车，抢喷泉、吸快递、传电球、跳扫针、跑拉力、涂电路。能单练、比三项或六项。捣蛋赛里还有泡泡糖。','回车 → 派对'],
 ['fair','fair','牌桌','单人 · 同机轮换 · 好友房 1 对 1','挑一个社团，带 30 张牌争夺大草坪。先练残局，也可以自由对战、挑战百团杯，或一键托管。','回车 → 百团大战'],
 ['football','football','运动','单人 · 双人对抗或合作','变向突破，传球后前插，绿区松手打门。也能同队搭档进攻，赛后回看关键进球。','回车 → 足球'],
 ['ink','ink','休闲','单人 · 同机传画 · 好友房','看彩笔逐笔画出校园。也可以轮流当画手，让其他人猜。支持 2 至 6 人。','回车 → 画猜'],
 ['nook','nook','休闲','单人 · 收纳与设计','给课本留个空位。六关挑战与每日整理，布置自己的 C310，展出活动纪念品。',''],
 ['cats','cats','休闲','单人 · 校园摄影','等它伸个懒腰，或引一只蝴蝶。拍下八只猫的招牌动作，邀它一起逛校园。',''],
 ['dispatch','dispatch','休闲','单人 · 双人合作','六个座位可以送几个人？照顾着急的同学，沿途腾出座位，多接一组。','回车 → 调度'],
 ['shuttle','shuttle','运动','人机 · 单挑 · 接力','自动追球，盯住时机条。用吊球把对手吸引到网前，再扣向另一侧。','回车 → 羽球'],
 ['ascent','books','挑战','单人 · 双人同屏 · 好友房 2～4 人','二段跳抢空投，冲刺回场，用汽水把对手弹出书梯。可以试枪、闯六关，或切换到经典攀登。','回车 → 书梯'],
 ['party:rush','rush','运动','单人 · 好友竞速','换道、滑铲、二段跳。挑一条上课路，跟自己上次的影子赛跑。','O → 早八冲刺'],
 ['mailRide','post','运动','单人 · 双人合作或竞赛','从桃园一路骑到湖边。等圆环收紧，按左右投出纸飞机。特快签收件需提前蓄力。','回车 → 邮差'],
 ['nightwatch','watch','休闲','单人 · 双人合作','按住对照看交接照。留意书架和窗边，别把没有变化的站点漏掉。','回车 → 夜巡'],
 ['party:basket','basket','运动','练习 · 人机 · 双人','桃园室外场或体育馆半场，试试三步上篮、单挑和五点三分赛。','O → 篮球'],
 ['angling','fish','休闲','单人 · 双人比赛','选湖岸、时段和鱼饵。游鱼志会提示你去哪里找没钓到的鱼。','回车 → 钓鱼赛'],
 ['putting','putt','运动','单人 · 双人比赛','在九座校园微缩球道上推杆。碰到银杏叶并完成本洞即可收集。','回车 → 推杆'],
 ['canteenRush','kitchen','挑战','单人 · 双人合作','掌管两口锅，根据小票下料。等指针进入橙区颠锅，绿区出餐。','回车 → 掌勺'],
 ['party:duel','duel','挑战','人机 · 双人对决','用掌心攻击打断施法，闪身躲开对手的招式。试试校园专业异能。','O → 异能对决'],
 ['trial','trials','挑战','单人 · 四场连战','选定一种异能，每场挑选强化。用挑战码再走同一条试炼路线。'],
 ['tableTile','mahjong','牌桌','单人 · 好友牌局','桃园八舍的国标麻将。八番起和，可以练习算番或完成四圈十六盘。','回车 → 宿舍牌桌'],
 ['tablePoker','cards','牌桌','单人 · 好友牌局','叫分抢地主，巧用顺子、连对和飞机。单人中途离开也能继续。','回车 → 宿舍牌桌'],
 ['kite','kite','休闲','单人 · 好友同飞','选图案，画风筝，去大草坪借风起飞。也能把集到的印章印上去。','回车 → 草坪放飞'],
 ['disc','disc','运动','单人 · 双人合作','到中央大草坪抛接飞盘。观察搭档跑动，给下一个落点留出提前量。','回车 → 飞盘接力'],
 ['site:range','range','运动','单人 · 前往靶场','在射箭场练习第一人称反曲弓或运动手枪。打开地点详情即可前往。'],
 ['party:race','race','运动','单人 · 好友竞速','从中央大道发车。压过加速带，弯前收油，挑选合适的超车路线。','O → 赛车'],
 ['party:hide','hide','挑战','单人 · 好友对抗','在校园里变成日常物件躲藏。也可以当寻找者，留意场上的破绽。','O → 躲猫猫'],
 ['party:cup','cup','挑战','单人 · 好友竞赛','先玩一场躲猫猫，再跑一圈赛车。两场各一百分，按总分排名。','O → 双项连赛'],
 ['photoQuiz','camera','休闲','单人 · 观察','认出五张照片，或选择校园定向。转动镜头，在图上点出你的位置，再给同学指路。']
];
export function pending(state,id){
 if(id==='fair'&&state.fair?.held)return state.fair.held.cup?'续局 · 百团杯':'继续上一局';
 if(id==='fair'&&state.fair?.cup)return '百团杯 · 第 '+(state.fair.cup.stage+1)+' 场';
 if(id==='photoQuiz'&&state.orient?.pending)return '校园定向 · 第 '+(state.orient.pending.picks.length+1)+' 站';
 if(id==='dispatch'&&state.dispatch?.saved?.some(x=>x?.log?.length||x?.picks?.some(p=>p?.length)))return '接着值班';
 const held=state.dormStats?.held;
 if(id==='tableTile'&&held?.mahjong)return '第 '+held.mahjong.num+' 盘';
 if(id==='tablePoker'&&held?.landlord)return '上次的手牌';
 if(id==='putting'&&state.putting?.pending)return '巡游 · 第 '+(state.putting.pending.done.length+1)+' 洞';
 if(id==='ascent'&&state.ascent?.check&&(state.ascent.check.mode!==3||state.ascent.check.seed===today()))return '书签 · 第 '+state.ascent.check.camp+' 阶';
 if(id==='trial'&&state.trials?.pending)return '试炼 · 第 '+(state.trials.pending.history.filter(h=>h.won).length+1)+' 场';
 return '';
}
export function indexOfGames(state,activities,marks,records){
 const group=new Map(activities.map(a=>[a[0],a]));
 const stamp=new Map(marks.map(a=>[a.route,a]));
 const starred=state.handset.starredGames,history=state.handset.recentGames||[];
 return library.map(([id,key,tag,format,intro,room])=>{
   const card=group.get(id),mark=stamp.get(id),local=localGames[id];
   return {id,key,tag,format,intro,room,local,name:card[1],mark,
     liked:starred.includes(id),played:records[id]||'',recent:history.lastIndexOf(id),continue:pending(state,id),
     find:[card[1],card[2],card[3],tag,format,intro,room||'',mark.title,local?'同屏 双人 共用键盘 '+local.name:''].join(' ').toLowerCase()};
 });
}
export function visibleGames(all,filter,query){
 const tokens=query.toLowerCase().trim().split(/\s+/).filter(Boolean);
 const rows=all.filter(item=>{
   const section=filter==='全部'||filter===item.tag||filter==='常玩'&&item.liked||
    filter==='同屏'&&item.local||filter==='联机'&&item.room||filter==='继续'&&item.continue||filter==='最近'&&item.recent>=0;
   return section&&tokens.every(t=>item.find.includes(t));
 });
 if(filter==='最近')rows.sort((a,b)=>b.recent-a.recent);
 if(filter==='全部'&&!query)rows.sort((a,b)=>Number(!!b.continue)-Number(!!a.continue)||b.recent-a.recent);
 return rows;
}
