import {cats,poses} from './guide.js';
import {pictureRef} from '../handset/album.js';
import {today} from '../skybooks/course.js';

const good=(n,limit)=>Number.isSafeInteger(n)&&n>=0&&n<=limit?n:0;
export function requests(day){
 let seed=day;
 const next=m=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>7)%m;
 const ids=cats.map((_,i)=>i);
 return Array.from({length:3},(_,i)=>{
   const id=ids.splice(next(ids.length),1)[0];
   return {id,pose:i===2?cats[id].wish:i===1?[2,3,5][next(3)]:next(2)?1:4};
 });
}
export function renew(book,day=today()){
 if(book.day!==day){book.day=day;book.today=[0,0,0]}
}
export function restoreCats(data,day=today()){
 const a=cats.map((c,i)=>{
   const p=data?.pages?.[i];
   const stars=good(p?.stars,3),best=good(p?.best,100);
   return {stars:best?stars:0,best,bits:good(p?.bits,63),picture:pictureRef(p?.picture)};
 });
 const friend=data?.friend,book={
   pages:a,friend:Number.isInteger(friend)&&a[friend]?.stars>=2?friend:-1,
   last:good(data?.last,a.length-1),photos:good(data?.photos,1e7),
   day:data?.day,today:[0,1,2].map(i=>good(data?.today?.[i],100)),
   won:good(data?.won,1e6),best:good(data?.best,300)
 };
 renew(book,day);
 return book;
}
export function countCats(book){
 const pages=Array.isArray(book?.pages)?book.pages:[];
 return {found:pages.filter(a=>a?.stars>0).length,gold:pages.filter(a=>a?.stars===3).length,
   stars:pages.reduce((n,a)=>n+good(a?.stars,3),0)};
}
export const total=book=>book.today.reduce((a,b)=>a+b,0);
export function recordShot(book,index,result,day=today()){
 renew(book,day);
 const page=book.pages[index],{score,stars,pose}=result;
 if(!stars||!page||!poses[pose])return {};
 const first=page.stars===0,friend=page.stars<2&&stars>=2,improved=page.stars<stars||page.best<score;
 page.stars=Math.max(page.stars,stars);page.best=Math.max(score,page.best);
 page.bits|=1<<pose;book.photos++;
 const slot=requests(day).findIndex(r=>r.id===index&&r.pose===pose);
 const daily=slot!==-1&&score>=60&&score>book.today[slot];
 const incomplete=book.today.includes(0);
 if(daily)book.today[slot]=score;
 const complete=daily&&incomplete&&!book.today.includes(0);
 if(complete)book.won++;
 if(daily&&!book.today.includes(0))book.best=Math.max(book.best,total(book));
 return {first,friend,improved,daily,complete};
}
