// Game habitats, not a wildlife survey. All bearings are in campus coordinates.
// Leave a dry strip for both feet and a full sector of open water for casts.
export const banks=[
 {id:'gold',name:'银杏浅滩',pin:['银杏浅滩 · 湖畔垂钓',-139.68,73.83,1.20],hint:'浅湾有树荫，短竿也有收获',ink:'#dda948'},
 {id:'willow',name:'西岸垂柳',pin:['西岸垂柳 · 湖畔垂钓',-237,59,-1.25],hint:'柳下有荷叶，留意远处的波纹',ink:'#75b79e'},
 {id:'bend',name:'九曲桥湾',pin:['九曲桥湾 · 湖畔垂钓',-148,-13,1.63],hint:'桥影旁的鱼喜欢追逐亮片',ink:'#d98d74'},
 {id:'south',name:'南岸石汀',pin:['南岸石汀 · 湖畔垂钓',-156.62,108.49,.29],hint:'朝向九曲桥，深水常有大鱼',ink:'#82adc7'}
];
export const baits=['玉米粒','仿生虫','银亮片'];
export const moments=[
 {name:'清晨',hour:6.15},{name:'午后',hour:14.5},{name:'黄昏',hour:17.27},{name:'夜色',hour:19.73}
];
export const timeSlot=h=>h>=4&&h<9?0:h>=9&&h<16.3?1:h>=16.3&&h<18.9?2:3;
// Length in centimetres, rounded mass from a fictional length/body factor.
// A single palette and profile drive both the field journal and 3D specimens.
const fish=(id,name,shape,colors,mark,range,factor,bank,bait,slot,power,habit)=>({
 id,name,shape,colors:colors.split(' ').map(c=>'#'+c),mark,min:range[0],max:range[1],factor,bank,bait,slot,power,habit
});
export const species=[
 fish('crucian','鲫鱼','oval','485348 a4ad88 efe3b8 b08b62','net',[13,32],2.05,0,0,0,1,'轻点几下才咬钩。等浮漂完全沉下去。'),
 fish('yellow','黄颡鱼','cat','433d32 d4af55 f6db89 966c3b','marble',[16,33],1.43,1,1,3,1,'触须修长，沿着暮色里的水草游动。'),
 fish('white','白条','slim','475e70 a2c5d3 f3efda e39867','line',[11,23],1.02,2,2,1,1,'追着闪光转向，侧身时鳞片亮得像一枚银针。'),
 fish('bream','鳊鱼','deep','3b5052 94b1ab f2ecce a47564','ribs',[21,47],2.17,3,0,1,1,'体侧很高。游近岸边时，会突然翻身。'),
 fish('carp','鲤鱼','oval','574a37 c28c45 f6d48b d26332','net',[32,77],1.75,0,0,2,2,'有两对短须，咬钩后会沿着岸边猛冲。'),
 fish('grass','草鱼','long','344637 8eaa76 e4e2ae 79734e','net',[39,92],1.35,1,0,1,2,'在水草间徘徊。稳定收线比一直拉紧更有效。'),
 fish('perch','鳜鱼','deep','413c2a a4aa63 ece4a8 b59152','tiger',[23,56],1.85,2,1,2,2,'身上有斜纹。留意冲刺提示，红区及时松开。'),
 fish('silver','鲢鱼','long','435769 9cbac4 f6f5e2 879ca9','pearl',[35,89],1.42,3,2,0,2,'清晨常浮到水面，受惊时会跃出水面。'),
 fish('brocade','锦鲤','oval','e9883d fff3df fffbef e89156','koi',[43,85],1.75,0,1,1,3,'白底朱斑，每一尾的花纹都不同。留意银杏树的倒影。'),
 fish('snake','乌鳢','eel','213e38 6c8a62 d7d6aa 536947','spots',[45,87],1.19,1,2,2,3,'从荷叶下冲出，贴着水面左右游走。'),
 fish('redfin','翘嘴鲌','slim','334659 90b5c7 feefd3 eb884c','line',[51,105],1.08,2,2,3,3,'月下追光，冲刺很快。顺着提示向反方向压竿。'),
 fish('black','青鱼','long','192f40 496575 bac5b0 3f535e','net',[64,124],1.55,3,0,3,3,'深水的大家伙。爆发时先放线，等它停下再收。')
];
export const byId=Object.fromEntries(species.map((s,i)=>[s.id,{...s,index:i}]));
export const stars=['','常见','少见','珍稀'];
export const quality=['初遇','漂亮','大物','纪录级'];
export const weight=(s,len)=>Math.max(.01,Math.round(s.factor*len**3/1000)/100);
export const massText=kg=>kg<1?Math.round(kg*1000)+' 克':kg.toFixed(2)+' 千克';
export const rank=(s,len)=>{
 const k=(len-s.min)/(s.max-s.min);
 return k>=.92?3:k>=.73?2:k>=.42?1:0;
};
export function nearBank(p){
 if(p.y<-.32||p.y>1.1)return -1;
 return banks.findIndex(({pin:b})=>(b[1]-p.x)**2+(b[2]-p.z)**2<=6.5**2);
}
const count=(v,limit=9999999)=>Number.isSafeInteger(v)&&v>0?Math.min(v,limit):0;
export function restoreAngling(save){
 const s=save||{},catches={};
 let total=0;
 for(const f of species){
  const r=s.catches?.[f.id],n=count(r?.n);
  if(!n||!Number.isFinite(r.length)||r.length<f.min||r.length>f.max)continue;
  total+=n;
  catches[f.id]={n,length:Math.round(r.length*10)/10,bank:count(r.bank,3),slot:count(r.slot,3),
    pattern:count(r.pattern,65535),shimmer:r.shimmer===true};
 }
 return {catches,total,bank:count(s.bank,3),bait:count(s.bait,2),best:count(s.best),bestHaul:count(s.bestHaul,100),
  tournaments:count(s.tournaments),assisted:!!s.assisted};
}
export function enterCatch(journal,entry){
 const f=byId[entry.id];if(!f)return;
 const previous=journal.catches[entry.id];
 const pb=!previous||entry.length>previous.length;
 const chosen=pb?entry:previous;
 const next={n:1+(previous?.n||0),length:chosen.length,bank:chosen.bank,slot:chosen.slot,pattern:chosen.pattern,
  shimmer:entry.shimmer||!!previous?.shimmer};
 journal.total++;
 journal.catches[entry.id]=next;
 return {first:!previous,pb,was:previous?.length,found:Object.keys(journal.catches).length};
}
export function finishContest(journal,g){
 const best=g.score>journal.best;
 journal.tournaments++;journal.best=Math.max(journal.best,g.score);
 journal.bestHaul=Math.max(journal.bestHaul,g.count);
 return best;
}
