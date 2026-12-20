import {createElement,Gamepad2,X,Pause,Clock3,Flag,ChevronRight,ChevronLeft,ArrowRight,ArrowLeft,ArrowUp,
  ScanSearch,RotateCw,Shuffle,LockKeyhole,Check,Radio,Trophy,Zap,FastForward} from 'lucide';
import css from './party.css';
import {hideArt,raceArt,duelArt} from './posters.js';
import {icon} from '../duel/icons.js';
import {schools,getSchool,controlBonus} from '../duel/powers.js';
import {titles,standings,stamp} from './match.js';
import {rankRace,lap,roadPoint,advice,gates,paints} from './circuit.js';
import {forms} from './square.js';

const $=id=>document.getElementById(id);
const svg=key=>createElement(key).outerHTML;
const fill=(id,value)=>{const el=$(id);if(el.textContent!==String(value))el.textContent=value};
const show=(id,on)=>{$(id).hidden=!on};
const time=n=>Math.max(0,Math.ceil(n));
const swatch=i=>'#'+paints[i].toString(16).padStart(6,'0');
const small=()=>matchMedia('(any-pointer:coarse),(max-width:820px)').matches;

export function partyBoard(network){
  const sheet=document.createElement('style');sheet.textContent=css;document.head.append(sheet);
  const shortcut=(id,key,label,mark)=>'<button id="'+id+'" aria-keyshortcuts="'+key+'" aria-haspopup="dialog" aria-label="'+label+'" title="'+label+' · '+key+'">'+mark+'<span>'+label+'</span><kbd>'+key+'</kbd></button>';
  $('pause').insertAdjacentHTML('beforebegin','<div id="arenaDock" role="group" aria-label="校园比赛">'+
    shortcut('quickParty','O','大乱斗',svg(Gamepad2))+shortcut('quickDuel','Z','异能对决',icon('swords'))+'</div>');
  $('keyOverview').insertAdjacentHTML('afterend','<button class="action" id="partyMenu" aria-haspopup="dialog" aria-keyshortcuts="O">'+svg(Gamepad2)+'九龙湖大乱斗<kbd>O</kbd></button>');
  if(network){
    $('roomRoster').insertAdjacentHTML('beforebegin','<button id="partyChat">'+svg(Gamepad2)+'<span>九龙湖大乱斗</span></button>');
    $('roomButton').insertAdjacentHTML('afterend','<button id="partyInvite" hidden>'+svg(Flag)+'<span></span>'+svg(ChevronRight)+'</button>');
  }
  const dialog=document.createElement('dialog');dialog.id='party';dialog.setAttribute('aria-label','九龙湖大乱斗');
  const option=(attr,value,text)=>'<button data-'+attr+'="'+value+'">'+text+'</button>';
  dialog.innerHTML=`
   <div id="cupBoard">
    <div class="cupHeading">
     <div><small>${svg(Gamepad2)}<span id="cupCategory"></span></small><h2 id="cupTitle">九龙湖大乱斗</h2></div>
     <button data-action="exit" aria-label="退出大乱斗">${svg(X)}</button>
    </div>
    <div id="cupSetup">
      <div class="cupPosters">
       <button data-mode="hide">${hideArt}<span class="cupTag">01</span>
         <strong>校园躲猫猫</strong><small>图书馆南广场 · 限时搜寻</small><i>${svg(Check)}</i></button>
       <button data-mode="race">${raceArt}<span class="cupTag">02</span>
         <strong>中央大道赛车</strong><small>南门环线 · ${Math.round(lap)} 米 / 圈</small><i>${svg(Check)}</i></button>
       <button data-mode="duel">${duelArt}<span class="cupTag">03</span>
         <strong>异能对决</strong><small>湖畔石坪 · ${network?'好友 1 对 1':'单人挑战'}</small><i>${svg(Check)}</i></button>
      </div>
      <button data-mode="cup">${svg(Trophy)}<b>双项连赛</b><span>躲猫猫　+　赛车</span><i>${svg(Check)}</i></button>
      <div class="cupChoice" id="cupRole"><b>我的身份</b>${option('seeker',0,'寻找者')}${option('seeker',1,'躲藏者')}</div>
      <div class="cupChoice" id="cupLaps"><b>比赛圈数</b>${option('laps',1,'一圈')}${option('laps',2,'两圈')}</div>
      <p id="cupRules"></p><div id="cupBest"></div>
    </div>
    <div id="cupReady"><p id="cupRoomInfo"></p><div id="cupTeam"></div></div>
    <div id="cupPower" hidden>
      <div id="cupSchools" role="group" aria-label="选择本场异能">${schools.map(s=>'<button data-power="'+s.id+'" style="--ink:'+s.color+'">'+icon(s.id)+s.name+'</button>').join('')}</div>
      <div id="cupMoves"></div>
    </div>
    <div id="cupSummary"><p id="cupSummaryInfo"></p><div id="cupStandings"></div></div>
    <div id="cupBreak"><p id="cupBreakText"></p><div id="cupKeys"></div></div>
    <p id="cupProblem" role="status"></p>
    <div id="cupFooter"><button id="cupBack" data-action="back">返回校园</button><button id="cupGo" data-action="go"></button></div>
   </div>
   <div id="cupPlay" hidden>
    <div id="cupLook"></div><div id="cupTags"></div>
    <div id="cupHUD">
     <div id="cupBadge"><small id="cupPlace"></small><strong id="cupStatus"></strong></div>
     <div id="cupClock">${svg(Clock3)}<b id="cupTime"></b></div>
     <button id="cupPause" data-action="pause" aria-label="比赛菜单">${svg(Pause)}</button>
    </div>
    <div id="cupNext"><i></i><span></span></div>
    <canvas id="cupMap" width="480" height="240" aria-label="赛道位置"></canvas>
    <div id="cupMeter"><span><strong id="cupKmh">0</strong> km/h</span><i><u></u></i><small id="cupEnergy"></small></div>
    <div id="cupPrompt" aria-live="polite"></div>
    <button data-action="finish" id="cupSkipWatch" hidden>${svg(FastForward)}跳过观战</button>
    <div id="cupHint"></div>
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
  const actionButtons=[...$('cupActions').children];
  const labels=Array.from({length:6},()=>$('cupTags').appendChild(document.createElement('span')));
  const meter=$('cupMeter').querySelector('u');
  let view='',role='',lastArrow=null,lastMap=-Infinity;
  function tab(next,title='',category=''){
    view=next;dialog.dataset.view=next;
    const live=next==='play';
    show('cupPower',false);show('cupBoard',!live&&next!=='duel');show('cupPlay',live);
    if(next==='duel')return;
    if(live){dialog.focus({preventScroll:true});return}
    for(const id of ['Setup','Ready','Summary','Break'])show('cup'+id,next===id.toLowerCase());
    fill('cupTitle',title);fill('cupCategory',category);
    fill('cupProblem','');$('cupGo').disabled=false;
    $('cupBoard').scrollTop=0;
  }
  function powerChoice(id){
    show('cupPower',true);
    for(const b of $('cupSchools').children)b.setAttribute('aria-pressed',String(b.dataset.power===id));
    const s=getSchool(id);
    fill('cupMoves',s.moves.map((m,i)=>(i+1)+' '+m.name).join('　·　'));
  }
  function setup(config,record){
    const {mode,laps,seeker,power}=config,duel=mode==='duel';
    if(view!=='setup')tab('setup','九龙湖大乱斗');
    fill('cupCategory',duel?(network?'好友房   /   1 对 1':'单人赛   /   挑战人机'):
      network?'好友房   /   2 – 6 人':'单人赛   /   3 位电脑对手');
    fill('cupProblem','');$('cupGo').disabled=false;
    for(const attr of ['mode','seeker','laps']){
      for(const b of dialog.querySelectorAll('[data-'+attr+']'))b.setAttribute('aria-pressed',String(b.dataset[attr]===String(config[attr])));
    }
    show('cupRole',mode==='hide'||mode==='cup');show('cupLaps',mode==='race');
    show('cupPower',false);
    if(duel&&network?.duel)powerChoice(power);
    const hide=seeker?'变成单车、长椅、盆栽或分类箱。准备 12 秒，躲过接下来的 85 秒就赢了。':
      '等大家藏好，85 秒内找出所有伪装。靠近后检查黄圈里的物件，猜错要等 2.5 秒。';
    fill('cupRules',duel?(network?'选定你的异能后发起约战。双方各选一种，三局两胜。':
      '六种异能任选一种，三局两胜。控制后接金边招式，命中额外增伤 '+controlBonus+'%。'):
      mode==='race'?'自动循弯，左右选线超车。压过蓝绿色加速带补充能量，弯前收油避免撞栏。':
      mode==='cup'?'先玩躲猫猫，休息 8 秒再跑一圈。两场各 100 分，按总分排名。':hide);
    const best=record['lap'+laps];
    fill('cupBest',mode==='race'&&best?'个人最佳　'+stamp(best):'');
    fill('cupBack','返回校园');fill('cupGo',duel?(network?'发起约战':'选择异能'):network?'发起邀请':'开始比赛');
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
    if(available)$('partyInvite').querySelector('span').textContent=titles[table.mode]+' · 加入';
    $('partyChat').querySelector('span').textContent=!table?'九龙湖大乱斗':titles[table.mode]+(table.underway?' · 进行中':' · 查看邀请');
  }
  function lobby(t,power){
    const host=t.host===network.self,joined=t.index!==-1;
    const duel=t.mode==='duel',full=duel&&!joined&&t.names.length===2;
    tab('ready',titles[t.mode],t.underway?'比赛进行中':duel?'好友约战   /   已就位 '+t.names.length+' 人，共 2 人':'好友房   /   '+t.names.length+' 人已加入');
    if(duel&&!joined&&!t.underway&&!full)powerChoice(power);
    fill('cupRoomInfo',t.underway?'这一局已开赛，下一局再一起玩吧。':full?'两位选手已就位，可先返回校园。':
      duel?(!joined?'选好异能后加入，整场固定。':!host?'双方已就位，等待发起人开赛。':
        t.names.length===2?'双方已就位。对决期间打开菜单仍会计时。':'约战已发出，等一位好友加入。'):
      !joined?'加入后由发起人统一开赛。':host?
      (t.names.length<2?'邀请已发给房间里的好友，至少两人才能开赛。':t.mode==='race'?'可以开赛了，也可以再等几位朋友。':
        '可以开赛了。想轮换的话，点名字旁的按钮指定寻找者。'):'等待发起人开赛…');
    $('cupTeam').replaceChildren();
    t.names.forEach((name,i)=>{
      const row=document.createElement('div');
      const role=duel?getSchool(t.powers[i]).name:t.mode==='race'?'赛车手':t.seeker===i?'寻找者':'躲藏者';
      row.textContent=name+(i===t.index?'（我）':'')+'　·　'+role+(i===0?'　/　发起人':'');
      if(host&&!t.underway&&!duel&&t.mode!=='race'&&i!==t.seeker&&t.ids?.[i]!=null){
        const button=document.createElement('button');
        button.textContent='设为寻找者';button.dataset.choose=i;
        button.setAttribute('aria-label','设'+name+'为寻找者');
        row.append(button);
      }
      $('cupTeam').append(row);
    });
    fill('cupBack',joined?'退出组队':'返回校园');
    fill('cupGo',t.underway?'进行中':full?'已满员':!joined?duel?'接受约战':'加入比赛':host?duel?'开始对决':'开始比赛':'已准备');
    $('cupGo').disabled=t.underway||full||joined&&(!host||t.names.length<2);
  }
  function controls(g,p){
    if(g.kind==='race')return small()?'左手转向，右手长按油门，闪电加速。':'W 油门　S 倒车　A / D 转向　空格刹车　Shift 加速';
    if(small())return p.seeker?'左手移动，拖动画面，检查黄圈内的物件。':'摇杆移动，拖动画面观察四周。';
    return 'WASD 移动　拖动或 ← → 转镜头　Shift 加速';
  }
  function pause(g,me){
    tab('break',network?'比赛菜单':'比赛暂停',titles[g.kind]);
    fill('cupBreakText',network?'好友房继续计时，退出将放弃本局。':'比赛计时已暂停。返回校园后，会回到开赛前的位置。');
    fill('cupKeys',controls(g,me)+(g.kind==='hide'?(me.seeker?'　E 检查　Q 听声辨位':'　E 变身　Q 旋转　F 定住'):''));
    fill('cupBack','退出本局');fill('cupGo','继续比赛');
  }
  function summary(g,me,best){
    const next=g.phase==='break',sorted=standings(g);
    tab('summary',g.cancelled?'本局已结束':next?'下一场 · 中央大道赛车':g.mode==='cup'?'双项总成绩':g.kind==='race'?'冲线成绩':
      g.players.some(p=>!p.out&&!p.seeker&&!p.found)?'躲藏者胜利':'寻找者胜利',titles[g.mode]+'   /   '+(next?'中场休息':'赛后结算'));
    fill('cupSummaryInfo',g.cancelled?'参赛人数不足或寻找者离开了，本局不计成绩。':
      (best?'刷新个人最佳！　':'')+(me.results.at(-1)?.summary||'')+(g.mode==='cup'&&!next?'　·　合计 '+me.points+' 分':''));
    $('cupStandings').replaceChildren();
    if(!g.cancelled)for(const p of sorted){
      const row=document.createElement('div');
      const n=document.createElement('b'),who=document.createElement('div'),pts=document.createElement('strong');
      n.textContent=p.out?'–':sorted.findIndex(x=>!x.out&&x.points===p.points)+1;
      const name=document.createElement('b');name.textContent=p.name+(p===me?' · 我':p.bot?' · 电脑':'');
      who.append(name);
      for(const r of p.results){
        const small=document.createElement('small');small.textContent=r.summary+(g.mode==='cup'?'　+'+r.pts:'');who.append(small);
      }
      pts.textContent=p.out?'退出':p.points+' 分';
      row.append(n,who,pts);row.classList.toggle('cupMe',me===p);$('cupStandings').append(row);
    }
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
  function live(g,me,art,camera,now){
    if(view!=='play')tab('play');
    const race=g.kind==='race',seek=me.seeker,prep=g.phase==='cover',ready=g.phase==='ready';
    const next=race?'race':me.found?'watch':seek?'seek':'hide';
    if(next!==role){
      role=next;dialog.dataset.role=role;
      const actions=seek?[[ScanSearch,'检查','E'],[Radio,'听声','Q']]:[[Shuffle,'变身','E'],[RotateCw,'旋转','Q'],[LockKeyhole,'定住','F']];
      show('cupActions',!race&&!me.found);
      actionButtons.forEach((b,i)=>{
        const opt=actions[i];b.hidden=!opt;
        if(opt)b.innerHTML=svg(opt[0])+'<span>'+opt[1]+'</span><kbd>'+opt[2]+'</kbd>';
      });
      show('cupMap',race);show('cupMeter',race);show('cupNext',race);
      show('cupSteer',race);show('cupPedals',race);show('cupStick',!race&&!me.found);
    }
    const blind=seek&&(prep||ready);
    show('cupCountdown',ready||blind||g.phase==='live'&&g.elapsed<.78);
    $('cupCountdown').classList.toggle('cupBlind',!!blind);
    fill('cupCountTitle',blind?'寻找者 · 等待大家藏好':race?'中央大道 · '+g.laps+' 圈':seek?'寻找者':'躲藏者');
    fill('cupCount',ready||prep?time(g.left):race?'出发！':seek?'开始搜寻':'藏好！');
    show('cupSkip',!network&&seek&&prep);
    fill('cupExplain',blind?'搜寻开始前，看不见其他人的位置。':controls(g,me));
    show('cupSkipWatch',!network&&g.phase==='live'&&(race?me.finish:me.found));
    fill('cupTime',race?stamp(me.finish||g.elapsed):Math.floor(time(g.left)/60)+':'+String(time(g.left)%60).padStart(2,'0'));
    $('cupClock').classList.toggle('cupUrgent',g.phase==='live'&&g.left<=10);
    fill('cupHint',me.found&&!race?'观战中 · 拖动画面转动视角':controls(g,me));
    tags(art.markers,camera);
    if(race){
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
        me.bump?'擦碰护栏':me.flash?'加速带 · 能量补充':g.finishGrace||g.left<11?'还剩 '+time(g.left)+' 秒':'');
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
      role='';lastMap=-Infinity;
      for(const p of g.players){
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
