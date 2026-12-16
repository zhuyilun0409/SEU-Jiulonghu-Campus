import {academyArrival} from './taoyuan-plan.js';
import {destinations} from './term-plan.js';
import {spaces} from './year-activities.js';

export const groups=['全部','地标','教学','生活','运动','校门','室内','收藏'];
export function category(name){
  if(name.endsWith('门'))return '校门';
  if(/体育|田径|球场|游泳/.test(name))return '运动';
  if(/宿舍|食堂|快递|宾馆|[园][0-9]|^[梅桃橘兰]园$|迎新/.test(name))return '生活';
  return /书院|教学|计算机|实验楼|软件楼|科研楼|田家炳|纪忠楼/.test(name)?'教学':'地标';
}
const interior=(key,label,door,room,spawn,words,info)=>({
  key:'in-'+key,label,pin:door,room,spawn,group:'室内',words,info
});
export const interiors=[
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
export function catalogue(places){
  return [...places.map(pin=>({key:'out-'+pin[0],label:pin[0],pin,group:category(pin[0])})),...interiors];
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
  const aliases=numbered?'教'+('〇一二三四五六七八'[numbered[1]])+' 教'+numbered[1]+' J'+numbered[1]:'';
  return !q||normal([item.label,item.words||'',aliases,item.group].join(' ')).includes(q)||match?.(item.pin[0],value);
}
