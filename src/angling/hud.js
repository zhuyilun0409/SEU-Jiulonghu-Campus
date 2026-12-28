import {fill} from './menu.js';
import {targetPower,nearest,targetIndex} from './model.js';
import {byId,moments,banks,baits,stars,massText,quality} from './guide.js';
const {abs,cos,sin,max,min,round,ceil,sqrt}=Math;
const clamp=(x,lo,hi)=>min(hi,max(lo,x));
const pct=v=>round(1000*v)*.1+'%';
const move=(node,x,y,tail='-50%')=>{
 node.style.transform=`translate3d(${round(x)}px,${round(y)}px,0) translate(-50%,${tail})`;
};
function tone(node,s,kind=''){
 fill(node,s);
 if(node.dataset.tone!==kind)node.dataset.tone=kind;
}
export function fishHUD($){
 const hud=$('fishHud'),zones=[$('afNear'),$('afFar')],marker=$('afReticle'),prize=$('afPrize');
 const action=$('afAct'),meter=$('afGauge'),meterTag=$('afText'),value=$('afValue'),bar=$('afGood'),dot=$('afDot');
 const cue=$('afCue'),signal=$('afSignal'),progress=$('afLineLeft'),now=$('afCount'),lure=$('afLure');
 const touch=matchMedia('(pointer:coarse)').matches;
 const tips=[$('afLeft'),$('afRight')];
 function aim(g,world,load){
   const index=nearest(g),a=g.shoals[index],hit=targetIndex(g,g.aim,a.r)===index;
   const facing=a.r*cos(g.aim-a.a);
   const delta=sqrt(max(0,(a.size*(g.assist?1.4:1))**2-(a.r*sin(g.aim-a.a))**2));
   const start=targetPower({r:facing-delta}),end=targetPower({r:facing+delta});
   bar.style.left=pct(start);bar.style.width=pct(end-start);
   dot.style.left=pct(load?g.power:0);
   fill(meterTag,delta>0?(load?'蓄力 · 绿区松开':'落点 · 按住蓄力'):'左右瞄准鱼群');
   fill(value,(load?g.distance:a.r).toFixed(1)+' m');
   const near=world.shoal(g.shoals[0]);
   const far=world.shoal(g.shoals[1]);
   const minGap=innerWidth<590?96:137,edge=innerWidth<590?50:68;
   const right=far[0]>near[0];
   const points=[near,far];
   for(const p of points)p[0]=clamp(p[0],edge,innerWidth-edge);
   if(abs(far[0]-near[0])<minGap){
     if(right)near[0]=max(edge,far[0]-minGap);
     else near[0]=min(innerWidth-edge,far[0]+minGap);
     if(abs(far[0]-near[0])<minGap)far[1]-=39;
   }
   const pref=byId[g.focus];
   for(const [i,zone] of zones.entries()){
     const [x,y]=points[i],spot=g.shoals[i];
     const on=String(hit&&i===index);
     if(zone.getAttribute('aria-pressed')!==on)zone.setAttribute('aria-pressed',on);
     const track=pref&&i===+(pref.power===3);
     fill(zone,(track?'★ ':'')+(i?'远水 ':'近水 ')+spot.r.toFixed(1)+' m');
     move(zone,x,Math.max(innerHeight<460?98:121,y-(i?38:22)),'-100%');
   }
   const [x,y]=world.shoal({a:g.aim,r:load?g.distance:a.r});
   move(marker,x,y);
   tone(signal,load?targetIndex(g)>=0?'就是现在，松手抛竿':delta>0?'指针进绿区时松开':'松开也能钓，鱼群外要多等一会儿':
     pref?'追踪 '+pref.name+' · 点'+(pref.power===3?'远水':'近水')+'瞄准':
     touch?'点鱼群瞄准，按住右下角抛竿':'点鱼群或 A / D 瞄准　·　按住空格',load&&targetIndex(g)>=0?'good':'');
 }
 function battle(g){
   const high=g.tension>=.785||g.red>.06,low=g.tension<=.221,turn=g.direct>0?0:1;
   fill(action,high?'松开':'收线');
   dot.style.left=pct(g.tension);
   progress.firstElementChild.style.transform=`scaleX(${clamp(1-g.line/g.open,.009,1)})`;
   fill(meterTag,'张力 '+round(g.tension*100)+'%');fill(value,'剩余 '+g.line.toFixed(1)+' m');
   const steering=g.assist||-g.lean*g.direct>.43;
   const dir=turn?'向右压竿 ›':'‹ 向左压竿';
   const help=high?'松开！线要断了':low?'线松了，按住收线':g.warning&&g.tension>.59?'鱼要冲刺，准备松手':
    g.tension>.68&&g.button?'快到红区了，松一松':g.button?'稳住绿区':'按住收线';
   const reaction=g.showGuard>0&&!high&&!low;
   tone(signal,reaction?'漂亮压竿　·　拉近半米':help+(high||low?'':g.assist?'　·　自动压竿':'　·　'+dir),
    high?'bad':low||g.warning?'gold':steering?'good':'');
   tips.forEach((b,i)=>b.classList.toggle('af-help',i===turn&&!steering&&!g.assist));
 }
 function prizeInfo(g){
   const f=g.lastCatch,record=g.record||{},kind=byId[f.id];
   const latest=record.first?'新收录':record.pb?'刷新长度纪录':quality[f.grade];
   fill($('afNews'),latest+'　/　'+stars[kind.power]+(f.shimmer?' · 流金':''));
   fill($('afFish'),kind.name);
   fill($('afMeasure'),f.length.toFixed(1)+' cm　'+massText(f.mass));
   fill($('afMedal'),'+'+f.points+' 分'+(f.blocks?'　'+f.blocks+' 次压竿':f.bull?'　精准落点':'')+(g.combo>1?'　'+g.combo+' 连竿':''));
 }
 function draw(g,world){
   const {phase,age}=g,ready=phase==='ready',load=phase==='load',fight=phase==='fight',pick=phase==='catch';
   if(hud.dataset.phase!==phase){
    hud.dataset.phase=phase;
    if(pick)prizeInfo(g);
    if(!fight)for(const b of tips)b.classList.remove('af-help');
   }
   const cast=load||ready;
   if(hud.dataset.race!==String(g.race))hud.dataset.race=String(g.race);
   $('afAim').hidden=!cast;meter.hidden=!(cast||fight);progress.hidden=!fight;
   cue.hidden=phase!=='bite';prize.hidden=!pick;now.hidden=!g.race;
   fill($('afWhere'),banks[g.bank].name+' · '+moments[g.slot].name);
   fill($('afHaul'),g.count+' 尾　'+g.score+' 分'+(g.combo>=2?'　'+g.combo+' 连竿':g.assist?'　轻松':''));
   if(g.race){
    fill(now,g.live?ceil(g.remaining)+' 秒':'90 秒');
    const danger=String(g.remaining<11);
    if(now.dataset.hurry!==danger)now.dataset.hurry=danger;
   }
   lure.hidden=!ready||g.race;
   if(!lure.hidden)fill(lure,baits[g.bait]+' ⇄');
   if(cast){
     fill(action,load?'松开':'抛竿');aim(g,world,load);
   }else if(phase==='cast'){
     fill(action,'抛出');tone(signal,g.bull?'精准落点':g.hit>=0?'落进鱼群':'鱼群外也会有收获',g.bull?'gold':'');
   }else if(phase==='wait'){
     fill(action,'等候');tone(signal,g.nibble>.26?'只是试探，先别动':'看浮漂，等金圈出现再提竿');
   }else if(phase==='bite'){
     fill(action,'提竿');tone(signal,touch?'现在按下提竿':'按下空格，保持收线','gold');
     move(cue,...world.point());cue.style.setProperty('--left',pct(max(0,1-age/g.window)));
   }else if(fight)battle(g);
   else if(phase==='lost'){fill(action,'再试');tone(signal,g.escape,'bad')}
   else if(phase==='land'){fill(action,'钓到');tone(signal,'成功钓获！','gold')}
   else if(pick){
     fill(action,'放流');tone(signal,g.race?'已记录　·　即将放流':touch?'放流后再抛一竿':'按空格放流，继续垂钓');
   }
 }
 return draw;
}
