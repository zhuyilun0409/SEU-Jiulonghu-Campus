import {partyBoard} from './board.js';
import {controls} from './controls.js';
import {modes,solo,stepMatch,setInput,tick,skipCover,skipSpectating,freshInput} from './match.js';
import {squareArt} from './square-art.js';
import {raceArt} from './circuit-art.js';
import {validPower} from '../duel/versus.js';

const $=id=>document.getElementById(id);
const tips={host:'只有发起人可以安排比赛。',few:'再等一位好友加入。',running:'这局已开始，请等待下一局。',invalid:'选项无效，请重新选择。',
  timeout:'两分钟内未开赛，邀请已过期。',expired:'邀请已过期。',short:'人数不足或寻找者离开，本局结束。',cancel:'发起人已取消邀请。',
  full:'这场对决的两个席位都已有人。',draw:'加时 30 秒仍平手，本场结束。',sync:'对决同步中断，请重新约战。'};
export function restoreRecords(data){
  const out={};
  for(const key of ['lap1','lap2']){
    const n=data?.[key];
    if(Number.isFinite(n)&&n>=20&&n<=170)out[key]=n;
  }
  return out;
}
function validState(g,i){
  if(!g||!modes.includes(g.mode)||!['hide','race'].includes(g.kind)||!['ready','cover','live','break','end'].includes(g.phase)||
    !Array.isArray(g.players)||g.players.length<2||g.players.length>6||!Number.isInteger(i)||!g.players[i]||
    !Number.isInteger(g.seeker)||!g.players[g.seeker]||!Number.isInteger(g.seed)||
    ![g.left,g.elapsed].every(Number.isFinite)||![1,2].includes(g.laps))return false;
  const blind=g.kind==='hide'&&i===g.seeker&&(g.phase==='ready'||g.phase==='cover');
  return g.players.every((p,j)=>p?.index===j&&typeof p.name==='string'&&p.name.length<=36&&
    Array.isArray(p.results)&&p.results.every(r=>typeof r?.summary==='string'&&Number.isFinite(r.pts))&&
    (g.kind==='race'?[p.d,p.lane,p.slip,p.steer,p.accel,p.speed,p.energy,p.finish].every(Number.isFinite)&&Number.isInteger(p.gate)&&p.gate>=0:
    p.seeker===(j===g.seeker)&&(blind&&j!==i||[p.x,p.z,p.yaw,p.speed,p.turn].every(Number.isFinite)&&[0,1,2,3].includes(p.form))));
}
// Buffer one network sample. Only visual transforms are interpolated. The
// relay owns contact, control cooldowns, time limits and the finishing order.
function smooth(a,b,t){
  if(!a||a.phase!==b.phase||a.kind!==b.kind||t>=1)return b;
  const race=b.kind==='race';
  const players=b.players.map((p,i)=>{
    const old=a.players[i];
    if(p.out||p.found||p.finish||!old)return p;
    const q={...p};
    for(const k of race?['d','lane','slip','speed']:['x','z'])if(Number.isFinite(old[k]))q[k]=old[k]+(p[k]-old[k])*t;
    if(!race&&Number.isFinite(old.yaw)){
      const d=p.yaw-old.yaw;q.yaw=old.yaw+Math.atan2(Math.sin(d),Math.cos(d))*t;
    }
    return q;
  });
  return {...b,players};
}

export function partySession(ctx){
  const {scene,camera,state,network,actor,peer,online,bus,resetInput,notify,save,sounds,redraw}=ctx;
  const board=partyBoard(network),{dialog}=board;
  const config={mode:'hide',laps:1,seeker:0,power:'volt'};
  let pending=0,claiming=false,duelTimer,lastDuelPacket=0;
  const art={},hidden=new Map();
  let game=null,table=null,index=0,playing=false,acc=0,clock=0,ack=null,received=0,interval=67,lastSend=0;
  let lastRound=-1,lastPhase='',lastGate=0,lastFound=0,lastCount=-1,lastBump=0,flash=0,lastId=0,scan=0;
  const input=controls({dialog,live:()=>playing&&board.view==='play',pause:back});
  function send(op,body={}){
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
    for(const o of scene.children)if(['同学 · 日常','路边 · 停放车辆','九龙湖 · 行驶中'].includes(o.name))hide(o);
  }
  function restore(){
    for(const a of Object.values(art))a.hide();
    for(const [o,visible] of hidden)o.visible=visible;
    hidden.clear();
    if(playing)ctx.resize();
    playing=false;game=null;ack=null;index=0;lastRound=-1;lastPhase='';input.reset();
    sounds.frame(0,clock,0,false,true);
  }
  function open(mode){
    if(dialog.open||ctx.blocked())return;
    for(const d of [$('panel'),online?.dialog])if(d?.open)d.close();
    if(ctx.paused())return;
    resetInput();ctx.prepare();document.body.classList.add('partyOn');
    dialog.showModal();
    if(mode==='duel')config.mode='duel';
    if(network&&table)board.lobby(table,config.power);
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
    if(board.view==='play'){
      input.reset();board.pause(game,game.players[index]);
      if(network)send('input',{input:freshInput()});
      sounds.frame(0,clock,0,false,true);
    }else if(board.view==='break'){board.live(game,game.players[index],{},camera,performance.now());redraw()}
    else if(board.view==='summary'&&game?.phase!=='break'){
      restore();
      if(table)board.lobby(table);else board.setup(config,state.partyRecords);
    }else exit();
  }
  function start(g,i){
    game=g;index=i;acc=0;lastSend=-Infinity;lastRound=drawn=-1;lastPhase='';lastCount=-1;clock=0;
    reserve();playing=true;board.start(g);phase();redraw();
  }
  function beginSolo(){
    const player={id:'me',name:state.names[state.gender],female:state.gender==='female'};
    start(solo(config,player),0);
  }
  function leaveDuel(menu){
    clearInterval(duelTimer);
    if(!menu){exit();return}
    if(table)board.lobby(table,config.power);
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
      }else if(network)send('create',{mode:config.mode,laps:config.laps,seeker:config.seeker});
      else beginSolo();
    }else if(view==='ready'&&table){
      if(table.mode==='duel'&&table.index<0)takeSeat('join');
      else send(table.index<0?'join':'start');
    }else if(view==='break')back();
    else if(view==='summary'&&game?.phase==='end'){
      restore();
      if(!network)beginSolo();
      else if(table)board.lobby(table,config.power);
      else board.setup(config,state.partyRecords);
    }
  }
  dialog.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||b.disabled||!dialog.open)return;
    const action=b.dataset.action;
    if(action==='exit'||action==='back')exit();
    else if(claiming)return;
    else if(action==='pause')back();
    else if(action==='go')submit();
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
      for(const k of ['mode','laps','seeker'])if(k in b.dataset){
        pending++;
        config[k]=k==='mode'?b.dataset[k]:Number(b.dataset[k]);
        sounds.confirm();board.setup(config,state.partyRecords);
      }
    }
  });
  $('partyMenu').onclick=$('quickParty').onclick=()=>open();
  if(network)$('partyInvite').onclick=$('partyChat').onclick=open;
  function inactive(){
    if(!dialog.open||board.view!=='play')return;
    input.reset();
    if(network)send('input',{input:freshInput()});else back();
  }
  addEventListener('blur',inactive);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)inactive()});
  network?.listenParty(m=>{
    if(m.op==='disconnect'){
      table=null;board.invitation(null);exit();return;
    }
    if(m.op==='room'){
      const duel=m.mode==='duel'&&network.duel;
      if(!duel&&!modes.includes(m.mode)||!Number.isInteger(m.id)||!Array.isArray(m.names)||!m.names.every(n=>typeof n==='string')||
        !Number.isInteger(m.index)||m.index< -1||m.index>=m.names.length)return;
      if(duel&&(!Array.isArray(m.powers)||m.powers.length!==m.names.length||m.powers.length>2||!m.powers.every(validPower)||
        m.underway&&(m.names.length!==2||!Array.isArray(m.female)||m.female.length!==2)))return;
      claiming=false;table=m;board.invitation(table);
      // If the invite arrived after the player already dismissed the lobby,
      // release the seat instead of starting a match in the background.
      if(!dialog.open&&m.index>=0){send('leave');return}
      if(dialog.open&&!playing&&board.view!=='duel'){
        if(duel&&m.underway&&m.index>=0){
          config.mode='duel';
          const sendKey=data=>send('cast',data);
          if(!ctx.duel.challenge(m,sendKey,leaveDuel)){exit();notify(tips.sync);return}
          board.dueling();watchDuel();
        }else board.lobby(table,config.power);
      }
      return;
    }
    if(m.op==='error'){
      claiming=false;
      if(dialog.open){
        if(board.view==='ready'&&table)board.lobby(table,config.power);
        if(board.view==='setup')board.setup(config,state.partyRecords);
        board.error(tips[m.why]||'加入失败，请重试。');
      }
      return;
    }
    if(!table||m.id!==table.id)return;
    if(m.op==='duel'){
      if(table.mode!=='duel'||table.index<0||board.view!=='duel'||!ctx.duel.active)return;
      if(!ctx.duel.receive(m)){exit();notify(tips.sync);return}
      lastDuelPacket=performance.now();return;
    }
    if(m.op==='left'){table.index=-1;return}
    if(m.op==='closed'){
      claiming=false;table=null;board.invitation(null);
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
    if(m.op!=='round'||!dialog.open||table.index!==m.index||!validState(m.state,m.index))return;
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
      for(const a of Object.values(art))a.hide();
      ctx.resize();input.mode(g.kind==='race');
      art[g.kind]??=(g.kind==='race'?raceArt(ctx):squareArt(ctx));
    }
    if(first||lastPhase!==g.phase){
      lastPhase=g.phase;
      if(g.phase==='break'||g.phase==='end'){
        input.reset();sounds.frame(.01,clock,0,false,true);
        if(!g.cancelled)sounds.success();
        const record=state.partyRecords,k='lap'+g.laps;
        const best=!network&&g.kind==='race'&&me.finish&&me.finish<(record[k]??Infinity);
        if(best){record[k]=me.finish;save()}
        board.summary(g,me,best);return;
      }
      if(g.phase==='live'){sounds.success();lastCount=-1}
      if(g.phase==='ready'&&g.kind==='race')sounds.ignition();
      if(first)board.live(g,me,{},camera,performance.now());
    }
    if(g.phase==='break')board.intermission(g);
    if(g.phase==='ready'&&Math.ceil(g.left)!==lastCount){lastCount=Math.ceil(g.left);sounds.confirm()}
    if(g.kind==='race'){
      if(me.gate>lastGate||me.flash>flash+.25)sounds.confirm();
      if(me.bump>lastBump+.25)sounds.touchdown(.83);
      lastGate=me.gate;lastBump=me.bump;flash=me.flash;
    }else{
      const n=g.players.filter(p=>p.found).length;
      if(n>lastFound)sounds.bell();
      if(me.scan>scan+1)sounds.locate(me.echo||0);
      scan=me.scan;
      lastFound=n;
    }
  }
  let drawn=-1;
  function frame(now,dt){
    if(!game){drawn=-1;return}
    if(board.view==='break'&&!network)return;
    if(game.phase==='end')return;
    const command=input.read(dt);
    if(network){
      if(now-received>6500&&document.visibilityState==='visible'){
        exit();notify('比赛同步超时，已返回校园');return;
      }
      if(board.view==='play'&&(command.act||now-lastSend>=68)){
        send('input',{input:command});lastSend=now;
      }
    }else{
      setInput(game,0,command);acc+=dt;
      while(acc>=tick&&game.phase!=='end'){stepMatch(game);acc-=tick}
      phase();
    }
    if(board.view!=='play')return;
    clock+=dt;
    const g=network?smooth(ack,game,Math.min(1,Math.max(0,(performance.now()-received)/interval))):game;
    const me=g.players[index];
    const view=art[g.kind].draw(g,me,dt,camera,input.look,drawn!==g.round);
    drawn=g.round;
    board.live(g,me,view,camera,now);
    if(view.blind)return;
    const {centre,speed,car}=view,hour=g.kind==='race'?15.7:14.95;
    ctx.sky(camera,centre,hour,0,clock,state.quality,state.frameLimit,0);
    ctx.update(centre,clock,hour,[280,460,650][state.quality],state.quality);
    ctx.render(scene,camera,state.quality,ctx.daylight(hour),false);
    sounds.frame(dt,clock,speed,true,false,false,false,0,car);
  }
  return {open,frame,dialog,get active(){return dialog.open},get playing(){return playing},
    get game(){return game},get index(){return index},get table(){return table},look:input.look};
}
