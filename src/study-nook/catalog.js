// A cell is 6.6 cm in C310. Each model rests on a rectangular footprint;
// cosmetics from other activities never block the seven packing puzzles.
export const W=14,D=7;
export const definitions=[
 ['light','折臂台灯',2,2],['laptop','笔记本电脑',5,4],['books','一排课本',3,2],['notes','课堂笔记',4,3],
 ['mug','搪瓷杯',2,2],['pot','小盆栽',2,2],['pen','彩铅筒',2,2],['frame','木相框',3,1],
 ['radio','小音箱',3,2],['clock','闹钟',2,1],['bloom','郁金香',2,2],['snack','茶歇',2,2],
 ['camera','拍立得',2,2],['crane','纸鹤',2,2],['phones','耳机架',2,3],['bento','午餐盒',3,2],
 ['cat','猫咪摆件',2,2,'cats','寻猫手账 · 拍到一只猫'],
 ['fish','锦鲤缸',3,2,'angling','湖畔垂钓 · 钓到一种鱼'],
 ['bus','接驳车',3,2,'dispatch','接驳值班室 · 获得一星'],
 ['bird','羽球杯',2,2,'shuttle','三号馆飞羽 · 战胜一个难度'],
 ['basket','篮球架',2,2,'basket','五点三分赛 · 命中一球'],
 ['lantern','湖心灯',2,2,'lantern','湖心守灯 · 一次通关'],
 ['plane','送信纸翼',2,2,'post','湖畔邮差 · 集到一枚邮戳'],
 ['cup','院系奖杯',2,2,'any','累计集到六枚活动印章']
];
export const items=definitions.map(([id,label,w,d,prize,tip],i)=>({id,label,w,d,prize,tip,i}));
export const byId=Object.fromEntries(items.map(a=>[a.id,a]));
export const styles=[
 {name:'林梢晨光',brief:'晨光',wall:0xb8cebd,frame:0xffedd1,maple:0xd89f65,dark:0x79472f,weave:0x2e706a,mat:0x2b7a73,sky:'#87b6cf',sun:0xffe6bd},
 {name:'橘子汽水',brief:'夕照',wall:0xe2b792,frame:0xffe7c4,maple:0xb47650,dark:0x683828,weave:0x8c4231,mat:0xa05440,sky:'#e8967a',sun:0xffc584},
 {name:'熄灯以前',brief:'夜读',wall:0x344e69,frame:0xa69a8f,maple:0x9d6552,dark:0x392936,weave:0x273a64,mat:0x344f7b,sky:'#27335e',sun:0xffe5c4}
];
export function available(marks){
 const found=marks.filter(a=>a.tier>0).map(a=>a.id);
 return new Set(items.filter(e=>!e.prize||(e.prize==='any'?found.length>=6:found.includes(e.prize))).map(e=>e.id));
}
export const piece=(id,x,z,r=0)=>({id,x,z,r});
export function size(p){
 const a=byId[p.id];
 return p.r%2?[a.d,a.w]:[a.w,a.d];
}
export function box(p){
 const [w,d]=size(p);
 return {x:p.x,z:p.z,w,d};
}
export const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.z<b.z+b.d&&a.z+a.d>b.z;
export const touching=(a,b)=>(a.x===b.x+b.w||a.x+a.w===b.x)&&a.z<b.z+b.d&&a.z+a.d>b.z||
  (a.z===b.z+b.d||a.z+a.d===b.z)&&a.x<b.x+b.w&&a.x+a.w>b.x;
export function invalid(list,p){
 if(!p||typeof p.id!=='string'||!Object.hasOwn(byId,p.id)||![p.x,p.z,p.r].every(Number.isInteger)||p.r<0||p.r>3)return '物件无效';
 const a=box(p);
 if(a.x<0||a.z<0||a.x+a.w>W||a.z+a.d>D)return '超出桌垫边缘';
 const q=list.find(q=>q.id!==p.id&&overlap(a,box(q)));
 return q?'碰到了'+byId[q.id].label:'';
}
export function clampPiece(p){
 const [w,d]=size(p);
 p.x=Math.max(0,Math.min(W-w,Math.round(p.x)));
 p.z=Math.max(0,Math.min(D-d,Math.round(p.z)));
 return p;
}
export function nearest(list,target,zone){
 const [w,d]=size(target);
 let best=null,low=Infinity;
 for(let z=0;z<=D-d;z++)for(let x=0;x<=W-w;x++){
   const p=piece(target.id,x,z,target.r);
   const cost=(x-target.x)**2+(z-target.z)**2+(zone&&overlap(zone,box(p))?W*W+D*D:0);
   if(cost<low&&!invalid(list,p)){best=p;low=cost}
 }
 return best;
}
export function turn(p,by=1){
 const [w,d]=size(p);
 const q={...p,r:(p.r+by+4)%4},[nw,nd]=size(q);
 return clampPiece({...q,x:p.x+Math.floor(w/2)-Math.floor(nw/2),z:p.z+Math.floor(d/2)-Math.floor(nd/2)});
}
export const initial=()=>[
 piece('light',0,0),piece('books',4,0),piece('laptop',7,1),piece('pot',12,0),
 piece('notes',1,3),piece('pen',5,3),piece('mug',12,4),piece('clock',2,1)
];
