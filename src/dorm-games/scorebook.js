import {escape as h,pet} from './art.js';
import {balance,compactHand,endings,standings} from './series.js';
import {roommates} from './match.js';
import {winds} from './mahjong.js';
const num=n=>n>0?'+'+n:String(n);
const rank=p=>p.tie?'并列第'+p.place:'第'+p.place+'名';
const points=n=>Number.isInteger(n)?n:Math.round(n*100)/100;
export function scorebook(ctx,past=false){
  const {rows,total}=past?ctx.stats.mahjong.last:ctx;
  const mine=past?0:ctx.me;
  const name=i=>i===mine?'你':h(past?roommates[i-1]:ctx.g.players[i].name);
  const count=(rows.at(-1)?.[0]??-1)+1;
  const full=count===16;
  const seats=standings(total);
  const me=seats.find(p=>p.i===mine);
  function table(i){
    const batch=rows.filter(r=>(r[0]>>2)===i);
    if(!batch.length)return '';
    const first=batch[0][0],last=batch.at(-1)[0];
    const group=total.map(()=>0);
    const lines=batch.map(row=>{
      const [j,w,from,core,fan,method,main]=row;
      const delta=balance(row);
      const summary=w<0?'荒牌':name(w)+' · '+h(endings[method])+(main?' · '+h(main):'')+
        ' · '+fan+' 番'+(core<fan?'（含花 '+(fan-core)+'）':'')+(from>=0?'　'+name(from)+' 放铳':'');
      return `<div class="dt-register"><b>${compactHand(j)}</b>${delta.map((x,j)=>{
        group[j]+=x;
        return `<span class="${x>0?'dt-goldink':''}">${num(x)}</span>`;
      }).join('')}<small>${summary}</small></div>`;
    }).join('');
    const open=last===count-1?'open':'';
    return `<details ${open}><summary>${winds[i]}风圈　<small>第 ${first+1}${last!==first?' – '+(last+1):''} 盘</small>
      <b>你　${num(group[mine])}</b></summary>
      <div class="dt-register dt-cap"><span>盘次</span>${total.map((_,j)=>'<span>'+name(j)+'</span>').join('')}</div>
      ${lines}</details>`;
  }
  return `<div class="dt-book"><h2>${past?'上局计分':full?'全局结算':'本局计分'}</h2>
    <div class="dt-book-note">${full?'四圈已打完':count?'已完成 '+count+' / 16 盘':'从东风圈开始'}　·　${count?(full?'最终':'暂时')+rank(me):'每盘结算后更新'}</div>
    <div class="dt-ladder">
      <div><small>名次</small><span>同桌</span><small>比赛分</small>${full?'<small>标准分</small>':''}</div>
      ${seats.map(p=>`<div class="${mine===p.i?'dt-self':''}"><span>${count?rank(p):'—'}</span>
        <strong>${pet(p.i)}<span>${name(p.i)}</span></strong><b>${num(p.score)}</b>${full?'<em>'+points(p.points)+'</em>':''}</div>`).join('')}
    </div>${full?'<p>标准分按名次分配 4、2、1、0 分。同分并列，平分所占名次的标准分。</p>':''}
    ${rows.length!==count?'<p>早期存档只保留了之前的累计分。</p>':''}
    ${[3,2,1,0].map(table).join('')}
  </div>`;
}
