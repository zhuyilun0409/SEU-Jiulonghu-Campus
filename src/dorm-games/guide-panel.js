import {discardGuide,cardLedger} from './desk-guide.js';
import {faces} from './landlord.js';
import {face,label} from './art.js';
import {rank} from './deal.js';
import {button} from './ui.js';
const close=()=>button('dismiss','×','dt-x dt-popclose','aria-label="回到牌桌"');

function draws(a){
  if(!a.draws.length)return '<p>按已经露出的牌判断，这个听口没有未见张。</p>';
  if(a.steps>0)return `<div class="dt-flow-list">${a.draws.map(d=>`<span aria-label="${label(d.r*4,true)} 未见 ${d.left} 张">
    ${face(d.r*4,true)}<b>× ${d.left}</b></span>`).join('')}</div>`;
  const score=x=>`<span class="${x>=8?'dt-goldink':''}">${x} 番</span>`;
  return `<div class="dt-flow-outs"><div><small>来牌</small><small>未见</small><small>点和</small><small>自摸</small></div>
    ${a.draws.map(d=>`<div><span aria-label="${label(d.r*4,true)}">${face(d.r*4,true)}</span><span>${d.left} 张</span>
      ${score(d.claim)}${score(d.draw)}</div>`).join('')}</div>`;
}
export function compare(g,me,selected){
  const rows=discardGuide(g,me);
  const pick=selected.length?rows.find(a=>a.r===rank(selected[0])):rows[0];
  return close()+`<h2>出牌对照</h2>
    <p>按室友的建议排序。向听数越小，离听牌越近。展开看进张，选牌后回到牌桌确认。</p>
    <div class="dt-flow">
      <div class="dt-flow-h"><span>打出</span><span>牌形</span><span>未见张数</span><i></i></div>
      ${rows.map(a=>{
        const hint=a.steps>0?a.steps+' 向听':a.available?'听牌':a.draws.length?'欠番':'无活张';
        const tip=a.steps>0?'进张 '+a.available+' 张':a.available?'够番 '+a.available+' 张':'暂不可和';
        return `<details${pick===a?' open':''}>
          <summary>
            <span aria-label="${label(a.id,true)}">${face(a.id,true)} ${label(a.id,true)}</span>
            <span class="${a.steps===0?'dt-goldink':''}">${hint}</span>
            <b>${tip}</b><i>⌄</i>
          </summary>
          <div class="dt-flow-panel">
            ${a.steps>0?'<small>摸到这些牌，向听数能减少一档</small>':
              '<small>按普通来牌计算，花牌另加。点和够番 '+a.canClaim+' 张，自摸够番 '+a.canDraw+' 张。</small>'}
            ${draws(a)}
            ${button('pickDiscard','选中 '+label(a.id,true)+'　›','dt-mint','data-card="'+a.id+'"')}
          </div>
        </details>`;
      }).join('')}
    </div>
    <p>只计算你的手牌和公开牌。未见张数包含其他人的暗牌。向听数按牌形计算，和牌还要够 8 番。</p>`;
}
export function ledger(hand,spent){
  const list=cardLedger(hand,spent),left=list.reduce((s,x)=>s+x.left,0);
  return close()+`<h2>记牌簿</h2>
    <p>另两人合计还握有 <b class="dt-goldink">${left} 张</b>，本盘已打出 ${spent.length} 张。</p>
    <div class="dt-ledger">
      ${list.map(a=>`<div class="${!a.left?'empty':a.left===4?'all':''}">
        <strong>${faces[a.r]}</strong><b>${a.left}</b>
        <div aria-hidden="true">${Array.from({length:a.r>=13?1:4},(_,j)=>'<i class="'+
            (j<a.left?'live':j<a.left+a.n?'mine':'gone')+'"></i>').join('')}</div>
        <small>我有 ${a.n}</small>
      </div>`).join('')}
    </div>
    <div class="dt-ledger-key"><span><i class="live"></i> 另两人手里</span><span><i class="mine"></i> 自己手里</span><span><i class="gone"></i> 已打出</span></div>
    <p>每个数字是另外两人的总张数，包含地主手里还没打出的底牌。只根据你的手牌和已打出的牌计算。</p>`;
}
