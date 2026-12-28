import {cards,clubs,keyword,kindName,explain} from './cards.js';
import {targets,legal,face,spot,middle,has,label,protectedBy,attack,exchange,home} from './model.js';
import {flags,levels} from './record.js';
import {drills} from './drills.js';
import {esc,icon,ico,go,btn,opt,charge,stats,gem,badge,list,num,tone,artwork,portrait,fullCard,modal} from './bits.js';
const who=(v,s)=>v.net?esc(v.table.names[s]):v.mode==='share'?(s+1)+' 号同学':s?'对方':'我方';
export function canPlay(v){
 return !!v.g&&v.g.phase==='live'&&v.g.turn===v.side&&!v.pass&&!v.auto&&!v.pending&&v.mode!=='replay';
}
export function choices(v,m=v.sel){
 if(!canPlay(v)||!m)return [];
 const {g,side:s}=v;
 return (m.type==='token'?['move','hit'].map(type=>({type,from:m.from})):[m])
  .flatMap(a=>targets(g,s,a).map(to=>({...a,to})));
}
export function picked(v,m=v.sel){
 if(m?.type==='play')return {id:v.g.p[v.side].hand[m.i]};
 if(m?.type==='token'||m?.type==='skill'){
   const u=v.g.board[m.type==='skill'?face(v.side):m.from];
   if(u)return {u,id:u.card};
 }
}
const shortStat=(g,s)=>`<span>手牌 ${g.p[s].hand.length}　牌库 ${g.p[s].deck.length}</span>`;
const where={home:'放到己方后排空位',friend:'选择一名己方伙伴',ally:'选择己方伙伴或社长',rival:'选择对方伙伴',midRival:'选择对方草坪伙伴',self:'点己方社长使用',lawnAny:'点草坪中间释放',spent:'选择一名待命伙伴',lawn:'选择草坪空位'};
export function tip(v,opts){
 const {sel:m,side:s,g}=v,p=g.p[s],u=g.board[m?.from];
 if(v.mode==='replay')return g.logs[0]?.msg||'从开局开始回看';
 if(v.auto)return '托管出牌中，随时可以接管';
 if(!m){
   if(g.turn!==s)return g.logs[0]?.msg||'等待对方出牌';
   if(v.advice?.type==='end')return '建议结束回合，积攒灵感';
   if(v.mode==='drill')return drills[v.drill].goal;
   if(legal(g,s).length===1)return '本回合已无可用行动，可以结束回合';
   return g.logs[0]&&g.logs[0].s!==s&&g.round>1?'轮到你了，点手牌或在场伙伴':g.logs[0]?.msg||'选一张手牌，在亮起的位置出牌';
 }
 if(m.type==='play'){
   const c=cards[p.hand[m.i]];
   if(g.turn!==s)return c.name+' · 等待你的回合';
   if(p.ap<c.cost)return '还差 '+(c.cost-p.ap)+' 点行动点';
   if(!opts.length)return c.kind==='unit'?'后排已满，先让伙伴移上草坪':c.id===46?'需要未被点名的后排伙伴和草坪空位':'当前没有可选目标';
   return c.name+' · '+(c.id===46?'选择己方后排伙伴':where[c.target]);
 }
 if(m.type==='skill'){
   const c=clubs[p.club];
   return p.usedSkill?'本回合已用过技能':p.charge<4?'还差 '+(4-p.charge)+' 格灵感':!p.ap?'需要 1 行动点':!opts.length?'没有可选目标':c.skill+' · '+where[c.target||'self'];
 }
 if(u.s!==s)return protectedBy(g,m.from)>=0?'受到「'+label(g.board[protectedBy(g,m.from)])+'」掩护':label(u)+' · 对方'+(u.cap?'社长':'伙伴');
 if(u.lock)return '已被点名，下回合恢复';
 if(!opts.length)return u.cap?(u.gear===-1?'给社长装备道具，就能主动出击':u.used?'社长本回合已出击':'暂无目标'):u.used&&u.moved?'待命中，下回合可行动':'没有可到达的位置或目标';
 const h=opts.some(t=>t.type==='hit'),mve=opts.some(t=>t.type==='move');
 return label(u)+' · '+(h&&mve?'点空位移动，点对方出击':h?'点对方出击，数字为双方损失':'点空位移到'+(middle(m.from)?'后排':'大草坪'));
}
function plate(v,s){
 const {g}=v,p=g.p[s],c=clubs[p.club],u=g.board[face(s)],mine=s===v.side;
 return `<div class="frPlate ${mine?'own':'foe'}" ${tone(p.club)}>
 <div class="frID"><i>${portrait(p.club)}</i><div><small>${who(v,s)}　·　${c.short}</small><strong>${c.captain}</strong></div><b>${u.hp}<small>/20</small></b></div>
 <div class="frHealth"><i style="width:${u.hp*5}%"></i></div>
 <div class="frPoints"><b>${icon('Zap')}${p.ap}<small> / ${p.max}</small></b>${charge(p.charge)}</div>
 ${shortStat(g,s)}
 <div class="frAbility">${mine?btn('skill',icon('Zap')+c.skill+(p.usedSkill?' · 已用':' · 1'),targets(g,s,{type:'skill'}).length?'charged':''):`<b>${c.skill}</b>`}
 <small>${c.text}</small></div>
 </div>`;
}
function cell(v,i,opts,pool){
 const {g,sel,side:s,advice}=v,u=g.board[i],star=i===spot(g),m=opts.find(a=>a.to===i);
 const selected=sel?.type==='token'&&sel.from===i,ready=pool.some(a=>a.from===i);
 const cls=['frCell',star?'star':'',u?u.s===s?'own':'foe':'empty',u?.cap?'captain':'',ready?'ready':'',m?'aim '+m.type:'',selected?'chosen':'',m&&advice?.to===i?'advised':''].join(' ');
 let txt='',hint='';
 if(u){
   const back=protectedBy(g,i)>=0,mark=u.lock?'点名':u.shield?'屏障':back?'掩护中':has(u,'guard')?'掩护':u.gear>=0?'耐久 '+u.dur:u.used&&u.moved&&u.s===s&&g.turn===s&&!u.cap?'待命':has(u,'long')?'远程':has(u,'swift')?'迅捷':'';
   txt=`<span class="frToken" ${tone(u.cap?u.club:cards[u.card].club)}>
    ${u.cap?portrait(u.club):artwork(u.card)}
    <b class="frFlag">${u.s===s?'我':'对'}${u.cap?'<span> · 社长</span>':''}</b>
    ${mark?'<small class="frTrait">'+mark+'</small>':''}<strong>${label(u)}</strong>
    ${stats(attack(u),u.hp)}</span>`;
   hint=(u.s===s?'我方':'对方')+label(u)+'，攻击 '+attack(u)+'，'+(u.cap?'人气':'体力')+' '+u.hp+(mark?'，'+mark:'');
 }else{
   const text=star?'焦点位':middle(i)?'草坪':i>=home(s)&&i<home(s)+5?'己方后排':'对方后排';
   txt=`<span class="frSpot">${star?icon('Star'):m?icon('Plus'):''}<small>${star||m?text:''}</small></span>`;hint=text;
 }
 if(star&&u)txt+='<i class="frStar">'+icon('Star')+'</i>';
 if(m?.type==='hit'){
   const x=exchange(g,m.from,m.to);
   txt+=`<span class="frExpected"><span>对−${x.give}</span><span>我−${x.take}</span></span>`;
   hint+='，对方损失 '+x.give+'，我方损失 '+x.take;
 }else if(m&&u)txt+='<span class="frExpected">'+(m.type==='skill'?'技能':'使用')+'</span>';
 return btn('cell',txt,cls,i,'aria-label="'+hint+'"');
}
function hand(v,i,pool){
 const {g,side:s,sel}=v,id=g.p[s].hand[i],c=cards[id],chosen=sel?.type==='play'&&sel.i===i;
 const on=pool.some(a=>a.type==='play'&&a.i===i);
 return btn('hand',`<span>${artwork(id)}${gem(c.cost)}<small>${kindName[c.kind]}</small></span>
  <strong>${c.name}</strong><span class="frHNum">${c.atk?stats(c.atk,c.life,c.kind==='gear'):''}<small>${i+1}</small></span>`,
  'frCard'+(on?' ready':'')+(chosen?' chosen':''),i,tone(c.club)+' aria-label="'+c.name+'，'+c.cost+' 费，'+kindName[c.kind]+'，'+explain(c)+'"');
}
export function summary(v){
 const {g,side:s}=v,d=picked(v),u=d?.u,leader=u?.cap;
 if(d){
   const c=leader?clubs[u.club]:cards[d.id];
   const equipment=leader&&u.gear>=0?'　'+cards[u.gear].name+' · 耐久 '+u.dur:'';
   const description=leader?c.text+equipment:explain(c,true);
   return `<div class="frInspect"><i>${leader?portrait(u.club):artwork(d.id)}</i><div>
   <strong>${leader?c.skill:c.name}${ico('zoom','ScanSearch','放大卡牌')}</strong>
   <p>${description}</p></div></div>`;
 }
 if(v.mode==='drill')return `<div class="frCoach"><small>第 ${num(v.drill+1)} 关 / 06</small><strong>${drills[v.drill].name}</strong>
  <p>${drills[v.drill].goal}</p>${btn('teach','查看思路')}</div>`;
 const log=g.logs.slice(0,3).map(e=>`<li><small>${e.s===s?'我':'对'}</small>${e.msg}</li>`).join('');
 return `<div class="frRecent"><strong>${g.round===1&&!log?'开场提示':'最近行动'}</strong>
  ${log?'<ul>'+log+'</ul>':'<p>伙伴先到后排，下一回合移上草坪，靠近对方社长出击。</p>'}
  <p>占据金星位，回合结束多得 1 格灵感。</p></div>`;
}
export function swapView(v){
 const {g,side:s,mask}=v,p=g.p[s],wait=p.ready||v.pending;
 const n=p.hand.filter((id,i)=>mask&(1<<i)).length;
 return `<div class="frSwap frCenter">
 <div class="frMulligan"><small class="frOver">${who(v,s)}　/　${clubs[p.club].name}　对阵　${clubs[g.p[1-s].club].name}</small>
 <h3>${wait?'等待对方选牌':'选择要换掉的手牌'}</h3>
 <p>${g.first===s?'你是先手，建议保留低费伙伴。':'你是后手，换牌后额外获得一张加场券。'}${v.net?'<b data-clock></b>':''}</p>
 <div class="frOpening" style="--n:${p.hand.length}">${p.hand.map((id,i)=>opt('swap'+i,fullCard(id)+'<span>'+(mask&(1<<i)?icon('RotateCcw')+'换掉':'保留')+'</span>',mask&(1<<i)?'replacing':'',wait)).join('')}</div>
 <div>${wait?'':opt('suggest',icon('Star')+'推荐换牌')+go('ready',n?'换掉 '+n+' 张':'全部保留')}</div></div></div>`;
}

function outcome(v){
 const {g,side:s,mode,book:b}=v,win=g.winner===s,share=mode==='share',p=g.p[s];
 if(mode==='drill')return modal('一回合挑战　/　'+drills[v.drill].name,'挑战成功',
  '<p>用了 '+v.undo.length+' 步。'+drills[v.drill].tip+'</p>',btn('drills','全部关卡')+go(v.drill===5?'home':'next',v.drill===5?'回到社团':'下一关'));
 const cup=v.result,ahead=cup==='advance'||cup==='retry',champ=cup==='champion';
 const again=v.net&&v.table.again;
 const title=g.winner<0?'双方平局':champ?'夺得百团杯':share?who(v,g.winner)+'获胜':win?'招新成功':'惜败';
 return modal('百团大战　/　'+g.reason,title,`<div class="frScore">${list(2,i=>`<div><i>${portrait(g.p[i].club)}</i><b>${who(v,i)} · ${clubs[g.p[i].club].short}</b><strong>${g.board[face(i)].hp}</strong></div>`)}</div>
  <p>第 ${g.round} 轮　·　${share?'一号 / 二号出牌 '+g.p.map(t=>t.played).join(' / '):'打出 '+p.played+' 张　·　出击 '+p.hits+' 次　·　占焦点位 '+p.caught+' 次'}</p>
  ${ahead?'<p>'+flags[b.cup.stage]+'　·　对阵'+clubs[b.cup.order[b.cup.stage]].name+'　'+(b.cup.lost?'仅剩一次机会':'')+'</p>':cup==='out'?'<p>已失利两次。本届比赛结束。</p>':''}
  ${again?'<p>'+(again[s]?'已申请再战':again[1-s]?'好友邀请再战':'双方选择再战后，自动互换先手')+'　<b data-clock></b></p>':''}`,
  btn('back',v.net?'离开牌桌':'返回社团')+(v.record?btn('review','回放'):'')+go('again',ahead?cup==='retry'?'重试本轮':'下一轮':again&&again[s]?'等待好友':'再来一局',!!again?.[s]));
}
function replay(v){
 const n=v.record.moves.length;
 return `<div class="frReplay">${ico('first','RotateCcw','从头回放')}${ico('prev','ChevronLeft','上一步')}
 <input type="range" aria-label="回放进度" id="frProgress" min="0" max="${n}" step="1" value="${v.index}"><small>${v.index} / ${n}</small>
 ${ico('step','ChevronRight','下一步')}${btn('playback',v.playing?'暂停':'播放')}${btn('flip','换边')}</div>`;
}
function pass(v){
 return `<div class="frCenter"><div class="frWaiting"><small class="frOver">百团大战　/　同机双人</small><h3>请交给 ${who(v,v.side)}</h3>
 <p>${clubs[v.g.p[v.side].club].name}　·　${v.g.phase==='swap'?'选择起手牌':'第 '+v.g.round+' 轮'}</p>
 ${go('reveal','查看我的手牌')}</div></div>`;
}
function top(v){
 const {g,mode,net}=v,rep=mode==='replay',drill=mode==='drill',playing=g.phase==='live';
 const sub=rep?'回放':drill?drills[v.drill].name:mode==='share'?'同机双人':net?'好友对战':mode==='cup'?'百团杯':levels[v.record.level];
 return `<header class="frBoardBar">
   <div>${ico('returnTable','ChevronLeft','返回')}<b>百团大战</b><small>${sub}</small></div>
   <strong>${v.pass?'交换设备':playing?'第 '+g.round+' 轮　·　'+(rep?clubs[g.p[g.turn].club].name:g.turn===v.side?'你的回合':'对方回合'):g.phase==='done'?'已结束':'准备阶段'}${net?'<small data-clock></small>':''}</strong>
   <nav>${!v.pass&&playing?ico('logs','ReceiptText','行动记录'):''}${ico('rules','BookOpen','玩法说明')}
   ${rep||(!drill&&!net&&mode!=='share'&&playing)?btn('pace',['0.6×','1×','2×'][v.book.pace]):''}
   ${['solo','cup'].includes(mode)&&playing?btn('auto',v.auto?'接管':'托管',v.auto?'on':''):''}
   ${net&&playing?btn('concede','认输'):''}
   </nav></header>`;
}
export function table(v){
 const {g,side:s,net,mode}=v,drill=mode==='drill',rep=mode==='replay',p=g.p[s];
 const frame=body=>`<div class="frBattle">${top(v)}${body}</div>`;
 if(v.pass)return frame(pass(v));
 if(!rep&&g.phase==='swap')return frame(swapView(v));
 const opts=choices(v),can=canPlay(v),pool=can?legal(g,s):[],end=can&&pool.length===1;
 const aim=opts.length===1&&['play','skill'].includes(opts[0].type);
 const slots=[home(1-s),5,home(s)];
 const note=tip(v,opts),star=g.board[spot(g)]?.s===s;
 const d=picked(v);
 return frame(`<main class="frBoard">
  <aside class="frSeats">${plate(v,1-s)}${plate(v,s)}</aside>
  <section class="frGrid" aria-label="对方后排、大草坪、己方后排">${slots.map((j,k)=>`<div class="frLane lane${k}"><span class="frLaneName">${['对方后排','大草坪','己方后排'][k]}</span>
   ${list(5,i=>cell(v,j+i,opts,pool))}</div>`).join('')}</section>
  <aside class="frActions">
   <div class="frDetail">${summary(v)}</div>
   <div class="frBtns">
    ${rep?'':opt('hint',icon('Star')+'提示','',!can)}
    ${drill?opt('undo',icon('RotateCcw')+'撤回','',!v.undo.length)+btn('restart','重来','frGo'):rep?btn('back','结束回放'):opt('end',can?'结束回合':v.auto?'托管中':v.pending?'同步中':'对方回合','frGo'+(v.advice?.type==='end'||end?' urged':''),!can)}
   </div>
  </aside>
  <div class="frNote" role="status"><span>${v.advice?'建议　':''}${note}</span>
   ${d?ico('zoom','ScanSearch','详情'):''}${aim?btn('use','使用','frUse'):''}${v.sel?ico('clearSel','X','取消选择'):''}
   ${!d&&!rep&&drill?btn('teach','思路','frNarrow'):''}
   ${!v.sel&&!drill&&!rep&&can?'<small>结束后灵感 '+Math.min(4,p.charge+Math.min(2,p.ap)+Number(star))+'/4</small>':''}
  </div>
  <footer class="frFan" style="--n:${p.hand.length||1}">${p.hand.length?p.hand.map((_,i)=>hand(v,i,pool)).join(''):'<span>暂无手牌</span>'}</footer>
  ${rep?replay(v):''}
 </main>${g.phase==='done'&&!rep&&!v.hideResult?outcome(v):''}`);
}
