import css from './dorm.css';
import bookCss from './fan-book.css';
import {fanBook} from './fan-book.js';
import {compare,ledger} from './guide-panel.js';
import guideCss from './guide.css';
import replayCss from './replay.css';
import {playback,playTrial,restoreRecord} from './playback.js';
import {transport} from './replay-panel.js';
import {artwork} from './art.js';
import * as ui from './ui.js';
import {seatLocal,playLocal,restoreHolds} from './checkpoint.js';
import {observe,decide,delay,names,seats,tableKinds} from './match.js';
import {suggestions,pattern,beats} from './landlord.js';
import {waitsFor} from './mahjong.js';
import {orderedDiscards} from './advice.js';
import {rank} from './deal.js';
import {tileName} from './tile-shapes.js';
import {completed,validHistory,standings} from './series.js';
import {practice,restoreLessons} from './practice.js';

export function installDorm(){
  const style=document.createElement('style');style.textContent=css+replayCss+guideCss+bookCss;document.head.append(style);
  document.body.insertAdjacentHTML('beforeend',`<dialog id="dormTable" aria-label="宿舍牌桌" tabindex="-1">
    <div class="dt-window">
      <div id="dtHead"></div>
      <section id="dtHall"></section>
      <section id="dtField" hidden>
        <div id="dtArena"></div>
        <div id="dtDock">
          <div class="dt-bar">
            <div id="dtYou"></div>
            <div class="dt-prompt"><strong id="dtTurn" aria-live="polite"></strong><small id="dtLine"></small></div>
            <div id="dtMoves" class="dt-buttons"></div>
          </div>
          <div id="dtHand" role="group" aria-label="手牌"></div>
          <div id="dtTime" hidden></div>
        </div>
      </section>
      <div id="dtShade" hidden><section id="dtSheet" role="dialog" aria-label="牌桌详情" tabindex="-1"></section></div>
      <output id="dtTip" aria-live="polite" hidden></output>
    </div></dialog>`);
}
const validCount=n=>Number.isSafeInteger(n)&&n>=0?Math.min(n,1e8):0;
export function restoreDorm(data){
  const stats={held:restoreHolds(data?.held),lessons:restoreLessons(data?.lessons)};
  for(const k of tableKinds){
    const v=data?.[k];
    stats[k]={games:validCount(v?.games),won:validCount(v?.won),high:validCount(v?.high)};
    const record=restoreRecord(v?.record);
    if(record)stats[k].record=record;
  }
  const last=data?.mahjong?.last;
  const rows=validHistory(last?.rows,16,last?.total);
  if(rows.length)stats.mahjong.last={rows,total:last.total.slice()};
  stats.mahjong.matches=validCount(data?.mahjong?.matches);
  stats.mahjong.firsts=validCount(data?.mahjong?.firsts);
  stats.speed=[1,2].includes(data?.speed)?data.speed:0;
  return stats;
}
const errors={relay:'同学们正在传接飞盘，请稍后开桌',busy:'本房正在进行大乱斗，请结束后再开桌',invalid:'该操作现在不可用',expired:'邀请已过期',few:'还需要一位好友',
  running:'这桌已经开局',full:'牌桌已满',illegal:'行牌已更新，请重新选择',sync:'牌桌同步中断',timeout:'等待超时，已散桌',
  spectator:'先入座再开始',done:'好友已离桌',disconnect:'与房间的连接已经断开'};
const cache=new WeakMap();
function paint(node,str){
  if(cache.get(node)===str)return false;
  node.innerHTML=str;cache.set(node,str);return true;
}
const validLobby=m=>tableKinds.includes(m.kind)&&Number.isInteger(m.id)&&Number.isInteger(m.index)&&
  m.index>=-1&&m.index<seats(m.kind)&&Number.isSafeInteger(m.number)&&['play','wait','over'].includes(m.state)&&
  [m.ids,m.names,m.auto,m.ready].every(v=>Array.isArray(v)&&v.length===seats(m.kind))&&
  m.names.every(v=>typeof v==='string'&&v.length<=36);
function validView(g,k,i){
  const ids=a=>Array.isArray(a)&&a.length<=144&&a.every(v=>Number.isInteger(v)&&v>=0&&v<(k==='mahjong'?144:54));
  if(!g||g.kind!==k||!['play','bid','claim','over'].includes(g.phase)||!Array.isArray(g.players)||g.players.length!==seats(k)||
    !g.players[i]||!Number.isInteger(g.turn)||g.turn< -1||g.turn>=g.players.length||!Number.isSafeInteger(g.seq)||
    !Array.isArray(g.log)||g.log.length>28||!g.log.every(m=>ids(m.cards)))return false;
  for(const [j,p] of g.players.entries()){
    if(typeof p?.name!=='string'||!ids(p.hand)||!Number.isInteger(p.count)||p.hand.length&&i!==j&&g.phase!=='over')return false;
    if(k==='mahjong'&&(!ids(p.river)||!ids(p.flowers)||!Array.isArray(p.melds)||!p.melds.every(m=>['eat','peng','exposed','hidden','add'].includes(m.type)&&ids(m.cards))||!['东','南','西','北'].includes(p.wind)))return false;
    if(k==='landlord'&&(p.show&&!ids(p.show.cards)||!Number.isInteger(p.bid)))return false;
  }
  if(g.phase==='over'&&(!Array.isArray(g.delta)||!g.delta.every(Number.isFinite)||!Number.isInteger(g.winner)||
    g.winner< -1||g.winner>=g.players.length))return false;
  if(k==='landlord')return ids(g.kitty)&&Number.isInteger(g.bid)&&Number.isInteger(g.bombs);
  return Array.isArray(g.order)&&[0,1,2,3].every(j=>g.order.includes(j))&&Number.isInteger(g.remaining)&&
    Number.isInteger(g.handNo)&&Array.isArray(g.choices)&&g.choices.every(c=>['self','win','eat','peng','exposed','hidden','add','pass'].includes(c.type)&&ids(c.cards));
}

export function dormSession({$,network,state,name,resetInput,notify,prepare,save,sounds}){
  const dialog=$('dormTable'),head=$('dtHead'),hall=$('dtHall'),field=$('dtField'),arena=$('dtArena'),
    hand=$('dtHand'),you=$('dtYou'),moves=$('dtMoves'),turn=$('dtTurn'),line=$('dtLine'),
    tip=$('dtTip'),shade=$('dtShade'),sheet=$('dtSheet'),time=$('dtTime');
  const stats=state.dormStats=restoreDorm(state.dormStats);
  const c={network,online:!!network,stats,held:stats.held,room:null,me:0,g:null,fast:stats.speed,
    auto:false,guide:'landlord',selected:[],outs:[],advice:'',num:0,total:[],rows:[],overlay:'',inspect:-1};
  let local=null,timeout,tipTimer,drag=null,cycle=0,focus=-1;
  let invite=null,roomButton=null;
  const usable=()=>dialog.open&&!document.hidden;
  const atlas=network?null:fanBook(sheet,()=>sounds?.confirm());
  let bookOrigin='',bookScroll=0;
  function closeBook(){
    pop(bookOrigin);
    if(bookOrigin)sheet.scrollTop=bookScroll;
    bookOrigin='';
  }
  const film=network?null:transport(sheet,()=>usable()&&c.overlay==='film');
  let anchor=null;
  function openFilm(kind){
    if(!film||!tableKinds.includes(kind)||live()||c.trial)return;
    const r=playback(kind,name(),stats[kind].record);
    if(!r){say('上盘回放无法读取');return}
    anchor={local,g:c.g,total:c.total,rows:c.rows,num:c.num,overlay:c.overlay,fast:c.fast};
    film.open(r);pop('film');
  }
  function trial(){
    const branch=film?.current?.fork();if(!branch)return;
    film.halt();clearTimeout(timeout);
    c.trial=true;c.reference=film.current.final.delta[0];
    c.me=0;c.auto=false;c.overlay='';c.g=null;
    clearSelection();local=branch;c.num=branch.num;
    receive(observe(local.game,0),local.total);
    dialog.focus({preventScroll:true});
  }
  function returnToFilm(close=false){
    if(!anchor)return;
    clearTimeout(timeout);tip.hidden=true;
    const {local:previous,...values}=anchor;
    local=previous;Object.assign(c,values);
    c.auto=false;c.trial=false;c.reference=0;clearSelection();
    if(close){film.close();anchor=null}else c.overlay='film';
    render();if(!c.overlay)dialog.focus({preventScroll:true});
  }
  const study=network?null:practice({progress:stats.lessons,save,sounds,
    visible:()=>usable()&&c.overlay==='study',
    update(keep){
      const top=sheet.scrollTop;
      const f=sheet.contains(document.activeElement)?document.activeElement.dataset:null;
      showSheet();
      if(keep){
        sheet.scrollTop=top;
        if(f?.dt)Array.from(sheet.querySelectorAll('[data-dt]')).find(b=>b.dataset.dt===f.dt&&b.dataset.i===f.i)?.focus({preventScroll:true});
      }
    }
  });
  const own=()=>c.g&&c.g.turn===c.me&&!c.auto&&!c.overlay;
  const tiles=()=>c.g?.kind==='mahjong';
  const live=()=>c.g&&c.g.phase!=='over';
  function say(message){
    if(!dialog.open){notify(message);return}
    tip.textContent=message;tip.hidden=false;clearTimeout(tipTimer);tipTimer=setTimeout(()=>tip.hidden=true,2200);
  }
  function send(op,fields={}){
    if(!network?.connected||!network.send({t:'dorm',id:c.room?.id,number:c.room?.number,op,...fields})){
      say('房间尚未连接，稍后再试');return false;
    }
    return true;
  }
  function clearSelection(){
    c.selected=[];c.advice='';c.outs=[];cycle=0;focus=-1;drag=null;
  }
  function updateBar(recount=true){
    if(!c.g)return;
    if(recount&&tiles()&&c.g.phase!=='over')c.outs=waitsFor(c.g,c.me,c.selected[0],true);
    paint(you,ui.seat(c,c.me));
    paint(turn,ui.turnText(c));paint(line,ui.helpLine(c));paint(moves,ui.moves(c));
    for(const [j,b] of Array.from(hand.querySelectorAll('[data-piece]')).entries()){
      const on=c.selected.includes(+b.dataset.piece);
      if(on!==(b.getAttribute('aria-pressed')==='true'))b.setAttribute('aria-pressed',String(on));
      b.classList.toggle('dt-focus',focus===j);
    }
  }
  function showSheet(){
    shade.hidden=!c.overlay;
    for(const el of [head,hall,field])el.inert=!!c.overlay;
    if(!c.overlay)return;
    shade.dataset.view=c.overlay;
    if(c.overlay==='book'||c.overlay==='film')cache.delete(sheet);
    if(c.overlay==='book'){atlas.mount();return}
    if(c.overlay==='film'){
      film.mount();sheet.scrollTop=0;sheet.focus({preventScroll:true});return;
    }
    const html=c.overlay==='compare'?compare(c.g,c.me,c.selected):
      c.overlay==='ledger'?ledger(c.g.players[c.me].hand,local.game.spent):
      c.overlay==='study'?ui.button('dismiss','×','dt-x dt-popclose','aria-label="回到宿舍牌桌"')+study.html():ui.sheet(c);
    if(paint(sheet,html)){
      sheet.scrollTop=0;sheet.focus({preventScroll:true});
    }
  }
  function render(){
    if(!dialog.open)return;
    const {g}=c;
    dialog.dataset.kind=g?.kind??'';
    dialog.toggleAttribute('data-trial',!!c.trial);
    dialog.dataset.where=g?'playing':'foyer';
    hall.hidden=!!g;field.hidden=!g;
    paint(head,ui.head(c));
    if(!g){
      paint(hall,c.room?ui.waitingRoom(c.room,network.self):ui.foyer(c));
      time.hidden=true;
    }else{
      paint(arena,ui.arena(c));
      const ids=ui.handIds(g,c.me);
      hand.style.setProperty('--total',ids.length||1);
      hand.classList.toggle('dt-short',ids.length<=(tiles()?9:11));
      paint(hand,ui.handMarkup(ids,tiles(),g.drawn));
      updateBar();
    }
    showSheet();
  }
  function plan(){
    clearTimeout(timeout);
    if(!local||!usable()||!live()||c.overlay||c.g.turn===c.me&&!c.auto)return;
    const g=local.game;
    timeout=setTimeout(()=>{
      if(!usable()||!local||local.game!==g||g.phase==='over'||c.overlay)return;
      doLocal(decide(g,g.turn));
    },Math.round(delay(g)/(1<<c.fast)));
  }
  function pop(view){
    c.overlay=view;drag=null;
    if(view)tip.hidden=true;
    showSheet();plan();
    if(!view)dialog.focus({preventScroll:true});
  }
  function dismiss(){
    if(c.overlay==='book'){if(!atlas.back())closeBook();return}
    if(c.overlay==='film'){returnToFilm(true);return}
    if(c.overlay==='end'&&c.trial){returnToFilm();return}
    if(c.overlay==='study'){study.close();c.overlay='';render();dialog.focus({preventScroll:true});return}
    if(c.overlay==='end'){back();return}
    if(c.overlay==='review'){pop('end');return}
    pop(c.g?.phase==='over'?'end':'');
  }
  function receive(g,total,ms=0){
    const old=c.g;
    const ended=g.phase==='over'&&old?.phase!=='over';
    if(!old||old.phase==='over'||old.turn===c.me||ended||g.phase==='bid'||g.kind==='mahjong')clearSelection();
    else {cycle=0;c.advice=''}
    if((c.overlay==='waits'||c.overlay==='bidScore')&&g.seq!==old?.seq)c.overlay='';
    c.g=g;c.total=total;
    if(local)c.rows=local.rows;
    else if(!old&&(!tiles()||g.handNo===0))c.rows=[];
    if(!local&&ended&&tiles())c.rows=completed(c.rows,g);
    time.hidden=ms<=0||c.auto||g.phase==='over';
    if(!time.hidden)time.innerHTML=`<i style="animation-duration:${Math.min(30000,ms)}ms"></i>`;
    if(ended){
      c.overlay='end';c.auto=false;
      if(local&&!c.trial){
        const s=stats[g.kind];s.record=local.record;s.games++;if(g.delta[c.me]>0)s.won++;
        s.high=Math.max(s.high,g.winner===c.me?g.scored?.total||0:0);
        if(g.kind==='mahjong'&&g.handNo===15){
          s.last={total:total.slice(),rows:c.rows};s.matches++;
          if(standings(total).find(p=>p.i===c.me).place===1)s.firsts++;
        }
        save();
      }
      if(g.delta[c.me]>0)sounds?.confirm();
    }else if(old&&old.seq!==g.seq&&g.last&&(old.last?.verb!==g.last.verb||old.last?.seat!==g.last.seat)){
      if(usable()&&!c.overlay)sounds?.table?.(tiles(),g.last?.verb);
    }
    render();plan();
  }
  function doLocal(action){
    const {game}=local;
    if(!(local.trial?playTrial(local,action):playLocal(c.held,local,action)))return say('这次不能这样出牌');
    receive(observe(game,0),local.total);
  }
  function actNow(a){
    if(!own())return;
    if(network)send('act',{seq:c.g.seq,action:a});
    else doLocal(a);
  }
  function openLocal(kind,repeat=false){
    c.me=0;c.auto=false;c.overlay='';c.g=null;
    local=seatLocal(c.held,kind,name(),repeat?local:null);
    c.num=local.num;
    receive(observe(local.game,0),local.total);
  }
  function back(){
    if(c.trial){returnToFilm();return}
    clearTimeout(timeout);tip.hidden=true;
    if(local)save();
    if(network){
      if(c.room?.index>=0)send('leave');
      c.room=null;
    }
    local=null;c.g=null;c.overlay='';c.auto=false;clearSelection();render();
  }
  function exit(){
    if(c.overlay){dismiss();return}
    if(c.trial){returnToFilm();return}
    if(live()){pop('leave');return}
    if(network&&c.room?.index>=0)send('leave');
    if(c.room?.index>=0)c.room=null;
    dialog.close();
  }
  function open(kind){
    if(dialog.open)return;
    if(network&&(!network.connected||!network.dorm)){notify('请用更新后的本地好友房开桌');return}
    if(!prepare())return;
    if(!dialog.querySelector('.dt-defs'))dialog.insertAdjacentHTML('afterbegin',artwork());
    local=null;c.g=null;c.overlay='';c.auto=false;clearSelection();
    resetInput();dialog.showModal();dialog.focus({preventScroll:true});
    if(!network&&tableKinds.includes(kind))openLocal(kind);else render();
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();exit()});
  dialog.addEventListener('close',()=>{
    film?.close();anchor=null;c.trial=false;study?.close();
    clearTimeout(timeout);clearTimeout(tipTimer);tip.hidden=true;drag=null;
    if(network&&c.room?.index>=0){
      send('leave');c.room=null;
    }
    c.g=null;c.overlay='';local=null;showSheet();resetInput();
    for(const el of [head,hall,arena,hand,sheet])paint(el,'');
  });
  document.addEventListener('visibilitychange',()=>{plan();film?.update();study?.defense()});
  function hint(){
    if(!own())return;
    const g=c.g,p=g.players[c.me];
    if(g.phase!=='play')return;
    const options=tiles()?orderedDiscards(g,c.me,waitsFor):suggestions(p.hand,g.prior);
    if(!options.length){
      clearSelection();c.advice='没有可接的牌，按「不出」让过';updateBar();return;
    }
    const a=options[cycle++%options.length];
    c.selected=tiles()?[a.id]:a.cards.slice();focus=-1;
    c.advice=tiles()&&a.steps>0?'可打 '+tileName(a.r)+'　·　'+(a.steps===1?'一向听':a.steps+' 向听'):'';
    updateBar();
  }
  function go(){
    if(!own()||!c.selected.length||c.g.phase!=='play')return;
    if(tiles())actNow({type:'discard',id:c.selected[0]});
    else if(beats(pattern(c.selected),c.g.prior))actNow({type:'play',cards:c.selected.slice()});
  }
  function press(id,double=true){
    if(!live()||c.auto||c.overlay)return;
    cycle=0;c.advice='';
    if(tiles()){
      if(!own()||c.g.phase!=='play')return;
      if(c.selected.includes(id)){if(double)go();else{c.selected=[];updateBar()}return}
      c.selected=[id];
    }else c.selected=c.selected.includes(id)?c.selected.filter(v=>v!==id):c.selected.concat(id);
    updateBar();
  }

  function click(act,b){
    const d=b?.dataset||{},g=c.g;
    if(act==='exit'){exit();return}
    if(act==='dismiss'){dismiss();return}
    if(c.overlay==='book'){
      if(act==='fb-close')closeBook();
      else if(act.startsWith('fb-'))atlas.act(act.slice(3),d.fb);
      return;
    }
    if(atlas&&act==='atlas'){
      bookOrigin=c.overlay;bookScroll=sheet.scrollTop;
      atlas.open(d.fan);pop('book');return;
    }
    if(!network&&local&&g?.phase==='play'&&!c.auto){
      if(act==='compare'&&tiles()&&g.turn===c.me||act==='ledger'&&!tiles()){pop(act);return}
      if(act==='pickDiscard'&&c.overlay==='compare'&&g.players[c.me].hand.includes(+d.card)){
        clearSelection();c.selected=[+d.card];pop('');updateBar();return;
      }
    }
    if(act==='playback'){openFilm(d.kind||g?.kind);return}
    if(c.overlay==='film'){
      if(act==='film-fork')trial();else if(act.startsWith('film-'))film.act(act.slice(5));
      return;
    }
    if(c.trial&&act==='again'){trial();return}
    if(c.trial&&act==='new'){returnToFilm();return}
    if(study&&!g&&act==='study'&&tableKinds.includes(d.kind)){
      study.open(d.kind);pop('study');return;
    }
    if(c.overlay==='study'&&act.startsWith('study-')){study.act(act.slice(6),+d.i);return}
    if(act==='last'&&!network&&!g&&stats.mahjong.last){pop('last');return}
    if(act==='choose'&&tableKinds.includes(d.kind)){
      if(network)send('create',{kind:d.kind});else openLocal(d.kind);
      return;
    }
    if(act==='rules'||act==='which'){
      c.guide=d.kind||g?.kind||c.room?.kind||c.guide;
      pop('rules');return;
    }
    if(act==='back'||act==='new'){
      if(act==='new'&&g)delete c.held[g.kind];
      back();return;
    }
    if(act==='join'||act==='start'){send(act);return}
    if(!g)return;
    if(act==='pace'){
      c.fast=(c.fast+1)%3;if(!c.trial)stats.speed=c.fast;
      render();plan();return;
    }
    if(act==='river'){c.inspect=+d.seat;pop('river');return}
    if(act==='bidScore'&&tiles()&&g.bid){pop('bidScore');return}
    if(['log','review','waits','scores'].includes(act)){pop(act);return}
    if(act==='again'){
      if(network)send('ready',{ready:true});else openLocal(g.kind,true);
      return;
    }
    if(act==='auto'){
      if(network)send('auto',{auto:!c.auto});
      else {c.auto=!c.auto;clearSelection();render();plan()}
      return;
    }
    if(act==='undo'){clearSelection();updateBar();return}
    if(act==='hint'){hint();return}
    if(act==='go'){go();return}
    if(act==='bid'){actNow({type:'bid',n:+d.bid});return}
    if(act==='pass'){actNow({type:'pass'});return}
    if(act==='call')actNow(g.choices[+d.choice]);
  }
  dialog.addEventListener('click',e=>{
    const b=e.target.closest('[data-dt]');
    if(b&&!b.disabled)click(b.dataset.dt,b);
    else if(e.target===shade&&c.overlay!=='end')dismiss();
    else if(e.detail===0){
      const p=e.target.closest('[data-piece]');
      if(p)press(+p.dataset.piece);
    }
  });
  function extend(j){
    if(!drag||j<0||drag.end===j)return;
    drag.end=j;
    if(tiles())return;
    const {start,base,ids,erase}=drag;
    const range=ids.slice(Math.min(start,j),Math.max(start,j)+1);
    c.selected=erase?base.filter(id=>!range.includes(id)):[...new Set([...base,...range])];
    c.advice='';cycle=0;updateBar(false);
  }
  hand.addEventListener('pointerdown',e=>{
    const b=e.target.closest('[data-piece]');
    if(!b||e.button!==0||!live()||c.auto||c.overlay||drag||tiles()&&(!own()||c.g.phase!=='play'))return;
    e.preventDefault();
    const ids=ui.handIds(c.g,c.me),id=+b.dataset.piece,start=ids.indexOf(id);
    if(start<0)return;
    focus=-1;
    const boxes=[...hand.querySelectorAll('[data-piece]')].map(b=>b.getBoundingClientRect());
    drag={pointer:e.pointerId,ids,boxes,start,end:-1,base:c.selected.slice(),erase:c.selected.includes(id)};
    hand.setPointerCapture(e.pointerId);extend(start);
  });
  function at(e){
    if(!drag||drag.pointer!==e.pointerId)return -1;
    // Last overlapping card is the visible one. Use the original boxes,
    // so lifting the selection does not change hit testing mid-swipe.
    for(let k=drag.boxes.length-1;k>=0;k--){
      const r=drag.boxes[k];
      if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top-18&&e.clientY<=r.bottom+15)return k;
    }
    return -1;
  }
  hand.addEventListener('pointermove',e=>{if(drag)extend(at(e))});
  hand.addEventListener('pointerup',e=>{
    if(!drag||drag.pointer!==e.pointerId)return;
    const j=at(e),{start,ids}=drag;
    if(!tiles()&&j>=0)extend(j);
    drag=null;
    if(tiles()&&j===start)press(ids[j]);
  });
  for(const key of ['pointercancel','lostpointercapture'])hand.addEventListener(key,()=>{drag=null});
  function keydown(e){
    if(!dialog.open||e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return false;
    const key=e.code;
    if(key==='Escape'){
      if(!e.repeat)exit();return true;
    }
    if(e.target?.matches?.('button:focus-visible,summary')&&['Space','Enter'].includes(key))return false;
    if(c.overlay==='film')return e.target?.id!=='dtFilmStep'&&(!e.repeat||key!=='Space')&&film.keydown(key);
    if(c.overlay==='study')return !e.repeat&&study.keydown(key);
    if(c.overlay||!live())return false;
    const ids=ui.handIds(c.g,c.me);
    if(key==='ArrowRight'||key==='ArrowLeft'){
      focus=focus<0?key==='ArrowLeft'?ids.length-1:0:(focus+(key==='ArrowRight'?1:-1)+ids.length)%ids.length;
      updateBar(false);return true;
    }
    if(e.repeat)return false;
    if(key==='Space'&&focus>=0){press(ids[focus],false);return true}
    if(key==='KeyH'){hint();return true}
    if(key==='Backspace'){clearSelection();updateBar();return true}
    if(key==='KeyP'){
      const b=moves.querySelector('[data-call="pass"],[data-dt="pass"],[data-bid="0"]');
      b?.click();return true;
    }
    if(c.g.phase==='bid'&&/^Digit[0-3]$/.test(key)){
      moves.querySelector('[data-bid="'+key.at(-1)+'"]')?.click();return true;
    }
    if(key==='Enter'||key==='NumpadEnter'){
      const win=moves.querySelector('[data-call="win"],[data-call="self"]');
      if(win)win.click();else go();return true;
    }
    return false;
  }
  if(network?.dorm){
    invite=document.createElement('button');invite.id='dormInvite';invite.hidden=true;
    $('roomButton').after(invite);
    roomButton=document.createElement('button');roomButton.id='dormChat';roomButton.textContent='宿舍牌桌';
    $('roomLeisure').prepend(roomButton);
    roomButton.onclick=invite.onclick=()=>open();
    network.listenDorm(m=>{
      if(m.op==='error'){say(errors[m.why]||'出牌失败');return}
      if(m.op==='disconnect'||m.op==='closed'||m.op==='left'){
        const joined=c.room?.index>=0;
        const relevant=c.room&&c.room.id===m.id||m.op==='disconnect';
        if(relevant){
          const cause=errors[m.why]||errors[m.op];
          c.room=null;invite.hidden=true;
          if(dialog.open){
            c.g=null;c.overlay='';c.auto=false;render();
            if(cause&&joined)say(cause);
          }
        }
        return;
      }
      if(m.op==='room'&&validLobby(m)){
        if(m.index>=0&&(m.ids[m.index]!==network.self||!dialog.open)){
          network.send({t:'dorm',id:m.id,op:'leave'});return;
        }
        c.room=m;c.auto=m.index>=0&&!!m.auto[m.index];
        invite.hidden=m.index>=0||m.state!=='wait'||m.ids.every(Boolean);
        if(!invite.hidden)invite.textContent=names[m.kind]+' · 入座';
        if(m.state==='wait'||m.number!==c.num){
          c.g=null;c.overlay='';clearSelection();
        }
        c.me=m.index;c.num=m.number;
        if(!c.g&&m.index>=0&&m.state!=='wait')return;
        render();return;
      }
      if(m.op==='deal'&&c.room&&m.id===c.room.id&&m.number===c.room.number&&m.index===c.me&&c.me>=0&&
        dialog.open&&Array.isArray(m.total)&&m.total.length===seats(c.room.kind)&&m.total.every(Number.isFinite)&&
        validView(m.g,c.room.kind,c.me)&&(!c.g||m.g.seq>=c.g.seq)){
        receive(m.g,m.total,m.ms);
      }
    });
  }
  return {dialog,open,keydown,get view(){return c.g},get player(){return c.me}};
}
