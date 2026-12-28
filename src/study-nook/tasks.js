import {W,D,byId,piece,box,size,overlap,touching} from './catalog.js';
import {today} from '../skybooks/course.js';

// A witness is a possible arrangement, never the only accepted one.
// A ticket checks relationships on the finished board, not exact squares.
function order(title,task,zone,conditions,layout){
 const sample=layout.map(a=>piece(...a));
 const [x,z,w,d]=zone;
 return {title,task,zone:{x,z,w,d},conditions,sample,ids:sample.map(a=>a.id)};
}
export const tickets=[
 order('搬进桃八','给明早的新课本腾个空。',[10,2,4,4],[['left','light'],['with','pen','notes']],[
   ['light',0,1],['notes',3,3],['pen',7,4],['books',5,0],['pot',12,0]]),
 order('午后电台','留一块地方给摊开的曲谱。',[4,3,6,4],[['back','clock'],['with','phones','radio'],['apart','radio','mug']],[
   ['radio',3,0],['phones',1,0],['clock',6,0],['mug',12,5],['crane',11,2],['books',0,4],['pot',8,0],['frame',11,0]]),
 order('午饭趁热','空出餐盘的位置，小心杯子。',[3,4,8,3],[['with','bento','snack'],['left','camera'],['apart','mug','laptop']],[
   ['laptop',5,0],['bento',0,2],['snack',3,2],['pot',12,0],['clock',10,0],['mug',12,4],['camera',0,0],['pen',3,0],['books',0,5]]),
 order('窗边的小展','留出摊放相纸的位置。',[4,4,5,3],[['vertical','frame'],['right','frame'],['with','bloom','camera'],['apart','mug','laptop']],[
   ['frame',13,0,1],['bloom',11,0],['camera',11,2],['crane',9,0],['books',0,0],['laptop',3,0],
   ['pen',0,2],['notes',0,4],['mug',12,5],['radio',9,4],['clock',8,2]]),
 order('交稿前夜','左侧铺图纸，给耳机找个家。',[0,2,4,5],[['with','phones','laptop'],['with','notes','pen'],['back','clock'],['apart','laptop','radio']],[
   ['laptop',4,1],['books',0,0],['light',12,0],['notes',9,4],['pen',9,2],['clock',9,0],
   ['phones',6,5,1],['radio',11,2],['mug',4,5],['frame',5,0]]),
 order('毕业留影','十五件小物，给毕业册留一页。',[5,3,4,4],[['with','bloom','camera'],['with','notes','camera'],['right','pot'],['with','light','books'],['apart','mug','camera']],[
   ['books',0,0],['light',3,0],['radio',5,0],['mug',8,0],['snack',10,0],['pot',12,0],['phones',0,2],['bento',2,2],
   ['frame',5,2],['clock',8,2],['camera',10,2],['bloom',12,2],['crane',0,5],['pen',2,4],['notes',9,4]])
];
const side={back:'贴后沿',front:'贴前沿',left:'贴左沿',right:'贴右沿',vertical:'窄边朝前',horizontal:'宽边朝前'};
function check([op,id,b],list){
 const item=list.find(a=>a.id===id),other=list.find(a=>a.id===b);
 const q=item&&box(item);
 const ok=!!q&&(op==='back'?q.z===0:op==='front'?q.z+q.d===D:op==='left'?q.x===0:op==='right'?q.x+q.w===W:
   op==='vertical'?q.w<q.d:op==='horizontal'?q.w>q.d:!!other&&touching(q,box(other))===(op==='with'));
 const text=byId[id].label+(side[op]??((op==='with'?'紧挨':'别挨着')+byId[b].label));
 return {id,other:b,text,ok};
}
export function assess(o,list){
 const correct=list.filter(p=>o.ids.includes(p.id));
 const packed=correct.length===o.ids.length;
 const details=o.conditions.map(r=>check(r,correct));
 const clear=!correct.some(p=>overlap(box(p),o.zone));
 const fitted=packed&&details.every(d=>d.ok);
 return {packed,clear,fitted,details,stars:!packed?0:!fitted?1:clear?3:2,
   left:o.ids.length-correct.length,met:details.filter(d=>d.ok).length};
}
export function daily(day=today()){
 let seed=(Math.imul(day^0x97777abc,0x45d9f3b)>>>0);
 const draw=k=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>10)%k;
 const shuffle=list=>{for(let i=list.length-1;i>0;i--){const j=draw(i+1);[list[i],list[j]]=[list[j],list[i]]}return list};
 const base=tickets[draw(5)+1],flip=draw(2),turn=draw(2);
 const change=({x,z,w,d})=>({x:flip?W-w-x:x,z:turn?D-d-z:z,w,d});
 const groups={};
 for(const p of base.sample)(groups[size(p).join()]??=[]).push(p);
 Object.values(groups).forEach(shuffle);
 const list=base.sample.map(p=>{
   const {id,r}=groups[size(p).join()].pop(),{x,z}=change(box(p));
   return piece(id,x,z,r);
 });
 const possible=[];
 for(const {id} of list){
   for(const op of ['back','front','left','right','vertical']){
     const c=[op,id];if(check(c,list).ok)possible.push(c);
   }
 }
 const relations=[];
 for(let i=0;i<list.length;i++)for(let j=0;j<i;j++){
   const c=['with',list[i].id,list[j].id];
   if(check(c,list).ok)relations.push(c);
 }
 const conditions=[...shuffle(possible).slice(0,2),...shuffle(relations).slice(0,3)];
 return {title:'今日整理',task:'一人一桌，今天的摆法由你决定。',zone:change(base.zone),conditions,
   sample:list,ids:shuffle(list.map(a=>a.id)),day};
}
