import {campus,axis} from './taoyuan-plan.js';

export const destinations={
  welcome:['迎新引导处',...campus(1.36,62.5),axis],
  dorm:['桃八C宿舍楼',...campus(16,-35.9),axis],
  teaching:['教学楼1',345.56,75.95,.0627]
};
const aliases={
  '迎新引导处':'迎新志愿者 迎新处 小程',
  '桃八C宿舍楼':'桃园8C 桃园八舍 桃8C 桃八C310室 C310 310寝室 宿舍区',
  '教学楼1':'教一 教学楼一 第一教学楼 教1 教一103 教一109 教一211 J1-103 J1-109 J1-211 微积分 线性代数 英语分级'
};
export function termMatch(name,value){
  const q=value.replace(/\s+/g,'').toUpperCase();
  return name.toUpperCase().includes(q)||!!aliases[name]?.includes(q);
}
// Separate collision islands share the campus controller and never overlap the academy.
export const plans={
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
