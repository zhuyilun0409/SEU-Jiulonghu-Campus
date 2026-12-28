import {holes,circuit} from './course.js';
import {limit,roundOf,score} from './round.js';

const number=(n,max=9999999)=>Number.isSafeInteger(n)&&n>=0&&n<=max?n:0;
function row(entry,i){
 if(!entry||entry.id!==i||entry.par!==holes[i].par||typeof entry.made!=='boolean'||!number(entry.time,50000000)||
   (entry.made?!number(entry.shots,limit):entry.shots!==limit+1))return null;
 return {id:i,par:entry.par,made:entry.made,time:entry.time,shots:entry.shots,leaf:!!entry.leaf&&entry.made};
}
function restoreTour(v){
 if(!v||!Array.isArray(v.done)||!v.done.length||v.done.length>=holes.length)return null;
 const done=v.done.map(row);
 return done.every(Boolean)?{done}:null;
}
export function ledger(v){
 const book={best:[],leaves:[],played:number(v?.played),aces:number(v?.aces),routes:[],pending:restoreTour(v?.pending),assist:v?.assist!==false};
 for(let i=0;i<9;i++){
   const n=number(v?.best?.[i],limit);
   book.best.push(n);book.leaves.push(!!n&&v?.leaves?.[i]===true);
 }
 for(let i=0;i<4;i++){
   const n=number(v?.routes?.[i],circuit(i).length*limit);
   book.routes.push(n>=circuit(i).length?n:0);
 }
 book.aces=Math.min(book.aces,book.played);
 return book;
}
export const leafCount=book=>book.leaves.filter(Boolean).length;
export const holesPlayed=book=>book.best.filter(Boolean).length;
export function resumeTour(book){
 const g=roundOf(3);
 if(book.pending){
   const rows=book.pending.done.map(q=>({...q}));
   g.index=g.id=rows.length;
   g.report=[rows];g.time=score(rows).time;
   g.seats=roundOf(4+g.index).seats;
 }
 return g;
}
// Only completed holes count. An interrupted putt is replayed from the tee.
export function recordHole(book,g){
 if(g.pair||!g.done||g.bank===g.index)return null;
 const s=g.seats[0],r=s.result;
 if(!r)return null;
 g.bank=g.index;
 const i=g.id,old=book.best[i],improved=r.made&&(!old||s.shots<old);
 if(improved)book.best[i]=s.shots;
 if(r.leaf)book.leaves[i]=true;
 if(r.made&&s.shots===1)book.aces++;
 book.played++;
 let win=false;
 const done=g.report[0];
 if(g.course===3)book.pending=done.length===holes.length?null:{done:done.map(a=>({...a}))};
 if(done.length===g.order.length&&g.course<4&&done.every(n=>n.made)){
   const shots=score(done).shots,best=book.routes[g.course];
   if(!best||shots<best){book.routes[g.course]=shots;win=true}
 }
 return {improved,win};
}
export function holeMessage(s){
 const r=s.result;
 if(!r)return s.phase==='water'?'落水 · 这一杆回到原位':s.phase==='swing'?'挥杆':'';
 if(!r.made)return '未完成 · 记 '+r.shots+' 杆';
 if(r.shots===1)return '一杆进洞';
 const d=r.shots-r.par;
 return d< -2?'低于标准杆 '+(-d)+' 杆':d===-2?'老鹰球':d===-1?'小鸟球':d===0?'标准杆':'高于标准杆 '+d+' 杆';
}
