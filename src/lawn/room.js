import {teamView} from './team-view.js';
import {validSnapshot,newTandem,snapshot} from './tandem.js';

const notices={invalid:'暂时不能发起接力',partner:'搭档已离开，接力结束',timeout:'等待超时，可以重新邀请',
  busy:'先结束牌桌或大乱斗，再邀请好友',full:'两位同学已在场上',disconnect:'好友房连接已断开',expired:'这份邀请已过期'};
const validRoom=m=>['wait','play','pause','end'].includes(m.state)&&[0,1,2].includes(m.skin)&&
  Number.isSafeInteger(m.id)&&Number.isSafeInteger(m.round)&&Array.isArray(m.ready)&&
  Array.isArray(m.players)&&m.players.length===(m.state==='wait'?1:2)&&
  m.players.every(id=>typeof id==='string')&&new Set(m.players).size===m.players.length;

export function teamRoom(ctx,ui){
  const {$,network:net,online,notify}=ctx;
  const hub=$('lawnHub'),start=$('lfStart'),invite=document.createElement('button'),link=document.createElement('button');
  link.id='roomRelay';link.textContent='飞盘接力';$('roomLeisure').append(link);
  invite.id='relayInvite';invite.hidden=true;
  $('roomButton').after(invite);
  link.onclick=invite.onclick=ui.open;
  hub.querySelector('.lf-modes').hidden=true;
  const notice=document.createElement('section');
  notice.id='lfNotice';notice.setAttribute('role','status');
  const headline=document.createElement('strong'),sub=document.createElement('span');
  notice.append(headline,sub);$('lfSetup').prepend(notice);
  $('lfAgain').hidden=true;
  $('lfResultCatch').previousElementSibling.textContent='成功接住';
  $('lfResultPerfect').previousElementSibling.textContent='穿环接住';
  let table=null,team=null,latest=null,waiting=false,seated=false,invited=false;
  let message='',token=0,round=0;
  const mine=()=>table?.players.indexOf(net.self)??-1;
  const friend=()=>table&&net.players.get(table.players[mine()===0?1:0]);
  const send=(op,data)=>net.send({t:'relay',op,id:table?.id,round:table?.round,...data});
  function setup(){
    if(table)ui.skin(table.skin);
    hub.querySelector('.lf-skins').hidden=!!table;
    $('lawnTitle').textContent='双人飞盘接力';
    $('lfLine').textContent='好友房　/　60 秒合作挑战';
    $('lfHowThrow').textContent='瞄准圆环，蓄力到绿色区间松手。接稳就得分，穿环再接住有额外分数。';
    $('lfHowCatch').textContent='左右移动到光圈。出手后光圈会跟随实际落点，每盘交换传接角色。';
    const other=friend()?.name,host=table&&mine()===0;
    start.disabled=!!waiting||!!host||!!table&&table.state!=='wait';
    headline.textContent=host?'邀请已发出':table?(other||'同学')+' 邀你接力':'和一位好友到草坪传盘';
    sub.textContent=message|| (host?'搭档点击「飞盘接力」或房间左上角的邀请即可加入。':
      table?'加入后各站一端，由对方先传。':'第一盘蓄力时开始计时。谁都可以暂停，双方确认后继续。');
    start.textContent=waiting?'正在连接…':host?'等待搭档':table?'接受邀请':'发起邀请';
    $('lfRecord').textContent=table?'双方共用一只飞盘':net.players.size?'选择飞盘配色':'可以先发邀请，等好友进房';
  }
  function update(){
    const pickup=table?.state==='wait'&&mine()<0;
    invite.hidden=!pickup;
    if(pickup)invite.textContent='飞盘接力 · 加入';
    link.disabled=!!table&&!pickup;link.textContent=pickup?'加入接力':table?'接力中':'飞盘接力';
    if(!hub.open)return;
    if(ui.mode()==='setup')setup();
    if(ui.mode()==='pause'||ui.mode()==='result'){
      const yes=table?.ready[mine()],request=table?.ready.some(Boolean);
      const done=ui.mode()==='result',name=friend()?.name||'搭档';
      $('lfComment').textContent=done?'和 '+name+' 完成了 '+team.g.caught+' 次传接，穿环接住 '+team.g.perfect+' 次。再来一局时交换先手。':
        '你和 '+name+' 的计时已暂停。两人都确认后继续，90 秒无人操作会解散。';
      $('lfContinue').disabled=!!yes;
      $('lfContinue').textContent=yes?'等待搭档':done?(request?'接受再战':'再来一局'):request?'同意继续':'继续接力';
    }
  }
  function enter(skin){
    if(waiting||mine()>=0)return;
    waiting=send(table?'join':'create',{skin});invited=waiting;message=waiting?'':notices.disconnect;
    setup();
  }
  function leave(){
    token++;invited=false;waiting=false;latest=null;message='';
    if(table&&mine()>=0&&seated)send('leave');
    seated=false;team=null;round=0;
  }
  async function startGame(m){
    const id=m.players[1-mine()],track=online.tracks.get(id);
    const identity=++token;
    if(track)await track.actor.ready.catch(()=>{});
    if(identity!==token||!seated||!table||m.round!==table.round)return;
    if(!track||!online.tracks.has(id)){
      ui.finish();notify('没有找到搭档，请重新邀请');return;
    }
    if(!team)for(const guest of online.tracks.values())guest.hide();
    round=m.round;team=teamView(mine(),send);
    team.apply(latest?.round===m.round?latest.game:snapshot(newTandem((m.round-1)%2)));
    if(!ui.launch(team,track.lend(),m.skin,mine())){ui.finish();return}
    if(table.state==='pause')ui.pause(false);
    if(table.state==='end')ui.pause(true);
    update();
  }
  net.listenRelay(m=>{
    if(m.op==='disconnect'||m.op==='closed'){
      const touched=seated||waiting||team;
      token++;seated=invited=waiting=false;round=0;table=latest=null;
      if(touched)ui.finish();
      team=null;link.hidden=m.op==='disconnect';
      if(touched&&m.why!=='left')notify(notices[m.why||m.op]||'接力已结束');
      update();return;
    }
    if(m.op==='error'){
      waiting=invited=false;message=notices[m.why]||'请稍后再试';
      if(hub.open)update();else notify(message);
      return;
    }
    if(m.op==='room'&&validRoom(m)){
      const previous=table;table=m;message='';
      if(mine()>=0){
        if(!seated&&(!invited||!hub.open)){send('leave');return}
        seated=true;waiting=false;
        if(m.state==='play'&&round!==m.round&&previous?.round!==m.round){
          startGame(m);return;
        }
        if(team&&m.state==='play'&&previous?.state==='pause')ui.resume();
        if(team&&(m.state==='pause'||m.state==='end')&&m.state!==previous?.state)ui.pause(m.state==='end');
      }else if(waiting&&m.state!=='wait'){
        waiting=invited=false;message=notices.full;
      }
      update();return;
    }
    if(!seated||m.id!==table?.id||m.round!==table.round||m.op!=='view'||!validSnapshot(m.game))return;
    latest=m;
    if(team&&m.round===round){
      // Release the previous leg's controls before exposing the new role.
      // A press after this packet belongs to the new leg, even before the next draw.
      if(m.game.tries>team.g.leg)ui.clear();
      team.apply(m.game);
    }
  });
  return {setup,enter,leave,update,requestPause:()=>send('pause'),vote:()=>send(table?.state==='end'?'again':'resume'),
    get partner(){return friend()?.name||'搭档'}};
}
