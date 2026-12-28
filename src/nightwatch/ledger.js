import {count} from './sites.js';
const score=n=>Number.isInteger(n)&&n>0&&n<=999999?n:0;
export const dateSeed=(d=new Date())=>(d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate())>>>0;
export function logbook(saved){
 const seen=Array.isArray(saved?.seen)?[...new Set(saved.seen.filter(x=>Number.isInteger(x)&&x>=0&&x<count))]:[];
 return {seen,best:score(saved?.best),runs:score(saved?.runs),perfect:score(saved?.perfect),
    daily:Number.isInteger(saved?.daily)&&saved.daily>=20260101&&saved.daily<=99991231?saved.daily:0,score:score(saved?.score)};
}
export const unread=book=>Array.from({length:count},(_,i)=>i).filter(n=>!book.seen.includes(n));
export function remember(book,game){
 if(game.team)return 0;
 const n=book.seen.length;
 for(const {id} of game.reports)if(id>=0&&!book.seen.includes(id))book.seen.push(id);
 return book.seen.length-n;
}
export function closeShift(book,game){
 if(!game.over||!game.won||game.mode===3||game.mode===0||game.team)return false;
 book.runs++;
 if(!game.errors&&!game.tips)book.perfect++;
 if(game.mode===2){
   if(book.daily!==game.seed){book.daily=game.seed;book.score=0}
   const improved=game.points>book.score;book.score=Math.max(book.score,game.points);return improved;
 }
 const improved=game.points>book.best;book.best=Math.max(book.best,game.points);
 return improved;
}
