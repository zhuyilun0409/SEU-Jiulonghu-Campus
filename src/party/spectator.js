import {forms} from './square.js';

// This side activity stays on the spectator's device. The only observations
// it consumes are revealed disguises, never locations or still-hidden forms.
export function spectator(){
  const seen=new Set();
  let pick=-1,last='',hits=0,tries=0;
  function reveal(players){
    const found=players.filter(p=>p.found&&!p.out&&!p.seeker&&!seen.has(p.index))
      .sort((a,b)=>a.found-b.found||a.index-b.index);
    for(const p of found){
      seen.add(p.index);
      if(pick===-1)continue;
      const correct=pick===p.form;
      hits+=Number(correct);tries++;
      last=(correct?'猜中了 · ':'这次是')+forms[p.form];
      pick=-1;
    }
  }
  function choose(i){
    if(pick!==-1||!Number.isInteger(i)||!forms[i])return false;
    pick=i;return true;
  }
  return {reveal,choose,get pick(){return pick},get last(){return last},
    get report(){return (tries?'观战猜中 '+hits+' / '+tries+' 次 · '+last:'')+
      (pick!==-1?(tries?' · ':'')+'未揭晓的选择不计次数':'')}};
}

export function spectatorPanel($){
  const box=$('cupGuess'),toggle=$('cupGuessToggle'),body=$('cupGuessBody');
  let play,expanded=false;
  function fill(){
    toggle.setAttribute('aria-expanded',String(expanded));body.hidden=!expanded;
    const locked=play.pick!==-1;
    const title=locked?'已选 · '+forms[play.pick]:play.last||'猜下一件伪装';
    const next=title+(expanded?'　−':'　＋');
    if(toggle.textContent!==next)toggle.textContent=next;
    for(const [i,b] of buttons.entries()){
      if(b.disabled!==locked)b.disabled=locked;
      const pressed=String(i===play.pick);
      if(b.getAttribute('aria-pressed')!==pressed)b.setAttribute('aria-pressed',pressed);
    }
  }
  const buttons=forms.map((name,i)=>{
    const b=document.createElement('button');
    b.textContent=name;b.type='button';
    b.onclick=()=>{if(play?.choose(i)){expanded=false;fill()}};
    body.append(b);return b;
  });
  toggle.onclick=()=>{expanded=!expanded;fill()};
  function watch(g,me){
    if(g.kind!=='hide'||g.phase!=='live'||!me.found||me.out||me.seeker){
      if(!box.hidden)box.hidden=true;
      return;
    }
    play??=spectator();
    play.reveal(g.players);
    if(box.hidden)box.hidden=false;
    fill();
  }
  function report(g){
    if(!play||g.kind!=='hide'||g.cancelled)return;
    play.reveal(g.players);
    if(play.report){$('cupGuessResult').textContent=play.report;$('cupGuessResult').hidden=false}
  }
  return {watch,report,reset(){play=null;expanded=false;box.hidden=true;$('cupGuessResult').hidden=true}};
}
