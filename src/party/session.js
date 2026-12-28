import {official,inMeet} from '../field-day/model.js';
import {partyBoard} from './board.js';
import {rematchPanel} from './rematch.js';
import {controls} from './controls.js';
import {modes,solo,stepMatch,setInput,tick,skipCover,skipSpectating,freshInput,concealHiders} from './match.js';
import {basketSolo,stepBasket,setBasketInput,basketTick,freshBasketInput,validBasketVenue} from './basket.js';
import {squareArt} from './square-art.js';
import {raceArt} from './circuit-art.js';
import {splitsKey,validSplits,beginSplits,finishSplits} from './splits.js';
import {basketArt} from './basket-art.js';
import {rushSolo,rushInput,stepRush,rushTick} from './rush.js';
import {runningPace,finishRun} from './rush-pace.js';
import {rushTape} from './rush-replay.js';
import {rushReview} from './rush-review.js';
import {validSprint,sprintClient} from './sprint.js';
import {sprintMotion} from './sprint-motion.js';
import {rushArt} from './rush-art.js';
import {duration,releaseAt} from './basket-moves.js';
import {validImpact} from './basket-audio.js';
import {spotKey,ceiling} from './three-point.js';
import {practiceKey} from './basket-report.js';
import {courtID} from './basket-pair.js';
import {versusRecord,pairNote} from '../together.js';
import {validPower} from '../duel/versus.js';
import {schools,campusSchools} from '../duel/powers.js';

const $=id=>document.getElementById(id);
const tips={relay:'草坪正在传接飞盘，请稍后再约战。',dorm:'宿舍牌桌还在进行中，等散桌后再约战。',host:'只有发起人可以安排比赛。',few:'再等一位好友加入。',running:'这局已开始，请等待下一局。',invalid:'选项无效，请重新选择。',
  timeout:'两分钟内未开赛，邀请已过期。',expired:'邀请已过期。',short:'人数不足或寻找者离开，本局结束。',cancel:'发起人已取消邀请。',
  full:'这场对决的两个席位都已有人。',draw:'加时 30 秒仍平手，本场结束。',sync:'对决同步中断，请重新约战。'};
export function restoreRecords(data){
  const out={};
  for(const [key,limit] of [['hideBest',100],['cupBest',200]]){
    const n=data?.[key];
    if(Number.isSafeInteger(n)&&n>0&&n<=limit)out[key]=n;
  }
  for(const key of ['threeGym','threeOutdoor']){
    if(Number.isSafeInteger(data?.[key])&&data[key]>0&&data[key]<=ceiling)out[key]=data[key];
  }
  for(const key of ['shootGym','shootOutdoor']){
    if(Number.isSafeInteger(data?.[key])&&data[key]>0&&data[key]<=100)out[key]=data[key];
  }
  for(const key of ['lap1','lap2']){
    const n=data?.[key];
    if(Number.isFinite(n)&&n>=20&&n<=170)out[key]=n;
  }
  for(const laps of [1,2]){
    const key=splitsKey(laps);
    if(validSplits(data?.[key],laps))out[key]=data[key].slice();
  }
  for(const key of ['rushNormal','rushLate']){
    const n=data?.[key];
    if(Number.isFinite(n)&&n>=50&&n<=240)out[key]=n;
    const score=data?.[key+'Score'];
    if(Number.isSafeInteger(score)&&score>0&&score<=100000)out[key+'Score']=score;
  }
  return out;
}
function validState(g,i){
  if(!g||!modes.includes(g.mode)||!['hide','race','basket'].includes(g.kind)||!['ready','cover','live','break','end'].includes(g.phase)||
    !Array.isArray(g.players)||g.players.length<2||g.players.length>6||!Number.isInteger(i)||!g.players[i]||
    !Number.isInteger(g.seed)||![g.left,g.elapsed].every(Number.isFinite))return false;
  if(g.kind==='basket'){
    if(g.mode!=='basket'||!['ready','live','end'].includes(g.phase)||g.players.length!==2||
      !validBasketVenue(g.court)||!validImpact(g.impact)||!g.ball||!['held','shot','loose'].includes(g.ball.mode)||
      ![g.ball.x,g.ball.y,g.ball.z,g.ball.t,g.ball.flight,g.ball.release,g.signalAt,g.impactAt].every(Number.isFinite)||
      (g.ball.mode==='shot'&&!Object.hasOwn(releaseAt,g.ball.kind))||!['','green','early','late'].includes(g.ball.grade)||
      !Number.isInteger(g.ball.owner)||(g.ball.mode==='loose'?g.ball.owner!==-1:!g.players[g.ball.owner]))return false;
    return g.players.every((p,j)=>p?.index===j&&typeof p.name==='string'&&p.name.length<=36&&
      [p.x,p.z,p.vx,p.vz,p.yaw,p.speed,p.cooldown,p.stun,p.mt,p.stride,p.beat,p.skill,p.energy].every(Number.isFinite)&&
      (p.load===undefined||Number.isFinite(p.load)&&p.load>=0&&p.load<=1)&&
      (p.motion===''||Object.hasOwn(duration,p.motion))&&[1,-1].includes(p.hand)&&[1,-1].includes(p.side)&&
      [p.points,p.shots,p.made,p.steals,p.blocks,p.rebounds].every(Number.isInteger)&&Array.isArray(p.results)&&
      p.results.every(r=>typeof r?.summary==='string'&&Number.isFinite(r.pts)));
  }
  if(!Number.isInteger(g.seeker)||!g.players[g.seeker]||![1,2].includes(g.laps))return false;
  const blind=g.kind==='hide'&&i===g.seeker&&(g.phase==='ready'||g.phase==='cover');
  const watching=g.kind==='hide'&&Number.isFinite(g.players[i].found)&&g.players[i].found>0&&i!==g.seeker;
  return g.players.every((p,j)=>p?.index===j&&typeof p.name==='string'&&p.name.length<=36&&
    Array.isArray(p.results)&&p.results.every(r=>typeof r?.summary==='string'&&Number.isFinite(r.pts))&&
    (g.kind==='race'?[p.d,p.lane,p.slip,p.steer,p.accel,p.speed,p.energy,p.finish].every(Number.isFinite)&&Number.isInteger(p.gate)&&p.gate>=0:
    p.seeker===(j===g.seeker)&&(blind&&j!==i||watching&&j!==i&&!p.seeker&&!p.found&&p.concealed===true||
      [p.x,p.z,p.yaw,p.speed,p.turn].every(Number.isFinite)&&[0,1,2,3].includes(p.form))));
}
// Buffer one network sample. Only visual transforms are interpolated. The
// relay owns contact, control cooldowns, time limits and the finishing order.
function smooth(a,b,t){
  if(!a||a.phase!==b.phase||a.kind!==b.kind||t>=1)return b;
  const race=b.kind==='race',basket=b.kind==='basket';
  const players=b.players.map((p,i)=>{
    const old=a.players[i];
    if(p.out||p.found||p.concealed||p.finish||!old||basket&&Math.hypot(p.x-old.x,p.z-old.z)>1.6)return p;
    const q={...p};
    if(basket&&old.motion===p.motion){
      for(const k of ['mt','speed','beat','energy'])q[k]=old[k]+(p[k]-old[k])*t;
    }
    for(const k of race?['d','lane','slip','speed']:['x','z'])if(Number.isFinite(old[k]))q[k]=old[k]+(p[k]-old[k])*t;
    if(!race&&Number.isFinite(old.yaw)){
      const d=p.yaw-old.yaw;q.yaw=old.yaw+Math.atan2(Math.sin(d),Math.cos(d))*t;
    }
    return q;
  });
  if(basket&&a.ball.mode===b.ball.mode&&a.ball.owner===b.ball.owner&&b.ball.t>=a.ball.t){
    const ball={...b.ball};
    for(const k of ['x','y','z','t'])ball[k]=a.ball[k]+(ball[k]-a.ball[k])*t;
    return {...b,players,ball,elapsed:a.elapsed+(b.elapsed-a.elapsed)*t};
  }
  return {...b,players};
}

export function partySession(ctx){
  const {scene,camera,state,network,actor,peer,online,bus,makeActor,resetInput,notify,save,sounds,redraw}=ctx;
  const board=partyBoard(network,()=>pairNote(state,courtID)),{dialog}=board;
  const review=rushReview(dialog,ctx);
  let tape=null;
  const again=network?rematchPanel($,network):null;
  const config={mode:'hide',course:'normal',order:'time',laps:1,seeker:0,basketVenue:'outdoor',basketType:'practice',power:'volt',category:'classic'};
  let pending=0,claiming=false,duelTimer,lastDuelPacket=0,pace=null,paceEnabled=true;
  const art={},hidden=new Map();
  let game=null,table=null,index=0,playing=false,acc=0,clock=0,ack=null,received=0,interval=67,lastSend=0,sprint=null;
  let lastRound=-1,lastPhase='',lastGate=0,lastFound=0,lastCount=-1,lastBump=0,flash=0,lastId=0,scan=0;
  const input=controls({dialog,live:()=>playing&&board.view==='play',pause:back,sendRun(action){
    if(!sprint)return false;
    if(game.phase==='live')send('input',{input:{moves:[action]}});
    return true;
  }});
  function send(op,body={}){
    if(op==='create'||op==='join')body={...body,privateWatch:1,rematch:1};
    if(network?.send({t:'party',op,id:table?.id||0,...body}))return true;
    board.error('暂时无法发送，请检查好友房连接。');return false;
  }
  function hide(o){
    if(!o||hidden.has(o))return;
    hidden.set(o,o.visible);o.visible=false;
  }
  function reserve(){
    hide(actor.root);hide(peer.root);
    for(const {bus:vehicle} of bus.fleet)hide(vehicle);
    for(const track of online?.tracks.values()||[])hide(track.root);
    for(const o of scene.children)if(['同学 · 日常','路边 · 停放车辆','九龙湖 · 行驶中'].includes(o.name)||o.name?.includes('篮球场 · 日常'))hide(o);
  }
  function restore(){
    review.clear();tape=null;
    again?.dismiss();
    for(const a of Object.values(art))a.hide();
    for(const [o,visible] of hidden)o.visible=visible;
    hidden.clear();
    if(playing)ctx.resize();
    playing=false;game=null;pace=null;sprint=null;ack=null;index=0;lastRound=-1;lastPhase='';input.reset();
    sounds.frame(0,clock,0,false,true);
  }
  function open(mode,venue,variant){
    if(dialog.open||ctx.blocked())return;
    for(const d of [$('panel'),online?.dialog])if(d?.open)d.close();
    if(ctx.paused())return;
    resetInput();ctx.prepare();document.body.classList.add('partyOn');
    dialog.showModal();
    if(mode==='duel'||mode==='rush'&&(!network||network.sprint)||modes.includes(mode))config.mode=mode;
    if(!network){
      if(config.basketType==='pair')config.basketType='practice';
      if(mode==='basket'&&['pair','three'].includes(variant))config.basketType=variant;
      config.first=(state.together?.[courtID]?.played||0)%2;
    }
    if(mode==='basket'&&(venue==='gym'||venue==='outdoor'))config.basketVenue=venue;
    if(network&&table)board.lobby(table,config.power,config.category);
    else board.setup(config,state.partyRecords);
    redraw();
  }
  function exit(){
    if(!dialog.open)return;
    pending++;claiming=false;clearInterval(duelTimer);
    if(board.view==='duel')ctx.duel?.cancel();
    if(table&&table.index>=0&&network?.connected)send('leave');
    restore();dialog.close();document.body.classList.remove('partyOn');resetInput();redraw();
  }
  function back(){
    if(!dialog.open)return;
    if(review.active){review.back();return}
    if(board.view==='play'){
      input.reset();board.pause(game,game.players[index]);
      if(network)send('input',{input:game.kind==='basket'?freshBasketInput():freshInput()});
      sounds.frame(0,clock,0,false,true);
    }else if(board.view==='break'){board.live(game,game.players[index],{},camera,performance.now());redraw()}
    else if(board.view==='summary'&&game?.phase!=='break'){
      if(official(game)){exit();return}
      restore();
      if(table)board.lobby(table,config.power,config.category);else board.setup(config,state.partyRecords);
    }else exit();
  }
  function start(g,i){
    tape=g.kind==='rush'?rushTape(sprint?.runs||[g],g.sprint?.slot||0):null;
    game=g;index=i;acc=0;lastSend=-Infinity;lastRound=drawn=-1;lastPhase='';lastCount=-1;clock=0;subject=null;
    reserve();
    if(g.kind==='rush')hide(scene.getObjectByName('接驳站牌 · 教八站'));
    playing=true;board.start(g);phase();redraw();
  }
  function beginSolo(seed,trace){
    const player={id:'me',name:state.names[state.gender],female:state.gender==='female'};
    if(config.mode==='rush'){
      const run=rushSolo({course:config.course,student:player,seed});
      pace=runningPace(run,trace,paceEnabled);start(run,0);
    }
    else if(config.mode==='basket')start(basketSolo({type:config.basketType,court:config.basketVenue,student:player,first:config.first}),0);
    else start(solo(config,player),0);
  }
  function leaveDuel(menu){
    again?.dismiss();
    clearInterval(duelTimer);
    if(!menu){exit();return}
    if(table)board.lobby(table,config.power,config.category);
    else board.setup(config,state.partyRecords);
    dialog.querySelector('[aria-pressed=true][data-mode]:not([hidden])')?.focus({preventScroll:true});
    redraw();
  }
  async function takeSeat(op){
    const ticket=++pending,room=table,power=config.power;
    $('cupGo').disabled=true;
    board.error('正在准备湖畔石坪…');
    try{
      await ctx.duel.prepare();
      if(ticket!==pending||!dialog.open||room!==table)return;
      board.error('');
      claiming=send(op,{mode:'duel',power});
      if(!claiming)$('cupGo').disabled=false;
    }catch{
      if(ticket===pending){board.error('擂台载入失败，请重试。');$('cupGo').disabled=false}
    }
  }
  function watchDuel(){
    lastDuelPacket=performance.now();
    duelTimer=setInterval(()=>{
      if(performance.now()-lastDuelPacket>6500){exit();notify(tips.sync)}
    },500);
  }
  function submit(){
    const view=board.view;
    if(view==='setup'){
      if(config.mode==='duel'){
        if(network)takeSeat('create');
        else if(ctx.openDuel(leaveDuel))board.dueling();
        else board.error('先结束当前活动，步行时再开始异能对决。');
      }else if(network&&config.mode==='rush')send('create',{mode:'rush',course:config.course,order:config.order});
      else if(network)send('create',config.mode==='basket'?{mode:'basket',court:config.basketVenue}:{mode:config.mode,laps:config.laps,seeker:config.seeker});
      else beginSolo();
    }else if(view==='ready'&&table){
      if(table.mode==='duel'&&table.index<0)takeSeat('join');
      else send(table.index<0?'join':'start');
    }else if(view==='break')back();
    else if(view==='summary'&&game?.phase==='end'){
      if(official(game)){exit();return}
      const previous=game.sprint?.id;
      restore();
      if(!network)beginSolo();
      else if(table)board.lobby(table,config.power,config.category);
      else {
        board.setup(config,state.partyRecords);
        if(previous)send('create',{mode:'rush',course:config.course,order:config.order,again:previous});
      }
    }
  }
  dialog.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||b.disabled||!dialog.open)return;
    const action=b.dataset.action;
    if(action==='exit'||action==='back')exit();
    else if(claiming)return;
    else if(action==='pause')back();
    else if(action==='pace'&&pace&&['break','summary'].includes(board.view)){
      paceEnabled=game.paceEnabled=!paceEnabled;
      b.setAttribute('aria-pressed',String(paceEnabled));
    }
    else if(action==='retry'&&!network&&game?.kind==='rush'&&['break','summary'].includes(board.view)){
      const seed=game.seed,trace=pace.reference();
      restore();beginSolo(seed,trace);
    }
    else if(action==='go')submit();
    else if(b.dataset.powerCategory&&!$('cupPower').hidden){
      pending++;config.category=b.dataset.powerCategory;
      const list=config.category==='campus'?campusSchools:schools;
      if(!list.some(s=>s.id===config.power))config.power=list[0].id;
      board.powerChoice(config.power,config.category);board.error('');$('cupGo').disabled=false;
    }
    else if(b.dataset.power&&!$('cupPower').hidden){
      pending++;config.power=b.dataset.power;
      board.powerChoice(config.power);board.error('');$('cupGo').disabled=false;
    }
    else if(action==='skip'&&!network&&game)skipCover(game);
    else if(action==='finish'&&!network&&game){skipSpectating(game);phase()}
    else if(board.view==='ready'&&table&&'choose' in b.dataset){
      send('choose',{player:table.ids[b.dataset.choose]});
    }
    else if(board.view==='setup'){
      for(const k of ['mode','laps','seeker','basketVenue','basketType','course','order'])if(k in b.dataset){
        pending++;
        config[k]=['mode','basketVenue','basketType','course','order'].includes(k)?b.dataset[k]:Number(b.dataset[k]);
        sounds.confirm();board.setup(config,state.partyRecords);
      }
    }
  });
  $('partyMenu').onclick=$('quickParty').onclick=()=>open();
  if(network)$('partyInvite').onclick=$('partyChat').onclick=open;
  function inactive(){
    if(review.active){review.pause();return}
    if(!dialog.open||board.view!=='play')return;
    input.reset();
    if(network)send('input',{input:game?.kind==='basket'?freshBasketInput():freshInput()});else back();
  }
  addEventListener('blur',inactive);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)inactive()});
  network?.listenParty(m=>{
    if(m.op==='rematch'){again.receive(m);return}
    if(m.op==='disconnect'){
      again.hide();
      table=null;board.invitation(null);exit();return;
    }
    if(m.op==='room'){
      const duel=m.mode==='duel'&&network.duel;
      const rush=m.mode==='rush'&&network.sprint&&validSprint(m);
      if(!duel&&!rush&&!modes.includes(m.mode)||!Number.isInteger(m.id)||!Array.isArray(m.names)||!m.names.every(n=>typeof n==='string')||
        !Number.isInteger(m.index)||m.index< -1||m.index>=m.names.length)return;
      if(m.mode==='basket'&&m.court!==undefined&&!validBasketVenue(m.court))return;
      if(duel&&(!Array.isArray(m.powers)||m.powers.length!==m.names.length||m.powers.length>2||!m.powers.every(validPower)||
        m.underway&&(m.names.length!==2||!Array.isArray(m.female)||m.female.length!==2)))return;
      const replay=m.rematchOf&&m.index>=0;
      if(replay&&table?.id===m.id)return;
      if(replay&&(!again.accepted(m)||!dialog.open||duel&&!ctx.duel.active)){
        network.send({t:'party',op:'leave',id:m.id});return;
      }
      again.hide();
      claiming=false;table=m;if(m.mode==='basket')config.basketVenue=m.court||'outdoor';board.invitation(table);
      if(replay){
        if(duel){
          config.power=m.powers[m.index];
          config.category=campusSchools.some(s=>s.id===config.power)?'campus':'classic';
          if(!ctx.duel.challenge(m,data=>send('cast',data),leaveDuel)){exit();notify(tips.sync);return}
          watchDuel();
        }else restore();
        return;
      }
      // If the invite arrived after the player already dismissed the lobby,
      // release the seat instead of starting a match in the background.
      if(!dialog.open&&m.index>=0){send('leave');return}
      if(dialog.open&&!playing&&board.view!=='duel'){
        if(rush&&m.underway&&m.index>=0){
          config.mode='rush';config.course=m.course;config.order=m.order||'time';
          sprint=sprintClient(m);lastId=m.id;ack=null;received=performance.now();
          sprint.motion=sprintMotion(sprint.view);
          start(sprint.view,0);
        }else if(duel&&m.underway&&m.index>=0){
          config.mode='duel';
          const sendKey=data=>send('cast',data);
          if(!ctx.duel.challenge(m,sendKey,leaveDuel)){exit();notify(tips.sync);return}
          board.dueling();watchDuel();
        }else board.lobby(table,config.power,config.category);
      }
      return;
    }
    if(m.op==='error'){
      claiming=false;
      if(dialog.open){
        if(board.view==='ready'&&table)board.lobby(table,config.power,config.category);
        if(board.view==='setup')board.setup(config,state.partyRecords);
        board.error(tips[m.why]||'加入失败，请重试。');
      }
      return;
    }
    if(!table||m.id!==table.id)return;
    if(m.op==='run'){
      if(table.mode!=='rush'||!dialog.open||!sprint||table.index<0)return;
      if(!sprint.receive(m)){exit();notify(tips.sync);return}
      tape.packet(m);
      received=performance.now();sprint.motion.sync(m.to,received);phase();return;
    }
    if(m.op==='duel'){
      if(table.mode!=='duel'||table.index<0||board.view!=='duel'||!ctx.duel.active)return;
      if(!ctx.duel.receive(m)){exit();notify(tips.sync);return}
      lastDuelPacket=performance.now();return;
    }
    if(m.op==='left'){table.index=-1;return}
    if(m.op==='closed'){
      const finished=table;
      claiming=false;table=null;board.invitation(null);
      if(dialog.open&&finished.index>=0&&m.why==='done'&&Number.isInteger(m.rematch)&&m.rematch>0&&m.rematch<=120&&
          (finished.mode==='basket'&&game?.phase==='end'&&board.view==='summary'||
           finished.mode==='duel'&&ctx.duel?.active&&ctx.duel.game.stage==='done')){
        again.offer(finished,m.rematch);
      }
      if(dialog.open&&board.view==='duel'){
        clearInterval(duelTimer);
        if(ctx.duel.game.stage!=='done'){
          exit();notify(m.why==='short'?'对手离开，约战已结束':tips[m.why]||tips.sync);
        }
        return;
      }
      if(dialog.open&&game?.phase!=='end'){
        restore();board.setup(config,state.partyRecords);
        if(m.why!=='done')board.error(tips[m.why]||'本局已结束。');
      }
      return;
    }
    if(m.op!=='round'||table.mode==='rush'||!dialog.open||table.index!==m.index||!validState(m.state,m.index))return;
    concealHiders(m.state,m.index);
    const now=performance.now();
    interval=Math.min(125,Math.max(38,now-received));received=now;
    if(!game||lastId!==table.id){lastId=table.id;ack=null;start(m.state,m.index)}
    else {ack=game;game=m.state;phase()}
  });
  function phase(){
    const g=game,me=g.players[index];
    const first=g.round!==lastRound;
    if(first){
      lastRound=g.round;lastGate=lastFound=lastBump=flash=scan=0;
      if(!network&&g.kind==='race')beginSplits(me,g.laps,state.partyRecords);
      for(const a of Object.values(art))a.hide();
      ctx.resize();input.mode(g.kind==='race',g.kind==='basket',g.kind==='rush',!!g.localPair);
      art[g.kind]??=({race:raceArt,basket:basketArt,hide:squareArt,rush:rushArt}[g.kind])(ctx);
    }
    if(first||lastPhase!==g.phase){
      lastPhase=g.phase;
      if(g.phase==='break'||g.phase==='end'){
        input.reset();sounds.frame(.01,clock,0,false,true);
        if(!g.cancelled)sounds.success();
        if(g.sprint){board.summary(g,me,false);review.show(tape);return}
        if(g.kind==='basket'&&g.localPair){
          const [a,b]=g.players;
          const winner=a.points===b.points?-1:a.points>b.points?0:1;
          versusRecord(state,courtID,g,winner);
          config.first=1-g.first;save();board.summary(g,me,false);
          if(official(g))$('cupGo').textContent='查看总分';
          return;
        }
        const record=state.partyRecords,k='lap'+g.laps;
        if(!network&&g.kind==='basket'&&g.practice){
          const field=g.contest?spotKey(g.court):practiceKey(g.court),value=g.contest?me.points:me.made;
          const previous=record[field]||0,improved=value>previous;
          if(improved){record[field]=value;save()}
          board.summary(g,me,improved,previous);return;
        }
        if(pace&&g.kind==='rush'&&me.finish){
          const result=finishRun(g,record);
          if(result.faster||result.higher)save();
          board.summary(g,me,result,pace.previous);review.show(tape);return;
        }
        const ranked=!network&&g.kind==='race'&&!g.cancelled&&me.finish;
        const best=ranked&&me.finish<(record[k]??Infinity);
        if(best)record[k]=me.finish;
        let improved=ranked&&(finishSplits(me,g.laps,record)||best);
        if(!network&&!g.cancelled&&!me.out){
          const item=g.kind==='hide'?'hideBest':g.mode==='cup'&&g.phase==='end'?'cupBest':null;
          if(item&&me.points>(record[item]||0)){record[item]=me.points;improved=true}
        }
        if(improved)save();
        board.summary(g,me,best);return;
      }
      if(g.phase==='live'){sounds.success();lastCount=-1}
      if(g.phase==='ready'&&g.kind==='race')sounds.ignition();
      if(first)board.live(g,me,{},camera,performance.now());
    }
    if(g.phase==='break')board.intermission(g);
    if(g.phase==='ready'&&Math.ceil(g.left)!==lastCount){lastCount=Math.ceil(g.left);sounds.confirm()}
    if(g.kind==='rush'){
      if(me.bikes>lastGate)sounds.bell();
      if(me.magnet>flash+.25)sounds.confirm();
      lastGate=me.bikes;flash=me.magnet;
    }else if(g.kind==='race'){
      if(me.gate>lastGate||me.flash>flash+.25)sounds.confirm();
      if(me.bump>lastBump+.25)sounds.touchdown(.83);
      lastGate=me.gate;lastBump=me.bump;flash=me.flash;
    }else if(g.kind==='hide'){
      const n=g.players.filter(p=>p.found).length;
      if(n>lastFound)sounds.bell();
      if(me.scan>scan+1)sounds.locate(me.echo||0);
      scan=me.scan;
      lastFound=n;
    }
  }
  let drawn=-1,lastAim=false,subject=null,hourAtShot=0;
  function frame(now,dt){
    if(!game){drawn=-1;return}
    if(review.active){
      const r=review.frame(dt),g=r.g,hour=7.96;
      if(review.printing)ctx.still();
      g.reviewAngle=r.angle;g.reviewCut=r.cut;
      const {centre}=art.rush.draw(g,r.p,r.dt,camera,input.look,false);
      ctx.sky(camera,centre,hour,0,g.elapsed,state.quality,state.frameLimit,0);
      ctx.update(centre,g.elapsed,hour,[280,460,650][state.quality],state.quality);
      ctx.render(scene,camera,state.quality,ctx.daylight(hour),false);
      if(review.printing)review.printed();
      const p=r.p;
      sounds.frame(r.dt,g.elapsed,p.speed,!p.jumps,review.halted,false,false,
        p.wind*.14+p.slide*.24,null,{position:centre,yaw:camera.rotation.y,hour,season:0,weather:0,bike:p.boost>0&&!p.glide});
      return;
    }
    if(board.view==='break'&&!network)return;
    if(game.phase==='end')return;
    const command=input.read(dt);
    if(network){
      if(now-received>6500&&document.visibilityState==='visible'){
        exit();notify('比赛同步超时，已返回校园');return;
      }
      if(!sprint&&board.view==='play'&&(command.act||now-lastSend>=68||!!command.aim!==lastAim)){
        send('input',{input:command});lastSend=now;lastAim=!!command.aim;
      }
    }else{
      const rush=game.kind==='rush',basket=game.kind==='basket';
      if(rush)rushInput(game,command.moves);
      else if(basket){
        setBasketInput(game,0,command);
        if(game.localPair)setBasketInput(game,1,input.readSecond());
      }
      else setInput(game,0,command);
      const stepSize=basket?basketTick:rush?rushTick:tick,stepFn=basket?stepBasket:rush?stepRush:stepMatch;
      acc+=dt;
      while(acc>=stepSize&&game.phase!=='end'){
        const live=rush&&game.phase==='live';
        if(rush)tape.before();
        stepFn(game);
        if(rush)tape.after();
        if(live)pace.step();
        acc-=stepSize;
      }
      phase();
    }
    if(board.view!=='play')return;
    if(game.kind==='rush'&&game.players[0].focus>0)dt*=.5;
    clock+=dt;
    const g=network?smooth(ack,game,Math.min(1,Math.max(0,(performance.now()-received)/interval))):game;
    const me=g.players[index];
    const picture=sprint?sprint.motion.sample(performance.now()):g;
    const view=art[g.kind].draw(picture,picture.players[index],dt,camera,input.look,drawn!==g.round);
    drawn=g.round;
    board.live(g,me,view,camera,now,command);
    if(g.localPair)input.paint(g,view);
    if(view.blind)return;
    const {centre,speed,car}=view,hour=g.kind==='rush'?7.96:g.kind==='race'?15.7:14.95;
    subject=centre;hourAtShot=hour;
    ctx.sky(camera,centre,hour,0,clock,state.quality,state.frameLimit,0);
    ctx.update(centre,clock,hour,[280,460,650][state.quality],state.quality);
    ctx.render(scene,camera,state.quality,ctx.daylight(hour),false);
    // Race on the visible campus. A bike, rain or room at the saved
    // position must not follow the runner onto the morning route.
    const running=g.kind==='rush';
    const listener=running?{position:centre,yaw:camera.rotation.y,hour,season:0,weather:0,bike:me.boost>0&&!me.glide}:undefined;
    sounds.frame(dt,clock,speed,!running||!me.jumps,false,false,false,
      running?me.wind*.14+me.slide*.24:0,car,listener);
  }
  function league(court){
    if(!inMeet(state.fieldDay,courtID)||network||dialog.open)return false;
    open('basket',court,'pair');if(!dialog.open)return false;
    submit();return !!game?.localPair;
  }
  return {open,league,frame,dialog,get active(){return dialog.open},get playing(){return playing},get subject(){return drawn<0?null:subject},
    // A round intermission advances on the match clock. A local pause
    // does not. LAN pause must keep receiving the host's clock and inputs.
    get still(){return review.active?review.halted:dialog.open&&board.view!=='duel'&&(!game||game.phase==='end'||!network&&board.view==='break')},
    get waiting(){return !!game?.sprint&&game.phase==='arrival'&&game.arrival>=1.45},
    get photoTime(){const min=Math.floor(hourAtShot*60);return [Math.floor(min/60),min%60].map(n=>String(n).padStart(2,'0')).join(':')},
    get game(){return game},get index(){return index},get table(){return table},look:input.look};
}
