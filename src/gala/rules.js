// Public rules and wire format. One fixed 60 Hz simulation drives local play,
// authoritative rooms, prediction and recorded controller tests.
export const games=[
 {name:'喷泉抢位',short:'抢位',place:'图书馆南广场',icon:'jets',seconds:24,tool:'扎根',cd:126,
  tip:'站在亮起的星台中央，水柱升起时得分。',move:'冲撞抢位',act:'站稳防撞',
  rules:'每 4 秒喷一次水。每座亮台只给离中心最近的一人 2 分。越到后面亮台越少，喷发前按下扎根，能挡住冲撞。'},
 {name:'磁吸快递',short:'快递',place:'桃园驿站',icon:'box',seconds:28,tool:'磁吸',cd:38,
  tip:'吸住包裹，送回与你同色的角落。',move:'撞掉包裹',act:'吸取或投出',
  rules:'靠近包裹按一下磁吸，再按向前投出。带回同色站点或把包投进去都算送达。普通件 1 分，金色件 3 分。'},
 {name:'电容接力',short:'接力',place:'电子实验室',icon:'volt',seconds:25,tool:'绝缘',cd:108,
  tip:'靠近别人传出电球，倒计时归零时别拿着它。',move:'追上对手',act:'放电或绝缘',
  rules:'带电时按一下向周围传电，空手时短暂绝缘。每 5 秒放电一次，没带电的人各得 2 分。最后传出去的人再得 1 分。'},
 {name:'钟楼扫针',short:'扫针',place:'齿轮钟楼',icon:'hand',seconds:24,tool:'跳跃',cd:48,
  tip:'跳过扫针，捡起金齿轮。越靠近末尾扫得越快。',move:'冲刺抢齿轮',act:'跳过扫针',
  rules:'每拾取一枚金齿轮得 2 分，被扫中扣 1 分。后半场会多出一根扫针。冲撞无法穿过扫针，要提前一点跳。'},
 {name:'九曲拉力',short:'拉力',place:'九龙湖试车道',icon:'race',seconds:34,tool:'腾跃',cd:58,
  tip:'自动前进。向左切内道，向右切外道。',move:'涡轮加速',act:'跃过路障',
  rules:'左或上向内，右或下向外。走绿色箭头加速，跳过橙色路障。先跑完三圈的人获胜，其他人再跑 5 秒，未到终点按距离排名。'},
 {name:'电路涂装',short:'涂装',place:'金工实习台',icon:'grid',seconds:22,tool:'喷涂',cd:170,
  tip:'走过地砖染上自己的颜色，最后按占地计分。',move:'沿路上色',act:'喷涂九格',
  rules:'普通地砖 1 分，带金色闪电的电源格 3 分。冲刺时沿路上色。喷涂能覆盖周围九格，也能抢走对手的电源格。'}
];
export const partsList=[
 {name:'弹簧',color:'#ffad47',hint:'弹开附近对手，护住自己'},
 {name:'满电',color:'#bcff66',hint:'刷新冷却，短暂加速'},
 {name:'泡泡糖',color:'#ff8ec8',hint:'黏住最近对手，冲刺可挣脱'}
];
export const colors=['#28dafa','#ff7855','#ba88ff','#adf05c'];
export const inks=[0x10c4e2,0xf95b38,0xa46eff,0x8eda39];
export const names=['小蓝','小橘','小紫','小青'];
export const labels=['新手','进阶','高手'];
export const keys={left:1,right:2,up:4,down:8,hit:16,tool:32};
export const validKeys=x=>Number.isInteger(x)&&x>=0&&x<=63&&(x&3)!==3&&(x&12)!==12;
export const defaults=()=>({rounds:3,pick:0,count:4,level:0});
export function options(o,room=false){
 if(![1,3,6].includes(o?.rounds)||![2,3,4].includes(o.count)||![0,1,2].includes(o.level)||
   !Number.isInteger(o.pick)||o.pick<0||o.pick>=games.length)return null;
 const {rounds,pick,count,level,humans}=o;
 const rule={rounds,pick,count,level};
 if(o.tricks!==undefined&&typeof o.tricks!=='boolean'||o.tricks&&rounds!==3)return null;
 if(o.tricks)rule.tricks=true;
 if(room){
   if(![2,3,4].includes(humans)||humans>count)return null;
   rule.humans=humans;
 }
 return rule;
}
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const rand=(state,n)=>{
 state.rng=(Math.imul(state.rng,1664525)+1013904223)>>>0;
 return Math.floor(state.rng*n/4294967296);
};
export function shuffle(s,arr){
 for(let i=arr.length-1;i>0;i--){
   const j=rand(s,i+1);[arr[i],arr[j]]=[arr[j],arr[i]];
 }
 return arr;
}
export const sq=(x,z)=>x*x+z*z;
export const d2=(a,b)=>sq(a.x-b.x,a.z-b.z);
export const dist=(a,b)=>Math.round(Math.sqrt(d2(a,b)));
export const norm=(x,z,v=1000)=>{
 const r=Math.max(1,Math.sqrt(sq(x,z)));
 return [Math.round(x*v/r),Math.round(z*v/r)];
};
export const wide=7550,far=4480,body=444;
export const homes=[[-6020,3310],[6020,-3310],[6020,3310],[-6020,-3310]].map(([x,z])=>({x,z}));
export const docks=n=>n===3?[homes[0],homes[2],{x:0,z:-3440}]:homes.slice(0,n);
export const stars=[[0,0],[-5000,-2340],[0,-3020],[5000,-2340],[5000,2340],[0,3020],[-5000,2340]].map(([x,z])=>({x,z}));
export const stripe=1360,cols=11,rows=7;
export const tile=(x,z)=>clamp(Math.round(x/stripe)+5,0,10)+cols*clamp(Math.round(z/stripe)+3,0,6);
export const center=n=>({x:(n%cols-5)*stripe,z:(Math.floor(n/cols)-3)*stripe});
export const premium=[12,20,38,56,64];
export const lap=33000,goal=lap*3;
export const raceBarriers=[{s:4200,d:-1},{s:9400,d:1},{s:14600,d:0},{s:19900,d:1},{s:25200,d:-1},{s:30300,d:0}];
export const raceBoosts=[{s:6050,d:1},{s:11700,d:-1},{s:17100,d:0},{s:22400,d:-1},{s:27800,d:1}];
export const phaseOf=s=>((s%lap)+lap)%lap;
const trig=Array.from({length:2048},(_,i)=>Math.round(10000*Math.sin(Math.PI*i/1024)));
export const radial=a=>[trig[(a+512)&2047],trig[a&2047]];
export function track(s,d=0){
 const [c,v]=radial(Math.round(phaseOf(s)*2048/lap)+512);
 return {x:Math.round((5830+d)*c/10000),z:Math.round((3220+d)*v/10000)};
}
export const sweepAt=(t,second=false)=>((Math.floor(1.97*t+t*t*.00079)+(second?1024:0))&2047);
export const bonus=(g,x,z,id=-1,n=0,type='score',aux=0)=>{
 g.fx.push({n:++g.fxNo,t:g.t,x,z,id,v:n,type,aux});
 if(g.fx.length>55)g.fx.shift();
};
export const dashCost=i=>i===4?131:78;
export const humanName=(s,i,roster)=>i>=s.people?'电脑 '+(i+1):roster?.[i]||(i+1)+'P';
export const vertical=(w,h)=>h>w*1.28&&h>500;
export function orient(bits,portrait,race){
 if(!portrait||race)return bits;
 return (bits&48)|((bits&1)<<3)|((bits&2)<<1)|((bits&4)>>2)|((bits&8)>>2);
}
export const podium=points=>points.map(v=>1+points.filter(w=>w>v).length);
export const toolName=(g,p)=>g.id===1&&p.bag?'投出':g.id===2&&g.hot===p.id?'传电':games[g.id].tool;
export const clockName=(g)=>g.id===0?'喷发':g.id===2?'放电':'';
export const beat=(g)=>g.id===0?240:g.id===2?300:0;
export const beatLeft=g=>beat(g)?beat(g)-g.at%beat(g):0;
export const startTicks=235,breakTicks=245;
