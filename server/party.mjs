import {createMatch,modes,stepMatch,setInput,tick,snapshot,withdraw,freshInput} from '../src/party/match.js';
import {createBasketMatch,stepBasket,setBasketInput,basketTick,freshBasketInput,snapshotBasket,normalizeBasketVenue} from '../src/party/basket.js';
import {rematches} from './rematch.mjs';
import {flags} from '../src/online/protocol.js';
import {press} from '../src/duel/battle.js';
import {hz,roundSeconds} from '../src/duel/powers.js';
import {advanceFight,validPower,versus} from '../src/duel/versus.js';
import {sprintRace,sprintTypes,sprintOrders,queueRun,advanceRun,dropRunner} from '../src/party/sprint.js';

// Optional room extension. Old clients receive no extra packets. The relay
// accepts only controls, never positions, scores, catches or finish times.
export function partyTable(room,send){
  // Previous builds validate every player's transform. Only omit hidden
  // fields on the wire for clients which can consume a spectator roster.
  const privateWatch=new WeakSet(),again=rematches(send);
  function capabilities(p,m){
    if(m.privateWatch===1)privateWatch.add(p);
    if(m.rematch===1)again.enable(p);
  }
  let table=null,timer=null,serial=0,last=0,acc=0,packetAt=0,previousRun=null;
  const emit=(p,op,data={})=>send(p.ws,{t:'party',op,id:table?.id??0,...data});
  const fault=(p,why)=>emit(p,'error',{why});
  const eligible=p=>p.party&&(table?.mode!=='duel'||p.duel)&&(table?.mode!=='rush'||p.sprint);
  function lobby(p){
    if(!eligible(p)||!table)return;
    const {id,mode,laps,host,team,game,seeker,court}=table;
    emit(p,'room',{id,mode,laps,host:host.id,names:team.map(m=>m.name),ids:team.map(m=>m.id),index:team.indexOf(p),
      ...(mode==='rush'?{course:table.course,order:table.order,same:table.same,seed:game?table.seed:undefined,female:table.female}:{}),
      underway:!!game,seeker,...(table.rematchOf?{rematchOf:table.rematchOf}:{}),...(mode==='basket'?{court}:{}),...(mode==='duel'?{powers:table.powers,female:table.female}:{})});
  }
  function announce(){
    for(const p of room.members)lobby(p);
  }
  function clear(why){
    if(!table)return;
    if(table.mode==='rush'&&why==='done'){
      // Store only the last course and eligible connections, never its
      // controls or scores. An invite never automatically seats anyone.
      const {id,team,game,seed,course,order}=table;
      previousRun={id,seed,course,order,players:new WeakSet(team.filter((_,i)=>!game.players[i].out))};
    }
    const seconds=why==='done'?again.finish(table):0;
    for(const p of room.members)if(eligible(p)){
      const invite=seconds&&table.team.includes(p)?{rematch:seconds}:{};
      emit(p,'closed',{why,...invite});
    }
    clearInterval(timer);timer=null;table=null;
  }
  function publish(){
    const {game,team}=table;
    for(let i=0;i<team.length;i++)if(!game.players[i].out)emit(team[i],'round',{
      index:i,state:table.mode==='basket'?snapshotBasket(game,i):snapshot(game,i,privateWatch.has(team[i]))
    });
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
    if(table.mode==='rush'){
      const ticks=Math.min(16,Math.floor(acc*60));
      if(!ticks)return;
      acc-=ticks/60;
      const update=advanceRun(game,ticks);
      for(let i=0;i<table.team.length;i++){
        if(!game.players[i].out)emit(table.team[i],'run',update);
      }
      if(game.done)clear('done');
      return;
    }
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
    const step=table.mode==='basket'?stepBasket:stepMatch,stepSize=table.mode==='basket'?basketTick:tick;
    for(const p of game.players)if(!p.out&&now-table.at[p.index]>460)
      game.inputs[p.index]=table.mode==='basket'?freshBasketInput():freshInput();
    while(acc>=stepSize&&game.phase!=='end'){step(game);acc-=stepSize}
    if(now-packetAt>=56||game.phase==='end'){packetAt=now;publish()}
  }
  function leave(p,disconnected=false){
    again.leave(p);
    const i=table?.team.indexOf(p)??-1;
    if(i<0)return;
    if(!disconnected)emit(p,'left');
    if(table.mode==='rush'&&table.game){
      dropRunner(table.game,i);
      if(table.game.cancelled)clear('short');
      return;
    }
    if(table.mode==='duel'){
      if(table.game||i===0){clear(table.game?'short':'cancel');return}
      table.powers.pop();
    }
    if(table.mode==='basket'){
      if(table.game){table.game.players[i].out=true;table.game.phase='end';publish();return}
      table.team.splice(i,1);
      if(!table.team.length){clear('cancel');return}
      table.host=table.team[0];announce();return;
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
    if((room.club?.busy||room.ink?.busy||room.fair?.busy)&&(m.op==='create'||m.op==='rematch'))return fault(p,'running');
    if(room.relay?.busy&&(m.op==='create'||m.op==='rematch'))return fault(p,p.relay?'relay':'running');
    if(room.dorm?.busy&&(m.op==='create'||m.op==='rematch'))return fault(p,p.dorm?'dorm':'running');
    if(m.op==='rematch'){
      if(table)return;
      const next=again.answer(p,m);
      if(next){
        table={...next,id:++serial,since:now};
        begin(now);
      }
      return;
    }
    if(m.op==='cast'){
      if(!p.duel||table?.mode!=='duel'||table.id!==m.id||!table.game||m.round!==table.game.round)return;
      const i=table.team.indexOf(p);
      if(i>=0)press(table.game,m.slot,m.slot===4?m.side:0,i);
      return;
    }
    if(m.op==='input'){
      if(!table?.game||table.id!==m.id||table.mode==='duel')return;
      const i=table.team.indexOf(p);
      if(table.mode==='rush'){queueRun(table.game,i,m.input?.moves);return}
      const accepted=table.mode==='basket'?setBasketInput(table.game,i,m.input):setInput(table.game,i,m.input);
      if(i>=0&&accepted)table.at[i]=now;
      return;
    }
    if(m.op==='create'){
      if(table)return eligible(p)?lobby(p):fault(p,'running');
      if(m.mode==='rush'){
        const order=m.order??'time';
        if(!p.sprint||!sprintOrders.includes(order)||!sprintTypes.includes(m.course))return fault(p,'invalid');
        const same=m.again!==undefined;
        if(same&&(!previousRun||m.again!==previousRun.id||!previousRun.players.has(p)))return fault(p,'expired');
        table={id:++serial,host:p,mode:'rush',course:same?previousRun.course:m.course,team:[p],since:now,
          order:same?previousRun.order:order,same,seed:same?previousRun.seed:undefined};
      }else if(m.mode==='duel'){
        if(!p.duel||!validPower(m.power))return fault(p,'invalid');
        table={id:++serial,host:p,mode:'duel',team:[p],powers:[m.power],since:now};
      }else if(m.mode==='basket'){
        table={id:++serial,host:p,mode:'basket',court:normalizeBasketVenue(m.court),team:[p],since:now};
      }else{
        if(!modes.includes(m.mode)||![1,2].includes(m.laps)||![0,1].includes(m.seeker))return fault(p,'invalid');
        table={id:++serial,host:p,mode:m.mode,laps:m.mode==='race'?m.laps:1,seeker:m.seeker,team:[p],since:now};
      }
      previousRun=null;again.reset('new');capabilities(p,m);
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
      if(table.mode==='basket'&&!table.team.includes(p)&&table.team.length===2)return fault(p,'full');
      capabilities(p,m);
      if(!table.team.includes(p))table.team.push(p);
      announce();return;
    }
    if(p!==table.host)return fault(p,'host');
    if(m.op==='choose'){
      const i=table.team.findIndex(member=>member.id===m.player);
      if(i<0||!['hide','cup'].includes(table.mode))return fault(p,'invalid');
      table.seeker=i;announce();return;
    }
    if(m.op!=='start')return fault(p,'invalid');
    if(table.team.length<2)return fault(p,'few');
    begin(now);
  }
  function begin(now){
    const {team,mode,laps,seeker}=table;
    if(mode==='rush'){
      table.seed??=Math.floor(Math.random()*65536);
      table.female=team.map(p=>!!(p.p?.[5]&flags.female));
      table.game=sprintRace({seed:table.seed,course:table.course,names:team.map(p=>p.name),female:table.female});
      clearInterval(timer);last=now;acc=0;
      timer=setInterval(advance,1000/30);timer.unref();
      announce();return;
    }
    if(mode==='duel'){
      table.game=versus(table.powers);
      table.female=team.map(m=>!!(m.p?.[5]&flags.female));
      clearInterval(timer);last=now;acc=0;
      timer=setInterval(advance,1000/hz);timer.unref();
      announce();return;
    }
    if(mode==='basket'){
      table.game=createBasketMatch({players:team.map(m=>({
        id:m.id,name:m.name,outfit:m.outfit,female:!!(m.p?.[5]&flags.female)
      })),court:table.court});
      table.at=team.map(()=>now);
      clearInterval(timer);last=packetAt=now;acc=0;
      timer=setInterval(advance,1000/30);timer.unref();
      announce();publish();return;
    }
    table.game=createMatch({mode,laps,seeker,players:team.map(m=>({
      id:m.id,name:m.name,outfit:m.outfit,female:!!(m.p?.[5]&flags.female)
    }))});
    table.at=team.map(()=>now);
    clearInterval(timer);last=packetAt=now;acc=0;
    timer=setInterval(advance,1000/30);timer.unref();
    announce();publish();
  }
  return {join:lobby,receive,leave,get busy(){return !!table},cancelRematch(){again.reset('new')},dispose(){again.reset();clearInterval(timer);table=null}};
}
