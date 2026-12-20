import {underOffice} from './office-plan.js';
import {teachingName} from './academics.js';
import {inBooth} from './range/plan.js';
import {underGallery} from './east-bank.js';
import {underNorthGate,welcomeStop} from './north-arrival.js';
import {diningDoor,diningUpper,diningSteps,stairs,diningArcade} from './taobei-plan.js';
export {diningDoor,diningUpper} from './taobei-plan.js';
import {campus,axis,bingwenArrival} from './taoyuan-plan.js';

export const libraryDoor=['李文正图书馆南门',3.43,54.3,.063];
export const poolDoor=['游泳馆正门',805.54,-28.86,.063];
export const gymDoor=['体育馆主馆南门',713,168.04,.063];
export const gymFront={x:712.82,z:165.33,yaw:gymDoor[3],width:10.81,back:-3.98,front:.48};
function atGymDoors(x,z){
  const {x:u,z:v,yaw,width,front}=gymFront;
  const dx=x-u,dz=z-v,c=Math.cos(yaw),s=Math.sin(yaw);
  const distance=dx*s+dz*c-front;
  return distance>=0&&distance<=2.3&&Math.abs(dx*c-dz*s)<width/2;
}
export const theatreDoor=['焦廷标馆剧场入口',666.69,-41.09,.063];
export const lectureDoor=['纪忠楼南门',-325.75,117.06,.063];
export const hubinDoor=['湖滨餐厅入口',-224.06,-251.42,.063];
export const storeDoor=['橘园超市入口',-539.37,553.59,.063];
const underEaves=[diningDoor,theatreDoor,lectureDoor,hubinDoor,storeDoor];
export const atVenuePorch=(x,z)=>underOffice(x,z)||underGallery(x,z)||underNorthGate(x,z)||
  inBooth(x,z)||diningArcade(x,z)||underEaves.some(([,u,v])=>Math.abs(x-u)<3.6&&Math.abs(z-v)<3.65);
export const publicDoors=[{pin:libraryDoor,room:'library',height:6.37,radius:3.05},
  {pin:theatreDoor,room:'theatre',height:.145,radius:3.42},
  {pin:lectureDoor,room:'lecture',height:.095,radius:3.55},
  {pin:hubinDoor,room:'hubin',height:.095,radius:3.8},
  {pin:storeDoor,room:'store',height:.095,radius:3.23},
  {pin:bingwenArrival,room:'bingwen',height:.18,radius:2.96,existing:true},
  {pin:diningDoor,room:'canteen',height:.52,radius:3.36},
  {pin:gymDoor,room:'arena',height:.17,radius:3.05,approach:atGymDoors},
  {pin:poolDoor,room:'pool',height:.18,radius:3.12},
  {pin:diningUpper,room:'dining',height:stairs.level,radius:2.14}];
export const newDoorPins=publicDoors.filter(d=>!d.existing).map(d=>d.pin).concat([diningSteps]);
export const basin={x:3700,width:25,length:50,level:-.13,lanes:10};
export function inBasin(x,z){return Math.abs(x)<basin.width/2&&Math.abs(z)<basin.length/2}

export const destinations={
  welcome:welcomeStop,
  dorm:['桃八C宿舍楼',...campus(16,-35.9),axis],
  teaching:['教学楼1',345.56,75.95,.0627]
};
const aliases={
  '桃园射箭场':'射击场 练习靶场 单机打靶 弓箭 反曲弓 运动手枪 排球场北侧 亮靶速射 移动靶',
  '焦廷标馆剧场入口':'焦廷标馆大礼堂 焦厅 大剧场 焦廷标馆正门',
  '纪忠楼南门':'纪忠楼正门 纪忠楼阶梯教室 阶梯教室 纪中楼',
  '湖滨餐厅入口':'湖滨食堂 文科楼餐厅 湖滨咖啡 湖滨餐厅正门',
  '橘园超市入口':'教育超市 校园超市 橘园食堂一楼 橘园生活超市',
  '桃园北食堂正门':'桃北 桃园北食堂入口 桃北食堂 桃北一楼',
  '桃园北食堂二楼平台':'桃北二楼 桃北平台 桃北二层',
  '桃园北食堂外楼梯':'桃北楼梯 桃北外楼梯 桃园北食堂楼梯 桃北二楼楼梯',
  '体育馆主馆南门':'主体育馆 体育馆正门 九龙湖体育馆主馆 篮球馆 羽毛球馆',
  '李文正图书馆南门':'图书馆南门 图书馆入口 B303 未来学习中心 追光剧场',
  '游泳馆正门':'游泳馆入口 泳池 游泳池 泳道',
  '迎新引导处':'北门迎新引导处 北门报到 迎新志愿者 迎新处 小程',
  '桃八C宿舍楼':'桃园8C 桃园八舍 桃8C 桃八C310室 C310 310寝室 宿舍区',
  '教学楼1':'教一 教学楼一 第一教学楼 教1 教一103 教一109 教一211 J1-103 J1-109 J1-211 微积分 线性代数 英语分级'
};
export function termMatch(name,value){
  const q=value.replace(/\s+/g,'').toUpperCase();
  const school=teachingName(name);
  if(school&&(q==='CVS'||q==='CVS.SEU.EDU.CN'||[school,'自由上课','东大云课堂','在线课程'].some(alias=>alias.includes(q))))return true;
  return name.toUpperCase().includes(q)||!!aliases[name]?.includes(q);
}
function venue(title,x,spawn,outside,width,depth,area,regions){
  return {title,x,spawn,outside,leave:'离开'+outside[0].replace(/(正门|南门|入口|二楼平台)$/,''),map:{width,depth,area,regions},
    inside:(u,v)=>Math.abs(u)<width/2-.13&&Math.abs(v)<depth/2-.13};
}
// The same profile drives steps, seated poses, camera and saved landings.
export const tiers={theatre:{start:-8.6,pitch:1.34,rise:.206,rows:14},lecture:{start:-3.6,pitch:1.32,rise:.157,rows:8}};
export function tierHeight(id,z){
  const t=tiers[id];if(!t)return 0;
  if(id==='theatre'&&z< -12.2)return Math.min(4,1+Math.floor((-12.2-z)/.39))*.2;
  return Math.max(0,Math.min(t.rows,1+Math.floor((z-t.start)/t.pitch)))*t.rise;
}
// Separate collision islands share the campus controller and never overlap the academy.
export const plans={
  theatre:venue('焦廷标馆 · 剧场',4700,[0,13.88,.088],theatreDoor,34,36,(x,z)=>z< -12.2?'舞台':z< -8.6?'台前':z>10.15?'后厅':'观众席',
    [[0,-15,34,6,'舞台','#993f41'],[0,-10.5,34,3,'台前','#95613e'],[-9,1,16,20,'西区'],[9,1,16,20,'东区'],[0,14.5,34,7,'出口','#805739']]),
  lecture:venue('纪忠楼 · 阶梯教室',4900,[0,7.93,.016],lectureDoor,18,21,(x,z)=>z< -5.4?'讲台':z>7?'后门':'阶梯座位',
    [[0,-7,18,7,'讲台 · 投影','#345a49'],[0,1.8,18,10.6,'自习区','#976344'],[0,8.8,18,3.4,'出口']]),
  hubin:venue('湖滨餐厅 · 一楼',5100,[0,8.25,.15],hubinDoor,34,24,(x,z)=>z< -6?'风味餐线':x< -10?'临湖座位':x>9?'咖啡与甜点':'用餐区',
    [[0,-9,34,6,'自选 · 风味','#875942'],[-13,3,8,18,'湖景'],[0,1,18,14,'用餐区','#9e7750'],[13,3,8,18,'咖啡'],[0,10,18,4,'出口']]),
  store:venue('橘园超市',5300,[0,5.92,.025],storeDoor,22,18,(x,z)=>z< -5?'冷藏区':x>5&&z>3?'收银台':z>4?'入口':'货架区',
    [[0,-7,22,4,'冷藏区'],[0,-.8,22,8.4,'文具 · 零食 · 日用','#866245'],[8,6.2,6,5.6,'收银'],[-3,6.2,16,5.6,'出口','#416884']]),
  bingwen:venue('秉文书院',3900,[15.5,4.1,.15],bingwenArrival,54,15,(x,z)=>z>1.66?
    x< -17?'茶室':x< -9?'舞蹈房':x<2?'多功能厅':x<13?'开敞学习区':'门厅':z> -1.66?'共享长廊':x>20?'学生工坊':Math.abs(x-3.5)<2.6?'会议室':Math.abs(x+18.5)<2.6?'导师室':'卡座阅读区',
    [[-22,4.5,10,6,'茶室'],[-13,4.5,8,6,'舞蹈'],[-3.5,4.5,11,6,'报告厅'],[7.5,4.5,11,6,'自习'],[20,4.5,14,6,'正门','#87583a'],[0,0,54,3,'','#ba9d72'],[-3.5,-4.5,47,6,'阅读 · 导师 · 会议'],[23.5,-4.5,7,6,'工坊']]),
  canteen:venue('桃园北食堂 · 一楼',4100,[-12,11,0],diningDoor,48,30,(x,z)=>z< -7?'基本大伙':x>14?'民族餐厅':x< -18?'沿街店面':z>10?'东门':'一楼餐厅',
    [[-6,-11,36,8,'基本大伙'],[-21,4,6,22,'小店','#96654b'],[-2,2,32,18,'就餐区','#946448'],[19,0,10,30,'民族餐厅'],[-9,13,20,4,'东门'],[8,13,12,4,'上楼']]),
  dining:venue('桃园北食堂 · 二楼',4300,[8,10.9,.24],diningUpper,48,30,(x,z)=>z< -7?'风味窗口':x>14?'自选餐线':x< -15?'休闲餐饮吧':'二楼餐厅',
    [[-6,-11,36,8,'风味窗口'],[-19,4,10,22,'饮品'],[0,2,28,18,'就餐区','#946448'],[19,0,10,30,'自选区'],[-6,13,16,4,'平台'],[8,13,12,4,'下楼']]),
  arena:venue('九龙湖体育馆 · 主馆',4500,[0,17.3,0],gymDoor,60,44,(x,z)=>Math.abs(z)>18?'看台入口':Math.abs(x)>19?'端线区':Math.abs(z)>10?'场边':'主赛场',
    [[0,0,60,44,'','#37698e'],[0,0,40,26,'主赛场','#98683c'],[0,19,16,6,'出口','#795341']]),
  pool:{title:'九龙湖游泳馆',x:basin.x,spawn:[-.62,28.05,0],outside:poolDoor,leave:'离开游泳馆',
    map:{width:38,depth:66,area:(x,z)=>inBasin(x,z)?'第 '+(1+Math.floor((x+basin.width/2)*basin.lanes/basin.width))+' 泳道':z>27?'南门大厅':'池畔',
      regions:[[0,0,38,66,'','#796b59'],[0,0,25,50,'泳池','#247088'],[0,29,26,8,'出口','#8b573f']]},
    inside:(x,z)=>Math.abs(x)<18.96&&Math.abs(z)<32.94&&!inBasin(x,z)},
  library:{title:'李文正图书馆 · 二楼',x:3300,spawn:[0,6.25,0],outside:libraryDoor,leave:'走出图书馆',
    map:{width:32,depth:20,area:(x,z)=>z>3?'南门':x< -4?'总服务台':x>4?'检索区':z< -5?'电梯厅':'二楼中厅',regions:[
      [-10,0,12,20,'总服务台'],[10,0,12,20,'检索区'],[0,0,8,20,''],[0,-7,8,6,'三楼','#87583a'],[0,8,8,4,'南门','#87583a']]},
    inside:(x,z)=>Math.abs(x)<15.98&&Math.abs(z)<9.98},
  reading:{title:'三楼 · B303 未来学习中心',x:3500,spawn:[15.4,0,Math.PI/2],outside:libraryDoor,leave:'走出图书馆',
    map:{width:38,depth:20,area:(x,z)=>x< -13?'西窗阅览区':x< -4&&z< -2?'追光剧场':z< -2?'研讨区':x>8?'图书区':'共享学习区',regions:[
      [-15.5,0,7,20,'西窗'],[-6,-6,12,8,'剧场','#81503a'],[8,-6,16,8,'研讨'],[2,4,28,12,'阅览 · 自习'],[17.5,0,3,20,'2F','#87583a']]},
    inside:(x,z)=>Math.abs(x)<18.98&&Math.abs(z)<9.98},
  teaching:{title:'教一 · 一层',x:2600,spawn:[-2.24,5.87,.08],outside:destinations.teaching,
    inside:(x,z)=>Math.abs(x)<13.8&&Math.abs(z)<7.8},
  exam:{title:'教一 · 二层',x:2900,spawn:[0,6.25,0],outside:destinations.teaching,
    inside:(x,z)=>Math.abs(x)<7.8&&Math.abs(z)<7.8},
  classroom:{title:'课堂',x:3100,spawn:[0,2.68,0],outside:destinations.teaching,
    inside:(x,z)=>Math.abs(x)<7.8&&Math.abs(z)<7.8},
  corridor:{title:'桃八 C · 三层',x:2700,spawn:[-7.6,0,-Math.PI/2],outside:destinations.dorm,
    inside:(x,z)=>Math.abs(x)<9.8&&Math.abs(z)<1.7},
  suite:{title:'桃八 C · 310 室',x:2800,spawn:[0,2.97,0],outside:destinations.dorm,
    inside:(x,z)=>Math.abs(x)<2.38&&z<3.9&&z> -5.4}
};
export const lessons=[
  {name:'微积分',room:'103',topic:'极限与等价无穷小',page:0,question:'当 x 趋近 0，(1 − cos x) / x² 趋近多少？',
   answers:['1 / 2','1'],right:0,hint:'用 1 − cos x = 2 sin²(x/2)，别漏掉分母里的 4。',
   note:'令 u = x/2，原式化为 ½(sin u / u)²，极限是 ½。'},
  {name:'线性代数',room:'109',topic:'向量的夹角',page:2,question:'向量 (1, 1) 和 (1, 0) 的夹角是多少？',
   answers:['90°','45°'],right:1,hint:'点积是 1，不是 0。再除以两个向量的长度。',
   note:'两向量点积为 1，长度分别为 √2 和 1，夹角为 π/4。'},
  {name:'英语分级练习',room:'211',topic:'A new beginning',page:3,question:'By the time I arrived, the class ___ already begun.',
   answers:['had','has'],right:0,hint:'到达是过去的事，上课发生得更早。',
   note:'By the time I arrived, the class had already begun. 过去的过去，用 had + 过去分词。'}
];
