import {basketballCourts} from './court-sites.js';
import {shuttlePin} from './shuttle/pin.js';
import {mailStops} from './post/stations.js';
import {banks} from './angling/guide.js';
import {discPin} from './library-plan.js';
import {academyArrival,bingwenArrival} from './taoyuan-plan.js';
import {destinations,libraryDoor,poolDoor,diningDoor,diningUpper,gymDoor,theatreDoor,lectureDoor,hubinDoor,storeDoor} from './term-plan.js';
import {spaces} from './year-activities.js';
import {teachingName} from './academics.js';

import {stonePin,courtCenter} from './stone-court-plan.js';
import {pondPin} from './east-bank.js';
import {courtPin,frameV,fountainPin} from './library-plan.js';
export const groups=['全部','地标','教学','生活','运动','校门','室内','收藏'];
export function category(name){
  if(name.endsWith('门'))return '校门';
  if(/体育|田径|球场|游泳|射箭场|异能对决/.test(name))return '运动';
  if(/宿舍|食堂|快递|宾馆|[园][0-9]|^[梅桃橘兰]园$|迎新/.test(name))return '生活';
  return /书院|教学|计算机|实验楼|软件楼|科研楼|田家炳|纪忠楼/.test(name)?'教学':'地标';
}
const interior=(key,label,door,room,spawn,words,info)=>({
  key:'in-'+key,label,pin:door,room,spawn,group:'室内',words,info
});
export const interiors=[
  interior('theatre','焦廷标馆 · 剧场',theatreDoor,'theatre',null,'礼堂 演出 舞台','主剧场 · 后厅'),
  interior('lecture','纪忠楼 · 阶梯教室',lectureDoor,'lecture',null,'大教室 自习 讲台','后排 · 阶梯教室'),
  interior('hubin','湖滨餐厅 · 一楼',hubinDoor,'hubin',null,'湖滨食堂 咖啡 湖景','临湖餐桌 · 甜点'),
  interior('store','橘园超市',storeDoor,'store',null,'校园超市 教育超市 购物','橘园食堂一楼'),
  interior('bingwen','秉文书院 · 共享长廊',bingwenArrival,'bingwen',null,'茶室 工作坊 舞蹈房 书画室 桃八B','长廊 · 茶室 · 多功能厅'),
  interior('canteen','桃园北食堂 · 一楼',diningDoor,'canteen',null,'桃北 一楼 基本大伙 民族餐厅','基本大伙 · 民族餐厅'),
  interior('dining','桃园北食堂 · 二楼',diningUpper,'dining',[0,11.42,0],'桃北 二楼 自选餐 风味餐厅','风味窗口 · 休闲餐饮吧'),
  interior('arena','体育馆 · 主馆',gymDoor,'arena',null,'九龙湖体育馆 篮球场 主场 看台','南侧入口 · 主赛场'),
  interior('library','李文正图书馆 · 二楼中厅',libraryDoor,'library',null,'图书馆 服务台 检索','南门 · 总服务台'),
  interior('reading','图书馆 · B303 未来学习中心',libraryDoor,'reading',null,'三楼 阅览室 自习 临湖 追光剧场','西窗 · 九曲桥'),
  interior('pool','游泳馆 · 池畔',poolDoor,'pool',null,'泳池 游泳池 泳道','南侧池畔'),
  interior('welcome','健雄书院 · 报到席',academyArrival,'academy',[-13.934,-.89,0],'林老师 报到 报道 JH01','到林老师面前 · 按 E 交流'),
  interior('hall','健雄书院 · 报告厅',academyArrival,'academy',[...spaces.hall.spawn,0],'江老师 大学十问 人文讲座','讲座请先在日志中预约'),
  interior('tutor','健雄书院 · 导师室',academyArrival,'academy',[...spaces.tutor.spawn,Math.PI/2],'导师交流 午谈','导师交流请先在日志中预约'),
  interior('room','健雄书院 · 讨论室',academyArrival,'academy',[...spaces.room.spawn,Math.PI/2],'特色课程 讨论','特色课程请先在日志中预约'),
  interior('coffee','健雄书院 · 咖啡厅',academyArrival,'academy',[17.32,1.28,-Math.PI/2],'咖啡吧 喝咖啡','靠窗座位 · 可以坐下'),
  interior('one','教一 · 一层走廊',destinations.teaching,'teaching',null,'教学楼1 103 109 自习 微积分 线性代数','左侧 103 · 右侧 109'),
  interior('exam','教一 · 211 教室',destinations.teaching,'exam',[0,2.7,0],'英语 分级 分班 考试 教学楼1','二层教室 · 英语分级'),
  interior('third','桃八 C · 三层走廊',destinations.dorm,'corridor',[0,.16,Math.PI/2],'桃园八舍 C310 门口 三楼','C310 门口'),
  interior('home','桃八 C310 · 宿舍',destinations.dorm,'suite',null,'桃园八舍 8C 桃8C 寝室 回寝','行李与书桌 · 期末笔记')
];
// Secondary photo stops do not add requirements to the existing campus album.
export const courtStops=[
  [courtPin('草坪取景框',.41,frameV+5.35),'大草坪 红框 相框 合影 打卡','向北望图书馆'],
  [courtPin('月牙湾 · 亲水台阶',7.6,158.36,.178),'图书馆广场 亲水平台','馆前方圆拼花'],
  [courtPin('月牙湾 · 林荫路',-181,132.08,-Math.PI/2),'图书馆西 树荫 林阴路','向东走到桥头'],
  [courtPin('南门圆庭',-2,712.3),'东南大学 校标 校徽 为党育人 为国育才 南门广场','校标广场'],
  [fountainPin,'月华 喷泉 水池 图书馆广场','面向图书馆看水柱与灯光'],
  [stonePin,'圆形广场 九曲桥西 露天看台 圆形石坪 湖边座位','沿中间台阶走下去，靠近石阶可以坐下'],
  [['异能对决 · 湖畔石坪',courtCenter[0],courtCenter[1]+2.5,0],'人机 对战 单机 异能 擂台 挑战','单机 · 到石坪中央按 E 开始对决',true],
  [pondPin,'图书馆东侧 长廊 红砖路 小桥','林下回廊与水边座椅']
];
export function catalogue(places){
  const outside=pin=>({key:'out-'+pin[0],label:pin[0],pin,group:category(pin[0])});
  const main=places.map(outside);
  for(const spot of main){
    if(teachingName(spot.label))spot.info='到达后可点「自由上课」';
    if(spot.label==='桃园射箭场')spot.info='排球场北侧 · 白色遮棚';
  }
  const lawn=main.find(s=>s.label==='中央大草坪');
  const office=main.find(s=>s.label==='行政办公楼');
  if(office){office.words='行政楼 办公楼 柱廊 天井 椭圆广场';office.info='椭圆广场 · 面向蓝顶柱廊'}
  if(lawn)lawn.words='I LOVE SEU I♥SEU ISEU 我爱东大 爱心';
  const kite=main.find(s=>s.label==='中央大草坪 · 风筝区');
  if(kite){kite.words='中央大草坪 风筝 放飞 风圈 涂鸦';kite.info='到达后按 E 开始风筝工坊'}
  const activities=basketballCourts.map(({pin})=>({...outside(pin),words:'半场 篮球 运动 投篮 1对1',info:'球场内按 E · 练习或对战'}));
  activities.push({...outside(shuttlePin),group:'运动',words:'羽毛球 球拍 单打 接力 体育馆副馆 球友',info:'主馆外 · 按 E 约球',singlePlayer:true});
  for(const {pin} of mailStops)activities.push({...outside(pin),group:'运动',words:'骑行 邮筒 邮差 纸飞机 邮路',info:'按 E · 骑车投递',singlePlayer:true});
  for(const b of banks)activities.push({...outside(b.pin),group:'运动',words:'钓鱼 垂钓 鱼竿 游鱼志 锦鲤',info:'按 E · 追踪鱼种与限时赛',singlePlayer:true});
  activities.push({...outside(discPin),group:'运动',words:'飞盘 传接盘 草坪活动',info:'按 E · 限时接力与自由练习',singlePlayer:true});
  return [...main,...activities,...courtStops.map(([pin,words,info,singlePlayer])=>({...outside(pin),words,info,singlePlayer})),...interiors];
}
export function manualPoint(x,z,a=0){
  const loc=[x,z].map(n=>Math.round(n)).join(', ');
  return {key:'xy-'+loc,label:'落点 '+loc,pin:['自选落点',x,z,a],group:'自选'};
}
export function savedSpots(raw){
  const out=[],keys=new Set();
  for(const item of Array.isArray(raw)?raw.slice(0,24):[]){
    let entry;
    if(typeof item==='string'&&item.length<64&&/^(in|out)-/.test(item))entry=item;
    else if(Array.isArray(item)&&item.length===3&&item.every(Number.isFinite)&&
      Math.abs(item[0])<1300&&Math.abs(item[1])<1100)entry=item.slice();
    if(!entry)continue;
    const id=Array.isArray(entry)?manualPoint(...entry).key:entry;
    if(keys.has(id))continue;
    keys.add(id);out.push(entry);
  }
  return out;
}
export function matchSpot(item,value,match){
  const q=value.trim().toUpperCase().replace(/[\s·-]/g,'');
  const normal=s=>s.toUpperCase().replace(/[\s·-]/g,'');
  const numbered=/^教学楼([1-8])$/.exec(item.label);
  const aliases=numbered?teachingName(item.label)+' 教'+numbered[1]+' J'+numbered[1]:'';
  return !q||normal([item.label,item.words||'',aliases,item.group].join(' ')).includes(q)||match?.(item.pin[0],value);
}
