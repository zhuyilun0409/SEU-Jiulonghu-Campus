import {escape as h,face,strip,label,pet} from './art.js';
import {rank} from './deal.js';
import {combination,pattern,beats} from './landlord.js';
import {actions,handLabel,tileSummary} from './mahjong.js';
import {tileName} from './tile-shapes.js';
import {fans} from './mcr.js';
import {names,seats} from './match.js';
import {scorebook} from './scorebook.js';
import {chips,waitBreakdown,winningScore} from './scoring-panel.js';
import {compactHand} from './series.js';

export const button=(act,title,cls='',attr='')=>`<button type="button" data-dt="${act}" class="dt-btn ${cls}" ${attr}>${title}</button>`;
const signed=n=>n>0?'+'+n:String(n);
const plural=(n,unit)=>n+' '+unit;
const seatName=(g,i,me)=>i===me?'你':h(g.players[i]?.name);
const title=k=>names[k]||'宿舍牌桌';
const badge=s=>`<span class="dt-pill">${s}</span>`;
const tilesOf=g=>g.kind==='mahjong';
const ruleButton=k=>button('rules','玩法','dt-plain',k?'data-kind="'+k+'"':'');
function tools(g,me,online,auto,short=false){
  if(online||auto||g?.phase!=='play')return '';
  const tile=tilesOf(g);
  if(tile&&g.turn!==me)return '';
  const key=tile?'compare':'ledger';
  const title=short?(tile?'进张':'记牌'):(tile?'出牌对照与进张　›':'记牌簿　›');
  return button(key,title,short?'dt-plain dt-guide':'dt-mint');
}
export function head({g,room,online,fast,auto,num,trial,me}){
  const game=g||room?.index>=0&&room,playing=!!g&&g.phase!=='over';
  const k=game?.kind;
  const sub=g&&tilesOf(g)?handLabel(g):g?'第 '+num+' 盘':'';
  return `<div class="dt-brand"><i>◇</i><strong>${trial?'试打':title(k)}</strong>${sub?'<span>'+h(sub)+'</span>':''}</div>
    <div class="dt-tools">${!online&&!g?button('atlas','番种图鉴','dt-plain dt-atlas'):''}${tools(g,me,online,auto,true)}${g?button('log','牌谱','dt-plain'):''}${ruleButton(k)}
    ${playing&&!online?button('pace',fast===2?'4×':fast===1?'2×':'1×','dt-speed','aria-label="切换人机出牌速度"'):''}
    ${playing?button('auto',auto?'接管':'托管',auto?'dt-gold':'dt-small','aria-pressed="'+auto+'"'):''}
    ${trial?button('exit','回放','dt-mint','aria-label="回到原局回放"'):button('exit','×','dt-x','aria-label="离开牌桌"')}</div>`;
}
function displayPack(tiles){
  const ids=tiles?[108,0,124,130,39]:[47,44,53,45,46];
  return `<div class="dt-display">${ids.map((id,i)=>`<span style="--k:${i-2}">${face(id,tiles)}</span>`).join('')}</div>`;
}

export function foyer({network,stats,held,room}){
  const status=network?'好友房':'单机';
  const cards=['landlord','mahjong'].map(kind=>{
    const v=stats?.[kind],mj=kind==='mahjong';
    const record=v?.games?v.games+' 盘 · '+v.won+' 胜'+(mj?' · 最高 '+v.high+' 番':''):'';
    const leave=!network&&held?.[kind];
    const action=network?'发起邀约':leave?(mj?'继续 · '+compactHand((leave.num-1)%16):'继续上盘'):'上桌';
    return `<button class="dt-tablepick dt-${kind}" data-dt="choose" data-kind="${kind}">
      ${displayPack(mj)}
      <div class="dt-intro">${badge((mj?'四':'三')+'人桌')}<strong>${names[kind]}</strong>
      <p>${mj?'四风十六盘，八番起和':'叫分抢地主，队友配合出牌'}</p>
      <span>${record||(!network?'室友陪练':'空位由室友人机补齐')}</span></div>
      <div class="dt-pickgo">${action} <b>→</b></div></button>`;
  }).join('');
  return `<div class="dt-foyer"><div class="dt-lede"><div><b>桃园八舍 &nbsp; / &nbsp; C310</b>
      <h2>今晚，打哪一桌？</h2></div>${badge(status)}</div><div class="dt-choices">${cards}</div>
      ${!network?'<div class="dt-study-links">'+['landlord','mahjong'].map(k=>button('study',
        (k==='landlord'?'明牌残局':'国标练习')+' <span>'+stats.lessons[k].length+' / 12</span> ›','dt-study-go','data-kind="'+k+'"')).join('')+'</div>':''}
      ${!network&&(stats.mahjong.record||stats.landlord.record)?'<div class="dt-films">'+
        ['landlord','mahjong'].map(k=>stats[k].record?button('playback',names[k]+' · 上盘回放　›','dt-plain','data-kind="'+k+'"'):'').join('')+'</div>':''}
      ${!network&&stats.mahjong.last?'<div class="dt-last">'+button('last','上局计分　›','dt-plain')+'<small>国标麻将　'+stats.mahjong.matches+' 局 · '+stats.mahjong.firsts+' 次第一</small></div>':''}
      <p class="dt-bottom">${room?'好友已开桌':network?'至少两位同学入座就能开局':'单机牌局可随存档续玩'}　·　只记胜负与分数</p></div>`;
}

export function waitingRoom(room,self){
  const {kind,index,ids,host,names:players,state}=room;
  const n=ids.filter(Boolean).length,busy=state!=='wait',mine=index>=0;
  const summary=busy?'对局进行中':mine&&host===self?'空位将由室友人机补齐':mine?'等发起人开局':'好友邀你入座';
  return `<section class="dt-lobby"><b>好友房　 /　桃园八舍</b><h2>${names[kind]}</h2>
  <div class="dt-friends">${ids.map((id,i)=>`<div class="${id?'':'dt-vacant'}">${pet(i)}<strong>${id?h(players[i]):'空位'}</strong>
    <small>${id?i===index?'我':id===host?'发起人':'已就座':'室友代打'}</small></div>`).join('')}</div>
    <p>${summary}　·　${n} / ${seats(kind)}</p>
    <div class="dt-buttons">${button('exit',mine?'离座':'返回校园')}
    ${busy?'':mine?host===self?button('start','开局','dt-gold',n<2?'disabled':''):'':button('join','入座','dt-gold',n>=ids.length?'disabled':'')}</div></section>`;
}

export function seat(ctx,i,loc=''){
  const {g,me,room}=ctx,p=g.players[i],mj=tilesOf(g);
  const role=mj?p.wind:g.landlord<0?'待定':i===g.landlord?'地主':'农民';
  const auto=room&&(room.auto[i]||!room.ids[i]);
  const note=[auto?'托管':'',mj&&p.flowers.length?'花 '+p.flowers.length:'',plural(p.count,'张')].filter(Boolean).join(' · ');
  const hot=g.turn===i;
  return `<div class="dt-seat ${loc} ${hot?'dt-hot':''}" data-seat="${i}">${pet(i)}
    <div class="dt-nametag"><div><strong>${seatName(g,i,me)}</strong>
      <span class="${(!mj&&i===g.landlord||mj&&p.wind==='东')?'dt-goldink':''}">${h(role)}</span></div>
      <small class="${!mj&&p.count<=2?'dt-alert':''}">${note}</small></div>
  </div>`;
}
function melds(p){
  if(!p.melds.length)return '';
  return `<div class="dt-melds">${p.melds.map(m=>`<span title="${h(actions[m.type])}">${strip(m.cards.length?m.cards:[-1,-1,-1,-1],true)}</span>`).join('')}</div>`;
}
function river(ctx,i,dir){
  const {g,me}=ctx,p=g.players[i];
  const current=g.last?.seat===i&&g.last?.verb==='打出';
  return `<div class="dt-bank dt-${dir}">${me!==i?seat(ctx,i):''}
    <div class="dt-stack">${melds(p)}
    <button type="button" data-dt="river" data-seat="${i}" class="dt-river ${current?'dt-fresh':''}" aria-label="查看${h(p.name)}的牌河">
    ${p.river.length?strip(p.river.slice(-24),true):'<small>'+h(p.wind)+'家牌河</small>'}</button></div></div>`;
}
function tileArena(ctx){
  const {g,me}=ctx,idx=g.order.indexOf(me);
  const rel=n=>g.order[(idx+n)%4];
  const {last}=g;
  const offer=g.pending?{...g.pending,word:g.pending.rob?'补杠':'打出'}:null;
  const id=offer?offer.id:last?.cards.at(-1);
  const whom=offer?offer.from:last?.seat;
  const move=offer?offer.word:last?.verb;
  const note=whom>=0?seatName(g,whom,me)+' '+h(move):'东家起牌';
  const center=`<div class="dt-center"><div class="dt-compass">${id!=null?face(id,true):'<span>'+h(g.players[me].wind)+'</span>'}</div>
    <div><b>${note}</b><strong>${id!=null?tileName(rank(id)):'国标麻将'}</strong>
    <small>余 <em>${g.remaining}</em> 张</small></div></div>`;
  return river(ctx,rel(3),'west')+'<div class="dt-axis">'+river(ctx,rel(2),'north')+center+river(ctx,me,'south')+'</div>'+river(ctx,rel(1),'east');
}
function cardArena(ctx){
  const {g,me}=ctx,bid=g.phase==='bid';
  const prev=(me+2)%3,next=(me+1)%3;
  function last(i,dir){
    const p=g.players[i],s=p.show;
    let html='';
    if(bid)html=p.bid<0?'':badge(p.bid?p.bid+' 分':'不叫');
    else if(s?.cards.length){
      const n=s.cards.length;
      html=`<div class="dt-spread" style="--n:${n}">${strip(s.cards)}</div><b>${h(s.verb)}</b>`;
    }else if(s)html=badge(h(s.verb));
    const active=g.prior&&g.leader===i&&s?.cards.length;
    return `<div class="dt-show dt-${dir} ${active?'dt-latest':''}">${html}</div>`;
  }
  return `<div class="dt-pot"><div>${strip(bid?[-1,-1,-1]:g.kitty)}</div>
    <span>${bid?'底牌　·　当前 '+g.bid+' 分':'底分 '+g.bid+'　× '+(2**g.bombs)}</span></div>
    ${seat(ctx,prev,'dt-left')+seat(ctx,next,'dt-right')}
    <div class="dt-watermark">桃园八舍<small>—　C 3 1 0　—</small></div>
    ${last(prev,'left')+last(next,'right')+last(me,'mine')}`;
}
export function arena(ctx){
  return tilesOf(ctx.g)?tileArena(ctx):cardArena(ctx);
}
export function handIds(g,me){
  const a=g.players[me].hand;
  return tilesOf(g)&&g.drawn!=null&&a.includes(g.drawn)?a.filter(id=>id!==g.drawn).concat(g.drawn):a.slice();
}
export function handMarkup(ids,mj,drawn){
  const row=part=>`<div class="dt-deckline" style="--n:${part.length}">${part.map(id=>`<button type="button" class="dt-pocket ${mj&&id===drawn?'dt-draw':''}" data-piece="${id}" aria-pressed="false" aria-label="${label(id,mj)}">${face(id,mj)}</button>`).join('')}</div>`;
  const split=ids.length>(mj?9:11);
  if(!split)return row(ids);
  return row(ids.slice(0,Math.floor(ids.length/2)))+row(ids.slice(Math.floor(ids.length/2)));
}
function choices(g){
  return g.choices.map((choice,j)=>{
    const {type,cards}=choice;
    const key=Object.hasOwn(actions,type)?actions[type]:'',yes=type==='win'||type==='self';
    const named=type==='eat'?cards.map(id=>tileName(rank(id))[0]).join('')+tileName(rank(cards[0]))[1]:
      cards.length&&type!=='exposed'&&type!=='peng'?label(cards[0],true):'';
    return button('call',key+(yes?' '+Number(g.bid.total)+' 番':named?' '+named:''),yes?'dt-gold':type==='pass'?'':'dt-mint','data-choice="'+j+'" data-call="'+h(type)+'"');
  }).join('');
}
export function moves(ctx){
  const {g,me,selected,auto}=ctx;
  if(g.phase==='over')return '';
  if(auto)return button('auto','取消托管','dt-gold');
  if(g.turn!==me)return '';
  if(tilesOf(g))return choices(g)+(g.phase==='claim'?'':button('hint','提示')+button('go','打出','dt-gold',selected.length?'':'disabled'));
  if(g.phase==='bid')return [0,1,2,3].filter(n=>n===0||n>g.bid).map(n=>button('bid',n?n+' 分':'不叫',n===3?'dt-gold':'','data-bid="'+n+'"')).join('');
  const valid=beats(pattern(selected),g.prior);
  return (selected.length?button('undo','重选'):'')+(g.prior?button('pass','不出'):'')+button('hint','提示')+button('go','出牌','dt-gold',valid?'':'disabled');
}
export function turnText({g,me,auto}){
  if(g.phase==='over')return '本盘结束';
  if(auto)return '人机托管中';
  if(g.turn!==me)return g.turn<0?'等待应牌':'等 '+h(g.players[g.turn].name)+(g.phase==='bid'?' 叫分':' 出牌');
  if(g.phase==='claim')return g.pending.rob?'可以抢杠和':'轮到你应牌';
  if(g.phase==='bid')return '轮到你叫分';
  if(tilesOf(g)&&g.bid?.canWin)return '可以和牌';
  if(!tilesOf(g)&&!g.prior)return '你先出牌';
  return '轮到你出牌';
}
export function helpLine({g,me,selected,auto,advice,outs}){
  if(advice)return h(advice);
  if(auto)return '随时可以接管';
  if(g.phase==='over')return h(g.reason);
  if(!tilesOf(g)){
    if(g.phase==='bid')return '最高分拿底牌　·　3 分直接当地主';
    if(selected.length){
      const m=pattern(selected);
      if(!m)return '已选 '+selected.length+' 张 · 还没组成牌型';
      return combination[m.type]+(beats(m,g.prior)?' · '+selected.length+' 张':' · 要出同型更大的牌或炸弹');
    }
    return g.prior?'要接 '+combination[g.prior.type]+'　·　可横向划选':'点按或划过手牌选牌　·　提示可切换牌型';
  }
  if(g.bid&&!selected.length&&g.turn===me){
    const tip=g.bid.canWin?'可和 '+Number(g.bid.total)+' 番':'当前 '+Number(g.bid.core)+' 番 · 不足 8 番';
    return '<button type="button" class="dt-more" data-dt="bidScore">'+tip+' · 看番种　›</button>';
  }
  if(g.phase==='claim'&&g.turn===me)return '选一种组合，或过牌';
  if(outs?.length){
    const live=outs.filter(o=>o.draw>=8||o.claim>=8);
    const a=live.length?live:outs;
    const word=selected.length?'打 '+label(selected[0],true)+' 后':'当前';
    const line=word+(live.length?'听 ':'待 ')+a.slice(0,4).map(o=>tileName(o.r)).join('、')+(a.length>4?'等':'')+
      ' · '+(live.length?a.reduce((s,o)=>s+o.left,0)+' 张未见':'暂不足 8 番');
    return `<button type="button" class="dt-more" data-dt="waits">${line}　›</button>`;
  }
  if(selected.length)return '已选 '+label(selected[0],true)+'　·　再点一次打出';
  return g.turn===me?'点选手牌，再点一次打出　·　8 番起和':'点各家的牌河可看已出牌';
}

function places(ctx){
  const {g,me,total}=ctx;
  return `<div class="dt-scorelist">${g.players.map((p,i)=>`<div class="${me===i?'dt-self':''}">${pet(i)}
    <strong>${seatName(g,i,me)}</strong>
    <span>${tilesOf(g)?h(p.wind)+'家':i===g.landlord?'地主':'农民'}</span>
    <b class="${g.delta[i]>0?'dt-goldink':''}">${signed(g.delta[i])}</b>
    <small>累计 ${signed(total[i])}</small></div>`).join('')}</div>`;
}
function displayHand(g,i){
  const p=g.players[i],mj=tilesOf(g);
  const ids=mj&&g.winner===i?p.hand.filter(id=>id!==g.winningTile).concat(g.winningTile):p.hand;
  return `<div class="dt-review">${mj?melds(p):''}<div class="dt-reviewhand">${strip(ids,mj)}</div></div>`;
}
function end(ctx){
  const {g,me,room}=ctx,w=g.winner,mj=tilesOf(g),last=mj&&g.handNo===15;
  const title=w<0?'荒牌':g.delta[me]>0?'本盘获胜':'本盘结束';
  const note=mj?tileSummary(g):'底分 '+g.bid+' · 炸弹 '+g.bombs+' 次'+(g.spring?' · 春天翻倍':'');
  const done=!!room?.ready[me],others=room?.ids.filter(Boolean).length;
  const go=last?'再开一局':mj?'下一盘':'再来一盘';
  const next=room&&others<2?'':button('again',done?'等好友确认':go,'dt-gold',done?'disabled':'');
  if(ctx.trial)return `<div class="dt-award"><small>试打结束 · 不计入战绩</small>
    <h2>${w<0?'本盘无人和牌':seatName(g,w,me)+' · '+h(g.reason)}</h2>
    <p>${h(note)}</p></div>${w>=0?displayHand(g,w):''}${g.scored?chips(g.scored.fan,!ctx.online):''}
    <div class="dt-film-delta"><div><small>原局得分</small><b>${signed(ctx.reference)}</b></div>
    <div><small>本次试打</small><b>${signed(g.delta[me])}</b></div>
    <div><small>变化</small><b>${signed(g.delta[me]-ctx.reference)}</b></div></div>
    <div class="dt-buttons dt-recap">${button('back','回到回放')}${button('again','再试这手','dt-gold')}</div>`;
  return `<div class="dt-award"><small>${last?'北风圈结束 · 十六盘结算':title}</small>
    <h2>${w<0?'本盘无人和牌':seatName(g,w,me)+' · '+h(g.reason)}</h2><p>${h(note)}</p></div>
    ${w>=0?displayHand(g,w):''}
    ${g.scored?chips(g.scored.fan,!ctx.online):''}
    ${places(ctx)}
    ${room&&others>1?'<p>再战确认 '+room.ready.filter(Boolean).length+' / '+others+'</p>':''}
    ${mj&&!room&&!last?'<small>已保留累计分，下次从'+compactHand(g.handNo+1)+'开始。</small>':''}
    <div class="dt-buttons dt-recap">${button('back','离桌')}${button('review','复盘')}${mj?button('scores',last?'全局结算':'计分表','dt-mint'):''}${next}</div>`;
}
function how(k){
  if(k==='mahjong'){
    const tiers=[...new Set(Object.values(fans))].sort((a,b)=>b-a);
    return `<h2>国标麻将</h2><p class="dt-line">144 张牌　·　8 番起和　·　四圈十六盘</p>
      <h3>行牌</h3><p>东家先打，逆时针轮流摸一张、打一张。吃上家的顺子，碰任意一家的刻子，杠与花牌从牌墙尾补牌。点牌选中，再点一次或按「打出」。</p>
      <h3>和牌</h3><p>常规和牌由四组面子和一对将组成，也可以做七对、十三幺、全不靠等特殊牌型。和牌优先于碰杠，最后才是吃。多人同时能和时，离出牌人顺序最近的玩家优先。</p>
      <h3>起和与结算</h3><p>先算够 8 番，再加每张花牌的 1 番。点和时其他三家各付 8 分，出牌者另付番数。自摸时其他三家各付 8 分加番数。每盘轮庄，荒牌不加减分。每四盘换圈、换座，十六盘后重新计分。</p>
      <h3>听牌提示</h3><p>点手牌可试算打出后的听口，「未见」按你能看见的牌推算。点提示文字展开点和与自摸番数。提示只作参考，杠上开花、和绝张等另按实际情况判定。</p>
      <details><summary>81 个番种与明暗杠</summary>
      ${tiers.map(n=>`<div class="dt-tier"><b>${n} 番</b><span>${Object.keys(fans).filter(k=>fans[k]===n).join('、')}</span></div>`).join('')}
      <p>一副明杠加一副暗杠单列 5 番。采用 1998 年国标及 2023 年国际麻将联盟补充细则，同手取合法最高番。</p></details>`;
  }
  return `<h2>斗地主</h2><p class="dt-line">54 张牌　·　三人　·　两位农民合作</p>
    <h3>叫分</h3><p>每人先拿 17 张，按顺序叫更高的分或不叫。最高分成为地主，拿 3 张底牌并先出。叫 3 分立即确定，全部不叫就重发。</p>
    <h3>怎样出牌</h3><p>点按单张，或横向划过一排手牌多选。跟牌要同牌型同张数且点数更大，按「提示」可换一组。两家都不出，由上次出牌的人重新领出。</p>
    <h3>牌型</h3><p>从小到大是 3 至 A、2、小王、大王。顺子至少 5 张，连对至少 3 对，不能含 2 或王。飞机可带等量不同点数的单张或对子，四张可带两个不同单张或两对。双王只作王炸。炸弹压普通牌，王炸最大。</p>
    <h3>结算</h3><p>任意一方先出完即胜。底分按叫分算，每次炸弹、王炸或春天翻倍。地主加减两份，农民各一份。</p>`;
}
function record({g,me}){
  return `<h3>最近的行牌</h3><div class="dt-history">${g.log.length?g.log.slice().reverse().map(x=>
    `<div><strong>${x.seat<0?'牌桌':seatName(g,x.seat,me)}</strong><span>${h(x.verb)}</span><div>${strip(x.cards,tilesOf(g))}</div></div>`).join(''):'刚刚开局'}</div>`;
}
export function sheet(ctx){
  const {overlay,g,me,online,outs,room}=ctx;
  let body='';
  if(overlay==='end')return end(ctx);
  if(overlay==='rules')body=`<nav>${['landlord','mahjong'].map(k=>button('which',names[k],ctx.guide===k?'dt-gold':'','data-kind="'+k+'"')).join('')}</nav>`+
    (!online&&ctx.guide==='mahjong'?button('atlas','番种图鉴与认番五题　›','dt-mint'):'')+how(ctx.guide)+
    (online?'<p>好友房中，出牌限时 30 秒，叫分 18 秒，应牌 12 秒。超时由室友代打，连续两次超时后自动托管。断线后空位由人机接替。</p>':'<p>电脑可用左右方向键移动，空格选牌，回车打出，H 提示，P 不出或过，Esc 离桌。单机打开说明时暂停。牌谱里可以查看斗地主记牌簿，或在自己出牌时查看麻将进张。</p>');
  if(overlay==='review')body='<h2>本盘复盘</h2>'+(!online&&ctx.stats[g.kind].record?button('playback','逐手回放与试打　›','dt-mint'):'')+g.players.map((_,i)=>'<h3>'+seatName(g,i,me)+'</h3>'+displayHand(g,i)).join('')+record(ctx);
  if(overlay==='log')body='<h2>牌谱</h2><div class="dt-log-links">'+tools(g,me,online,ctx.auto)+
    (tilesOf(g)&&!ctx.trial?button('scores','本局计分　›','dt-mint'):'')+'</div>'+record(ctx);
  if(overlay==='scores'||overlay==='last')body=scorebook(ctx,overlay==='last');
  if(overlay==='river'){
    const p=g.players[ctx.inspect];
    body=`<h2>${seatName(g,ctx.inspect,me)} · ${h(p.wind)}家</h2>
    <h3>牌河 · ${p.river.length} 张</h3><div class="dt-bigtiles">${strip(p.river,true)}</div>
    <h3>副露与杠 · ${p.melds.length} 组</h3>${melds(p)}
    <h3>花牌 · ${p.flowers.length} 张</h3><div class="dt-bigtiles">${strip(p.flowers,true)}</div>`;
  }
  if(overlay==='waits'){
    body='<h2>'+(ctx.selected.length?'打 '+label(ctx.selected[0],true)+' 后':'当前听牌')+'</h2>'+
      waitBreakdown(outs,g.players[me].flowers.length);
  }
  if(overlay==='bidScore')body=winningScore(g,me);
  if(overlay==='leave'){
    const carry=tilesOf(g)&&g.handNo>0;
    const body=online?'离座后，室友会代你打完这盘。':carry?'存盘后，下次可接着打。放弃整局会清除本局前 '+g.handNo+' 盘累计分和当前手牌。':'存盘后，下次上桌时可以接着打。';
    return `<h2>暂时离桌？</h2><p>${body}</p><div class="dt-buttons">${button('dismiss','继续打')}${online?'':button('new',carry?'放弃整局':'放弃本盘')}${button('back',online?'离座':'存盘离桌','dt-gold')}</div>`;
  }
  if(overlay==='partyClosed')body=`<h2>本桌已结束</h2><p>${h(ctx.explain)}</p>`;
  if(online&&['waits','bidScore'].includes(overlay))body+='<p class="dt-line">好友房计时继续，请及时回到牌桌。</p>';
  return button('dismiss','×','dt-x dt-popclose','aria-label="关闭"')+body;
}
