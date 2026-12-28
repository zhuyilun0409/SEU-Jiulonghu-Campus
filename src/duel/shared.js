import {duel} from './battle.js';
import {allSchools} from './powers.js';
import {command} from './playback.js';

export const playerKeys=[['Q','W','E','A','S','D'],['U','I','O','J','K','L']];
export const spells=[[1,0],[2,0],[3,0],[4,-1],[0,0],[4,1]];
export const pairID='party:duel';
const map=new Map();
for(const [seat,keys] of playerKeys.entries())keys.forEach((key,i)=>map.set('Key'+key,[...spells[i],seat]));
for(const [seat,more] of [['Digit1','Digit2','Digit3'],['Digit8','Digit9','Digit0','ArrowLeft','ArrowDown','ArrowRight']].entries())
  more.forEach((code,i)=>map.set(code,[...spells[i],seat]));
export const keyAction=code=>map.get(code);
export function twoDuel(picks,seed=1){
 const [hero,rival]=picks;
 if(![hero,rival].every(id=>allSchools.some(s=>s.id===id)))throw Error('未知异能');
 const g=duel({hero,rival,rank:0},seed);g.localPair=true;
 return g;
}
export function twoKey(g,code){
 const input=keyAction(code);
 if(!input||!g?.localPair)return false;
 return command(g,...input);
}
