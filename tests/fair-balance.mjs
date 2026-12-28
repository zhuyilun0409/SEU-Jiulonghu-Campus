import assert from 'node:assert/strict';
import {roster,cards,clubs,starter} from '../src/fair/cards.js';
import {deal,act} from '../src/fair/model.js';
import {choose} from '../src/fair/bot.js';
// Cross every pair of presets, with colours reversed on alternate samples.
// Self-play is a regression indicator, not a prediction of human win rates.
const shift=Number(process.env.FAIR_SEED??81927351);
assert(Number.isInteger(shift)&&shift>=0&&shift<4294967296);
function batch(level,samples){
  const teams=Array.from({length:8},(_,i)=>roster(i>>1,starter(i>>1,i%2)));
  const wins=teams.map(()=>0),matrix=teams.map(()=>teams.map(()=>0)),total=teams.map(()=>0),cardsPlayed=cards.map(()=>0),sizes=[],actions=[];
  let draws=0,first=0,sum=0,after=0;
  for(let i=0;i<samples;i++){
   for(const [a,ka] of teams.entries())for(const [b,kb] of teams.entries()){
     const g=deal(ka,kb,(4418751+shift+i*994301+(a+8*b)*414503)>>>0,i%2);
     for(const s of [0,1])assert(act(g,s,choose(g,s,level)));
     while(g.phase==='live'){
       const s=g.turn,m=choose(g,s,level);
       if(m.type==='play')cardsPlayed[g.p[s].hand[m.i]]++;
       if(g.round===1&&m.type==='end'&&!g.p[s].played)after++;
       assert(act(g,s,m));assert(g.rev<680);
     }
     sum++;total[a]++;total[b]++;
     if(g.winner===g.first)first++;
     if(g.winner===-1)draws++;
     else {const w=g.winner?b:a,l=g.winner?a:b;wins[w]++;matrix[w][l]++}
     sizes.push(g.round); actions.push(g.rev);
   }
  }
  const stats=x=>{const s=x.sort((a,b)=>a-b);return [s[0],Number((s.reduce((n,v)=>n+v,0)/s.length).toFixed(2)),s[Math.floor(s.length/2)],s[Math.floor(s.length*.95)],s.at(-1)]};
  const pct=(v,n)=>Number((v/n*100).toFixed(2));
  return {level,samples,sum,draws,first:pct(first,sum),skip:pct(after,sum*2),wins,total,
   per_deck:wins.map((n,i)=>pct(n,total[i])),per_club:clubs.map((c,i)=>pct(wins[i*2]+wins[i*2+1],total[i*2]*2)),rounds:stats(sizes),actions:stats(actions),matrix,cardsPlayed};

}
const batches=[32,64,32].map((n,i)=>batch(i,n));
const sum=batches.reduce((n,s)=>n+s.sum,0);
const rounded=v=>Math.round(100*v)/100;
const results=clubs.map(({name},i)=>{
 const wins=batches.reduce((n,s)=>n+s.wins[2*i]+s.wins[2*i+1],0);
 const games=batches.reduce((n,s)=>n+s.total[2*i]+s.total[2*i+1],0);
 return {name,wins,games,rate:rounded(100*wins/games)};
});
if(process.argv.includes('--json'))console.log(JSON.stringify({shift,sum,batches,results}));
else{
 console.table(results);
 console.table(batches.map(({level,sum,first,draws,rounds,actions})=>({level,sum,first,draws,medianRounds:rounds[2],p95Rounds:rounds[3],medianActions:actions[2]})));
 console.log(sum,'completed matches, seed offset',shift);
}
