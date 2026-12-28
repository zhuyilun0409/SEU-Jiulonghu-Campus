import {lakeRide} from '../lake-ride.js';

// Delivery marks are metres along the same centre line as the campus cycle
// guide. Leave space either side of the stair ramps and the bridge corners.
export const legs=[
 {title:'桃园清晨',hint:'桃园宿舍 → 桃北食堂 → 教学区',from:0,to:654,hour:8.3,stops:[
   30,55,93,128,162,182,215,235,264,300,329,389,414,443,477,500,533,570,590,630]},
 {title:'午后书信',hint:'教一 → 中央大道 → 李文正图书馆',from:657,to:1329,hour:14.4,stops:[
   697,723,758,777,804,824,853,887,906,934,974,992,1014,1056,1081,1105,1131,1167,1188,1220,1251,1274,1309]},
 {title:'九曲晚风',hint:'东岸 → 九曲桥 → 九龙湖畔',from:1331,to:1956,hour:17.42,stops:[
   1361,1396,1416,1447,1474,1513,1535,1565,1580,1624,1646,1666,1690,1722,1746,1768,1801,1837,1862,1887,1908,1939]},
 {title:'环湖长邮',hint:'从桃园出发 · 串起三段校园路',from:0,to:1956,hour:16.72}
];
legs[3].stops=legs.slice(0,3).flatMap(l=>l.stops);
export const speeds=[
 {name:'慢邮',hint:'轻触投递 · 宽判定',v:9.2,window:33,perfect:11},
 {name:'特快',hint:'蓄力信件 · 连投',v:12.6,window:23,perfect:8},
 {name:'今日',hint:'每天一条新邮路',v:11.7,window:26,perfect:9}
];
export function localDay(date=new Date()){
 return date.getFullYear()*10000+(date.getMonth()+1)*100+date.getDate();
}
export function dailyLeg(day){return ((Math.imul(day,23971)>>>0)%3)}
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const routes=new Map();
// Precompute integer times in a tiny strip table once per speed. Slow down
// early for tight bends, then return to cruising speed at the bend exit.
// The room and both clients use the same table, never their local physics.
export function itinerary(leg,mode){
 const id=leg+4*mode;
 if(routes.has(id))return routes.get(id);
 const {from,to}=legs[leg],n=to-from,v=speeds[mode].v,vel=new Float32Array(n+1);
 const ticks=new Uint16Array(n+1);
 for(let i=n;i>=0;i--){
   const m=i+from;
   const a=lakeRide.at(m-3).yaw,b=lakeRide.at(m+3).yaw,turn=Math.abs(Math.atan2(Math.sin(b-a),Math.cos(b-a)));
   const top=m>=1584&&m<=1889?.72:1;
   vel[i]=Math.min(v*top,Math.max(4.4,v/(1+turn*1.12)),i===n?v:Math.sqrt(vel[i+1]**2+9));
 }
 let t=0;
 for(let i=1;i<=n;i++){
   vel[i]=Math.min(vel[i],Math.sqrt(vel[i-1]**2+6));
   t+=120/(vel[i-1]+vel[i]);ticks[i]=Math.round(t);
 }
 function metre(time){
   if(time<=0)return from;
   if(time>=ticks[n])return to;
   let l=0,r=n;
   while(r-l>1){const k=(l+r)>>1;if(ticks[k]<=time)l=k;else r=k}
   return from+l+clamp((time-ticks[l])/(ticks[r]-ticks[l]),0,1);
 }
 const course={metre,ticks,duration:ticks[n],from,to};
 routes.set(id,course);return course;
}
export function manifest(leg,mode,seed){
 const {ticks,from}=itinerary(leg,mode);
 let z=(mode===2?seed:131+leg*47+mode*97)>>>0,last=0,streak=0;
 function rand(){z=(Math.imul(1664525,z)+1013904223)>>>0;return z/4294967296}
 return legs[leg].stops.map((m,i)=>{
   let side=rand()<.5?1:2;
   if(!i&&mode!==2)side=1;
   if(last&&streak>=2)side=3-last;
   streak=last===side?streak+1:1;last=side;
   const time=ticks[m-from]-49;
   const seal=mode!==0&&i%5===3;
   return {m,time,side,seal};
 });
}
