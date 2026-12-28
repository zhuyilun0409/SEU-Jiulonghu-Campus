// W3C standard button order. Use physical positions, not product names.
export const labels=['A','B','X','Y','LB','RB','LT','RT','View','Menu','L3','R3','↑','↓','←','→'];
export const options=raw=>({
 enabled:raw?.enabled!==false,
 home:raw?.home===1?1:0,swap:raw?.swap===true,
 zone:[.14,.21,.31,.42].includes(raw?.zone)?raw.zone:.21,
 gain:[.65,1,1.42,1.9].includes(raw?.gain)?raw.gain:1,
 invert:raw?.invert===true
});
// Single pad defaults to player 2 so one guest can join the regular keyboard player.
export function seat(index,count,pair,config){
 if(!pair)return index===0?0:-1;
 if(count===1)return 1-config.home;
 return config.swap?1-index:index;
}
export function axes(raw,start,dead){
 const a=Number(raw?.[start])||0,b=Number(raw?.[start+1])||0;
 const len=Math.hypot(a,b);
 if(!Number.isFinite(len)||len<=dead)return [0,0];
 const scale=Math.min(1,(len-dead)/(1-dead))/len;
 return [a*scale,b*scale];
}
export function controls(device,config,last=0,digital=true){
 const [x,y]=axes(device.axes,0,config.zone),[u,v]=axes(device.axes,2,config.zone);
 let bits=0;
 for(let i=0;i<16;i++){
   const b=device.buttons?.[i];
   if(b?.pressed||b?.value>=((last&(1<<i))? .32:.58))bits|=1<<i;
 }
 if(digital){
   for(const [i,value] of [ -y,y,-x,x ].entries()){
     const mask=1<<(i+12);
     if(value>((last&mask)? .29:.49))bits|=mask;
   }
 }
 return {bits,x,y,u,v};
}
const up=['KeyW','KeyS','KeyA','KeyD'];
const arrows=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
const four=(a,b)=>[...(a||[]),...Array(Math.max(0,12-a.length)).fill(null),...b];
const w=(a,d=up)=>four(a,d);
const turn=[null,null,'KeyA','KeyD'],turn2=[null,null,'ArrowLeft','ArrowRight'];
const two=(first,second)=>[first,second];
const all=(a)=>[a,a];
const mode=(title,keys,help,extras={})=>({title,keys,help,...extras});
const esc='Escape',p='KeyP',s='Space',go='Enter',fast='ShiftLeft';
const travel=(second,assist)=>w([second?go:s,null,second?'KeyM':'KeyE',assist?(second?'ArrowDown':'KeyR'):null,,,,,,p],
 assist?second?turn2:turn:second?arrows:up);
const court=(a,b,c,d,e,dir)=>w([a,e,b,c,'KeyV',d,,d,,esc],dir);
const fight=(a,b,c,h,d)=>w([h,c,a,b,d[2],d[3],,,,p],d);
const racket=(a,b,c,l,d)=>[a,c,b,,l,d,,d,,p];
const pots=(second=false)=>w([second?go:s,'KeyF',...Array.from({length:6},(_,i)=>(second?'Numpad':'Digit')+(i+1)),,p],second?[]:turn);
export const layouts={
 gala:mode('机巧派对',two(w([s,null,'KeyE',null,null,'KeyE',null,'KeyE',null,p]),w(['KeyK',null,'KeyJ',null,null,'KeyJ',null,'KeyJ',null,p],arrows)),
   [['左摇杆','移动，拉力赛切换内外道'],['A','本项动作'],['X / RT','冲撞或涡轮加速']]),
 nook:mode('宿舍一角',all(w(['@take','@stop','@turn','@box','@tab','@angle','@old','@new','@snap','@orders','@clue','@photo'],['@up','@down','@left','@right'])),
   [['左摇杆','挑选或移动物品'],['A / B','拿起或放下、取消'],['X / Y','旋转、收回物品'],['LB / RB','切换收纳栏、视角'],['LT / RT','撤销、重做'],['Menu / View','选挑战、留影'],['L3 / R3','提示、相框换图']]),
 dispatch:mode('接驳值班室',two(...[0,1].map(i=>w(['@job'+i+'pick',null,'@job'+i+'undo',null,null,'@job'+i+'go',,,,'KeyP'],
   ['@job'+i+'prev','@job'+i+'next','@job'+i+'prev','@job'+i+'next']))),
   [['左摇杆 / 方向键','浏览车单'],['A / X','选单或取消、撤销'],['RB','发车或取消确认']]),
 campus:mode('校园漫游',all(w([s,'KeyQ','KeyE','KeyF','KeyK','KeyB','KeyR',fast,'@gallery',esc,'KeyH','KeyG'],['KeyX','KeyN','KeyM','@prefs'])),
   [['左摇杆','移动，轻推慢走'],['右摇杆','看向四周'],['A / B','跳跃、飞行升降'],['X / Y','交互、上下车'],['LB / RB','滑板、自行车'],['LT / RT','泡泡糖、加速'],['L3 / R3','铃声或喇叭、飞行'],['↑ / ← / ↓','传送、地图、手机'],['View / →','课余活动、手柄设置'],['Menu','暂停']]),
 football:mode('桃园三人足球',two(w(['KeyQ','KeyE','KeyF','KeyV',null,s,null,s,null,p]),w(['KeyJ','KeyK','KeyL','KeyV',null,'KeyI',null,'KeyI',null,p],arrows)),
   [['左摇杆','移动、蓄力选角'],['A','传球或换人'],['B','蓄力射门或抢断，蓄力时按 A 挑射'],['X / Y','变向、换机位'],['RT 或 RB','冲刺']]),
 shuttle:mode('三号馆飞羽',two(racket('KeyQ','KeyW','KeyE','KeyA',s),racket('KeyU','KeyI','KeyO','KeyJ',go)),
   [['A / X / B','高远、吊球、扣杀'],['LB','切换直线和斜线'],['RT 或 RB','扑救']]),
 basket:mode('半场街篮',two(court('KeyE','KeyQ','KeyF',fast,s,up),court('KeyK','KeyJ','KeyL','KeyU','KeyI',arrows)),
   [['左摇杆','移动'],['A','按住投篮，松开出手。防守时封盖'],['X / Y','假投或抢断、变招'],['RT 或 RB','加速'],['B / LB','急停、换机位']]),
 duel:mode('异能对决',two(fight('KeyQ','KeyW','KeyE','KeyS',turn),fight('KeyU','KeyI','KeyO','KeyK',turn2)),
   [['X / Y / B','依次为一、二、三技能'],['A','掌击'],['LB / RB','左右闪避，也可拨左摇杆']]),
 bookfight:mode('云上书梯 · 文具枪战',two(w([s,'KeyF','KeyE','KeyQ','KeyS','KeyF','KeyQ','KeyE','KeyR',p]),w([go,'KeyL','KeyJ','KeyK','ArrowDown','KeyL','KeyK','KeyJ',,p],arrows)),
   [['左摇杆','移动，向下穿过平台'],['A','跳跃或二段跳'],['X / RT','按住连射'],['Y / LT','扔汽水，再按引爆'],['B / RB','冲刺救场'],['View','试枪时换武器']]),
 books:mode('云上书梯 · 经典攀登',two(travel(false,true),travel(true,true)),
   [['左摇杆','左右移动'],['A','跳跃，按住滑翔'],['X / Y','救援、回到书签']]),
 light:mode('湖心守灯',two(travel(false),travel(true)),
   [['左摇杆','跑动'],['A / X','冲刺、专业能力'],['X / Y / B','选第一、二、三门课']]),
 post:mode('湖畔邮差',two([ 'KeyW',, 'KeyA','KeyD','KeyA','KeyD',,, ,p,,,...turn ],['ArrowUp',,'ArrowLeft','ArrowRight','ArrowLeft','ArrowRight',,,,p,,,...turn2]),
   [['LB / RB','投向左右，按住蓄力'],['X / Y','也可投向左右'],['A','顺风']]),
 cook:mode('桃北午高峰',two(pots(),pots(true)),
   [['X / Y','第 1、2 种食材'],['LB / RB','第 3、4 种食材'],['LT / RT','第 5、6 种食材'],['A / B','颠锅或出餐、加速'],['左摇杆','单人选锅，同屏各管一锅']]),
 cats:mode('寻猫手账',all(w([s,'KeyZ','KeyE','KeyF','Minus','Equal','KeyQ','KeyR','KeyC','Escape','KeyC'])),[['左摇杆','移动取景'],['A / B','快门、找猫'],['X / Y','轻唤、引蝶'],['LB / RB','缩小、放大'],['LT / RT','移动机位'],['L3','蹲下或站立']]),
 fish:mode('湖畔垂钓',all(w([s,, 'KeyR',,,, ,s,,p],turn)),[['左摇杆','调整方向'],['A 或 RT','抛竿、收线'],['X','重新抛竿']]),
 putt:mode('九曲推杆',all(w([s,,'KeyR','KeyV',,,,,,p])),[['左摇杆','方向与力度'],['A','确认'],['X / Y','对准旗杆、切换机位']]),
 lawn:mode('草坪飞盘',all(w([s,,,,,,,fast,,p],turn)),[['左摇杆','移动'],['A','蓄力与投掷'],['RT','加速']]),
 kite:mode('大草坪放风筝',all(w([s,,,'KeyV',,,,fast,,p])),[['左摇杆','控制方向'],['A / RT','收线、加速'],['Y','切换机位']]),
 rush:mode('赶课跑酷',all(w([s,'KeyS','KeyE',,'KeyA','KeyD',,,,esc])),[['左摇杆','变道、上跳、下滑'],['A / B','起跳或二段跳、下滑'],['LB / RB','左右变道'],['X','使用道具']]),
 hide:mode('躲猫猫',all(w(['KeyE',s,'KeyQ','KeyF',,,,fast,,esc])),[['左 / 右摇杆','移动、转向'],['A / X / Y','场上三个行动键'],['RT','加速']]),
 race:mode('校园竞速',all(w([s,,,,,fast,'KeyS','KeyW',,esc])),[['左摇杆','操控方向'],['RT / LT','前进、后退'],['A / RB','刹车、加速']]),
};
export const solo={
 duel:fight('Digit1','Digit2','Digit3','KeyJ',turn),
 post:[s,,'KeyA','KeyD','KeyA','KeyD',,,,p,,,...turn]
};
export function mapFor(key,pair,i){
 if(!pair&&solo[key])return solo[key];
 return layouts[key]?.keys[i];
}
