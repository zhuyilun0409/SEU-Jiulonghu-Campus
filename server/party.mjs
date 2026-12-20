import {createMatch,modes,stepMatch,setInput,tick,snapshot,withdraw,freshInput} from '../src/party/match.js';
import {flags} from '../src/online/protocol.js';
import {press} from '../src/duel/battle.js';
import {hz,roundSeconds} from '../src/duel/powers.js';
import {advanceFight,validPower,versus} from '../src/duel/versus.js';

// Optional room extension. Old clients receive no extra packets. The relay
// accepts only controls, never positions, scores, catches or finish times.
export function partyTable(room,send){
  let table=null,timer=null,serial=0,last=0,acc=0,packetAt=0;
  const emit=(p,op,data={})=>send(p.ws,{t:'party',op,id:table?.id??0,...data});
  const fault=(p,why)=>emit(p,'error',{why});
  const eligible=p=>p.party&&(table?.mode!=='duel'||p.duel);
  function lobby(p){
    if(!eligible(p)||!table)return;
    const {id,mode,laps,host,team,game,seeker}=table;
    emit(p,'room',{id,mode,laps,host:host.id,names:team.map(m=>m.name),ids:team.map(m=>m.id),index:team.indexOf(p),
      underway:!!game,seeker,...(mode==='duel'?{powers:table.powers,female:table.female}:{})});
  }
  function announce(){
    for(const p of room.members)lobby(p);
  }
  function clear(why){
    if(!table)return;
    for(const p of room.members)if(eligible(p))emit(p,'closed',{why});
    clearInterval(timer);timer=null;table=null;
  }
  function publish(){
    const {game,team}=table;
    for(let i=0;i<team.length;i++)if(!game.players[i].out)emit(team[i],'round',{index:i,state:snapshot(game,i)});
    if(game.phase==='end')clear(game.cancelled?'short':'done');
  }
  function advance(){
    const now=performance.now();
    if(!table.game){
      if(now-table.since>=120000)clear('timeout');
      return;
    }
    const {game}=table;
    acc+=Math.min(.25,(now-last)*.001);last=now;
    if(table.mode==='duel'){
      const ticks=Math.floor(acc*hz);
      if(!ticks)return;
      acc-=ticks/hz;
      const frame=advanceFight(game,ticks);
      for(const player of table.team)emit(player,'duel',frame);
      if(game.stage==='done')clear('done');
      // Two idle players must not reserve the room indefinitely.
      else if(game.stage==='live'&&game.tick>=(roundSeconds+30)*hz)clear('draw');
      return;
    }
    for(const p of game.players)if(!p.out&&now-table.at[p.index]>460)game.inputs[p.index]=freshInput();
    while(acc>=tick&&game.phase!=='end'){stepMatch(game);acc-=tick}
    if(now-packetAt>=56||game.phase==='end'){packetAt=now;publish()}
  }
  function leave(p,disconnected=false){
    const i=table?.team.indexOf(p)??-1;
    if(i<0)return;
    if(!disconnected)emit(p,'left');
    if(table.mode==='duel'){
      if(table.game||i===0){clear(table.game?'short':'cancel');return}
      table.powers.pop();
    }
    if(table.game){
      if(table.game.players[i].out)return;
      withdraw(table.game,i);publish();return;
    }
    const appointed=table.team[table.seeker];
    table.team.splice(i,1);
    if(!table.team.length){clear('cancel');return}
    table.host=table.team[0];
    // Preserve the chosen player when somebody earlier in the list leaves.
    table.seeker=appointed===p?0:Math.max(0,table.team.indexOf(appointed));
    announce();
  }
  function receive(p,m,now){
    if(m.op==='cast'){
      if(!p.duel||table?.mode!=='duel'||table.id!==m.id||!table.game||m.round!==table.game.round)return;
      const i=table.team.indexOf(p);
      if(i>=0)press(table.game,m.slot,m.slot===4?m.side:0,i);
      return;
    }
    if(m.op==='input'){
      if(!table?.game||table.id!==m.id||table.mode==='duel')return;
      const i=table.team.indexOf(p);
      if(i>=0&&setInput(table.game,i,m.input))table.at[i]=now;
      return;
    }
    if(m.op==='create'){
      if(table)return eligible(p)?lobby(p):fault(p,'running');
      if(m.mode==='duel'){
        if(!p.duel||!validPower(m.power))return fault(p,'invalid');
        table={id:++serial,host:p,mode:'duel',team:[p],powers:[m.power],since:now};
      }else{
        if(!modes.includes(m.mode)||![1,2].includes(m.laps)||![0,1].includes(m.seeker))return fault(p,'invalid');
        table={id:++serial,host:p,mode:m.mode,laps:m.mode==='race'?m.laps:1,seeker:m.seeker,team:[p],since:now};
      }
      timer=setInterval(advance,1000);timer.unref();
      announce();return;
    }
    if(!table||m.id!==table.id){fault(p,'expired');if(table)lobby(p);return}
    if(!eligible(p))return fault(p,'invalid');
    if(m.op==='leave'){leave(p);return}
    if(table.game)return fault(p,'running');
    if(m.op==='join'){
      if(table.mode==='duel'&&!table.team.includes(p)){
        if(table.team.length===2)return fault(p,'full');
        if(!validPower(m.power))return fault(p,'invalid');
        table.powers.push(m.power);
      }
      if(!table.team.includes(p))table.team.push(p);
      announce();return;
    }
    if(p!==table.host)return fault(p,'host');
    if(m.op==='choose'){
      const i=table.team.findIndex(member=>member.id===m.player);
      if(i<0||table.mode==='race'||table.mode==='duel')return fault(p,'invalid');
      table.seeker=i;announce();return;
    }
    if(m.op!=='start')return fault(p,'invalid');
    const {team,mode,laps,seeker}=table;
    if(team.length<2)return fault(p,'few');
    if(mode==='duel'){
      table.game=versus(table.powers);
      table.female=team.map(m=>!!(m.p?.[5]&flags.female));
      clearInterval(timer);last=now;acc=0;
      timer=setInterval(advance,1000/hz);timer.unref();
      announce();return;
    }
    table.game=createMatch({mode,laps,seeker,players:team.map(m=>({
      id:m.id,name:m.name,outfit:m.outfit,female:!!(m.p?.[5]&flags.female)
    }))});
    table.at=team.map(()=>now);
    clearInterval(timer);last=packetAt=now;acc=0;
    timer=setInterval(advance,1000/30);timer.unref();
    announce();publish();
  }
  return {join:lobby,receive,leave,dispose(){clearInterval(timer);table=null}};
}
