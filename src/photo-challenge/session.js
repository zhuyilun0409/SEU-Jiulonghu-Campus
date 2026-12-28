import html from './session.html';
import css from './photo.css';
import {answerQuiz,createQuiz,revealClue,quizLength} from './model.js';
import library from './shots/library.jpg';
import gate from './shots/gate.jpg';
import academy from './shots/academy.jpg';
import bridge from './shots/bridge.jpg';
import arena from './shots/arena.jpg';
import pool from './shots/pool.jpg';
import field from './shots/field.jpg';
import dorm from './shots/dorm.jpg';
import engineer from './shots/engineer.jpg';
import humanity from './shots/humanity.jpg';
import garden from './shots/garden.jpg';
import walk from './shots/walk.jpg';
import tower from './shots/tower.jpg';
import lawn from './shots/lawn.jpg';
import avenue from './shots/avenue.jpg';

const images={library,gate,academy,bridge,arena,pool,field,dorm,engineer,humanity,garden,walk,tower,lawn,avenue};
export function installPhotoChallenge(){
  const style=document.createElement('style');style.textContent=css;document.head.append(style);
  document.body.insertAdjacentHTML('beforeend',html);
}

export function photoChallenge({$,state,save,notify,resetInput,sounds}){
  const dialog=$('photoChallenge');
  let game,view='intro',timer=0;
  function show(next){
    view=next;
    for(const section of dialog.querySelectorAll('[data-photo-view]'))section.hidden=section.dataset.photoView!==next;
    dialog.scrollTop=0;
  }
  function open(){
    if(dialog.open)return;
    $('rqStatus').textContent=state.orient?.pending?'有一条定向路线可以继续':state.orient?.rounds?'校园定向最高 '+state.orient.best+' 分':'';
    $('photoCover').src=images.bridge;show('intro');dialog.showModal();resetInput?.();
  }
  function close(){dialog.close()}
  function renderRound(){
    const question=game.questions[game.index];
    $('photoRound').textContent=(game.index+1)+' / '+quizLength;
    $('photoScore').textContent=game.score+' 分';
    $('photoImage').src=images[question.id];$('photoCaption').textContent=question.title;
    $('photoClue').textContent='查看线索 · 本题答对得 80 分';
    $('photoClue').disabled=false;$('photoFeedback').textContent='';
    const steps=$('photoSteps'),body=$('photoOptions');
    steps.replaceChildren();body.replaceChildren();
    game.questions.forEach((q,i)=>{
      const segment=document.createElement('i');
      const result=game.results[i];
      segment.className=result?(result.correct?'right':'wrong'):i===game.index?'current':'';
      steps.append(segment);
    });
    question.options.forEach((option,i)=>{
      const button=document.createElement('button');
      button.dataset.number=i+1;button.textContent=option;button.setAttribute('aria-label',option);
      button.onclick=()=>choose(option);body.append(button);
    });
    dialog.scrollTop=0;
  }
  $('photoClue').onclick=()=>{
    if(view!=='play'||timer||!revealClue(game))return;
    $('photoClue').textContent='线索 · '+game.questions[game.index].clue;
    $('photoClue').disabled=true;
  };
  function start(){
    clearTimeout(timer);timer=0;game=createQuiz(Math.random,game);
    show('play');renderRound();
  }
  function choose(value){
    if(view!=='play'||timer)return;
    const result=answerQuiz(game,value);
    if(!result)return;
    for(const button of $('photoOptions').children){
      button.disabled=true;
      if(button.textContent===result.round.answer)button.dataset.correct='true';
      if(button.textContent===value&&!result.correct)button.dataset.wrong='true';
    }
    $('photoClue').disabled=true;$('photoClue').textContent='观察要点 · '+result.round.clue;
    $('photoSteps').children[game.index-1].className=result.correct?'right':'wrong';
    $('photoScore').textContent=result.score+' 分';
    $('photoFeedback').textContent=result.correct?'判断正确　+'+result.points+' 分':'正确地点是「'+result.round.answer+'」';
    if(result.correct)sounds.confirm();
    timer=setTimeout(()=>{
      timer=0;
      if(!dialog.open)return;
      if(game.done)finish();else renderRound();
    },result.correct?950:1550);
  }
  function review(index){
    const result=game.results[index];
    if(!result)return;
    const {round,correct,choice,points,clue}=result;
    for(const [i,button] of [...$('photoRoll').children].entries())button.setAttribute('aria-pressed',String(i===index));
    $('photoReviewImage').src=images[round.id];
    $('photoReviewImage').alt=round.answer;
    $('photoReviewTitle').textContent=round.answer;
    $('photoReviewChoice').textContent=correct?(clue?'使用线索':'独立答对')+'　+'+points+' 分':'你选了「'+choice+'」';
    $('photoReviewTip').textContent=round.clue;
  }
  function finish(){
    const best=Math.max(Number(state.photoBest)||0,game.score);
    state.photoBest=best;state.photoCorrect=Math.max(Number(state.photoCorrect)||0,game.correct);save();
    $('photoResultTitle').textContent=game.correct===quizLength?'全部认出来了':'回看本局';
    $('photoResultText').textContent='答对 '+game.correct+' / '+quizLength+' 题，获得 '+game.score+' 分。使用 '+game.hints+' 次线索，个人最高分 '+best+' 分。';
    const roll=$('photoRoll');roll.replaceChildren();
    game.results.forEach(({round,correct,points},i)=>{
      const button=document.createElement('button'),image=document.createElement('img'),tag=document.createElement('span');
      button.setAttribute('aria-label','第 '+(i+1)+' 题，'+round.answer+'，'+points+' 分');
      button.dataset.correct=String(correct);button.onclick=()=>review(i);
      image.src=images[round.id];image.alt='';tag.textContent=correct?'+'+points:'回看';
      button.append(image,tag);roll.append(button);
    });
    const miss=game.results.findIndex(r=>!r.correct);
    review(miss<0?0:miss);show('result');
    notify?.('看图猜校园 · '+game.score+' 分');
  }
  $('photoStart').onclick=start;$('photoAgain').onclick=start;$('photoClose').onclick=close;
  dialog.addEventListener('close',()=>{clearTimeout(timer);timer=0;resetInput?.()});
  function keydown(event){
    if(!dialog.open||event.ctrlKey||event.metaKey||event.altKey)return false;
    if(event.code==='Escape'){close();return true}
    if(!/^Digit[1-5]$/.test(event.code)||view==='intro')return false;
    if(!event.repeat){
      const row=$(view==='play'?'photoOptions':'photoRoll');
      row.children[Number(event.code.slice(-1))-1]?.click();
    }
    return true;
  }
  return {open,close,keydown,get active(){return dialog.open},get dialog(){return dialog}};
}
