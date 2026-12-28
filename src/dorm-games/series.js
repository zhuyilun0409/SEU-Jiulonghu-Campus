// Four rounds of four hands. Rows contain only the public result, keyed
// by permanent player id so changing seats never transfers a score.
//  [hand number (0..15), winner, discarder or -1, core, total, finish, fan]
import {fans,settle} from './mcr.js';

export const endings=['荒牌','点和','自摸','抢杠和','杠上开花','海底捞月','妙手回春'];
export const compactHand=i=>'东南西北'[i>>2]+'一二三四'[i%4];
export const balance=row=>row[1]<0?[0,0,0,0]:settle(row[4],row[1],row[2]);

export function completed(rows,g){
  if(g.kind!=='mahjong'||g.phase!=='over')return rows;
  const i=g.handNo;
  if(rows.at(-1)?.[0]===i)return rows;
  const history=rows.at(-1)?.[0]===i-1?rows:[];
  let row;
  if(g.winner<0)row=[i,-1,-1,0,0,0,''];
  else{
    const main=g.scored.fan.find(f=>f.name!==g.method&&f.name!=='花牌')?.name||'';
    row=[i,g.winner,g.from,g.scored.core,g.scored.total,endings.indexOf(g.method),main];
  }
  return [...history,row];
}

export function validScores(scores){
  return Array.isArray(scores)&&scores.length===4&&scores.every(n=>Number.isInteger(n)&&Math.abs(n)<=100000)&&
    scores.reduce((sum,n)=>sum+n,0)===0;
}
export function validHistory(rows,count,total){
  if(!Array.isArray(rows)||rows.length>count||count<1||count>16||!rows.length||!validScores(total))return [];
  const sum=[0,0,0,0];
  for(const [j,row] of rows.entries()){
    if(!Array.isArray(row)||row.length!==7||!row.slice(0,6).every(Number.isInteger))return [];
    const [i,who,from,core,points,finish,tag]=row;
    if(i!==count-rows.length+j||who< -1||who>3||from< -1||from>3||finish<0||finish>=endings.length)return [];
    if(typeof tag!=='string'||tag&&!Object.hasOwn(fans,tag)&&tag!=='明暗杠')return [];
    if(who===-1){
      if(from!==-1||core||points||finish||tag)return [];
    }else if(who===from||core<8||core>1000||points<core||points>core+8||!finish||((from===-1)!==[2,4,6].includes(finish)))return [];
    const d=balance(row);
    for(let k=0;k<4;k++)sum[k]+=d[k];
  }
  // A v1 save has totals but no history for hands preceding the update.
  if(rows.length===count&&total.some((n,j)=>n!==sum[j]))return [];
  return rows.map(row=>row.slice());
}

// Four-player table points. Equal scores share the places they occupy;
// retain the exact value until presentation (including a three-way tie).
export function standings(total){
  const table=[4,2,1,0];
  const seats=total.map((score,i)=>({score,i})).sort((a,b)=>b.score-a.score);
  for(let j=0;j<4;){
    let end=j+1;
    while(end<4&&seats[end].score===seats[j].score)end++;
    const points=table.slice(j,end).reduce((sum,n)=>sum+n,0)/(end-j);
    for(let k=j;k<end;k++)Object.assign(seats[k],{place:j+1,tie:end-j>1,points});
    j=end;
  }
  return seats;
}
