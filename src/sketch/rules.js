import {cards,groups} from './cards.js';
export function generator(seed){
 let x=seed>>>0;
 return ()=>{x=Math.imul(x,1664525)+1013904223>>>0;return x/4294967296};
}
export function shuffled(list,random=Math.random){
 const a=list.slice();
 for(let i=a.length-1;i>0;i--){const k=Math.floor(random()*(i+1));[a[k],a[i]]=[a[i],a[k]]}
 return a;
}
const themed=groups.map((_,g)=>cards.filter(c=>c.group===g).map(c=>c.id));
export const prompts=(random=Math.random)=>shuffled(themed,random).map(ids=>shuffled(ids,random).slice(0,2));
export function soloQuestions(random,learned=[]){
 const seen=new Set(learned);
 return shuffled(themed,random).map(ids=>{
   const pool=shuffled(ids,random),id=pool.find(n=>!seen.has(n))??pool[0];
   return {id,choices:options(id,random)};
 });
}
export const options=(id,random=Math.random)=>shuffled([id,...shuffled(themed[cards[id].group].filter(i=>i!==id),random).slice(0,5)],random);
export function roundScore(fraction,miss=0,hint=false){
 return Math.max(20,Math.round(100-50*Math.min(1,Math.max(0,fraction)))-18*miss-14*hint);
}
export const studioLength=18000,drawTime=60000,chooseTime=12000,revealTime=6500;
export const widths=[5,10,19,34],maxPts=4600,maxLines=320,chunk=92;
export const newPaper=()=>({lines:[],points:0});
const int=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
// A packet contains an ordered list of operations. No HTML, pixel data or
// arbitrary paths are sent over the wire, just colour/width indices & coords.
export function applyInk(sheet,op){
 if(!Array.isArray(op)||!op.length)return false;
 const {lines}=sheet,kind=op[0];
 if(kind===2||kind===3){
   if(op.length!==1||!lines.length)return false;
   if(kind===2)sheet.points-=(lines.pop().length-2)/2;
   else{lines.length=0;sheet.points=0}
   return true;
 }
 if(kind!==0&&kind!==1)return false;
 if(kind===0&&(!int(op[1],10)||!int(op[2],3)||lines.length>=maxLines))return false;
 if(kind===1&&!lines.length)return false;
 const start=kind===0?3:1,count=(op.length-start)/2;
 if(!int(count,maxPts-sheet.points)||!count)return false;
 for(let i=start;i<op.length;i+=2)if(!int(op[i],900)||!int(op[i+1],600))return false;
 if(kind===0)lines.push(op.slice(1));
 else lines.at(-1).push(...op.slice(1));
 sheet.points+=count;
 return true;
}
export function restorePaper(input){
 const paper=newPaper();
 if(!Array.isArray(input)||input.length>maxLines)return paper;
 for(const v of input)if(!Array.isArray(v)||v.length>2+maxPts*2||!applyInk(paper,[0,...v]))return newPaper();
 return paper;
}
export function inkProfile(v){
 const valid=n=>Number.isInteger(n)&&n>=0&&n<=600?n:0;
 return {best:valid(v?.best),correct:Math.min(6,valid(v?.correct)),day:valid(v?.day),date:validDate(v?.date),lines:restorePaper(v?.lines).lines,
  learned:[...new Set(Array.isArray(v?.learned)?v.learned.filter(n=>int(n,cards.length-1)):[])]};
}
const validDate=s=>typeof s==='string'&&/^\d{8}$/.test(s)?s:'';
