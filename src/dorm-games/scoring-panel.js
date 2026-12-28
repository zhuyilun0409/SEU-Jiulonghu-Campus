import {face,label,escape as h} from './art.js';

export function chips(data,atlas=false){
  const entry=x=>{
    const text=`${h(x.name)}${x.n>1?' × '+h(x.n):''} <b>${h(x.points)}</b>`;
    return atlas?`<button type="button" class="dt-fanchip" data-dt="atlas" data-fan="${h(x.name)}" aria-label="查看${h(x.name)}牌例"><span>${text}　›</span></button>`:'<span>'+text+'</span>';
  };
  return `<div class="dt-chips">${data.map(entry).join('')}</div>`;
}
const val=x=>x>=8?'<b class="dt-goldink">'+x+' 番</b>':'<b>'+x+' 番</b>';
const need=x=>x>=8?'已够 8 番':'还差 '+(8-x)+' 番';
const legal=o=>o.claim>=8?(o.draw>=8?'点和、自摸均可':'可点和，自摸不足 8 番'):
  o.draw>=8?'只够自摸':'点和、自摸都不足 8 番';
const isValid=o=>o.claim>=8||o.draw>=8;
const flowers=n=>n?'现有 '+n+' 张花牌，够 8 番后另加 '+n+' 番。':'花牌在够 8 番后另加。';

export function waitBreakdown(outs,count){
  if(!outs.length)return '<p>这一打没有仍未见的听牌。</p>';
  const ranked=outs.slice().sort((a,b)=>Number(isValid(b))-Number(isValid(a))||a.r-b.r);
  const row=(way,score,items)=>`<div class="dt-explain-line"><strong>${way}</strong>${chips(items)}<span>${need(score)}</span></div>`;
  return `<p>按普通来牌试算，未见张数包含他人的暗牌。${flowers(count)}</p>
    <div class="dt-wait-list">
    <div class="dt-wait-grid"><span>听口</span><span>未见</span><span>点和</span><span>自摸</span><i></i></div>
    ${ranked.map((o,i)=>`<details${i===0?' open':''}>
      <summary class="dt-wait-grid"><span aria-label="${label(o.r*4,true)}">${face(o.r*4,true)}</span><span>${o.left} 张</span>${val(o.claim)}${val(o.draw)}<i>⌄</i></summary>
      <div class="dt-explain">
        <strong>${label(o.r*4,true)} · ${legal(o)}</strong>
        ${row('点和',o.claim,o.claimFan)}${row('自摸',o.draw,o.drawFan)}
        ${o.claimFan.some(f=>f.name==='无番和')?'<small>点和没有其他番种，按无番和计 8 番。自摸有了番种，就不能再计无番和。</small>':''}
      </div></details>`).join('')}</div>
      <p>点一行展开或收起。牌局变化、杠上开花、最后一张等情况会影响实际番数。</p>`;
}

export function winningScore(g,me){
  if(!g.bid||g.turn!==me)return '';
  const s=g.bid,n=g.players[me].flowers.length;
  const tile=g.phase==='claim'?g.pending.id:g.drawn;
  const fair=Array.isArray(s.fan)?s.fan.filter(v=>v?.name!=='花牌'):[];
  const head=(g.phase==='claim'?(g.pending.rob?'抢杠和':'点和'):'自摸')+' · '+label(tile,true);
  const score=Number(s.core);
  return `<h2>${head}</h2><div class="dt-score-fan">
    ${face(tile,true)}<div><small>起和番数</small><b>${score} 番</b></div>
    <span>${s.canWin?'可和 '+Number(s.total)+' 番':need(score)}</span></div>
    ${chips(fair)}
    <p>${flowers(n)}${s.canWin?'':'当前牌型已经成和，番数还不够。'}</p>
    <p>${s.canWin?'回到牌桌选择和牌或自摸。':'换一张来牌，或保留自摸机会，可能提高番数。'}</p>`;
}
