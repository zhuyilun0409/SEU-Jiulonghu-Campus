import {clubs,isClub,validDeck,roster} from './cards.js';
import {act,deal,clean} from './model.js';
const num=(n,max=10000000,d=0)=>Number.isInteger(n)&&n>=0&&n<=max?n:d;
const counts=v=>clubs.map((_,i)=>num(v?.[i]));
const validRoster=r=>validDeck(r?.deck,r?.club);
const crew=r=>roster(r.club,r.deck);
const MAX_TAPE=2048;
export const levels=['初试','进阶','高手'];
export const difficulties=[0,1,1,2];
export const flags=['小组赛','八强赛','半决赛','总决赛'];
export function tournament(team,seed){
 const order=[0,1,2,3].filter(i=>team.club!==i);
 if(seed&1)order.reverse();
 order.push(...order.splice(0,(seed>>>1)%3));
 order.push(team.club);
 return {team:crew(team),stage:0,lost:0,order};
}
function tour(v){
 if(!validRoster(v?.team)||!Array.isArray(v.order)||v.order.length!==4||
   !v.order.every(isClub)||new Set(v.order).size!==4||v.order[3]!==v.team.club||
   num(v.stage,3)!==v.stage||![0,1].includes(v.lost))return null;
 return {team:crew(v.team),order:v.order.slice(),stage:v.stage,lost:v.lost};
}
export function tape(a,b,seed,level,cup=false){
 return {version:1,a:crew(a),b:crew(b),seed:seed>>>0,level,cup:!!cup,moves:[]};
}
export function restore(v){
 if(!v||v.version!==1||!validRoster(v.a)||!validRoster(v.b)||!Array.isArray(v.moves)||
  v.moves.length>MAX_TAPE||num(v.seed,4294967295)!==v.seed||num(v.level,2)!==v.level)return null;
 const record=tape(v.a,v.b,v.seed,v.level,v.cup),g=deal(record.a,record.b,record.seed);
 for(const step of v.moves){
   const m=clean(step?.m);
   if(!act(g,step?.s,m))return null;
   record.moves.push({s:step.s,m});
 }
 return {g,record};
}
function readable(v,complete){
 const r=restore(v);
 if(!r||complete!==(r.g.phase==='done'))return null;
 return r.record;
}
export function progress(v){
 const played=counts(v?.played),won=counts(v?.won).map((n,i)=>Math.min(played[i],n));
 const cup=tour(v?.cup);let held=readable(v?.held,false);
 if(held?.cup&&(!cup||held.a.club!==cup.team.club||cup.order[cup.stage]!==held.b.club))held=null;
 return {played,won,cups:counts(v?.cups),pairs:num(v?.pairs),pairWins:[0,1].map(i=>num(v?.pairWins?.[i])),
  solved:num(v?.solved,63),level:num(v?.level,2,1),club:num(v?.club,3),other:num(v?.other,4,4),
  style:num(v?.style,2),pace:num(v?.pace,2,1),known:v?.known===true,
  decks:clubs.map((_,i)=>roster(i,v?.decks?.[i]).deck),held,cup,last:readable(v?.last,true)};
}
export function countWins(v){return counts(v?.won).filter(Boolean).length}
export function saveMatch(book,g,record){
 if(g.phase!=='done')return;
 const i=record.a.club,won=g.winner===0;
 book.played[i]++;if(won)book.won[i]++;
 book.held=null;book.last=record;
 if(!record.cup||!book.cup)return;
 if(won){
   if(++book.cup.stage===4){book.cups[i]++;book.cup=null;return 'champion'}
   return 'advance';
 }
 if(g.winner===1&&++book.cup.lost>1){book.cup=null;return 'out'}
 return 'retry';
}
// 30 single-character card IDs in cost order. Decode against the club pool
// and copy limit, not just the string length. Valid offline and in LAN.
const alpha='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
export function deckCode(squad){
 return 'BT1-'+squad.club+'-'+squad.deck.map(i=>alpha[i]).join('');
}
export function parseCode(raw){
 if(typeof raw!=='string'||raw.length>160)return null;
 const m=raw.trim().match(/^BT1-([0-3])-([0-9a-zA-Z]{30})$/);
 if(!m)return null;
 const team=+m[1],deck=[...m[2]].map(x=>alpha.indexOf(x));
 return validDeck(deck,team)?roster(team,deck):null;
}
