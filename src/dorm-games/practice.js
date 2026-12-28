import {lessons,studyHand,verdicts} from './tile-school.js';
import {deals,endgame,endgameSolver,phrase,moveEndgame} from './endgame.js';
import {face,strip,label,pet} from './art.js';
import {rank} from './deal.js';
import {pattern,beats} from './landlord.js';
import {winds} from './mahjong.js';
import {tileName} from './tile-shapes.js';
import {waitBreakdown} from './scoring-panel.js';

const catalog={mahjong:lessons,landlord:deals};
const cmd=(key,text,cls='',attr='')=>`<button type="button" data-dt="study-${key}" class="dt-btn ${cls}" ${attr}>${text}</button>`;
const enabled=ok=>ok?'':' disabled';
const nr=i=>String(i+1).padStart(2,'0');
const held=(p,s)=>p.includes(s);
const opts=['国标练习','明牌残局'];

export function restoreLessons(raw){
  const out={};
  for(const [k,list] of Object.entries(catalog)){
    out[k]=Array.isArray(raw?.[k])?[...new Set(raw[k].filter(i=>Number.isInteger(i)&&i>=0&&i<list.length))]:[];
  }
  return out;
}

// No ordinary match, room, clock or checkpoint is touched by a lesson.
// The only retained data are the indices of completed exercises.
export function practice({progress,save,sounds,update,visible}){
  let kind,which,question,tiles,book,problem,game,solver,timer,ended,reveal,message;
  let history=[],selected=[];
  function done(){
    if(held(progress[kind],which))return;
    progress[kind].push(which);save();sounds?.confirm();
  }
  function stop(){clearTimeout(timer);timer=null}
  function close(){
    stop();problem=game=solver=question=null;
    history=[];selected=[];
  }
  function open(mode,n){
    close();kind=mode;tiles=kind==='mahjong';
    const a=catalog[kind];
    which=Number.isInteger(n)&&n>=0&&n<a.length?n:Math.max(0,a.findIndex((_,i)=>!held(progress[mode],i)));
    question=a[which];book=false;ended=null;reveal=false;message='';
    if(tiles)problem=studyHand(question);
    else{game=endgame(question.deal);solver=endgameSolver()}
  }
  const title=()=>opts[tiles?0:1];
  function navigation(){
    const a=catalog[kind],won=progress[kind];
    return `<div class="dt-study-bar"><small>${title()}　/　${nr(which)} · ${a.length}</small>
      ${cmd('list',book?'返回练习':'题单　'+won.length+' / '+a.length,'dt-plain')}</div>`;
  }
  function list(){
    return navigation()+`<h2>${title()}</h2><p>进度在这份存档中保留，练习不影响牌桌胜负或暂停的牌局。</p>
      <div class="dt-lessons">${catalog[kind].map((q,i)=>cmd('jump',
        `<i>${nr(i)}</i>${q.name}<b>${held(progress[kind],i)?'✓':'›'}</b>`,
        i===which?'dt-mint':'','data-i="'+i+'"')).join('')}</div>`;
  }
  function status(text){
    return `<div class="dt-study-note" role="status">${text}</div>`;
  }
  function footer(){
    const finish=which===catalog[kind].length-1;
    const next=finish?cmd('list','返回题单','dt-gold'):cmd('jump','下一题　→','dt-gold','data-i="'+(which+1)+'"');
    return `<div class="dt-study-actions">${!tiles&&history.length?cmd('undo','悔一步'):''}${cmd('retry','再试一次')}${next}</div>`;
  }
  function answers(){
    const {target,cuts,choices,best,outs,g}=problem;
    const ok=ended===true;
    const right=target!=null?verdicts[choices[0]]:'打'+tileName(choices[0])+'　·　'+best+(question.high?' 番':' 张');
    const mine=target!=null?outs:cuts.find(z=>z.r===selected[0]).outs;
    return `<div class="dt-study-result"><strong>${ok?'答对了':'再想一想'}　·　${right}</strong><p>${question.note}</p></div>`+
      footer()+(target==null?'<h3>你打出'+tileName(selected[0])+'后的听口</h3>':'')+
      waitBreakdown(mine,g.players[0].flowers.length)+
      (!ok&&target==null?'<h3>推荐打'+tileName(choices[0])+'后的听口</h3>'+waitBreakdown(cuts[0].outs,g.players[0].flowers.length):'');
  }
  function mahjong(){
    const {target,hand,melds,river}=problem,judge=target!=null,ready=selected.length>0;
    const aim=judge?'这张牌怎样才够 8 番？':question.high?'打哪张，能让最高自摸番数最大？':'打哪张，可点和的未见张数最多？';
    const tiles=hand.map(id=>{
      const on=selected.includes(rank(id))&&hand.find(x=>rank(x)===rank(id))===id;
      return judge||ended!=null?`<span class="${!judge&&on?'dt-up':''}">${face(id,true)}</span>`:
        `<button type="button" data-dt="study-cut" aria-label="选${label(id,true)}" data-i="${id}" aria-pressed="${on}">${face(id,true)}</button>`;
    }).join('');
    return `<div class="dt-study-caption"><span>${winds[question.round||0]}风圈　/　${winds[question.wind||0]}家</span>
      <span>花牌 ${question.flowers||0} 张　·　普通来牌</span></div>
      <div class="dt-study-cloth">
        <div class="dt-study-sets">${melds.length?melds.map(m=>'<span>'+strip(m.cards,true)+'</span>').join(''):'<small>门前清</small>'}
        ${river.length?'<strong>已见</strong><span>'+strip(river,true)+'</span>':''}
        ${judge?'<b>来牌</b>'+face(target*4,true):''}</div>
        <div class="dt-study-hand dt-study-tiles">${tiles}</div>
      </div>
      <div class="dt-study-prompt">${aim}</div>`+
      (ended!=null?answers():`<div class="dt-study-actions">
      ${judge?verdicts.map((w,i)=>cmd('answer',w,selected[0]===i?'dt-mint':'','data-i="'+i+'" aria-pressed="'+(selected[0]===i)+'"')).join(''):
        '<span>'+(ready?'拟打 '+tileName(selected[0]):'点一张手牌')+'</span>'}</div>
        ${reveal?status(question.hint):''}
        <div class="dt-study-actions">${cmd('clue',reveal?'收起提示':'一点提示')+cmd('confirm','看答案','dt-gold',enabled(ready))}</div>`);
  }
  function landlord(){
    const g=game,myTurn=!g.turn&&ended==null,can=beats(pattern(selected),g.prior);
    const last=g.log.slice(-3);
    const seat=j=>`<div class="dt-study-seat">${pet(j)}<small>${g.players[j].name} · ${g.players[j].hand.length} 张</small>
        <div>${strip(g.players[j].hand)}</div></div>`;
    const hand=g.players[0].hand.map(id=>`<button type="button" data-dt="study-card" data-i="${id}"
      aria-label="${label(id,false)}" aria-pressed="${selected.includes(id)}" ${enabled(myTurn)}>${face(id)}</button>`).join('');
    const line=myTurn?g.prior?'要接 '+phrase(g.prior.cards):g.seq?'你领出':'你是地主，先出完手牌就赢':ended!=null?'本题结束':g.players[g.turn].name+'正在出牌';
    return `<div class="dt-study-caption"><span>明牌　/　你是地主</span><span>两位农民合作应对</span></div>
      <div class="dt-study-cloth">
        <div class="dt-study-opponents">${seat(2)}${seat(1)}</div>
        <div class="dt-study-history" aria-live="polite">${last.length?last.map(x=>`<span><b>${g.players[x.seat].name}</b> ${x.cards.length?phrase(x.cards):'不出'}</span>`).join(''):'<span>下家先接牌，然后是上家</span>'}</div>
        <div class="dt-study-hand dt-study-cards">${hand}</div>
      </div><div class="dt-study-prompt">${line}</div>`+
      (ended!=null?`<div class="dt-study-result"><strong>${ended===true?'成功破局':g.players[g.winner].name+'先出完了'}</strong><p>${question.note}</p></div>`+footer():
      `<div class="dt-study-actions">${cmd('clue',reveal?'提示出牌':'思路')}
        ${cmd('undo','悔一步','',enabled(history.length))}
        ${cmd('pass','不出','',enabled(myTurn&&g.prior))}
        ${cmd('play','出牌','dt-gold',enabled(myTurn&&can))}</div>
        ${message?status(message):reveal?status(question.hint):''}`);
  }
  function html(){return book?list():navigation()+'<h2>'+question.name+'</h2>'+(tiles?mahjong():landlord())}
  function defense(){
    stop();
    if(!game||book||!visible()||ended!=null||!game.turn)return;
    timer=setTimeout(()=>{
      if(!visible()||!game||book||ended!=null||!game.turn)return;
      play(solver.ask(game).cards);
      update(true);
    },480);
  }
  function play(cards){
    const mine=!game.turn;
    const copy=mine?JSON.parse(JSON.stringify(game)):null;
    if(!moveEndgame(game,cards))return;
    if(mine)history.push(copy);
    selected=[];message='';reveal=false;
    if(game.phase==='over'){
      ended=game.winner===0;
      if(ended)done();
    }else{
      if(cards.length)sounds?.table?.(false,'出牌');
      defense();
    }
  }
  function act(key,i){
    if(!question)return;
    let keep=true;
    if(key==='list'){book=!book;defense();keep=false}
    else if(key==='jump'||key==='retry'){
      open(kind,key==='jump'?i:which);keep=false;
    }else if(key==='clue'&&ended==null){
      if(game&&reveal&&game.turn===0){
        const move=solver.ask(game);
        selected=move.cards.slice();
        message=move.score>0?'试试 '+phrase(selected):'这条路已没有必胜解，可以悔一步。';
      }else reveal=!reveal;
    }else if(tiles&&ended==null){
      if(key==='answer'&&verdicts[i])selected=[i];
      if(key==='cut'&&problem.hand.includes(i))selected=[rank(i)];
      if(key==='confirm'&&selected.length){
        ended=problem.choices.includes(selected[0]);
        if(ended)done();
      }
    }else if(game){
      if(key==='undo'&&history.length){
        stop();game=history.pop();selected=[];ended=null;reveal=false;message='';
      }else if(!game.turn&&ended==null){
        if(key==='card'&&game.players[0].hand.includes(i)){
          selected=selected.includes(i)?selected.filter(n=>n!==i):selected.concat(i);message='';
        }
        if(key==='pass'&&game.prior)play([]);
        if(key==='play'&&beats(pattern(selected),game.prior))play(selected);
      }
    }
    update(keep);
  }
  function keydown(key){
    if(book)return false;
    if(key==='KeyH'&&ended==null)act('clue');
    else if(key==='Backspace'&&game)act('undo');
    else if(key==='KeyP'&&game)act('pass');
    else if(key==='Enter'||key==='NumpadEnter')act(tiles?'confirm':'play');
    else if(tiles&&problem.target!=null&&/^Digit[1-4]$/.test(key))act('answer',Number(key.slice(-1))-1);
    else return false;
    return true;
  }
  return {open,close,act,html,defense,keydown};
}
