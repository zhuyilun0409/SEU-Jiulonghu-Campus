// IDs are permanent. Each row matches a panel in one of the campus atlases.
// Cost and effects live here, shared by the browser, the Mac game and the room.
export const clubs=[
 {name:'逐风体协',short:'逐风',captain:'陆骁',skill:'最后一棒',text:'让一名待命伙伴重新行动，本回合获得迅捷和 +1 攻击。',target:'spent',style:'迅捷进攻',intro:'骑手抢占草坪，弓手清场。把最后一棒交给主攻手。',color:'#f29267',symbol:'flame'},
 {name:'文正书社',short:'文正',captain:'林知夏',skill:'闭馆之前',text:'抽两张牌，社长恢复 2 点人气。',style:'抽牌应变',intro:'从书社远程施压，借阅、点名，等待最合适的出手机会。',color:'#82b9f1',symbol:'book'},
 {name:'创客工坊',short:'创客',captain:'程砚',skill:'应急组装',text:'在大草坪空位组装 2/2 快递车，下回合可行动。',target:'lawn',style:'装备铺场',intro:'无人车直接进场。用工具和机甲架起一条防线。',color:'#76c9ac',symbol:'nut'},
 {name:'湖畔乐团',short:'湖畔',captain:'苏弦',skill:'全场合唱',text:'每名对方草坪伙伴受 2 点伤害。己方草坪伙伴各恢复 1 点。',style:'群体联动',intro:'让鼓手和吉他手同台，开场、返场，打出一整轮合奏。',color:'#dda0e9',symbol:'music'}
];
export const keyword={
 swift:['迅捷','本回合可以移动和出击各一次。'],
 rush:['即动','上场当回合就能行动。'],
 guard:['掩护','同排紧挨的己方非掩护牌不会被点名出击，包含社长。'],
 long:['远程','在己方后排也能向对方后排的伙伴出击。'],
 safe:['无伤','主动出击不会受到反击。'],
 wave:['波及','目标左右紧邻的对方牌各受 1 点伤害。'],
 shield:['屏障','抵消一次伤害，随后消失。']
};
export const kindName={unit:'伙伴',event:'活动',gear:'装备',leader:'社长'};
const all=[];
function define(name,cost,kind,atk,life,words,text,target,extra){
 const id=all.length,club=id<36?Math.floor(id/9):-1;
 const flags=words?words.split(' '):[];
 all.push({id,club,name,cost,kind,atk,life,flags,text,target,...Object.fromEntries(flags.map(k=>[k,true])),...extra});
}
const unit=(name,c,a,h,k='',s='')=>define(name,c,'unit',a,h,k,s,'home');
const event=(name,c,target,s)=>define(name,c,'event',0,0,'',s,target);
const gear=(name,c,a,h,k,s)=>define(name,c,'gear',a,h,k,s,'self');
// 逐风体协
unit('短跑新星',1,2,2,'swift');
unit('环湖骑手',2,2,2,'rush swift');
unit('篮球中锋',3,2,5,'guard');
unit('排球主攻',4,4,4,'wave','在大草坪出击时，波及伤害改为 2 点。');
unit('东门弓手',4,3,4,'long safe');
unit('龙舟领桨',6,5,6,'rush','入场时，己方草坪伙伴各得 +1/+1。');
event('接力交棒',1,'friend','使一名伙伴立刻可以移动，且本回合攻击 +1。');
event('压哨扣篮',3,'rival','对一名伙伴造成 4 点伤害。若其离场，抽 1 张。');
gear('三号馆球拍',2,2,2,'safe','社长可向草坪出击，不受反击。');
// 文正书社
unit('抱书新生',1,1,2,'','离场时抽 1 张牌。');
unit('高数助教',2,2,3,'','每打出一张活动牌，自己永久获得 +1 攻击。');
unit('典藏馆员',3,2,4,'guard','入场时，己方社长恢复 2 点人气。');
unit('辩论主辩',3,3,3,'long','入场时获得 1 格灵感。');
unit('天文观测员',4,2,3,'long safe','主动出击后抽 1 张牌。');
unit('毕业领读人',6,4,5,'long','入场时抽 2 张牌，获得 2 点临时行动点。');
event('书库漫游',2,'self','抽 2 张牌。手牌上限 8 张。');
event('课堂点名',2,'rival','使一名伙伴受 2 点伤害，下个回合不能行动或反击。');
gear('文正金笔',3,2,2,'long','社长可远程出击，每次出击后抽 1 张。');
// 创客工坊
unit('金工学徒',1,1,2,'','离场时获得 2 格灵感。');
unit('焊接能手',2,2,4,'','入场时，已装备的道具耐久 +1。未装备时获得 1 格灵感。');
unit('快递车',2,2,2,'rush','离场时，所有对方草坪伙伴各受 1 点伤害。');
unit('代码主程',3,2,4,'long','每当己方社长装备新道具，自己获得 +2/+1。');
unit('航拍机长',4,3,3,'long','入场时，若己方后排有空位，再放一台快递车。');
unit('金工机甲',7,6,6,'guard shield','入场自带一层屏障。');
event('车间快修',1,'ally','为己方一张在场牌恢复 3 点，并加一层屏障。');
event('电弧跃迁',3,'rival','对一名伙伴造成 3 点伤害，左右紧邻的对方牌各受 2 点。');
gear('动力手套',4,3,3,'wave','社长向草坪出击，同时波及相邻的敌方牌。');
// 湖畔乐团
unit('前排乐迷',1,1,3,'','每有另一名伙伴在己方入场，自己本回合攻击 +1。');
unit('指弹吉他手',2,2,3,'','入场时，左右相邻的己方伙伴各得 +1/+1。');
unit('节拍鼓手',3,2,4,'wave','离场时，己方社长恢复 3 点人气。');
unit('混音师',3,3,3,'long','入场时，若己方已有两名其他伙伴，抽 1 张。');
unit('提琴首席',4,3,4,'long','己方回合结束时，同排其他己方牌各恢复 1 点。');
unit('主音吉他手',6,5,5,'rush wave','入场时，所有对方草坪伙伴各受 2 点伤害。');
event('湖畔开场',2,'self','己方全体伙伴本回合攻击 +2。');
event('安可返场',3,'friend','让一名伙伴再次触发入场效果，然后获得 +2/+2。');
gear('舞台话筒',3,2,3,'','社长向草坪出击后，己方伙伴各恢复 1 点。');
// 校园伙伴
unit('橘子学长',1,1,2,'rush','离场时获得 1 格灵感。');
unit('迎新志愿者',1,1,3,'guard');
unit('摄影社员',3,2,2,'long safe');
unit('桃北大厨',2,2,2,'','入场时，己方社长恢复 3 点人气。');
unit('写生社员',2,2,2,'','进入大草坪时抽 1 张牌。每人仅触发一次。');
unit('滑板社长',3,3,3,'swift','移动到大草坪时，本回合攻击 +1。');
unit('校医院医师',3,2,4,'','己方回合结束时，左右相邻的己方牌各恢复 2 点。');
unit('北门门卫',4,3,6,'guard');
unit('九龙湖白鹅',5,4,5,'rush wave');
// 校园地标与物件
event('九曲桥折返',2,'midRival','将一名对方草坪伙伴送回其后排。若没有空位，直接离场。');
event('校园接驳车',1,'friend','选择后排伙伴，直接送至草坪空位并恢复出击机会。');
event('九龙湖喷泉',4,'lawnAny','草坪上所有伙伴各受 3 点伤害。');
event('桃北早饭',1,'ally','己方一张在场牌恢复 3 点。若回满，再抽 1 张。');
event('草坪放飞',2,'friend','一名伙伴永久获得 +2/+1 和远程。');
event('至善亭小憩',2,'self','己方社长恢复 3 点人气，获得 2 格灵感。');
gear('迎新喇叭',2,2,2,'wave','社长可向草坪出击，波及相邻的敌方牌。');
gear('复习资料',2,1,3,'','社长可向草坪出击，装备时为自己加一层屏障。');
gear('长焦相机',4,3,2,'long safe','社长可远程出击，不受反击。');
// 后手专享，无法编入牌组
event('加场券',0,'self','本回合增加 1 点行动点。');
export const cards=all;
export const ticket=54,capacity=8,maxAP=10,maxCharge=4,deckSize=30;
export const isClub=n=>Number.isInteger(n)&&n>=0&&n<clubs.length;
export const legalCard=(id,c)=>Number.isInteger(id)&&id>=0&&id<ticket&&(cards[id].club===c||cards[id].club===-1);
export function validDeck(list,c){
 if(!isClub(c)||!Array.isArray(list)||list.length!==deckSize)return false;
 const counts=new Uint8Array(ticket);
 for(const id of list)if(!legalCard(id,c)||++counts[id]>2)return false;
 return true;
}
const supports=[[37,38,41,44,46,49],[37,39,42,45,47,48],[37,38,40,46,51,53],[36,37,39,43,44,46]];
export const byCost=(a,b)=>cards[a].cost-cards[b].cost||a-b;
// Two complete lists per club. The second list changes how the club
// gets to the lawn, rather than padding the deck with random cards.
const alternates=[[37,39,41,43,46,49],[37,38,41,43,46,52],[37,41,42,45,50,53],[37,39,42,43,47,50]];
export const presets=[['接力快攻','环湖冲刺'],['借阅补给','镜头追踪'],['长焦跟拍','装备联动'],['安可合奏','湖岸返场']];
export function starter(club,alt=false){
 const ids=[...Array.from({length:9},(_,i)=>i+9*club),...(alt?alternates:supports)[club]];
 return ids.concat(ids).sort(byCost);
}
export const roster=(club,deck)=>({club,deck:validDeck(deck,club)?deck.slice().sort(byCost):starter(club)});
export function explain(card,detail=false){
 const traits=card.flags.map(k=>keyword[k][0]).join(' · ');
 return [traits,card.text,...(detail?card.flags.map(k=>keyword[k][1]):[])].filter(Boolean).join('　');
}
