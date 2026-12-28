// Coordinates and bearings refer only to the modelled campus. The viewer
// stands at the pin, facing clockwise from north (+x east, +z south).
export const sites=[
 ['北门',373,-647.5,129,'报到处的红帐篷在校门内侧。'],
 ['东门',997.4,68.2,86,'进门往西走，两座体育场馆就在道路北侧。'],
 ['南门',43.7,770,356,'双塔之间是中央大道，北望能看见图书馆。'],
 ['西门',-667,176,273,'门外是西侧的路口，北面临湖。'],
 ['东北门',996.7,-677,39,'沿东侧路南行，会经过桃园的球场。'],

 ['九龙湖体育馆',710,192,0,'主馆南面的广场是辨认圆形屋顶的好位置。'],
 ['桃园田径场',932.8,-306.9,8,'跑道西面是桃园宿舍，北边还有球场。'],
 ['橘园田径场',-380,698,180,'往北穿过跑道边的树，就到橘园生活区。'],
 ['游泳馆',777,-14,0,'紧邻东侧道路，屋顶能看到起伏的红色拱线。'],
 ['中央大草坪',16.2,257.4,357,'草坪位于校区中轴，图书馆在北面。'],

 ['纪忠楼',-325,146,356,'教学楼群的西侧，往北走不远就能看到湖。'],
 ['教学楼一',344,96,356,'这里在教学组团西南，连廊通向后排教学楼。'],
 ['行政办公楼',-94.7,706.7,357,'离南门不远，在中轴西侧。'],
 ['焦廷标馆',631,-25,0,'红色剧场旁边是弧形外墙，往东能找到游泳馆。'],
 ['樱庭连桥',349,32,86,'粉色花树夹着木栈道，教学楼一在南面。'],

 ['李文正图书馆',6,119,357,'南侧台阶朝着喷泉和草坪。'],
 ['至善亭',-18,-278,356,'这里是湖的北岸，隔水能看到图书馆。'],
 ['九曲桥',-182.3,-62.8,177,'折线桥身在图书馆西边。'],
 ['人文社科科研楼',-326,-204,41,'北边是湖滨餐厅，往南走是纪忠楼。'],
 ['图书馆北',-50,-121,180,'湖与图书馆之间，沿湖往西能走到九曲桥。'],

 ['健雄书院',673,-405,348,'位于桃园生活区北侧，离桃八很近。'],
 ['桃园北食堂',635.4,-264.4,300,'招牌面向东边的桃园田径场。'],
 ['梅园食堂',664.1,445.2,358,'宿舍集中在它的南边，往北走是主馆。'],
 ['橘园宿舍',-542,732,34,'往东能见到橘园田径场，校区南边界就在身后。'],
 ['桃园环岛',452.4,-393.4,338,'校车向北开往迎新一带，东边是书院与宿舍。']
].map(([name,x,z,bearing,tip],id)=>({name,x,z,bearing,tip,id}));
export const compass=['北','东北','东','东南','南','西南','西','西北'];
export const wrap=a=>(a%360+360)%360;
export const sector=a=>compass[Math.round(wrap(a)/45)%8];
export const delta=(a,b)=>wrap(a-b+180)-180;
export const ray=(a,b)=>wrap(Math.atan2(b.x-a.x,a.z-b.z)*180/Math.PI);
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const limit=(v,a,b)=>Math.max(a,Math.min(b,v));
export const bounds={x:-940,z:-780,w:2160,h:1740};
export const inside=p=>Number.isFinite(p?.x)&&Number.isFinite(p.z)&&p.x>=bounds.x&&p.z>=bounds.z&&p.x<=bounds.x+bounds.w&&p.z<=bounds.z+bounds.h;
function random(seed){
 let n=Math.imul(Number(seed),2654435761)>>>0;
 n=(n^(n>>>16))>>>0;
 return max=>{
   n=(Math.imul(n,1664525)+1013904223)>>>0;
   return Math.floor(n/4294967296*max);
 };
}
const shuffle=(list,rnd)=>{
 const order=list.slice();
 for(let i=order.length-1;i>0;i--){
   const j=rnd(i+1);[order[i],order[j]]=[order[j],order[i]];
 }
 return order;
};
export function plan(seed){
 const rnd=random(seed);
 // Daily decks use five-day blocks. Every block visits all 25 sites,
 // including across a month boundary. Never use elapsed local hours for dates.
 const calendar=seed>999999?Date.UTC(Math.floor(seed/10000),Math.floor(seed/100)%100-1,seed%100)/86400000:null;
 const pins=shuffle([0,1,2,3,4].map(g=>{
   if(calendar===null)return g*5+rnd(5);
   const block=Math.floor(calendar/5),offset=calendar%5;
   const order=shuffle([0,1,2,3,4],random(block*7+g));
   const yesterday=shuffle([0,1,2,3,4],random((block-1)*7+g))[4];
   if(order[0]===yesterday)[order[0],order[1]]=[order[1],order[0]];
   return g*5+order[offset];
 }),rnd);
 const used=new Set(pins);
 return pins.map(i=>{
   const start=sites[i];
   const targets=sites.filter(t=>!used.has(t.id)&&distance(t,start)>=230&&distance(t,start)<1450);
   const goal=targets[rnd(targets.length)];used.add(goal.id);
   const hour=[9.5,11,14.2,15.4,16.35][rnd(5)];
   return {start,goal,hour,bearing:wrap(start.bearing+rnd(19)-9)};
 });
}
export function score(task,pin,bearing){
 const {start,goal}=task,answer=ray(start,goal),miss=Math.abs(delta(bearing,answer)),dist=distance(pin,start);
 const location=Math.round(700*limit(1-(dist-25)/545,0,1)**2);
 const direction=Math.round(300*limit(1-(miss-8)/82,0,1));
 return {location,direction,total:location+direction,dist:Math.round(dist),miss:Math.round(miss),answer,bearing:wrap(bearing),pin:{x:pin.x,z:pin.z}};
}
export function game(seed,daily=false){
 return {seed,daily,route:plan(seed),turns:[],total:0};
}
export function commit(g,pin,heading){
 const task=g.route[g.turns.length];
 if(!task||!inside(pin)||!Number.isFinite(heading))return false;
 const result=score(task,pin,heading);
 g.turns.push(result);g.total+=result.total;return result;
}
function goodSeed(s,d){
 if(!Number.isInteger(s))return false;
 if(!d)return s>=100000&&s<=999999;
 if(s<20000101||s>29991231)return false;
 const dt=new Date(Date.UTC(Math.floor(s/10000),Math.floor(s/100)%100-1,s%100));
 return dt.getUTCDate()===s%100;
}
export const pack=g=>({seed:g.seed,daily:g.daily,picks:g.turns.map(t=>[t.pin.x,t.pin.z,t.bearing])});
export function replay(s){
 if(!goodSeed(s?.seed,s?.daily)||!Array.isArray(s?.picks)||s.picks.length>5)return;
 const g=game(s.seed,!!s.daily);
 for(const p of s.picks)if(!Array.isArray(p)||!commit(g,{x:p[0],z:p[1]},p[2]))return;
 return g;
}
export function restore(raw){
 const last=replay(raw?.last),pending=replay(raw?.pending);
 const best=n=>Number.isInteger(n)&&n>=0&&n<=5000?n:0;
 return {rounds:Number.isInteger(raw?.rounds)&&raw.rounds>=0&&raw.rounds<1e8?raw.rounds:0,
    best:best(raw?.best),day:goodSeed(raw?.day,true)?raw.day:0,today:best(raw?.today),
    last:last?.turns.length===5?pack(last):null,pending:pending&&pending.turns.length<5?pack(pending):null};
}
export function record(stats,g){
 if(g.turns.length<5){stats.pending=pack(g);return}
 stats.last=pack(g);stats.pending=null;
 stats.rounds++;stats.best=Math.max(g.total,stats.best);
 if(g.daily&&g.seed>=stats.day){
   stats.today=Math.max(stats.day===g.seed?stats.today:0,g.total);stats.day=g.seed;
 }
}
