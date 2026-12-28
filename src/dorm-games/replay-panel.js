import {face,label,escape as h} from './art.js';
import {names,decide} from './match.js';
import {actions,handLabel} from './mahjong.js';
import {pattern,combination} from './landlord.js';
import {chips} from './scoring-panel.js';
import {button} from './ui.js';

const who=(g,i)=>i<0?'牌桌':i?h(g.players[i].name):'你';
const values=(a,tile)=>a.type==='discard'?[a.id]:a.cards||[];
function summary(a,tile){
  if(!a)return '';
  if(a.type==='bid')return a.n?'叫 '+a.n+' 分':'不叫';
  if(a.type==='pass')return tile?'过':'不出';
  const word=tile?actions[a.type]||'打出':combination[pattern(a.cards)?.type]||'出';
  const ids=values(a,tile);
  if(!ids.length)return word;
  if(tile)return word+' '+[...new Set(ids.map(i=>label(i,true)))].join('、');
  const ranks=ids.map(i=>label(i,false).replace(/[♣♠♥♦]/g,''));
  return word+' '+(ranks.length<=4?ranks.join(' '):ranks[0]+' … '+ranks.at(-1)+'（'+ranks.length+' 张）');
}
const score=x=>x>0?'+'+x:String(x);
export function resumeLabel(again){
  return again?'再试这手':'从这手试打';
}
export function replayMarkup(r){
  const tt=r.kind==='mahjong'?handLabel(r.game):'第 '+r.num+' 盘';
  return `<div class="dt-film">
    <div class="dt-film-heading"><div><small>单机 · ${names[r.kind]}　 /　${tt}</small><h2>逐手回放</h2></div>
      ${button('dismiss','×','dt-x','aria-label="退出回放"')}</div>
    <div class="dt-film-tools">
      ${button('film-back','上一步','','aria-label="上一步"')}
      ${button('film-auto','播放','dt-mint')}
      ${button('film-next','下一步','','aria-label="下一步"')}
      <label><input id="dtFilmStep" type="range" aria-label="已回放的手数" min="0" max="${r.n}" value="${r.pos}">
        <output for="dtFilmStep"></output></label>
    </div>
    <div class="dt-film-stage"></div>
    <div class="dt-film-actions">
      ${button('film-prev','上一手我的牌')}
      ${button('film-mine','下一手我的牌')}
      ${button('film-fork',resumeLabel(false),'dt-gold')}
    </div>
    <small>金色标出原局要打的牌。找一手自己的牌重新试打，结果只作对照。</small>
  </div>`;
}
function stage(r){
  const g=r.game,done=r.pos===r.n,tile=r.kind==='mahjong';
  const a=r.choices[r.pos],seat=g.turn;
  const picked=a?values(a,tile):[];
  const rows=g.players.map((p,i)=>{
    const active=i===seat;
    const word=tile?p.wind+'家':g.phase==='bid'?'待定':i===g.landlord?'地主':'农民';
    const group=(ids,show)=>`<div class="dt-film-cards" aria-label="${h(ids.map(id=>label(id,tile)).join(' '))}">${ids.map(id=>{
      const chosen=active&&show&&picked.includes(id);
      const drawn=tile&&show&&id===(done?g.winningTile:g.drawn);
      return `<span class="${chosen?'chosen ':''}${drawn?'drawn':''}">${face(id,tile)}</span>`;
    }).join('')}</div>`;
    const melds=tile?p.melds.map(m=>group(m.cards,false)).join(''):'';
    const played=tile&&(done?g.winner:seat)===i&&(done?g.winningTile:g.drawn);
    const ids=Number.isInteger(played)&&p.hand.includes(played)?p.hand.filter(id=>id!==played).concat(played):p.hand;
    return `<div class="dt-film-row ${active?'active':''}">
      <div><strong>${who(g,i)}</strong><small>${word}${tile?' · '+p.flowers.length+' 花':''}</small></div>
      <div class="dt-film-hand ${tile?'tiles':'cards'}">${melds}${group(ids,true)}</div>
      ${done?`<b>${score(g.delta[i])}</b>`:''}
    </div>`;
  }).join('');
  if(done){
    const name=g.winner<0?'':who(g,g.winner)+' · ';
    return `<div class="dt-film-info"><div><small>原局结算</small><b>${name}${h(g.reason)}</b></div></div>
      <div class="dt-film-cast">${rows}</div>${g.scored?chips(g.scored.fan):''}`;
  }
  let info='';
  if(tile){
    if(g.pending)info=who(g,g.pending.from)+(g.pending.rob?' 准备补杠 ':' 打出 ')+label(g.pending.id,true);
    else if(Number.isInteger(g.drawn))info=who(g,g.turn)+' 摸入 '+label(g.drawn,true);
    else info='副露后出牌';
  }else{
    info=g.phase==='bid'?'叫分中':g.prior?who(g,g.leader)+' 出了'+summary({type:'play',cards:g.prior.cards},false):'自由领出';
  }
  return `<div class="dt-film-info">
    <div><small>${tile?'余 '+g.stock.length+' 张':'底分 '+(g.bid||'待定')}　·　${info}</small>
    <b>原局　${who(g,seat)}　${summary(a,tile)}</b></div>
    ${seat===0?'<div><small>室友建议</small><strong>'+summary(decide(g,0),tile)+'</strong></div>':''}
    </div><div class="dt-film-cast">${rows}</div>`;
}
export function paintPlayback(root,r,playing){
  const b=key=>root.querySelector('[data-dt=film-'+key+']');
  root.querySelector('#dtFilmStep').value=r.pos;
  root.querySelector('output').textContent=r.pos+' / '+r.n;
  b('auto').textContent=playing?'暂停':r.pos===r.n?'重放':'播放';
  b('auto').setAttribute('aria-pressed',String(playing));
  b('back').disabled=r.pos<=0;b('next').disabled=r.pos===r.n;
  b('prev').disabled=r.mine(-1)<0;b('mine').disabled=r.mine(1)<0;
  b('fork').disabled=r.game.turn!==0;
  const el=root.querySelector('.dt-film-stage');
  if(el.dataset.pos!==String(r.pos)){
    el.innerHTML=stage(r);el.dataset.pos=r.pos;
  }
  root.querySelector('#dtFilmStep').setAttribute('aria-valuetext',r.pos+' 手，共 '+r.n+' 手');
}


export function transport(root,visible){
  let game,playing=false,timer;
  function halt(){
    clearTimeout(timer);playing=false;
  }
  function sync(){
    clearTimeout(timer);
    if(!game||!visible()){halt();return}
    if(game.pos===game.n)playing=false;
    paintPlayback(root,game,playing);
    if(playing)timer=setTimeout(()=>{
      if(!playing||!visible()){halt();return}
      game.seek(game.pos+1);sync();
    },game.game.turn===0?1450:880);
  }
  function act(key){
    if(!game||!visible())return;
    const k=game.pos;
    if(key==='auto'){
      if(k===game.n)game.seek(0);
      playing=!playing;
    }else{
      halt();
      if(key==='prev'||key==='mine')game.seek(game.mine(key==='prev'?-1:1));
      else if(key==='back'||key==='next')game.seek(k+(key==='back'?-1:1));
      else if(key==='start'||key==='end')game.seek(key==='end'?game.n:0);
    }
    sync();
  }
  root.addEventListener('input',e=>{
    if(game&&visible()&&e.target.id==='dtFilmStep'){
      halt();game.seek(e.target.valueAsNumber);sync();
    }
  });
  return {
    open(r){halt();game=r},
    mount(){root.innerHTML=replayMarkup(game);sync()},
    update:sync,halt,act,close(){halt();game=null},
    get current(){return game},
    keydown(key){
      const name={ArrowRight:'next',ArrowLeft:'back',Space:'auto',Home:'start',End:'end',ArrowUp:'prev',ArrowDown:'mine'}[key];
      if(!name)return false;
      act(name);return true;
    }
  };
}
