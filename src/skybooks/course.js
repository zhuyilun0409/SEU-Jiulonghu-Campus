// Fixed-point millimetres. Every four jumps end on a permanent open volume.
// The next leg starts there even after an automatic rescue or save/resume.
export const volumes=[
 {name:'晨读',caption:'晨光与纸翼',hint:'12 阶 · 初次飞行',theme:0,par:75},
 {name:'追风',caption:'借一阵晚风',hint:'16 阶 · 弹簧与横移',theme:1,par:98},
 {name:'星夜',caption:'星图收藏家',hint:'20 阶 · 消隐折页',theme:2,par:125},
 {name:'今日天梯',caption:'每日一卷',hint:'16 阶 · 每日同题',theme:1,par:100}
];
export const today=()=>{
 const d=new Date();return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
};
const {min,round,abs}=Math;
const spread=4;
export const roof=n=>n%spread===0;
export const startOf=n=>n-n%spread;
export const names={home:'起点',safe:'存档点',win:'终点',book:'课本',glide:'纸翼',spring:'弹簧本',slide:'横移书',fold:'折页'};
export const labels={
 book:'靠近边缘起跳',glide:'长按跳跃，展开纸翼飞过长间隙',
 spring:'金色弹簧本跳得更高',slide:'看准移动方向再跳',fold:'折页会合上，尽快起跳'
};
// [centre x, binding, full width]. Fixed checkpoint x=0 permits shuffling
// whole passages without ever shuffling an individual jump out of reach.
const patterns=[
 [[-3420],[-45],[3590],[0]],
 [[3670],[180,'glide',3350],[-5440],[0]],
 [[-3940,'slide',3170],[580],[4490,'spring'],[0]],
 [[3890,'spring'],[-250,'slide',3320],[-4620,'glide',3340],[0]],
 [[-4220,'glide',3030],[1980],[5390,'slide',3070],[0]],
 [[4260,'slide',2650],[320,'spring',2700],[-4550],[0]],
 [[-4170,'spring',3050],[240,'glide',3140],[5660],[0]],
 [[4130,'fold',3190],[510,'slide',2700],[-3710,'spring'],[0]],
 [[-4400,'slide',2910],[305,'fold',2900],[4150,'glide',3170],[0]],
 [[4350,'spring'],[-855,'fold',2990],[-4700,'slide',3010],[0]],
 [[-3850,'fold'],[670,'glide',3460],[5770,'fold',3170],[0]],
 [[4220,'slide',2790],[-275,'spring',2820],[-5310,'fold',2950],[0]]
];
const orders=[[0,1,2],[2,4,3,6],[7,8,10,9,11]];
const duration=kind=>kind==='slide'?240:0;
export function pages(mode,seed){
 let x=seed>>>0;
 const rng=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
 const daily=mode===3,route=orders[mode]?.slice()||[];
 if(daily){
   const pool=[1,2,3,4,5,6,7,8,9,10,11];
   for(let i=0;i<4;i++)route.push(pool.splice(Math.floor(rng()*(i?pool.length:6)),1)[0]);
 }
 const all=[];
 function place(x,kind,w,offset=0){
   const i=all.length,prev=all[i-1];
   const dy=!i?0:prev.kind==='spring'?3570:prev.kind==='glide'?1220:
     abs(prev.base-x)>4860?1410:mode===0?1610:1750;
   const amp=kind==='slide'?min(810,6650-abs(x)):0;
   const stamp=i%4===2?round(w*.286)*Math.sign(x-prev.base):0;
   const p={i,base:x,x,y:prev?prev.y+dy:0,w,kind,amp,stamp,taken:false,
      period:duration(kind),offset,pressed:-1,opens:0};
   all.push(p);
 }
 place(0,'home',5030);
 route.forEach((k,j)=>{
   const dir=daily&&rng()<.5?-1:1;
   for(const [i,[x,type,w]] of patterns[k].entries()){
     const terminal=i===3;
     const kind=terminal?(j===route.length-1?'win':'safe'):type||'book';
     place(x*dir,kind,terminal?4340:w||[3370,3040,2750,2940][mode],daily?Math.floor(rng()*240):(j*93+i*48)%240);
   }
 });
 return all;
}
// Ease in at each end. The room and both rendering clients must agree
// regardless of their frame rates and implementations of sine.
export function at(p,t){
 if(!p.amp)return p.base;
 const half=p.period*.5,n=(t+p.offset)%p.period;
 const u=abs(half-n)/half;
 return p.base+round(p.amp*(u*u*(6-4*u)-1));
}
export function clock(t){
 const n=Math.floor(t/60);
 return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')+'.'+Math.floor((t%60)/6);
}
export const frameLabel=id=>id===0?'启程':id+' 阶';
