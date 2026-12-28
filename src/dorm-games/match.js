import {landlord,cardBot,cardAction,cardView} from './landlord.js';
import {mahjong,tileBot,tileAction,tileView} from './mahjong.js';

export const tableKinds=['landlord','mahjong'];
export const names={landlord:'斗地主',mahjong:'国标麻将'};
export const seats=kind=>kind==='mahjong'?4:3;
export const roommates=['阿程','南枝','小陆','松风'];
export function makeTable(kind,players,number=1,random=Math.random,legacyDeal=false){
  const names=Array.from({length:seats(kind)},(_,i)=>players[i]||roommates[(i+3)%4]);
  return kind==='mahjong'?mahjong(names,0,random,number-1,legacyDeal):landlord(names,(number-1)%3,random);
}
export const observe=(g,i)=>g.kind==='mahjong'?tileView(g,i):cardView(g,i);
export const act=(g,i,a,random)=>g.kind==='mahjong'?tileAction(g,i,a):cardAction(g,i,a,random);
export const decide=(g,i)=>g.kind==='mahjong'?tileBot(g,i):cardBot(g,i);
export function delay(g){
  if(g.phase==='bid')return 780;
  if(g.kind==='mahjong')return g.phase==='claim'?440:g.drawn==null?790:640;
  if(g.last?.verb==='不出')return 530;
  if(!g.prior&&g.seq>3)return 920;
  return 760;
}
