import {items,styles,initial,piece,clampPiece,turn,nearest,size,invalid} from './catalog.js';
import {tickets,daily,assess} from './tasks.js';
import {today} from '../skybooks/course.js';
const safe=(v,n=3,fallback=0)=>v>=0&&v<=n&&Number.isInteger(v)?v:fallback;
export const total=book=>tickets.reduce((n,_,i)=>n+safe(book?.best?.[i]),0);
export const clone=list=>list.map(a=>({...a}));
const same=(p,q)=>p.x===q.x&&p.z===q.z&&p.r===q.r&&p.id===q.id;
function validate(list,ids){
 const out=[];
 if(!Array.isArray(list))return out;
 for(const p of list.slice(0,items.length)){
   if(!ids.includes(p?.id)||out.some(q=>q.id===p.id)||invalid(out,p))continue;
   out.push(piece(p.id,p.x,p.z,p.r));
 }
 return out;
}
export function openRecord(s,day=today()){
 const du=daily(day),todayOpen=s?.day===day;
 const layouts=[Array.isArray(s?.layouts?.[0])?validate(s.layouts[0],items.map(i=>i.id)):initial(),
   ...tickets.map((o,i)=>validate(s?.layouts?.[i+1],o.ids)),todayOpen?validate(s?.layouts?.[7],du.ids):[]];
 const current=safe(s?.current,7);
 return {style:safe(s?.style,styles.length-1),photo:safe(s?.photo,7,-1),layouts,
  current:!todayOpen&&current===7?0:current,best:tickets.map((_,i)=>safe(s?.best?.[i])),
  day,today:todayOpen?safe(s.today):0,clears:safe(s?.clears,500000),edited:!!s?.edited};
}
export function journal(book,unlocked){
 const stages=[null,...tickets,daily(book.day)];
 const prev=stages.map(()=>[]),next=stages.map(()=>[]);
 let selected=null,index=book.current,stage=stages[index],list=book.layouts[index];
 const ids=()=>stage?stage.ids:items.map(a=>a.id);
 const valid=id=>ids().includes(id)&&(stage||unlocked.has(id));
 const inspect=()=>stage&&assess(stage,list);
 const placed=id=>list.find(a=>a.id===id);
 const error=()=>!selected?'请选择一件物品':invalid(list,selected);
 const changed=()=>{if(!stage)book.edited=true};
 function swap(i){
   if(!Number.isInteger(i)||!Object.hasOwn(stages,i))return;
   selected=null;index=book.current=i;stage=stages[i];list=book.layouts[i];
 }
 function write(layout){
   if(layout.length===list.length&&layout.every((p,i)=>same(p,list[i])))return false;
   prev[index].push(clone(list));if(prev[index].length>70)prev[index].shift();
   next[index].length=0;list.splice(0,list.length,...layout);changed();
   return true;
 }
 function choose(id,point=null){
   if(!valid(id))return false;
   const p=placed(id);
   if(p)selected={...p};
   else{
     const q=piece(id,0,0),[w,d]=size(q);
     q.x=Math.round(7-w/2);q.z=Math.round(3.5-d/2);
     selected=nearest(list,q,stage?.zone)??q;
   }
   if(point)aim(...point);
   return true;
 }
 function aim(x,z){
   if(!selected||!Number.isFinite(x+z))return;
   const [w,d]=size(selected);
   selected.x=x-w/2;selected.z=z-d/2;clampPiece(selected);
 }
 function nudge(x,z){
   if(!selected)return;
   selected.x+=x;selected.z+=z;clampPiece(selected);
 }
 function rotate(by){
   if(selected)selected=turn(selected,by);
 }
 function drop(){
   if(!selected||error())return false;
   const id=selected.id;
   if(!placed(id))write([...list,selected]);
   else write(list.map(p=>p.id===id?selected:p));
   selected=null;
   return true;
 }
 function remove(){
   if(!selected)return false;
   const id=selected.id;selected=null;
   return write(list.filter(e=>e.id!==id));
 }
 function move(back){
   const source=(back?prev:next)[index],to=(back?next:prev)[index];
   if(!source.length)return false;
   selected=null;to.push(clone(list));list.splice(0,list.length,...source.pop());changed();
   return true;
 }
 function award(){
   const n=inspect()?.stars??0;
   if(!n)return false;
   if(index===7){
     if(book.today<3&&n===3)book.clears++;
     book.today=Math.max(n,book.today);
   }else book.best[index-1]=Math.max(n,book.best[index-1]);
   return n;
 }
 function adopt(){
   if(!stage||!inspect().packed)return false;
   const result=clone(list);
   swap(0);write(result);return true;
 }
 return {book,stages,unlocked,choose,aim,nudge,rotate,drop,remove,swap,inspect,placed,error,ids,award,adopt,
   cancel(){selected=null},
   empty(){selected=null;return write([])},
   undo:()=>move(true),redo:()=>move(false),
   get canUndo(){return prev[index].length>0},get canRedo(){return next[index].length>0},
   get list(){return list},get selected(){return selected},get stage(){return stage},get index(){return index}};
}
