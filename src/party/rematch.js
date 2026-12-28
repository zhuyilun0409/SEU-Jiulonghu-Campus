import {schools,campusSchools} from '../duel/powers.js';

// Reuse the same invitation on the two result sheets. The host only
// starts the next match after both players accept the old match id.
export function rematchPanel($,network){
  const panel=document.createElement('div');
  panel.id='playAgain';
  panel.innerHTML=`<div><span role="status" id="againStatus"></span><time id="againTime"></time></div>
    <div id="againActions">
      <select aria-label="再战异能" id="againPower"></select>
      <button type="button" id="againAccept">原班再战</button>
      <button type="button" id="againNo">不再战</button>
    </div>`;
  const item=id=>panel.querySelector('#'+id);
  const accept=item('againAccept'),no=item('againNo'),power=item('againPower'),actions=item('againActions');
  const status=item('againStatus'),time=item('againTime');
  for(const [label,list] of [['经典异能',schools],['校园专业',campusSchools]]){
    const group=document.createElement('optgroup');group.label=label;
    for(const school of list)group.append(new Option(school.name,school.id));
    power.append(group);
  }
  let active,ticker;
  function hide(){
    active=null;clearInterval(ticker);panel.remove();
  }
  function conclude(message){
    active=null;clearInterval(ticker);actions.hidden=true;time.textContent='';status.textContent=message;
  }
  function send(ready){
    if(!active||!network.connected)return false;
    const m={t:'party',op:'rematch',id:active.id,ready};
    if(ready&&active.mode==='duel')m.power=power.value;
    return network.send(m);
  }
  function dismiss(){
    if(active)send(false);
    hide();
  }
  function offer(t,seconds){
    hide();
    active={id:t.id,mode:t.mode,confirmed:false};
    actions.hidden=false;
    const duel=t.mode==='duel';
    if(duel){
      power.value=t.powers[t.index];
      $('duelReplay').before(panel);
    }else $('cupSummary').append(panel);
    power.hidden=!duel;power.disabled=accept.disabled=false;
    accept.textContent='原班再战';no.textContent='不再战';
    status.textContent=duel?'可换异能，双方确认后开局':'再来一局 · 换'+(t.index===0?'对方':'你')+'先发球';
    const end=performance.now()+seconds*1000;
    function refresh(){
      const left=Math.ceil((end-performance.now())/1000);
      if(left<=0){conclude('邀请已到时');return}
      const s=left+' 秒';
      if(time.textContent!==s)time.textContent=s;
    }
    ticker=setInterval(refresh,350);refresh();
  }
  accept.onclick=()=>{
    if(!active||active.confirmed)return;
    if(!send(true)){conclude('连接已断开');return}
    active.confirmed=true;
    status.textContent='你已准备好，等对方确认';
    accept.textContent='已确认';accept.disabled=power.disabled=true;no.textContent='取消';
  };
  no.onclick=()=>{send(false);conclude('已取消再战')};
  function receive(m){
    if(m.id!==active?.id||!active)return;
    if(m.stage==='invited'&&!active.confirmed){
      status.textContent='对方想和你再来一局';accept.textContent='接受再战';
    }
    const message={timeout:'邀请已到时',declined:'对方取消了再战',left:'对方已离开',new:'房间已有新比赛'};
    if(Object.hasOwn(message,m.stage))conclude(message[m.stage]);
  }
  function accepted(t){
    return !!active?.confirmed&&active.id===t.rematchOf&&active.mode===t.mode&&t.underway;
  }
  return {offer,receive,accepted,hide,dismiss};
}
