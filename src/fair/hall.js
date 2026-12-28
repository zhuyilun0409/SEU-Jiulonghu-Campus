import {clubs,cards,keyword,kindName,presets,starter} from './cards.js';
import {levels,flags,difficulties,deckCode} from './record.js';
import {drills} from './drills.js';
import {artwork,badge,btn,esc,fullCard,gem,go,ico,icon,list,modal,motif,num,opt,portrait,tone,topper} from './bits.js';
export const modes=['自由对战','百团杯','同机双人'];
export const modeIds=['solo','cup','share'];
export const tally=b=>drills.filter((d,i)=>b.solved&(1<<i)).length;
export const activeTeam=v=>v.mode==='cup'&&v.book.cup?v.book.cup.team.club:v.book.club;
const select=(k,t,labels,x)=>`<label class="frSelect">${t}<select aria-label="${t}" data-select="${k}">${labels.map((name,i)=>'<option value="'+i+'"'+(x===i?' selected':'')+'>'+name+'</option>').join('')}</select></label>`;
export function hall(v){
 const {book:b,mode,net,table}=v,ci=activeTeam(v),c=clubs[ci],cup=mode==='cup',tour=cup&&b.cup,share=mode==='share',i2=b.other;
 const peer=net&&table?.state==='wait';
 const chosen=tour?tour.team.deck:b.decks[ci];
 const head=topper('九龙湖来信','社团招新季',
   btn('deck',icon('BookOpen')+'图鉴组牌')+(net?'':btn('records',icon('Trophy')+'战绩'))+
   ico('rules','BookMarked','玩法说明')+(v.quick?'':ico('close','X','返回校园')));
 const preset=[0,1].find(k=>starter(ci,k).join()===chosen.join());
 const deckName=preset==null?'自组牌组':presets[ci][preset];
 const call=net?peer?'加入对局':'创建牌桌':tour?'继续杯赛':cup?'参加百团杯':share?'双人开局':'开始对战';
 const action=net?`<div class="frOptions">${icon('UsersRound')}${peer?esc(table.names[0])+' 等你入座':table?'房间里已有一桌对局':'开桌后，好友从同一房间加入'}</div>`:
  tour?`<div class="frOptions">${icon('Trophy')}${flags[tour.stage]} · 对阵${clubs[tour.order[tour.stage]].name}　${tour.lost?'背水一战':'可再失利一次'}</div>`:
  cup?`<div class="frOptions">${icon('Trophy')}四轮争冠 · 失利两次出局 · 参赛后锁定牌组</div>`:
   `<div class="frOptions">${share?'':select('level','难度',levels,b.level)}${select('other',share?'二号社团':'对手',[...clubs.map(c=>c.name),'随机社团'],i2)}${share?'<small>换手时自动遮住手牌</small>':''}</div>`;
 const resume=!net&&b.held;
 return `<div class="frHall">
  ${head}
  <main>
   <div class="frTitle"><small>${net?'好友房　·　一对一':'九龙湖大草坪'}</small><h1>百团大战</h1></div>
   ${net?'':`<div class="frModes">${modes.map((t,i)=>btn('mode',t,mode===modeIds[i]?'on':'',i)).join('')}${btn('drills','残局练习<small>'+tally(b)+'/6</small>','','',!b.known?'id="frBeginner"':'')}</div>`}
   <div class="frLeaders" aria-label="选择社团">${list(4,i=>`<button type="button" class="frLeader ${i===ci?'picked':''}" aria-pressed="${i===ci}" data-f="club" data-i="${i}" ${tone(i)}>
    <span class="frCover">${portrait(i)}</span>
    <span class="frEmblem">${badge(i)}</span>
    <span class="frSignature"><small>${clubs[i].captain}　·　${clubs[i].style}</small><strong>${clubs[i].name}</strong></span>
    ${i===ci?'<i class="frCheck">'+icon('Check')+'</i>':''}
   </button>`)}</div>
   <div class="frPowerLine" ${tone(ci)}><b>${badge(ci)}${c.skill}</b><span>${c.text}</span></div>
  </main>
  <footer>
   <div class="frChoice"><div class="frHandStack">${[0,1,2].map((k)=>'<i>'+artwork(chosen.filter((id,j,a)=>a.indexOf(id)===j)[k*3])+'</i>').join('')}</div>
     <div><b>${tour?'参赛牌组':share?'一号社团':deckName} · 30 张</b><small>${tour?levels[difficulties[tour.stage]]+' 难度':c.intro}</small></div></div>
   ${action}
   <div class="frStart">${resume?btn('resume',icon('RotateCcw')+'续局','frContinue','','title="继续上次的单人对局"'):''}
   ${go('begin',call,!!(net&&table&&!peer))}</div>
  </footer>
  </div>`;
}
export function practice(v){
 const b=v.book;
 return `<div class="frSub">${topper('百团大战　/　残局练习','一回合挑战',btn('rules','规则')+btn('home','返回'))}
 <main class="frChallenges"><h3>从第一棒开始</h3>
 <p>在一个回合内将对方社长的人气降为零。可以撤回、重试，也可以逐步查看提示。</p>
 <div>${drills.map((d,i)=>btn('puzzle',`<i class="frMedal">${artwork(d.units.find(e=>!e[1])?.[2]??d.hand[0])}</i>
 <span><small>第 ${num(i+1)} 关　·　${d.topic}</small><b>${d.name}</b>${d.goal}</span>
 ${icon(b.solved&(1<<i)?'CheckCircle2':'ChevronRight')}`,b.solved&(1<<i)?'cleared':'',i)).join('')}</div>
 </main></div>`;
}
export function waiting(v){
 return `<div class="frCenter"><div class="frWaiting">${motif}<h3>百团大战</h3>
 <p>${v.table?.seat===0?'牌桌已就绪，等待好友加入':'正在连接牌桌…'}</p>
 <small>好友可以点校园里的「加入牌局」，也可按 Enter 打开好友房。</small>
 <b data-clock></b>${btn('back','离开牌桌')}</div></div>`;
}
function records(b){
 return modal('百团大战　/　个人战绩','我的社团',
 `<div class="frRecords">${clubs.map(({name},i)=>`<div ${tone(i)}><i>${portrait(i)}</i><b>${name}</b><span>${b.won[i]} 胜 / ${b.played[i]} 局</span><small>${icon('Trophy')}${b.cups[i]} 冠</small></div>`).join('')}</div>
 <p>残局挑战　${tally(b)} / 6　 ·　同机双人　${b.pairs} 局</p>
 ${b.cup?'<p>百团杯 · '+clubs[b.cup.team.club].name+' · '+flags[b.cup.stage]+' · 已失利 '+b.cup.lost+' 次</p>':''}
 <p>仅记录本机单人和同机对局。可以回看最近一场打完的单人对局。</p>`,
 (b.cup?btn('retire','退出杯赛'):'')+opt('review',icon('MonitorPlay')+'上一局回放','frGo',!b.last));
}
function rules(v){
 const terms=Object.values(keyword).map(([k,t])=>`<li><b>${k}</b>${t}</li>`).join('');
 return modal('百团大战　/　玩法说明','让社团成为焦点',
  `<div class="frLearn"><div><b>01　招新</b>用行动点把伙伴打到自己这排的空位。每轮恢复行动点，上限从 1 逐轮加到 10。</div>
   <div><b>02　抢位</b>下回合把伙伴移上中间的大草坪。一般伙伴移动和出击二选一，迅捷伙伴两者都能做。</div>
   <div><b>03　出击</b>点己方牌，再点亮起的目标。草坪上的伙伴能向对方社长出击。先让对方的 20 点人气归零即胜。</div></div>
  <p>金色数字为攻击，红色为体力，蓝色为费用。在射程内的目标同时反击，盾牌抵消一次伤害。装备只给社长，主动出击消耗 1 耐久，更换后旧装备消失。</p>
  <p>回合结束时，剩余行动点最多有 2 点变成灵感。占据草坪金星格再得 1 点。攒满 4 格再花 1 行动点，点击技能，每回合限一次。</p>
  <p>后手多抽一张，并有一张免费的加场券。第二轮起每回合抽一张，手牌最多 8 张。抽空后每次抽牌依次损失 1、2、3…点人气。</p>
  <ul>${terms}</ul>
  <p>${v.net?'好友房换牌 45 秒，每回合 90 秒。超时自动过牌，连续两次超时判负。双方同意再战后交换先手。':'单人对局可随时启用或接管托管。按数字 1–8 选牌，空格结束回合，H 看提示，Esc 取消。对手只根据场面和自己的手牌判断。'}</p>`,
  (!v.net&&v.page==='hall'?btn('drills','去练习'):'')+btn('dismiss','知道了','frGo'),'frRules');
}
export function overlay(v){
 const b=v.book;
 switch(v.overlay){
  case 'confirm':return modal('百团大战',v.question.title,'<p>'+esc(v.question.body)+'</p>',btn('dismiss','取消')+btn('yes',esc(v.question.action),'frGo'));
  case 'rules':return rules(v);
  case 'records':return records(b);
  case 'code':{
   const raw=v.draft.length===30?deckCode({club:v.edit,deck:v.draft}):'';
   return modal('图鉴组牌　/　牌组码','分享与导入',`<p>复制自己的 30 张牌组，或粘贴好友的牌组码。导入后可继续编辑，点击保存才生效。</p>
    <input type="text" id="frCode" maxlength="160" aria-label="牌组码" value="${raw}" placeholder="粘贴 BT1- 开头的牌组码" autocapitalize="off" spellcheck="false">`,btn('copy','复制牌组码')+btn('import','导入预览','frGo'));
  }
  case 'logs':return modal('百团大战　/　过程记录','最近行动',`<ol class="frLog">${v.g.logs.map(e=>`<li><small>${num(e.r)} · ${e.s===v.side?'我方':'对方'}</small>${esc(e.msg)}</li>`).join('')||'<p>对局刚刚开始。</p>'}</ol>`);
  case 'detail':return modal('百团大战　/　查看卡牌',v.detail.u?.cap?'社长':kindName[cards[v.detail.id].kind],fullCard(v.detail.id,v.detail.u),'','frView');
  default:return '';
 }
}
