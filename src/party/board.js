import {courseTitle,roomDescription,runnerColor,podium,runPips} from './sprint-ui.js';
import {createElement,Gamepad2,X,Pause,Clock3,Flag,ChevronRight,ChevronLeft,ArrowRight,ArrowLeft,ArrowUp,
  ScanSearch,RotateCw,Shuffle,LockKeyhole,Check,Radio,Trophy,Zap,FastForward,CircleDot,Scan,Hand} from 'lucide';
import css from './party.css';
import threeCss from './three.css';
import pairCss from './basket-pair.css';
import {hideArt,raceArt,basketArt,duelArt} from './posters.js';
import {moveSheet} from '../duel/notes.js';
import {icon} from '../duel/icons.js';
import {schools,campusSchools,getSchool,controlBonus} from '../duel/powers.js';
import {titles,standings,stamp} from './match.js';
import {rankRace,lap,roadPoint,advice,gates,paints} from './circuit.js';
import {forms} from './square.js';
import {basketVenues,basketPoints,basketCourt,basketShot,basketMove,canDunk} from './basket.js';
import {moveName,duration,dribbleMoves,greenWindow} from './basket-moves.js';
import {rule as contestRule,spotMeter,spotPrompt,spotReport,spotTitle} from './three-ui.js';
import {spotKey,goldBall,perfectCharge} from './three-point.js';
import {styles,practiceKey,showShootingReport,compareShots} from './basket-report.js';
import {rushKey,classClock,chain} from './rush.js';
import {rushScoreKey} from './rush-pace.js';
import {raceReview,gateMessage} from './splits.js';
import {spectatorPanel} from './spectator.js';
import {installRush,rushHelp,rushRule,rushGear,rushPoster} from './rush-ui.js';

const $=id=>document.getElementById(id);
const svg=key=>createElement(key).outerHTML;
const fill=(id,value)=>{const el=$(id);if(el.textContent!==String(value))el.textContent=value};
const show=(id,on)=>{$(id).hidden=!on};
const time=n=>Math.max(0,Math.ceil(n));
const swatch=i=>'#'+paints[i].toString(16).padStart(6,'0');
const small=()=>matchMedia('(any-pointer:coarse),(max-width:820px)').matches;
const powerList=category=>category==='campus'?campusSchools:schools;
const dataAttribute=attr=>attr.replace(/[A-Z]/g,c=>'-'+c.toLowerCase());
const basketVenueLabel=id=>basketVenues[id]?.label||basketVenues.outdoor.label;
const basketVenueDetail=id=>basketVenues[id]?.detail||basketVenues.outdoor.detail;

export function partyBoard(network,pairNote=()=>''){
  const sheet=document.createElement('style');sheet.textContent=css+threeCss+pairCss;document.head.append(sheet);
  const shortcut=(id,key,label,mark)=>'<button id="'+id+'" aria-keyshortcuts="'+key+'" aria-haspopup="dialog" aria-label="'+label+'" title="'+label+' · '+key+'">'+mark+'<span>'+label+'</span><kbd>'+key+'</kbd></button>';
  $('pause').insertAdjacentHTML('beforebegin','<div id="arenaDock" role="group" aria-label="校园比赛">'+
    shortcut('quickParty','O','大乱斗',svg(Gamepad2))+shortcut('quickDuel','Z','异能对决',icon('swords'))+'</div>');
  $('keyOverview').insertAdjacentHTML('afterend','<button class="action" id="partyMenu" aria-haspopup="dialog" aria-keyshortcuts="O">'+svg(Gamepad2)+'九龙湖大乱斗<kbd>O</kbd></button>');
  if(network){
    $('roomRoster').insertAdjacentHTML('beforebegin','<button id="partyChat">'+svg(Gamepad2)+'<span>九龙湖大乱斗</span></button>');
    $('roomButton').insertAdjacentHTML('afterend','<button id="partyInvite" hidden>'+svg(Flag)+'<span></span>'+svg(ChevronRight)+'</button>');
  }
  const dialog=document.createElement('dialog');dialog.id='party';dialog.setAttribute('aria-label','九龙湖大乱斗');
  const option=(attr,value,text)=>'<button data-'+dataAttribute(attr)+'="'+value+'">'+text+'</button>';
  dialog.innerHTML=`
   <div id="cupBoard">
    <div class="cupHeading">
     <div><small>${svg(Gamepad2)}<span id="cupCategory"></span></small><h2 id="cupTitle">九龙湖大乱斗</h2></div>
     <button data-action="exit" aria-label="退出大乱斗">${svg(X)}</button>
    </div>
    <div id="cupSetup">
      <div class="cupPosters">
       <button data-mode="hide">${hideArt}<span class="cupTag">01</span>
         <strong>校园躲猫猫</strong><small><span>图书馆南广场 · </span>限时搜寻</small><i>${svg(Check)}</i></button>
       <button data-mode="race">${raceArt}<span class="cupTag">02</span>
         <strong>中央大道赛车</strong><small>南门环线<span> · ${Math.round(lap)} 米 / 圈</span></small><i>${svg(Check)}</i></button>
       <button data-mode="basket">${basketArt}<span class="cupTag">03</span>
         <strong>篮球 1 对 1</strong><small>${network?'好友单挑':'练习 / 三分赛<span> / 1 对 1</span>'}</small><i>${svg(Check)}</i></button>
       <button data-mode="duel">${duelArt}<span class="cupTag">04</span>
         <strong>异能对决</strong><small><span>湖畔石坪 · </span>${network?'好友 1 对 1':'单人挑战'}</small><i>${svg(Check)}</i></button>
      </div>
      <div class="cupPair">
       ${network&&!network.sprint?'':'<button data-mode="rush">'+rushPoster+'<i>'+svg(Check)+'</i></button>'}
       <button data-mode="cup">${svg(Trophy)}<b>双项连赛</b><span>躲猫猫　+　赛车</span><i>${svg(Check)}</i></button>
      </div>
      <div class="cupChoice" id="cupRushOptions" hidden>
       ${network?`<b>同跑</b>${option('course','normal','日常')}${option('course','late','赶铃')}<i></i>${option('order','time','竞速')}${option('order','score','积分')}`:
       `<b>出发时间</b>${option('course','normal','07:58:16 · 日常')}${option('course','late','07:58:33 · 赶铃')}`}
      </div>
      <div class="cupChoice" id="cupRole"><b>我的身份</b>${option('seeker',0,'寻找者')}${option('seeker',1,'躲藏者')}</div>
      <div class="cupChoice" id="cupLaps"><b>比赛圈数</b>${option('laps',1,'一圈')}${option('laps',2,'两圈')}</div>
      <div id="cupBasketOptions" hidden>
       <div class="cupChoice" id="cupBasketVenue"><b>比赛场地</b>${option('basketVenue','outdoor','桃园球场')}${option('basketVenue','gym','体育馆主馆')}</div>
       <div class="cupChoice" id="cupBasketType"><b>玩法</b>${Object.entries(styles).map(([type,name])=>
         (type==='bot'?option('basketType','pair','同屏')+'<b>人机</b>':'')+option('basketType',type,name)).join('')}</div>
      </div>
      <p id="cupRules"></p><div id="cupBest"></div>
    </div>
    <div id="cupReady"><p id="cupRoomInfo"></p><div id="cupTeam"></div></div>
    <div id="cupPower" hidden>
      <div id="cupCategories" role="group" aria-label="异能类别"><button data-power-category="classic" aria-pressed="true">经典异能</button><button data-power-category="campus" aria-pressed="false">校园专业</button></div>
      <div id="cupSchools" role="group" aria-label="选择本场异能"></div>
      <details id="cupMoves"></details>
    </div>
    <div id="cupSummary"><p id="cupSummaryInfo"></p><p id="cupGuessResult" hidden></p><div id="cupStandings"></div><div id="spotReport" hidden></div><div id="shotReport" hidden></div><details id="raceReview" hidden></details></div>
    <div id="cupBreak"><p id="cupBreakText"></p><div id="cupKeys"></div>
      <button id="cupFreeze" class="fc-trigger" hidden>定格摄影</button></div>
    <div class="rrExtras">
      <button id="rrOpen" hidden>本局回放</button>
      <button id="rushPace" data-action="pace" aria-pressed="true" hidden><span><span class="rrLong">原路重跑 · </span>影子陪跑</span></button>
    </div>
    <p id="cupProblem" role="status"></p>
    <div id="cupFooter"><button id="cupBack" data-action="back">返回校园</button>
      <button id="rushRetry" data-action="retry" hidden>原路重跑</button><button id="cupGo" data-action="go"></button></div>
   </div>
   <div id="cupPlay" hidden>
    <div id="cupLook"></div><div id="cupTags"></div>
    <div id="cupHUD">
     <div id="cupBadge"><small id="cupPlace"></small><strong id="cupStatus"></strong>
       <div class="tp-pips" id="cupSpots" hidden></div><div id="cupStamina" hidden>${svg(Zap)}<span id="cupPace">体力</span><i><u></u></i></div>
     </div>
     <button id="cupCourtView" type="button" aria-keyshortcuts="V" aria-label="切换半场总览" aria-pressed="false" hidden>${svg(Scan)}<span>半场总览</span><kbd>V</kbd></button>
     <div id="cupClock">${svg(Clock3)}<b id="cupTime"></b></div>
     <button id="cupPause" data-action="pause" aria-label="比赛菜单">${svg(Pause)}</button>
    </div>
    <div id="cupNext"><i></i><span></span></div>
    <canvas id="cupMap" width="480" height="240" aria-label="赛道位置"></canvas>
    <div id="cupMeter"><span><strong id="cupKmh">0</strong> <em id="cupMeterUnit">km/h</em></span><i><u></u></i><small id="cupEnergy"></small></div>
    <div id="cupPrompt" aria-live="polite"></div>
    <div id="cupRelease" hidden><i></i><b></b><u></u></div>
    <button data-action="finish" id="cupSkipWatch" hidden>${svg(FastForward)}跳过观战</button>
    <div id="cupGuess" hidden>
      <button id="cupGuessToggle" aria-controls="cupGuessBody" aria-expanded="false">猜下一件伪装　＋</button>
      <div id="cupGuessBody" hidden><small>下一位被找到时会是什么？<br>仅自己可见，不影响比分。</small></div>
    </div>
    <div id="cupHint"></div>
    <div id="cupMoveHelp" hidden></div>
    <div id="cupActions">
      <button data-act="1"></button><button data-act="2"></button><button data-act="3"></button>
    </div>
    <div id="cupTouch">
      <div id="cupStick"><i></i></div>
      <div id="cupSteer">
       <button data-key="KeyA" aria-label="左转">${svg(ChevronLeft)}</button><button data-key="KeyD" aria-label="右转">${svg(ChevronRight)}</button>
      </div>
      <div id="cupPedals">
       <button data-key="ShiftLeft" aria-label="加速">${svg(Zap)}</button><button data-key="Space">刹车</button>
       <button data-key="KeyW" aria-label="油门">${svg(ArrowUp)}</button>
      </div>
    </div>
    <div id="cupCountdown" hidden>
      <small id="cupCountTitle"></small><strong id="cupCount"></strong>
      <span id="cupExplain"></span><button data-action="skip" id="cupSkip" hidden>${svg(FastForward)}跳过准备</button>
    </div>
   </div>`;
  document.body.append(dialog);
  const rushHUD=installRush(),runners=runPips();
  $('rushHUD').insertAdjacentHTML('beforeend','<div id="rushRunInfo" hidden><b id="rushRunRank"></b><span id="rushRunLead"></span></div>');
  const spectator=spectatorPanel($);
  const actionButtons=[...$('cupActions').children];
  const labels=Array.from({length:6},()=>$('cupTags').appendChild(document.createElement('span')));
  const meter=$('cupMeter').querySelector('u');
  $('cupRelease').style.setProperty('--start',greenWindow.start/duration.set*100+'%');
  $('cupRelease').style.setProperty('--end',greenWindow.end/duration.set*100+'%');
  let view='',role='',lastArrow=null,lastMap=-Infinity;
  function tab(next,title='',category=''){
    view=next;dialog.dataset.view=next;
    const live=next==='play';
    $('cupMoves').open=false;
    show('cupPower',false);show('cupBoard',!live&&next!=='duel');show('cupPlay',live);
    show('spotReport',false);show('cupStandings',true);show('cupSummaryInfo',true);
    show('rushRetry',false);show('rushPace',false);show('rrOpen',false);show('shotReport',false);show('raceReview',false);show('cupGuessResult',false);
    if(next==='duel')return;
    if(live){dialog.focus({preventScroll:true});return}
    for(const id of ['Setup','Ready','Summary','Break'])show('cup'+id,next===id.toLowerCase());
    fill('cupTitle',title);fill('cupCategory',category);
    fill('cupProblem','');$('cupGo').disabled=false;
    $('cupBoard').scrollTop=0;
  }
  function powerChoice(id,category='classic'){
    if(category==='classic'&&!schools.some(s=>s.id===id)&&campusSchools.some(s=>s.id===id))category='campus';
    const list=powerList(category);
    show('cupPower',true);
    for(const b of $('cupCategories').children)b.setAttribute('aria-pressed',String(b.dataset.powerCategory===category));
    $('cupSchools').innerHTML=list.map(s=>'<button data-power="'+s.id+'" style="--ink:'+s.color+'">'+icon(s.id)+s.name+'</button>').join('');
    for(const b of $('cupSchools').children)b.setAttribute('aria-pressed',String(b.dataset.power===id));
    const s=getSchool(id);
    $('cupMoves').innerHTML=moveSheet(s);
  }
  function setup(config,record){
    dialog.removeAttribute('data-shared-court');
    const contest=config.mode==='basket'&&!network&&config.basketType==='three';
    const {mode,laps,seeker,power,basketType,basketVenue}=config,duel=mode==='duel',basket=mode==='basket',rush=mode==='rush';
    if(view!=='setup')tab('setup','九龙湖大乱斗');
    fill('cupCategory',rush?(network?'好友同跑   /   2 – 6 人':'单人跑酷   /   早八冲刺'):duel?(network?'好友房   /   1 对 1':'单人赛   /   挑战人机'):
      contest?'五点三分赛   /   '+basketVenueLabel(basketVenue):basket?(network?'好友房   /   1 对 1 · '+basketVenueLabel(basketVenue):basketType!=='practice'?'单人赛   /   '+basketVenueLabel(basketVenue)+' · '+styles[basketType]+'型人机':'单人赛   /   '+basketVenueLabel(basketVenue)+' · 练习投篮'):
      network?'好友房   /   2 – 6 人':'单人赛   /   3 位电脑对手');
    fill('cupProblem','');$('cupGo').disabled=false;
    for(const attr of ['mode','seeker','laps','basketVenue','basketType','course','order']){
      for(const b of dialog.querySelectorAll('[data-'+dataAttribute(attr)+']'))b.setAttribute('aria-pressed',String(b.dataset[attr]===String(config[attr])));
    }
    show('cupRole',mode==='hide'||mode==='cup');show('cupLaps',mode==='race');
    show('cupRushOptions',rush);
    // The room creator chooses the court before creating the invite. Guests
    // receive the selected court from the room snapshot after joining.
    show('cupBasketOptions',basket);show('cupBasketType',basket&&!network);
    show('cupPower',false);
    if(duel&&network?.duel)powerChoice(power,config.category);
    const hide=seeker?'变成单车、长椅、盆栽或分类箱。准备 12 秒，躲过接下来的 85 秒就赢了。':
      '等大家藏好，85 秒内找出所有伪装。靠近后检查黄圈里的物件，猜错要等 2.5 秒。';
    const practice=basket&&!network&&basketType==='practice';
    const matchRule=practice?'练习 60 秒，挑战投中次数。':'先到 11 分，限时 90 秒。';
    const act=small()?'推满摇杆加速，冲到篮下点上篮。配合方向点变招。':
      'WASD 移动，Shift 加速，冲向篮下按 E 上篮，F 配合方向变招。';
    fill('cupRules',rush&&network?roomDescription(config.course,config.order)+(small()?'左右滑换道，上滑跳，下滑蹲。':'A / D 换道，空格跳，S 下蹲。'):rush?(config.course==='late'?'穿过早高峰人群，8 点前赶到纪忠楼。':'从桃园出发，8 点前赶到纪忠楼。')+(small()?'左右滑换道，上滑可二段跳，下滑下蹲。':'A / D 换道，空格可二段跳，S 下蹲。')+rushRule+rushGear(small()):
      contest?contestRule(small()):basket?(network?'邀请一位好友。':'')+basketVenueDetail(basketVenue)+'。'+matchRule+act+'三分线外得 3 分，踩线得 2 分。':
      duel?(network?'选定你的异能后发起约战。双方各选一种，三局两胜。':
      '经典 '+schools.length+' 种 · 校园专业 '+campusSchools.length+' 种，三局两胜。控制后接金边招式，命中额外增伤 '+controlBonus+'%。'):
      mode==='race'?'自动循弯，左右选线超车。压过蓝绿色加速带补充能量，弯前收油避免撞栏。':
      mode==='cup'?'先玩躲猫猫，休息 8 秒再跑一圈。两场各 100 分，按总分排名。':hide);
    const best=record[rush?rushKey(config.course):'lap'+laps];
    const points=rush&&record[rushScoreKey(config.course)];
    const makes=practice&&record[practiceKey(basketVenue)];
    const top=contest&&record[spotKey(basketVenue)];
    const high=mode==='cup'?record.cupBest:mode==='hide'?record.hideBest:0;
    fill('cupBest',high?'个人最佳　'+high+' 分':top?'三分赛纪录　'+top+' / 20 分':makes?'练习纪录　'+makes+' 球':(mode==='race'||rush)&&best?'个人最佳　'+stamp(best)+(points?' · '+points+' 分':''):'');
    fill('cupBack','返回校园');fill('cupGo',rush?(network?'邀请同跑':'出发上课'):duel?(network?'发起约战':'选择异能'):network?'发起邀请':'开始比赛');
    if(!network&&basket&&basketType==='pair'){
      fill('cupCategory','同屏双人　/　'+basketVenueLabel(basketVenue)+'　·　'+(config.first+1)+'P 先攻');
      fill('cupRules',matchRule+(matchMedia('(pointer:coarse)').matches?
        '两人各用一边，建议横屏。推满摇杆可冲刺，按住投篮，在绿区松手。':
        '1P 用 WASD、左 Shift，2P 用方向键、U。投篮 E / K，假投 Q / J，变招 F / L。')+'换防时按键自动切换，再战轮流先攻。');
      fill('cupBest',pairNote());fill('cupGo','同屏开球');
    }
    if(duel&&network?.connected&&!network.duel){
      $('cupGo').disabled=true;
      fill('cupProblem','当前房间服务暂不支持好友对决。可用新版 Mac 创建局域网房间。');
      return;
    }
    if(network&&(!network.party||!network.connected)){
      $('cupGo').disabled=true;
      fill('cupProblem',network.connected?'这台服务器尚未支持大乱斗。请用新版 Mac 创建本机房间，或连接新版房间服务。':'房间已断开，请返回标题重新加入。');
    }
  }
  function invitation(table){
    if(!network)return;
    const available=table&&!table.underway&&table.index<0&&(table.mode!=='duel'||table.names.length<2);
    show('partyInvite',available);
    if(view==='summary'&&$('cupStandings').querySelector('.sprint-row'))fill('cupGo',table?'查看组队':'原路邀约');
    if(available)$('partyInvite').querySelector('span').textContent=titles[table.mode]+' · 加入';
    $('partyChat').querySelector('span').textContent=!table?'九龙湖大乱斗':titles[table.mode]+(table.underway?' · 进行中':' · 查看邀请');
  }
  function lobby(t,power,category='classic'){
    const host=t.host===network.self,joined=t.index!==-1;
    const rush=t.mode==='rush',duel=t.mode==='duel',basket=t.mode==='basket',full=(duel||basket)&&!joined&&t.names.length===2;
    tab('ready',rush?'早八冲刺 · '+courseTitle(t.course):basket?titles[t.mode]+' · '+basketVenueLabel(t.court):titles[t.mode],t.underway?'比赛进行中':duel?'好友约战   /   已就位 '+t.names.length+' 人，共 2 人':'好友房   /   '+t.names.length+' 人已加入');
    if(duel&&!joined&&!t.underway&&!full)powerChoice(power,category);
    fill('cupRoomInfo',t.underway?'这一局已开赛，下一局再一起玩吧。':full?'两位选手已就位，可先返回校园。':
      rush?(t.same?'原路再跑 · ':'')+roomDescription(t.course,t.order)+(!joined?'加入后等发起人开赛。':host?t.names.length>1?'人齐了就可以出发。':'等至少一位同学加入。':'等待发起人开赛。'):
      duel?(!joined?'选好异能后加入，整场固定。':!host?'双方已就位，等待发起人开赛。':
        t.names.length===2?'双方已就位。对决期间打开菜单仍会计时。':'约战已发出，等一位好友加入。'):
      basket?(!joined?'加入后和发起人进行一场 1 对 1 篮球。':!host?'等待发起人开赛…':
        t.names.length===2?'双方已就位。':'邀请已发出，等一位好友加入。'):
      !joined?'加入后由发起人统一开赛。':host?
      (t.names.length<2?'邀请已发给房间里的好友，至少两人才能开赛。':t.mode==='race'?'可以开赛了，也可以再等几位朋友。':
        '可以开赛了。想轮换的话，点名字旁的按钮指定寻找者。'):'等待发起人开赛…');
    $('cupTeam').replaceChildren();
    t.names.forEach((name,i)=>{
      const row=document.createElement('div');
      const role=rush?'同跑者':duel?getSchool(t.powers[i]).name:basket?'篮球选手':t.mode==='race'?'赛车手':t.seeker===i?'寻找者':'躲藏者';
      row.textContent=name+(i===t.index?'（我）':'')+'　·　'+role+(i===0?'　/　发起人':'');
      if(rush)row.style.borderLeft='3px solid '+runnerColor(i);
      if(host&&!t.underway&&!duel&&!basket&&!rush&&t.mode!=='race'&&i!==t.seeker&&t.ids?.[i]!=null){
        const button=document.createElement('button');
        button.textContent='设为寻找者';button.dataset.choose=i;
        button.setAttribute('aria-label','设'+name+'为寻找者');
        row.append(button);
      }
      $('cupTeam').append(row);
    });
    fill('cupBack',joined?'退出组队':'返回校园');
    fill('cupGo',t.underway?'进行中':full?'已满员':!joined?duel?'接受约战':basket?'加入比赛':'加入比赛':host?duel?'开始对决':'开始比赛':'已准备');
    $('cupGo').disabled=t.underway||full||joined&&(!host||t.names.length<2);
  }
  function controls(g,p){
    if(g.localPair)return (matchMedia('(pointer:coarse)').matches?'两人各用一侧，摇杆推到底冲刺。':
      '1P　WASD 移动，左 Shift 冲刺，空格急停。E 投篮，Q 假投，F 变招。\n2P　方向键移动，U 冲刺，I 急停。K 投篮，J 假投，L 变招。\n')+
      '按住投篮，在绿区松手。靠近篮筐冲刺可上篮或扣篮。变招配合方向可以转身、变向或后撤步。防守时按键换为盖帽、抢断、滑步。';
    if(g.kind==='rush')return rushHelp(small())+'\n'+rushRule+rushGear(small())+'可带一件，滑翔时下蹲可收翼。连收 '+chain+' 枚银杏章可顺风加速。碰撞会减速并加时 1.5 秒，迟到后也可以跑完全程。';
    if(g.kind==='race')return small()?'左手转向，右手长按油门，闪电加速。':'W 油门　S 倒车　A / D 转向　空格刹车　Shift 加速';
    if(g.contest)return contestRule(small());
    if(g.kind==='basket')return small()?
      '推满摇杆冲刺，冲到篮下可选上篮或扣篮。长按投篮，绿区松手。配合摇杆向前转身，向后后撤，左右变向。体力不足时放慢脚步恢复。'+(g.practice?'':'防守时可抢断、封盖或滑步，球弹出后可以跳抢篮板。'):
      'WASD 移动　Shift 冲刺　空格 急停　V 切换视角\n'+
      '轻点 E 跳投，或按住 E 在绿区松手。跑向篮筐时近距离上篮、稍远抛投。\n'+
      'Q 假投。冲刺靠近篮筐，体力充足时按 Q 双手扣篮。\n'+
      'A / D + F 变向，W + F 转身，S + F 后撤步。变招收尾时可按 E 接投篮。'+
      (g.practice?'':'\n防守时 E 封盖，Q 抢断，F 滑步。球弹出后按 E 跳抢篮板。');
    if(small())return p.seeker?'左手移动，拖动画面，检查黄圈内的物件。':'摇杆移动，拖动画面观察四周。';
    return 'WASD 移动　拖动或 ← → 转镜头　Shift 加速';
  }
  function pause(g,me){
    tab('break',network?'比赛菜单':'比赛暂停',titles[g.kind]);
    $('cupFreeze').hidden=!!network||g.kind==='hide'||g.phase==='break';
    show('rushRetry',g.kind==='rush'&&!network);
    if(g.kind==='rush'&&g.hasPace)paceSwitch(g);
    fill('cupBreakText',network?'好友房继续计时，退出将放弃本局。':'比赛计时已暂停。返回校园后，会回到开赛前的位置。');
    fill('cupKeys',controls(g,me)+(g.kind==='hide'?(me.seeker?'　E 检查　Q 听声辨位':'　E 变身　Q 旋转　F 定住'):''));
    fill('cupBack','退出本局');fill('cupGo','继续比赛');
  }
  function paceSwitch(g){
    show('rushPace',true);
    $('rushPace').setAttribute('aria-pressed',String(g.paceEnabled));
  }
  function summary(g,me,best,previous){
    if(g.sprint){
      tab('summary',g.sprint.order==='score'?'同跑积分榜':'同跑成绩','早八冲刺   /   '+courseTitle(g.course)+' · 纪忠楼南门');
      podium(g.sprint,g.duration);
      fill('cupBack','返回校园');fill('cupGo','原路邀约');return;
    }
    if(g.contest){
      tab('summary','五点三分赛',basketVenueLabel(g.court)+'　/　投篮成绩');
      show('cupStandings',false);show('cupSummaryInfo',false);
      spotReport($('spotReport'),g,best,previous);
      fill('cupBack','返回校园');fill('cupGo','再投一轮');return;
    }
    if(g.kind==='rush'){
      tab('summary',g.onTime?'准时到达':'迟到了 '+(me.finish-g.duration).toFixed(2)+' 秒','早八冲刺　/　纪忠楼南门');
      fill('cupSummaryInfo',classClock(g)+' 打卡'+(me.hits+me.saves===0?'　·　全程零碰撞':''));
      const top=document.createElement('span');top.id='rushRecords';
      for(const [label,current,record,improved] of [
        ['最快',stamp(me.finish),stamp(best.time),best.faster],
        ['最高',me.points+' 分',best.score+' 分',best.higher]
      ]){
        const column=document.createElement('span'),value=document.createElement('b'),note=document.createElement('small');
        value.textContent=current;note.textContent=improved?'★ '+label+'纪录':label+'　'+record;
        column.append(value,note);column.classList.toggle('beat',improved);top.append(column);
      }
      $('cupSummaryInfo').append(top);
      if(previous){
        const dt=me.finish-previous.finish,dp=me.points-previous.score;
        const speed=Math.abs(dt)<.005?'用时相同':(dt<0?'快 ':'慢 ')+Math.abs(dt).toFixed(2)+' 秒';
        $('cupSummaryInfo').append('对比上次　'+speed+' · '+(dp>0?'+':'')+dp+' 分');
      }
      $('cupStandings').replaceChildren();
      for(const [label,value] of [['银杏章',me.badges+' 枚 · 最长连收 '+me.best+' 枚'],['成功避障',me.clears+' 次 · 空中收章 '+me.airBadges+' 枚'],['道具奖励','+'+me.extra+' 分 · 怀表 '+me.watches+' 次'],['骑上单车',me.bikes+' 次 · 保护 '+me.saves+' 次'],['碰撞加时',me.hits+' 次 · +'+g.penalty.toFixed(1)+' 秒']]){
        const row=document.createElement('div'),text=document.createElement('strong');
        text.textContent=value;row.append(label,text);$('cupStandings').append(row);
      }
      show('rushRetry',true);paceSwitch(g);
      fill('cupBack','返回校园');fill('cupGo','随机重跑');return;
    }
    const next=g.phase==='break',sorted=standings(g);
    tab('summary',g.cancelled?'本局已结束':next?'下一场 · 中央大道赛车':g.kind==='basket'?'篮球赛结果':g.mode==='cup'?'双项总成绩':g.kind==='race'?'冲线成绩':
      g.players.some(p=>!p.out&&!p.seeker&&!p.found)?'躲藏者胜利':'寻找者胜利',titles[g.mode]+'   /   '+(next?'中场休息':'赛后结算'));
    fill('cupSummaryInfo',g.cancelled?'参赛人数不足或寻找者离开了，本局不计成绩。':
      (best?'刷新个人最佳！　':'')+(me.results.at(-1)?.summary||'')+(g.mode==='cup'&&!next?'　·　合计 '+me.points+' 分':''));
    $('cupStandings').replaceChildren();
    if(!g.cancelled)for(const p of sorted){
      const row=document.createElement('div');
      const n=document.createElement('b'),who=document.createElement('div'),pts=document.createElement('strong');
      n.textContent=p.out?'–':sorted.findIndex(x=>!x.out&&x.points===p.points)+1;
      const name=document.createElement('b');name.textContent=p.name+(g.localPair?'':p===me?' · 我':p.bot?' · 电脑':'');
      who.append(name);
      for(const r of p.results){
        const small=document.createElement('small');small.textContent=r.summary+(g.mode==='cup'?'　+'+r.pts:'');who.append(small);
      }
      pts.textContent=p.out?'退出':p.points+' 分';
      row.append(n,who,pts);row.classList.toggle('cupMe',me===p);$('cupStandings').append(row);
    }
    if(g.localPair){
      const [a,b]=g.players;
      const comment=a.points===b.points?'平局':(a.points>b.points?'1P':'2P')+' 胜';
      fill('cupSummaryInfo',comment+'　·　再战由 '+(2-g.first)+'P 先攻　·　'+pairNote());
      compareShots($('shotReport'),g.charts);
    }else if(g.kind==='basket'&&!network)showShootingReport($('shotReport'),g.attempts);
    spectator.report(g);
    if(g.kind==='race'&&!network&&!g.cancelled)raceReview($('raceReview'),me);
    fill('cupBack',next?'退出本局':'返回校园');fill('cupGo',next?time(g.left)+' 秒后继续':network?'重新组队':'再来一局');
    $('cupGo').disabled=next;
  }
  function tags(markers,camera){
    for(const el of labels)el.hidden=true;
    if(!markers)return;
    camera.updateMatrixWorld();
    for(const {index,point} of markers){
      const distance=point.distanceTo(camera.position);
      if(distance>78)continue;
      point.project(camera);
      if(point.z<0||point.z>1||Math.abs(point.x)>.97||Math.abs(point.y)>.86)continue;
      const el=labels[index];
      el.hidden=false;el.style.transform='translate('+((1+point.x)*innerWidth/2)+'px,'+((1-point.y)*innerHeight/2)+'px) translate(-50%,-100%)';
    }
  }
  function live(g,me,art,camera,now,command={x:0,y:0}){
    if(view!=='play')tab('play');
    spectator.watch(g,me);
    if(g.kind==='rush'){
      if(role!=='rush'){
        dialog.dataset.role=role='rush';tags(null,camera);
        for(const part of ['Map','Actions','Next','Meter','Release','MoveHelp','SkipWatch','CourtView','Countdown'])show('cup'+part,false);
        show('rushHUD',true);
      }
      const together=g.sprint&&g.phase==='live';
      show('rushRunInfo',!!together);runners(g.sprint,me,now);
      if(g.sprint)tags(art.markers,camera);
      rushHUD(g,me,small());return;
    }
    const race=g.kind==='race',basket=g.kind==='basket',seek=me.seeker,prep=g.phase==='cover',ready=g.phase==='ready';
    const next=basket?'basket':race?'race':me.found?'watch':seek?'seek':'hide';
    if(next!==role){
      show('rushHUD',false);
      role=next;dialog.dataset.role=role;
      const actions=basket?[[CircleDot,'投篮','E'],[Hand,'假投','Q'],[Shuffle,'变向','F']]:seek?[[ScanSearch,'检查','E'],[Radio,'听声','Q']]:[[Shuffle,'变身','E'],[RotateCw,'旋转','Q'],[LockKeyhole,'定住','F']];
      show('cupActions',basket||!race&&!me.found);
      actionButtons.forEach((b,i)=>{
        const opt=actions[i];b.hidden=!opt;b.disabled=false;b.classList.remove('available','recovering');
        b.style.removeProperty('--remaining');
        if(opt)b.innerHTML=svg(opt[0])+'<span>'+opt[1]+'</span><kbd>'+opt[2]+'</kbd>';
      });
      show('cupSpots',!!g.contest);
      show('cupStamina',basket&&!g.contest);show('cupMoveHelp',basket&&!g.contest);show('cupRelease',false);
      show('cupMap',race);show('cupMeter',race);show('cupNext',race);show('cupCourtView',basket);
      show('cupSteer',race);show('cupPedals',race);show('cupStick',!g.contest&&(basket||!race&&!me.found));
    }
    const blind=seek&&(prep||ready);
    show('cupCountdown',ready||blind||g.phase==='live'&&g.elapsed<.78);
    $('cupCountdown').classList.toggle('cupBlind',!!blind);
    fill('cupCountTitle',blind?'寻找者 · 等待大家藏好':basket?basketVenueLabel(g.court)+(g.contest?' · 五点三分赛':g.practice?' · 单人练习':' · 1 对 1'):race?'中央大道 · '+g.laps+' 圈':seek?'寻找者':'躲藏者');
    fill('cupCount',ready||prep?time(g.left):g.contest?'左底角':basket?'开球！':race?'出发！':seek?'开始搜寻':'藏好！');
    show('cupSkip',!network&&seek&&prep);
    if(!basket)fill('cupExplain',blind?'搜寻开始前，看不见其他人的位置。':controls(g,me));
    show('cupSkipWatch',!network&&g.phase==='live'&&(race?me.finish:me.found));
    fill('cupTime',race?stamp(me.finish||g.elapsed):Math.floor(time(g.left)/60)+':'+String(time(g.left)%60).padStart(2,'0'));
    $('cupClock').classList.toggle('cupUrgent',g.phase==='live'&&g.left<=10);
    if(!basket)fill('cupHint',me.found&&!race?'观战中 · 未找到的同学已隐藏':controls(g,me));
    tags(art.markers,camera);
    if(basket){
      basketballHUD(g,me,art,command,actionButtons);
    }else if(race){
      fill('cupMeterUnit','km/h');
      const order=g.players.slice().sort(rankRace),rank=order.findIndex(x=>x.index===me.index)+1;
      fill('cupPlace','第 '+minLap(me.d,g.laps)+' / '+g.laps+' 圈　·　计时门 '+me.gate+' / '+gates.length*g.laps);
      fill('cupStatus','第 '+rank+' 名 / '+order.filter(p=>!p.out).length);
      fill('cupKmh',Math.round(Math.abs(me.speed)*3.6));fill('cupEnergy','加速　'+Math.round(me.energy)+' %');
      meter.style.transform='scaleX('+me.energy/100+')';
      $('cupMeter').classList.toggle('boosting',me.boost);
      const gate=gates[me.gate%gates.length],distance=gate.d+lap*Math.floor(me.gate/gates.length)-me.d;
      const turn=advice(me.d,me.speed);
      if(lastArrow!==turn){
        $('cupNext').firstElementChild.innerHTML=svg(turn===0?ArrowUp:turn>0?ArrowLeft:ArrowRight);lastArrow=turn;
      }
      const label=gate.d===lap&&me.gate+1<g.laps*gates.length?'下一圈':gate.label;
      $('cupNext').lastElementChild.textContent=turn?(turn>0?'左转':'右转')+' · 弯前减速':label+'　'+Math.max(0,Math.ceil(distance))+' m';
      show('cupNext',!me.finish);
      if(now-lastMap>64){drawMap(g,me);lastMap=now}
      fill('cupPrompt',me.finish?'已冲线　'+stamp(me.finish)+' · 等待其他选手 '+time(g.left)+' 秒':
        me.bump?'擦碰护栏':me.flash?'加速带 · 能量补充':gateMessage(me,g.elapsed)||(g.finishGrace||g.left<11?'还剩 '+time(g.left)+' 秒':''));
    }else{
      const remaining=g.players.filter(p=>!p.out&&!p.seeker&&!p.found).length;
      fill('cupPlace','图书馆南广场  /  '+(prep?'准备藏身':me.found?'观战中':seek?'寻找者':'躲藏者'));
      fill('cupStatus',seek||me.found?'还剩 '+remaining+' 人':forms[me.form]+(me.locked?' · 已定住':''));
      if(seek){
        actionButtons[0].disabled=me.wait>0;
        actionButtons[0].querySelector('span').textContent=me.wait?me.wait.toFixed(1)+'s':'检查';
        actionButtons[1].disabled=me.scan>0;
        actionButtons[1].querySelector('span').textContent=me.scan?time(me.scan)+'s':'听声';
      }else actionButtons[2].querySelector('span').textContent=me.locked?'解除':'定住';
      fill('cupPrompt',me.signalTime?me.signal:me.found?'':seek?art.target?'检查黄圈内的物件':'靠近物件 · 听声辨位':prep?'找个地方藏好':'');
    }
  }
  return {dialog,setup,lobby,invitation,summary,pause,live,powerChoice,dueling:()=>tab('duel'),
    get view(){return view},
    error(text){fill('cupProblem',text)},
    start(g){
      spectator.reset();
      dialog.toggleAttribute('data-shared-court',!!g.localPair);
      dialog.toggleAttribute('data-three',!!g.contest);
      delete $('cupSpots').dataset.key;
      role='';lastMap=-Infinity;
      if(g.sprint)for(const p of g.sprint.team){
        const el=labels[p.seat];el.textContent=p.name;el.style.borderColor=runnerColor(p.seat);
      }
      else for(const p of g.players){
        const el=labels[p.index];el.textContent=p.name;el.style.borderColor=swatch(p.index);
      }
    },
    intermission(g){fill('cupGo',time(g.left)+' 秒后继续')}
  };
}
function minLap(d,n){return Math.min(n,1+Math.floor(Math.max(0,d)/lap))}
const route=Array.from({length:240},(_,i)=>roadPoint(i*lap/240));
function drawMap(g,me){
  const c=$('cupMap').getContext('2d');
  const dot=d=>[28+(d.z-380)*1.255,116-(d.x-30)*1.16];
  c.clearRect(0,0,480,240);
  c.beginPath();
  for(const [i,p] of route.entries())if(!i)c.moveTo(...dot(p));else c.lineTo(...dot(p));
  c.closePath();c.lineJoin='round';c.strokeStyle='#fdf3ddba';c.lineWidth=11;c.stroke();
  c.fillStyle='#f9c56e';
  for(const gate of gates){
    const [x,y]=dot(roadPoint(gate.d));c.fillRect(x-6,y-6,12,12);
  }
  for(const p of [...g.players.filter(p=>p.index!==me.index),me]){
    if(p.out)continue;
    const [x,y]=dot(roadPoint(p.d,p.lane));
    c.beginPath();c.arc(x,y,p===me?13:9,0,Math.PI*2);c.fillStyle=swatch(p.index);
    c.fill();c.strokeStyle=p===me?'white':'#0c3132';c.lineWidth=p===me?5:3;c.stroke();
  }
}

function basketballHUD(g,me,art,input,buttons){
  if(g.localPair&&g.ball.owner===1){
    me=g.players[1];input=g.inputs[1];
    art={...art,meter:art.rivalMeter,rivalX:art.meter?.x};
  }
  const touch=small(),other=g.players[1-me.index],b=g.ball,own=me.hasBall;
  const live=g.phase==='live',loose=b.mode==='loose',mine=b.owner===me.index;
  const shooting=b.mode==='shot'&&mine,attack=own||shooting||!loose&&g.practice;
  const kind=own?basketShot(me):'jump',skill=basketMove(me,input),motion=me.motion;
  const shot=kind==='layup'?'三步上篮':kind==='float'?'跑动抛投':basketPoints(me.x,me.z)===3?'三分区':'两分区';
  const range=Math.hypot(me.x,me.z-basketCourt.hoopZ).toFixed(1)+' m';
  const signal=g.signalAt>g.elapsed-1.07&&g.signal!=='开始！'?g.signal:'';
  const status=own?shot+'　'+range:loose?'争抢篮板':shooting?'投篮中':me.stun?'失去平衡':'防守';
  fill('cupPlace',g.contest?spotTitle(g):basketVenueLabel(g.court)+(g.practice?'　/　单人练习':touch?' · '+g.target+' 分制':'　/　1 对 1　·　'+g.target+' 分制'));
  fill('cupStatus',g.localPair?'1P　'+g.players[0].points+' : '+g.players[1].points+'　2P':g.contest?me.points+' 分　'+(goldBall(g.contest.index)?'金球 ×2':'进 '+me.made+' 球'):g.practice?me.points+' 分　'+me.made+' / '+me.shots+' 命中':
    '我　'+me.points+'  :  '+(other?.points??0)+'　'+(other?.bot?'人机':other?.name||'对手'));
  const setting=motion==='set',green=shooting&&b.grade==='green'&&b.t<.99;
  const call=g.localPair&&signal&&!/^[12]P/.test(signal)&&mine?me.name+' · '+signal:signal&&!mine&&b.mode==='shot'&&!b.scored?'对手 · '+signal:signal;
  fill('cupPrompt',g.contest?spotPrompt(g)||(touch&&live?'按住投篮 · 绿区松手':''):!live?'':setting?'绿区松手':call||moveName[motion]||status);
  $('cupPrompt').classList.toggle('perfect',green);
  show('cupRelease',!!art.meter&&(setting||green&&b.t<.42));
  if(!$('cupRelease').hidden){
    const meter=$('cupRelease'),{x,y}=art.meter;
    const px=(1+x)*innerWidth/2,py=(1-y)*innerHeight/2;
    const dx=(x>.64||x>-.64&&art.rivalX>x?-1:1)*Math.max(34,Math.min(84,innerHeight*.085));
    meter.style.left=Math.max(15,Math.min(innerWidth-15,px+dx))+'px';
    meter.style.top=Math.max(78,Math.min(innerHeight-89,py))+'px';
    meter.style.setProperty('--charge',100*(green?perfectCharge:me.mt/duration.set)+'%');
    meter.classList.toggle('perfect',green||me.mt>=greenWindow.start&&me.mt<=greenWindow.end);
  }
  fill('cupHint',g.contest?'按住 E 蓄力　·　绿区松手　·　自动换位':'WASD 移动　Shift 冲刺　空格 急停');
  const tip=loose?'靠近落点 · E 跳抢篮板':attack?'长按 E 绿区松手　A / D + F 变向　W + F 转身　S + F 后撤':
    '贴近抢断 · 对准出手时机封盖';
  fill('cupMoveHelp',tip);
  const overview=!!art.overview,view=$('cupCourtView');
  if(view.getAttribute('aria-pressed')!==String(overview)||view.dataset.active!==String(overview)){
    view.setAttribute('aria-pressed',String(overview));view.dataset.active=String(overview);
    view.querySelector('span').textContent=overview?'跟随视角':'半场总览';
  }
  if(g.localPair)return;
  const gauge=$('cupStamina');
  fill('cupPace',me.tired?'回气':me.boost?'冲刺':'体力');
  gauge.classList.toggle('low',me.tired||me.energy<19);
  gauge.classList.toggle('fast',me.boost);
  gauge.querySelector('u').style.transform='scaleX('+me.energy/100+')';
  const queued=dribbleMoves.includes(motion)&&duration[motion]-me.mt<=.23;
  function button(index,label,ok,highlight=false,wait=0){
    const btn=buttons[index],text=btn.querySelector('span');
    if(text.textContent!==label)text.textContent=label;
    btn.disabled=!live||!ok||!!me.stun;
    btn.classList.toggle('available',!btn.disabled&&highlight);
    btn.classList.toggle('recovering',wait>0);
    if(wait>0)btn.style.setProperty('--remaining',Math.min(100,wait*100)+'%');
  }
  if(g.contest){
    spotMeter($('cupSpots'),g);
    const money=goldBall(g.contest.index);
    buttons[1].hidden=buttons[2].hidden=true;
    button(0,setting?'松手':own?money?'投金球':'投篮':b.mode==='rack'?'接球':'出手中',own&&(!motion||setting),money);
    return;
  }
  const finish=own&&kind!=='jump';
  button(0,setting?'松手':loose?'篮板':!attack?'封盖':finish?(kind==='layup'?'上篮':'抛投'):'投篮',
    !me.cooldown&&(own?(!motion||queued||setting):!motion&&!mine&&!b.scored&&me.energy>=(loose?8:16)),
    finish||loose||!mine&&b.mode==='shot',me.cooldown);
  const slam=canDunk(me);
  button(1,slam?'扣篮':attack?'假投':'抢断',slam||!motion&&(own?!me.skill:!attack&&!loose&&!me.cooldown),slam,slam?0:attack?me.skill:me.cooldown);
  button(2,attack?(own?moveName[skill.key]:'变向'):'滑步',!motion&&b.mode==='held'&&!me.skill&&me.energy>=skill.cost,false,me.skill);
  $('cupStick').classList.toggle('sprinting',me.boost);
}
