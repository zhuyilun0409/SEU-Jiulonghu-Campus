// Shared by the room and the local simulation. Positions are in millimetres,
// time is in 60 Hz ticks. No renderer, wall-clock or device-dependent state.
export const key={left:1,right:2,jump:4,drop:8,fire:16,can:32,dash:64};
export const validKeys=n=>Number.isInteger(n)&&n>=0&&n<128&&(n&3)!==3;
export const rules=[
 {name:'落台赛',blurb:'把对手打出场外，守住最后一颗星。',seconds:135},
 {name:'换枪赛',blurb:'每击飞一次换一把枪，率先完成六次击飞的一方获胜。',seconds:150},
 {name:'一击赛',blurb:'所有冲击大幅增强，抢先出手，留着冲刺回场。',seconds:90}
];
export const stages=[
 {name:'晨读湖畔',tag:'宽书台',note:'底层相连，站稳再反击。'},
 {name:'九曲夕照',tag:'桥下回廊',note:'中间有缺口，下层还有一本接应的书。'},
 {name:'午夜自习',tag:'限时折页',note:'红色书页会合上，留意封边的倒计时。'}
];
export const modes=['单挑','四人混战','双人组队'];
export const grades=['新手','进阶','高手'];
export const sides=['蓝队','橙队','紫队','绿队'];
export const colors=['#31ceff','#ff7b48','#c98fff','#79e972'];
export const library=[
 {name:'粉笔连发枪',brief:'弹药无限，连续命中越推越远。',color:'#65e4ff',size:0,cool:13,v:464,push:129,lift:67,ink:13,life:48},
 {name:'荧光速写笔',brief:'高速点射，封住对手的落点。',color:'#8ef75c',size:28,cool:6,v:552,push:83,lift:42,ink:7,life:33},
 {name:'板擦散射炮',brief:'五枚扇形板擦，贴近能打出重击。',color:'#ffb12b',size:6,cool:36,v:469,push:126,lift:94,ink:12,life:17},
 {name:'直尺光束枪',brief:'短暂蓄光，沿一条直线穿过所有对手。',color:'#ed9bff',size:4,cool:49,v:1470,push:307,lift:115,ink:29,life:20},
 {name:'折纸火箭筒',brief:'纸飞机撞人或着地爆开，离爆点越近推力越大。',color:'#ff6457',size:4,cool:44,v:293,push:299,lift:145,ink:30,life:61},
 {name:'乒乓弹射器',brief:'乒乓球碰书脊弹起，飞到尽头还会折返。',color:'#fff364',size:12,cool:19,v:355,push:161,lift:106,ink:16,life:112},
 {name:'试卷回旋镖',brief:'投出后原路返回，来回都能命中。',color:'#63ffd6',size:7,cool:26,v:465,push:164,lift:87,ink:17,life:51}
];
export const extras=[
 {name:'汽水补给',brief:'再装一罐汽水。',color:'#ff805d'},
 {name:'纸翼背包',brief:'12 秒内能三段跳，长按起跳滑翔。',color:'#81e4ff'},
 {name:'银杏护符',brief:'8 秒内挡住下一次命中。',color:'#ffd359'},
 {name:'轮滑鞋',brief:'10 秒内提高移速，冲刺冷却减半。',color:'#90ed92'}
];
export const supply=[...library,...extras];
export const ladder=[1,2,5,4,3,0];
export const lifeCounts=[3,5,7];
export const maxInk=200,canTime=540,dashTime=85;
export const wall=11400,floor=-3890,gravity=8,jumpSpeed=222,bootSpeed=137;
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const alive=p=>!p.out&&!p.wait;
export const enemy=(a,b)=>a.team!==b.team;
export const teamId=(mode,i)=>mode===2?i>>1:i;
export const tint=p=>colors[p.team];
export const roll=g=>{
 g.rng=(Math.imul(g.rng,1664525)+1013904223)>>>0;
 return g.rng;
};
export const defaults=()=>({brawl:1,stage:0,mode:0,rule:0,lives:5,level:1});
const index=(v,n)=>Number.isInteger(v)&&v>=0&&v<n;
export const legal=v=>v?.brawl===1&&index(v.stage,stages.length)&&index(v.mode,modes.length)&&index(v.rule,rules.length)&&lifeCounts.includes(v.lives)&&index(v.level,grades.length);
export const clean=v=>legal(v)?{brawl:1,stage:v.stage,mode:v.mode,rule:v.rule,lives:v.lives,level:v.level}:null;
// Only mixed / team LAN games have extra human seats. Keep this choice out
// of solo preferences, which must still open correctly on a shared keyboard.
export function roomRules(v){
 const opts=clean(v);
 if(!opts||v.humans===undefined)return opts;
 if(![2,3,4].includes(v.humans)||!opts.mode&&v.humans!==2)return null;
 return {...opts,humans:v.humans};
}
export const emit=(g,type,x,y,owner=-1,item=0,dx=0,dy=0)=>{
 g.fx.push({id:++g.no,type,t:g.t,x,y,owner,item,dx,dy});
 if(g.fx.length>64)g.fx.shift();
};
export function pagesFor(stage){
 // The edge of every illustrated page is also its landing boundary.
 const pages=[];
 const book=(x,y,w,kind='flat',range=0,phase=0)=>pages.push({
   i:pages.length,x,base:x,y,w,half:w/2,kind,range,phase,dx:0,away:0,warn:0
 });
 const pair=(x,y,w,kind,range=0)=>{
   book(-x,y,w,kind,-range);book(x,y,w,kind,range);
 };
 if(stage===0){
   book(0,0,16100,'home');
   pair(5640,2620,5270);
   book(0,5220,6810,'safe');
 }else if(stage===1){
   pair(5250,0,6550);
   book(0,-1210,4620,'safe');
   book(0,2320,5840,'home');
   pair(7570,2510,2950);
   pair(4110,4860,4250,'slide',910);
 }else{
   book(0,0,10900,'home');
   pair(7410,410,3180,'fold');
   pair(5090,2700,4960,'slide',1190);
   book(0,5150,5370,'safe');
 }
 return pages;
}
export function movePages(g){
 for(const a of g.pages){
   const x=a.x;
   if(a.range){
     // Fixed-point smoothstep avoids different trig rounding on the two peers.
     const t=Math.abs(g.t%360-180);
     a.x=a.base+Math.round(a.range*(1-2*t*t*(540-2*t)/5832000));
   }
   a.dx=a.x-x;
   if(a.kind==='fold'){
     const at=(g.t+(a.i===1?0:232))%492;
     a.away=at>=387?492-at:0;
     a.warn=at>=292&&at<387?387-at:0;
     if(at===292)emit(g,'warn',a.x,a.y,-1,a.i);
     if(at===387||at===0)emit(g,'fold',a.x,a.y,-1,a.i);
   }
 }
}
export const inside=(a,x,pad=115)=>!a.away&&Math.abs(x-a.x)<=a.half+pad;
export function feetAt(g,x,y,old){
 let best=null;
 for(const a of g.pages)if(a.y<=old&&a.y>=y&&inside(a,x)&&(!best||a.y>best.y))best=a;
 return best;
}
export function home(g,i){
 const l=i===0||i===3;
 if(i<2){
   if(g.stage===1)return [l?0:1,l?-5330:5330];
   return [0,(l?-1:1)*(g.stage===2?3890:5210)];
 }
 const shelf=g.stage===0?(l?1:2):g.stage===1?(l?6:7):(l?3:4);
 const a=g.pages[shelf];return [shelf,a.x];
}
