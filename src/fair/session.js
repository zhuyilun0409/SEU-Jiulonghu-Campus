import css from './style.css';
import {prepareArt} from './art.js';
import {cards,clubs,roster,validDeck,starter,byCost} from './cards.js';
import {deal,act,clean,face} from './model.js';
import {choose,opening} from './bot.js';
import {drills,problem,solution} from './drills.js';
import {progress,restore,saveMatch,tournament,tape,difficulties,parseCode} from './record.js';
import {catalog,catalogRows} from './catalog.js';
import {hall,waiting,practice,overlay,modeIds} from './hall.js';
import {table,canPlay,choices,picked,summary} from './table.js';
import {feedback} from './fx.js';
import {attachDrag} from './touch.js';

const $=id=>document.getElementById(id);
const seed=()=>Math.floor(Math.random()*4294967296);
const pages={hall,game:table,deck:catalog,wait:waiting,drills:practice};
const issues={busy:'房间里已有活动，结束后再来开桌',away:'对方已离桌',timeout:'等候结束，牌桌已收好',full:'这局已经开始',expired:'邀请已过期',
 move:'牌面已更新，请重新选择',deck:'牌组无效，请重新组牌',disconnect:'好友房已断开'};
const startUI={g:null,record:null,mask:0,pass:false,side:0,pending:false,auto:false,sel:null,advice:null,overlay:'',question:null,playing:false,
 hideResult:false,result:'',undo:[],index:0};
export function installFair(){
 if($('fairDesk'))return;
 const style=document.createElement('style');style.textContent=css;document.head.append(style);
 document.body.insertAdjacentHTML('beforeend','<dialog id="fairDesk" aria-label="百团大战"><div id="frRoot"></div><div id="frFx" aria-hidden="true"></div><div id="frToast" role="status" hidden></div></dialog>');
}
export function fairSession(ctx){
 const {state,network:net,sounds={}}=ctx,dialog=$('fairDesk'),root=$('frRoot'),fx=$('frFx'),toast=$('frToast');
 const b=state.fair=progress(state.fair);
 const v={...startUI,page:'hall',mode:net?'lan':modeIds[b.style],net,book:b,table:null,quick:!!ctx.quick};
 let timer=0,notice=0,tick=0,resultTimer=0,until=0,release=null,link,invite;
 const persist=()=>{if(!net)ctx.save()};
 const clear=()=>{v.sel=null;v.advice=null};
 const show=(msg,ms=2350)=>{
   if(!dialog.open){ctx.notify(msg);return}
   clearTimeout(notice);toast.textContent=msg;toast.hidden=false;notice=setTimeout(()=>toast.hidden=true,ms);
 };
 function updateTime(){
   for(const el of root.querySelectorAll('[data-clock]')){
     const seconds=Math.max(0,Math.ceil((until-performance.now())/1000));
     el.textContent=' '+seconds+' 秒';el.classList.toggle('low',seconds<=10);
   }
 }
 function render(opts={}){
   if(!dialog.open)return;
   const rows=opts.stay&&$('frRows')?.scrollTop,body=root.querySelector('.frBody');
   const scroll=opts.keep?body?.scrollTop:0;
   drag.reset();
   root.dataset.page=v.page;
   root.innerHTML=pages[v.page](v)+overlay(v);
   if(rows)$('frRows').scrollTop=rows;
   if(scroll&&root.querySelector('.frBody'))root.querySelector('.frBody').scrollTop=scroll;
   if(net)updateTime();
   // An opening sheet or a change of seat must never inherit the outgoing
   // player's numbers. Seek also discards effects from the old point in time.
   if(v.pass||root.querySelector('.frMask')||v.mode==='replay'&&!opts.fx)fx.replaceChildren();
   else if(opts.fx)feedback(root,fx,v,sounds);
   plan();
 }
 function movePage(page){
   clearTimeout(timer);clearTimeout(resultTimer);
   Object.assign(v,startUI,{page,undo:[]});
   drag.reset();fx.replaceChildren();toast.hidden=true;
 }
 function ask(title,body,action,ok){
   v.question={title,body,action,ok};v.overlay='confirm';render({stay:true});
 }
 function dismiss(){v.overlay='';v.question=null;render({stay:true})}
 function open(){
   if(dialog.open||!ctx.prepare())return;
   ctx.resetInput();release=prepareArt();dialog.showModal();sounds.paper?.();
   clearInterval(tick);if(net)tick=setInterval(updateTime,330);
   home();
 }
 function home(){
   movePage('hall');v.mode=net?'lan':modeIds[b.style];render();
 }
 function send(op,data={}){
   const t=v.table;
   if(net?.send({t:'fair',id:t?.id,round:t?.round,op,...data}))return true;
   v.pending=false;show('未能同步，请稍后重试');return false;
 }
 function cleanup(){
   if(dialog.open)return;
   if(net&&(v.table?.seat>=0||v.pending))send('leave');
   clearInterval(tick);clearTimeout(notice);movePage('hall');root.replaceChildren();
   release?.();release=null;
   persist();ctx.resetInput();ctx.redraw();
 }
 dialog.addEventListener('close',cleanup);
 dialog.addEventListener('cancel',e=>{e.preventDefault();back()});
 function back(){
   if(v.overlay){dismiss();return}
   if(v.sel){clear();render();return}
   if(v.page==='deck'){exitEdit(home);return}
   if(v.page==='hall'){if(!ctx.quick)dialog.close();return}
   if(net){
     const leave=()=>{if(!send('leave'))dialog.close()};
     if(v.g&&v.g.phase!=='done')ask('离开这局？','两位同学都会退出牌桌，好友房会保留。','离开',leave);
     else leave();
     return;
   }
   if(v.page==='game'&&v.mode==='drill'){challenges();return}
   if(v.page==='game'&&v.mode==='share'&&v.g.phase!=='done'){
     ask('结束同机对局？','双人换手对局不保存手牌。','结束',home);return;
   }
   const held=!!v.record&&v.mode!=='replay'&&v.g.phase!=='done';
   home();if(held)show('已保留当前牌局，点击「续局」继续');
 }
 function challenges(){movePage('drills');b.known=true;persist();render()}
 function puzzle(i){
   movePage('game');v.mode='drill';v.drill=i;v.g=problem(i);render();
 }
 function team(c){return roster(c,b.decks[c])}
 function begin(confirmed=false,match=null){
   const mode=v.mode;
   if(net){
     if(v.pending||v.table&&v.table.state!=='wait')return;
     v.pending=true;
     if(send(v.table?'join':'create',team(b.club)))render();
     return;
   }
   if(mode!=='share'&&!confirmed&&b.held){
     ask('开始新对局？','将替换当前续局。'+(b.held.cup?'未打完的杯赛本轮会记一次失利。':''),'开始新局',()=>{
       if(b.held.cup&&b.cup&&++b.cup.lost>1)b.cup=null;
       b.held=null;begin(true);
     });return;
   }
   movePage('game');
   const cup=mode==='cup',n=seed();
   if(cup&&!b.cup)b.cup=tournament(team(b.club),seed());
   const tour=cup&&b.cup;
   const a=tour?tour.team:match?.a||team(b.club);
   const other=b.other===4?(b.club+1+seed()%3)%4:b.other;
   const opponent=tour?tour.order[tour.stage]:other;
   const rival=!tour&&match?.b?match.b:mode==='share'?team(other):
     roster(opponent,starter(opponent,tour?tour.stage>=2:(seed()&1)===1));
   const level=tour?difficulties[tour.stage]:match?.level??b.level;
   v.g=deal(a,rival,n);v.side=0;
   if(mode==='share')v.pass=true;
   else{
     v.record=b.held=tape(a,rival,n,level,cup);
     apply(1,choose(v.g,1,level));
   }
   b.known=true;persist();sounds.paper?.();render();
 }
 function resume(){
   const q=restore(b.held);
   if(!q){b.held=null;persist();render();show('这局无法恢复，可以重新开局');return}
   movePage('game');
   Object.assign(v,q,{mode:q.record.cup?'cup':'solo'});b.held=v.record;
   if(q.g.phase==='swap'&&!q.g.p[1].ready)apply(1,choose(q.g,1,q.record.level));
   render();
 }
 function apply(s,m){
   if(!act(v.g,s,m))return false;
   v.record?.moves.push({s,m:clean(m)});
   return true;
 }
 function finish(){
   v.auto=false;v.pass=false;v.hideResult=true;
   if(v.mode==='drill'){
     if(v.g.winner===0)b.solved|=1<<v.drill;
   }else if(v.mode==='share'){
     b.pairs++;if(v.g.winner>=0)b.pairWins[v.g.winner]++;
   }else if(v.record)v.result=saveMatch(b,v.g,v.record);
   if(v.g.winner===v.side||v.mode==='share')sounds.success?.();
   clearTimeout(resultTimer);resultTimer=setTimeout(()=>{v.hideResult=false;render()},510);
 }
 function play(m,s=v.side){
   if(net){
     if(v.pending)return;
     v.pending=true;if(send('act',{rev:v.g.rev,m:clean(m)}))render();
     return;
   }
   if(v.mode==='drill')v.undo.push(structuredClone(v.g));
   if(!apply(s,m)){if(v.mode==='drill')v.undo.pop();return}
   v.mask=0;clear();
   if(v.g.phase==='done')finish();
   else if(v.mode==='share'&&(m.type==='swap'||m.type==='end')){
     const next=v.g.phase==='swap'?1:v.g.turn;v.pass=v.side!==next;v.side=next;
     fx.replaceChildren();
   }
   persist();render({fx:true});
 }
 function review(){
   if(!b.last)return;
   movePage('game');v.mode='replay';v.record=b.last;seek(0);
 }
 function seek(k,animate=false){
   const rec=v.record,n=Math.max(0,Math.min(rec.moves.length,k));
   const g=deal(rec.a,rec.b,rec.seed);
   for(let j=0;j<n;j++)act(g,rec.moves[j].s,rec.moves[j].m);
   v.index=n;v.g=g;if(n===rec.moves.length)v.playing=false;
   clear();render({fx:animate});
 }
 function plan(){
   clearTimeout(timer);
   if(!dialog.open||net||v.overlay||v.pass||v.page!=='game'||document.hidden)return;
   const g=v.g,base=[1190,735,355][b.pace];
   if(v.mode==='replay'){
     if(v.playing)timer=setTimeout(()=>seek(v.index+1,true),base);
     return;
   }
   if(g.phase!=='live'||!v.record||g.turn===0&&!v.auto)return;
   const s=g.turn,delay=g.fx.some(e=>e.type==='turn')?base*1.35:base;
   timer=setTimeout(()=>{
     if(v.g!==g||v.overlay||document.hidden||!dialog.open)return;
     const m=choose(g,s,s===1?v.record.level:1);
     if(m)play(m,s);
   },delay);
 }
 document.addEventListener('visibilitychange',()=>{if(dialog.open)plan()});
 function hint(){
   if(!canPlay(v))return;
   const m=v.mode==='drill'?solution(v.g)?.[0]:choose(v.g,v.side,2);
   if(!m){show('当前走法无法在本回合完成，试试撤回');return}
   v.advice=m;
   v.sel=m.type==='end'?null:m.from!=null?{type:'token',from:m.from}:m.type==='skill'?{type:'skill'}:{type:'play',i:m.i};
   render();
 }
 function select(m){
   const same=v.sel?.type===m.type&&v.sel.from===m.from&&v.sel.i===m.i;
   clear();if(!same)v.sel=m;render();
 }
 function cell(i){
   const m=choices(v).find(t=>t.to===i);
   if(m){play(m);return}
   if(v.g.board[i])select({type:'token',from:i});
   else{clear();render()}
 }

 function edit(i,deck=b.decks[i]){
   movePage('deck');v.edit=i;v.draft=deck.slice();v.highlight=i*9;v.group=0;v.query='';render();
 }
 function exitEdit(next){
   if(v.draft.slice().sort(byCost).join()===b.decks[v.edit].join())next();
   else ask('放弃未保存的修改？','之前保存的牌组会保留。','放弃修改',next);
 }
 function change(id,add){
   const d=v.draft,n=d.filter(x=>x===id).length;
   v.highlight=id;
   if(add&&d.length<30&&n<2)d.push(id);
   if(!add&&n>0)d.splice(d.indexOf(id),1);
   render({stay:true});
 }
 function zoom(){
   const d=v.page==='deck'?{id:v.highlight}:picked(v);
   if(!d)return;
   v.detail=d;v.overlay='detail';render({stay:true});
 }
 async function copy(){
   const el=$('frCode');el.focus();el.select();
   try{
     if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(el.value);
     else if(!document.execCommand('copy'))throw Error();
     show('牌组码已复制');
   }catch{show('牌组码已选中，请直接复制')}
 }
 const selectDeck=k=>{b.club=k;persist();render()};
 function action(k,i){
   if(v.overlay&& !['dismiss','yes','drills','copy','import','review','retire'].includes(k))return;
   switch(k){
    case 'returnTable':clear();back();break;
    case 'back':case 'close':back();break;
    case 'dismiss':if(v.overlay)dismiss();else back();break;
    case 'yes':{const ok=v.question?.ok;v.overlay='';v.question=null;ok?.();break}
    case 'home':home();break;
    case 'logs':case 'records':case 'rules':case 'code':v.overlay=k;render({stay:true});break;
    case 'retire':ask('退出本届百团杯？','未完赛的杯赛进度将清除。其他战绩和牌组保留。','退出杯赛',()=>{
      if(b.held?.cup)b.held=null;b.cup=null;persist();home();
    });break;
    case 'club':if(v.mode==='cup'&&b.cup){show('杯赛中社团已锁定，可在战绩中退出本届杯赛');return}
      selectDeck(i);sounds.table?.(false,'选牌');break;
    case 'mode':b.style=i;v.mode=modeIds[i];persist();render();break;
    case 'deck':edit(b.club);break;
    case 'cancelEdit':exitEdit(home);break;
    case 'group':v.group=i;render();break;
    case 'editClub':if(i!==v.edit)exitEdit(()=>edit(i));break;
    case 'minus':case 'plus':change(i,k==='plus');break;
    case 'see':if(i===v.highlight||innerWidth<780){v.highlight=i;zoom()}else{v.highlight=i;render({stay:true})}break;
    case 'zoom':zoom();break;
    case 'starter':v.draft=starter(v.edit,v.draft.slice().sort(byCost).join()===starter(v.edit).join());v.group=0;v.query='';render();break;
    case 'clear':v.draft=[];v.group=0;v.query='';render();break;
    case 'store':
      if(!validDeck(v.draft,v.edit)){show('还需要选满 30 张');break}
      b.decks[v.edit]=v.draft.slice().sort(byCost);b.club=v.edit;persist();home();
      show(net?'牌组已选，本次好友房内有效':'已保存「'+clubs[b.club].name+'」牌组');break;
    case 'copy':copy();break;
    case 'import':{
      const r=parseCode($('frCode').value);
      if(r){edit(r.club,r.deck);show('已导入预览，点击保存后生效')}
      else show('牌组码无效，请检查长度、社团和重复牌');
      break;
    }
    case 'begin':begin();break;
    case 'resume':resume();break;
    case 'drills':challenges();break;
    case 'puzzle':puzzle(i);break;
    case 'restart':puzzle(v.drill);break;
    case 'next':puzzle(v.drill+1);break;
    case 'teach':show(drills[v.drill].tip,6700);break;
    case 'undo':
      if(v.undo.length){v.g=v.undo.pop();clear();fx.replaceChildren();render()}
      break;
    case 'hint':hint();break;
    case 'reveal':v.pass=false;render();break;
    case 'suggest':v.mask=opening(v.g.p[v.side].hand);render();break;
    case 'ready':play({type:'swap',mask:v.mask});break;
    case 'hand':select({type:'play',i});break;
    case 'skill':select({type:'skill'});break;
    case 'cell':cell(i);break;
    case 'use':if(choices(v).length===1)play(choices(v)[0]);break;
    case 'clearSel':clear();render();break;
    case 'auto':clear();v.auto=!v.auto;render();break;
    case 'pace':b.pace=(b.pace+1)%3;persist();render();break;
    case 'end':if(canPlay(v)&&v.mode!=='drill')play({type:'end'});break;
    case 'concede':ask('认输这一局？','本局会判给对方，之后可以邀请再战。','认输',()=>{send('concede');render()});break;
    case 'again':
      if(net)send('again');
      else if(v.mode==='share')begin(true);
      else if(v.record)begin(true,v.record);
      break;
    case 'review':review();break;
    case 'prev':case 'step':case 'first':v.playing=false;seek(k==='first'?0:v.index+(k==='step'?1:-1),k==='step');break;
    case 'flip':clear();v.side=1-v.side;render();break;
    case 'playback':
      v.playing=!v.playing;
      if(v.index===v.record.moves.length&&v.playing)seek(0);else render();
      break;
    default:if(k.startsWith('swap')&&v.g.phase==='swap'&&!v.pending&&!v.g.p[v.side].ready){
      v.mask^=1<<Number(k.slice(-1));render();
    }
   }
 }
 const drag=attachDrag(root,fx,v,{play,zoom});
 // Desktop inspection never changes the selected card or delays the AI.
 function inspect(e){
   if(e.pointerType!=='mouse'||e.buttons||v.page!=='game'||v.overlay||v.sel||v.pass||v.g?.phase!=='live'||innerWidth<945)return;
   const node=e.target.closest('[data-f="hand"],[data-f="cell"]');
   if(!node||node.contains(e.relatedTarget))return;
   const i=Number(node.dataset.i),hand=node.dataset.f==='hand';
   if(!hand&&!v.g.board[i])return;
   const sel=e.type==='pointerout'?null:hand?{type:'play',i}:{type:'token',from:i};
   const pane=root.querySelector('.frDetail');
   if(pane)pane.innerHTML=summary({...v,sel});
 }
 root.addEventListener('pointerover',inspect);
 root.addEventListener('pointerout',inspect);
 dialog.addEventListener('click',e=>{
   if(drag.consumed(e))return;
   const button=e.target.closest('[data-f]');
   if(!button||button.disabled||!root.contains(button))return;
   if(root.querySelector('.frMask')&&!button.closest('.frMask'))return;
   action(button.dataset.f,Number(button.dataset.i));
 });
 root.addEventListener('change',e=>{
   const k=e.target.dataset.select;
   if(k==='level'||k==='other'){b[k]=Number(e.target.value);persist()}
   if(e.target.id==='frProgress'){v.playing=false;seek(Number(e.target.value))}
 });
 root.addEventListener('input',e=>{
   if(e.target.id==='frQuery'){v.query=e.target.value;$('frRows').innerHTML=catalogRows(v);$('frRows').scrollTop=0}
 });
 root.addEventListener('keydown',e=>{
   // Trap keyboard focus in the top sheet. The underlying hand is inactive.
   const modal=root.querySelector('.frMask');
   if(!modal||e.key!=='Tab')return;
   const list=[...modal.querySelectorAll('button:enabled,input')];
   const at=list.indexOf(document.activeElement);
   if(list.length&&(at===-1||e.shiftKey&&at===0||!e.shiftKey&&at===list.length-1)){
     e.preventDefault();list[e.shiftKey?list.length-1:0].focus();
   }
 });
 function keydown(e){
   if(e.code==='Escape'){if(!e.repeat)back();return true}
   if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return false;
   if(v.overlay||v.page!=='game'||v.pass)return false;
   if(e.repeat)return true;
   if(/^Digit[1-8]$/.test(e.code)){
     const i=+e.code.at(-1)-1;
     if(i>=v.g.p[v.side].hand.length)return false;
     if(v.g.phase==='swap'&&v.mode!=='replay')action('swap'+i,i);
     else if(v.g.phase==='live')action('hand',i);
     return true;
   }
   if(e.code==='Space'&&e.target.tagName!=='BUTTON'){
     if(v.mode==='replay')action('playback');
     else if(v.g.phase==='swap'&&!v.g.p[v.side].ready)action('ready');
     else if(v.g.phase==='live')action('end');return true;
   }
   if(e.code==='KeyH'){hint();return true}
   if(e.code==='KeyP'&&v.g.phase==='live'&&v.record&&v.mode!=='replay'){action('auto');return true}
   return false;
 }
 function refresh(){
   const ready=v.table?.state==='wait'&&v.table.seat===-1;
   link.hidden=!net.connected;invite.hidden=!net.connected||!ready;
   link.textContent=ready?'加入牌局':'百团大战';
   link.disabled=!!v.table&&!ready;link.classList.toggle('can-join',!!ready);
 }
 function receive(m){
   if(m.op==='closed'||m.op==='disconnect'){
     const seated=v.table?.seat>=0||v.pending;
     v.pending=false;v.table=null;refresh();
     if(dialog.open&&(seated||m.op==='disconnect'))dialog.close();
     else if(dialog.open&&v.page==='hall')render();
     if(seated&&issues[m.why])ctx.notify(issues[m.why]);
     return;
   }
   if(m.op==='error'){v.pending=false;if(dialog.open)render();show(issues[m.why]||'同步未完成');return}
   if(m.op!=='room')return;
   const prev=v.table;v.table=m;refresh();
   if(m.seat===-1){if(dialog.open&&v.page==='hall')render();return}
   if(!dialog.open){send('leave');return}
   v.pending=false;until=performance.now()+m.remaining;
   if(!m.g){movePage('wait');render();return}
   const fresh=!prev?.g||prev.round!==m.round;
   if(fresh){movePage('game');v.mode='lan'}
   const changed=fresh||m.g.rev!==v.g?.rev;
   v.side=m.seat;v.g=m.g;
   if(changed){
     clear();
     if(v.g.phase!=='swap'||v.g.p[v.side].ready)v.mask=0;
     if(v.g.phase==='done'){v.overlay='';finish()}
   }
   render({fx:changed,keep:true});
 }
 if(net){
   link=document.createElement('button');link.id='roomFair';$('roomLeisure').append(link);
   invite=document.createElement('button');invite.className='club-invite';invite.id='fairInvite';
   invite.textContent='加入牌局';$('roomButton').after(invite);
   link.onclick=invite.onclick=open;refresh();net.listenFair(receive);
 }
 return {dialog,open,keydown,get active(){return dialog.open},get game(){return v.g},get state(){return v},get table(){return v.table},get phase(){return v.g?.phase||v.page}};
}
