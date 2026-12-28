// Only 至善试炼 equips these. A fighter still has a single discipline,
// three moves, a limited palm and a shared left/right dodge timer.
import {hz} from '../powers.js';
export const paths=[
 {name:'强攻',color:'#ffac76',dark:'#8a311c'},
 {name:'身法',color:'#85ddff',dark:'#145481'},
 {name:'回转',color:'#8decbe',dark:'#20694e'}
];
const relic=(path,id,name,trigger,detail,effect,symbol)=>({path,id,name,trigger,detail,effect,symbol});
export const relics=[
 relic(0,'echo','回声','二技能命中','追加一枚回声，飞行 0.6 秒，可被闪避或反射。','追加 8 点','echo'),
 relic(0,'weave','错弦','换招命中','3 秒内换另一招命中会增伤，掌击也能接。','伤害 +5','weave'),
 relic(0,'nova','聚星','蓄势后出手','2.4 秒没有发射攻击后，下一次技能弹增伤。掌击会打断蓄势。','伤害 +9','star'),
 relic(0,'edge','破阵','释放三技能','4 秒内下一发一、二技能击碎护盾并增伤，不消耗原有破防。','穿盾 +35%','edge'),
 relic(0,'third','三叠浪','累计三次命中','每第三次命中引爆浪潮。掌击、技能均可累积。','伤害 +11','tide'),
 relic(1,'kite','乘风','左右闪身','两侧闪身的共用冷却缩短，依然需要手动把握时机。','冷却 −0.4 秒','wing'),
 relic(1,'shed','破茧','受控时闪身','每场可用一次就绪的闪身挣脱控制，封路时无法发动。','解控一次','lotus'),
 relic(1,'return','折返','闪身躲过攻击','向对方射出一支光箭。光箭能被闪避，每 2 秒触发一次。','反击 8 点','arrow'),
 relic(1,'quiet','静场','闪身躲过攻击','扰乱对手的专属能力，暂时封住三技能。','封招 2.5 秒','mute'),
 relic(1,'palm','回马枪','闪身后追击','成功闪避立即补一掌。3 秒内下一发掌击增伤。','掌击 +8','palm'),
 relic(2,'bud','新芽','控制后追击','在控制结束前用其他技能命中，恢复生命。','回复 10 点','sprout'),
 relic(2,'ember','余晖','生命降至三成','首次受伤后剩余 1 至 30 点生命时触发，立刻恢复闪身。','回复 15 点','sun'),
 relic(2,'relay','共振','释放三技能','同时缩短一、二技能的剩余冷却。可与数学的重置叠加。','冷却 −2 秒','link'),
 relic(2,'harvest','汲光','二技能命中','把实际伤害的三分之一转为生命，回声不重复触发。','上限 9 点','drop'),
 relic(2,'focus','凝神','打断或控住对手','掌击打断蓄力，或用一技能成功控制时，三技能更快恢复。','冷却 −3 秒','clock')
];
export const byId=Object.freeze(Object.fromEntries(relics.map(r=>[r.id,r])));
export const owned=(f,id)=>f.traits?.ids.includes(id)??false;
const boltLifetime=36,focusTime=144;
export function equip(f,ids){
 const data=f.traits={ids:ids.slice(),hits:0,prev:-1,hitAt:-999,launched:0,reply:0,
   escape:false,second:false,palm:0,pierce:0,triggered:{},recovery:0,extra:0};
 if(owned(f,'kite'))f.kit[4]={...f.kit[4],cd:f.kit[4].cd-24};
 return data;
}
function activate(g,f,id,value=0){
 const t=f.traits;
 t.triggered[id]=(t.triggered[id]||0)+1;
 g.events.push({tag:'relic',n:f.n,id:f.id,t:g.clock,x:f.x,z:f.z,relic:id,value});
}
function heal(g,f,id,amount){
 const hp=Math.min(amount,100-f.hp);
 if(hp<=0||f.hp<=0)return;
 f.hp+=hp;f.traits.recovery+=hp;activate(g,f,id,hp);
}
function shorten(f,i,n){f.cd[i]=Math.max(0,f.cd[i]-n)}
export const canShed=f=>owned(f,'shed')&&f.lock>0&&!f.traits.escape&&!f.anchor;
export function onDodge(g,f){
 if(f.lock&&canShed(f)){
   f.traits.escape=true;f.lock=0;f.boundBy='';activate(g,f,'shed');
 }
 if(owned(f,'kite'))activate(g,f,'kite');
}
// Reactive arrows are ordinary projectiles as far as timing, reflection,
// evasion and blocks go. The echo flag prevents recursive bonus effects.
function split(g,f,id){
 const target=g.fighters[1-f.n];
 const move={kind:'echo',wind:0,reach:boltLifetime,name:byId[id].name,damage:8,range:.94,cd:0};
 g.bolts.push({serial:++g.serial,from:f.n,id:f.id,hand:f.hand,slot:2,move,echo:id,
  start:g.tick,at:g.tick,due:g.tick+boltLifetime,x:f.x,z:f.z,toX:0,toZ:target.z,dx:0,dz:f.n?1:-1,damage:8});
 activate(g,f,id);
}
export function onEvade(g,f){
 const t=f.traits;
 if(!f.slip)return;
 if(owned(f,'return')&&t.reply<=g.tick){
   t.reply=g.tick+2*hz;split(g,f,'return');
 }
 if(owned(f,'quiet')){
   const other=g.fighters[1-f.n];other.jam=Math.max(other.jam,150);activate(g,f,'quiet');
 }
 if(owned(f,'palm')){
   t.palm=g.tick+3*hz;f.palms=Math.min(2,f.palms+1);f.cd[0]=0;activate(g,f,'palm');
 }
}
export function onTrait(g,f){
 if(owned(f,'edge')){f.traits.pierce=g.tick+4*hz;activate(g,f,'edge')}
 if(owned(f,'relay')&&(f.cd[1]||f.cd[2])){
   shorten(f,1,2*hz);shorten(f,2,2*hz);activate(g,f,'relay');
 }
}
export const edgeActive=(g,f,slot)=>(slot===1||slot===2)&&f.traits?.pierce>g.tick;
export function empower(g,f,s,edge){
 const t=f.traits;
 if(edge){t.pierce=0;s.pierce=true}
 if(s.slot===0&&t.palm>g.tick){
   s.damage+=8;t.palm=0;
   s.relic='palm';
 }
 if(owned(f,'nova')&&s.slot&&g.tick-t.launched>=focusTime){
   s.damage+=9;s.relic='nova';activate(g,f,'nova');
 }
 t.launched=g.tick;
}
export function extraHit(g,f,s,guard,base){
 if(s.echo||guard>=base)return 0;
 const t=f.traits;
 let amount=0;
 if(owned(f,'weave')&&g.tick-t.hitAt<=180&&t.prev!==s.slot){
   amount+=5;activate(g,f,'weave',5);
 }
 if(owned(f,'third')&&t.hits%3===2){
   amount+=11;activate(g,f,'third',11);
 }
 return amount;
}
export function onHit(g,f,b,s,{damage,follow,cut,held}){
 const t=f.traits;
 if(!s.echo){
   t.prev=s.slot;t.hits++;t.hitAt=g.tick;
   if(owned(f,'echo')&&s.slot===2&&b.hp>0&&f.hp>0)split(g,f,'echo');
   if(owned(f,'harvest')&&s.slot===2)heal(g,f,'harvest',Math.min(9,Math.ceil(damage/3)));
   if(owned(f,'bud')&&follow)heal(g,f,'bud',10);
   if(owned(f,'focus')&&(held||cut)&&f.cd[3]){
     shorten(f,3,3*hz);activate(g,f,'focus');
   }
 }else t.extra+=damage;
 recover(g,b);
}
export function recover(g,f){
 if(owned(f,'ember')&&!f.traits.second&&f.hp>0&&f.hp<=30){
   f.traits.second=true;f.cd[4]=0;heal(g,f,'ember',15);
 }
}
// A tiny state string drives the live indicators. No HTML is created per tick.
export function gauge(g,f,id){
 const t=f.traits;
 switch(id){
   case 'weave':return g.tick-t.hitAt<=180?'换招':'';
   case 'nova':return g.tick-t.launched>=focusTime?'就绪':Math.ceil((focusTime-g.tick+t.launched)/6)/10+'s';
   case 'third':return t.hits%3+' / 3';
   case 'shed':return t.escape?'已用':f.lock&&!f.cd[4]&&!f.anchor?'快闪':'可用';
   case 'ember':return t.second?'已用':'';
   case 'palm':case 'edge':{
     const end=id==='palm'?t.palm:t.pierce;
     return end>g.tick?(Math.ceil((end-g.tick)/6)/10).toFixed(1)+'s':'';
   }
   case 'return':return t.reply>g.tick?(Math.ceil((t.reply-g.tick)/6)/10).toFixed(1)+'s':'就绪';
   default:return t.triggered[id]?'×'+t.triggered[id]:'';
 }
}
