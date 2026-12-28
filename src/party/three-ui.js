import {balls,perSpot,goldBall,spotIndex,spotLabels,recapContest,ceiling} from './three-point.js';

const pip=(index,value,active=false)=>`<i class="${goldBall(index)?'money ':''}${value==null?active?'next':'':value?'made':'miss'}" aria-hidden="true"></i>`;

export const rule=touch=>'60 秒，沿三分线自动换五个位置。每点三球，前两球各 1 分，金球 2 分。'+
  (touch?'按住投篮':'按住 E')+'，白线进入绿区时松手就能投中。金球的投篮条更快。';

export function spotMeter(node,g){
  const c=g.contest,key=c.index+'/'+c.completed;
  if(node.dataset.key===key)return;
  node.dataset.key=key;
  node.innerHTML=spotLabels.map((_,i)=>{
    const marks=Array.from({length:perSpot},(_,j)=>{
      const n=i*perSpot+j;
      return pip(n,c.values[n],n===c.index);
    });
    return `<span class="${i===spotIndex(c.index)?'active':''}">${marks.join('')}</span>`;
  }).join('');
}
export function spotPrompt(g){
  const p=g.players[0],c=g.contest;
  const n=c.index,b=g.ball,worth=goldBall(n)?'金球 ×2':'普通球';
  if(g.phase!=='live')return '';
  if(p.motion==='set')return goldBall(n)?'金球加速 · 绿区松手':'绿区松手';
  if(b.mode==='rack'&&b.t<b.wait)return '换到'+spotLabels[b.next];
  if(b.scored||b.mode==='loose'||g.elapsed-g.signalAt<.74&&['命中','金球','出手'].some(t=>g.signal.startsWith(t)))return g.signal;
  if(b.mode==='shot')return b.grade==='green'?'时机完美':b.grade==='late'?'出手偏晚':'出手偏早';
  return c.chain>=2?c.chain+' 连中 · '+worth:goldBall(n)?'金球 · 投篮条加速':(n===0?'':spotLabels[spotIndex(n)]+'　'+(n%perSpot+1)+' / 3');
}
export function spotTitle(g){
  const n=g.contest.index;
  return spotLabels[spotIndex(n)]+'　·　第 '+(n%perSpot+1)+' 球';
}
export function spotReport(node,g,best,previous){
  const r=recapContest(g),p=g.players[0];
  node.hidden=false;
  node.innerHTML=`<header><strong>${p.points}<small> / ${ceiling} 分</small></strong>
    <span>${best?'刷新纪录':previous?'个人最佳 '+previous+' 分':'五点三分赛'}<small>${g.contest.completed===balls?'全部投完':'时间到'}　·　最长 ${r.streak} 连中</small></span></header>
    <div class="tp-lines">${r.results.map(({label,marks,score},i)=>`<div>
     <span>${label}</span><div class="tp-pips">${marks.map((value,j)=>pip(i*perSpot+j,value)).join('')}</div>
     <b>${score} 分</b></div>`).join('')}</div>
    <footer>命中 ${p.made} / ${p.shots}　·　金球 ${r.hitGold} / 5　·　早 ${r.left}　晚 ${r.late}</footer>
    <p>${r.tip}</p>`;
}
