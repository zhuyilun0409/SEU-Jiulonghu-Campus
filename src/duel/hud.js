import * as T from 'three';
import {icon} from './icons.js';
import {getSchool,hz,names,ranks,roundSeconds,schools,campusSchools,restoreTicks,canFollowUp,controlBonus,followUp,tenths} from './powers.js';
import {counterCue} from './battle.js';
import {canShed} from './trials/relics.js';
import {moveFacts,moveTip} from './notes.js';
import {lesson} from './drill.js';
import {duoGuide,signal,versusStats} from './seating.js';
import {playerKeys,spells} from './shared.js';

const text=(el,value)=>{if(el.textContent!==value)el.textContent=value};
const keycaps=['J','1','2','3'];
const lockMarkup='<div class="duelLock" hidden role="timer">'+
  '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/>'+
  '<path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg>受控<time></time><b></b></div>';
const healthMarkup='<div class="duelSeal"></div><div class="duelRead"><div class="duelWho"><b></b><em></em><strong></strong></div>'+
  '<div class="duelLife"><i></i><u></u></div><div class="duelDetails"><i></i><i></i><span></span>'+lockMarkup+'</div></div>';
function health(el){
  el.innerHTML=healthMarkup;
  const seal=el.querySelector('.duelSeal'),name=el.querySelector('b'),type=el.querySelector('em');
  const hp=el.querySelector('strong'),level=el.querySelector('.duelLife i'),shield=el.querySelector('u');
  const record=el.querySelectorAll('.duelDetails i'),status=el.querySelector('span');
  const meter=el.querySelector('.duelLock'),time=meter.querySelector('time'),fill=meter.querySelector('b');
  return (f,g)=>{
    const s=getSchool(f.id);
    if(el.dataset.id!==s.id){
      el.dataset.id=s.id;el.style.setProperty('--school',s.color);seal.innerHTML=icon(f.id);
    }
    text(name,s.name);text(type,g.localPair?f.n+1+'P':f.n?g.drill?'陪练':g.peer?.rival??'人机 · '+ranks[g.rank]:'你');
    text(hp,String(f.hp));
    level.style.transform='scaleX('+f.hp/100+')';shield.style.width=f.shield+'%';
    record.forEach((v,i)=>v.classList.toggle('lit',g.wins[f.n]>i));
    const held=f.lock>0;
    meter.hidden=!held;status.hidden=held;
    if(held){
      text(time,tenths(f.lock)+'s');
      fill.style.transform='scaleX('+f.lock/f.lockDuration+')';
      return;
    }
    const effect=(s,n)=>s+' '+tenths(n)+'s';
    text(status,f.out?'落败':f.jam?'进程占用 '+tenths(f.jam)+'s':f.anchor?'地基锁定 '+tenths(f.anchor)+'s':f.pierce?'破防预备 '+tenths(f.pierce)+'s':f.phase?effect(getSchool(f.id).moves[2].name,f.phase):
      f.reflect?effect(getSchool(f.id).moves[2].name,f.reflect):f.reset?effect(getSchool(f.id).moves[2].name,f.reset):
      f.shield?getSchool(f.id).moves[2].name+' +'+f.shield:f.boost?effect(getSchool(f.id).moves[2].name,f.boost):f.slip?'闪身中':
      f.action?.slot?f.action.move.name+' · 蓄力':f.resist?'免控':'');
  };
}
const skillRoles=['控制技','伤害技','专属技'];
const skillList=(s,detailed=false)=>s.moves.map((m,i)=>'<div class="duelSkill" data-skill-kind="'+m.kind+'"><kbd>'+keycaps[i+1]+'</kbd>'+
  '<div class="duelSkillTop"><b>'+m.name+'</b><span>'+String(m.role??skillRoles[i])+'</span></div>'+
  '<small>'+(detailed?'<i>'+moveFacts(m)+'</i>'+moveTip(m):String(m.brief??m.tip).replace(m.name,'').trim())+'</small></div>').join('');
function keys(f,$,paired=false){
  const deck=paired?$('sdRack'+f.n):$('duelHand');
  if(paired)deck.parentElement.style.setProperty('--ink',getSchool(f.id).color);
  const buttons=paired?spells:[[4,-1],[4,1],[0],[1],[2],[3]];
  deck.innerHTML=buttons.map(([i,side],j)=>{
    const move=f.kit[i],guard=i===4;
    const label=guard?(side<0?'左闪':'右闪'):i===0?names[i]:move.name;
    const clue=guard?'闪身':i===0?'打断':move.role??names[i];
    const key=paired?playerKeys[f.n][j]:guard?(side<0?'A':'D'):keycaps[i];
    return '<button data-duel-key="'+i+'" data-duel-seat="'+f.n+'" data-side="'+(side||0)+'" aria-label="'+label+' · '+clue+'">'+
      '<span class="duelFace">'+icon(['basic','bind','damage',f.id,'dodge'][i])+'<b></b></span>'+
      '<span class="duelSpell"><strong>'+label+'</strong><small>'+clue+'</small></span><kbd>'+key+'</kbd>'+
      (i===0?'<span class="duelAmmo"><i></i><i></i></span>':'')+'</button>';
  }).join('');
  const slots=Array.from(deck.children,(b,j)=>({b,cd:b.querySelector('b'),hint:b.querySelector('small'),key:buttons[j]}));
  const charges=deck.querySelectorAll('.duelAmmo i');
  return (me,rival)=>{
    let ready=false;
    charges.forEach((mark,i)=>mark.classList.toggle('lit',me.palms>i));
    for(const {b,cd,hint,key:[i,side]} of slots){
      const ticks=me.cd[i],m=me.kit[i],locked=!!me.lock&&!m.escape&&!(i===4&&canShed(me));
      const waiting=ticks>0;
      const disabled=(i===3&&me.jam)||(i===4&&me.anchor);
      const link=!waiting&&!disabled&&!me.lock&&!me.step&&!me.action&&!me.recovery&&canFollowUp(m,rival.lock);
      b.classList.toggle('duelLink',link);
      if(link)ready=true;
      b.classList.toggle('waiting',waiting);b.classList.toggle('sealed',locked||disabled);
      b.classList.toggle('casting',me.action?.slot===i||i===4&&!!me.step&&me.dodgeSign===side);
      if(i===0)text(hint,me.palms?'打断':'回气');
      if(waiting){
        const duration=i===0&&!me.palms?restoreTicks:m.cd;
        b.style.setProperty('--wait',Math.min(1,ticks/duration)*360+'deg');
        text(cd,ticks>=hz*3?String(Math.ceil(ticks/hz)):tenths(ticks));
      }else text(cd,'');
    }
    return ready;
  };
}
function markers($){
  const target=$('duelTarget'),layer=$('duelFloaters'),pulse=$('duelPulse'),p=new T.Vector3();
  const nodes=new Map();
  return (g,camera,reduced,lens)=>{
    const rival=g.fighters[1];
    p.set(rival.x,1.14,rival.z).project(camera);
    const x=(p.x+1)*50,y=(1-p.y)*50;
    target.style.left=x+'%';target.style.top=y+'%';
    const r=Math.min(180,Math.max(51,innerHeight*.52/(Math.max(.2,p.z)*camera.position.distanceTo(
      p.set(rival.x,1.14,rival.z)))));
    target.style.width=target.style.height=r+'px';
    target.hidden=g.stage!=='live';
    let hit=0;
    for(const [e,el] of nodes)if(!g.events.includes(e)||g.clock-e.t>=41){el.remove();nodes.delete(e)}
    // Close hits from the same combo can be less than a popup apart.
    // Keep the newest one clear, lifting the preceding one above it.
    const lanes=[0,0];
    for(let i=g.events.length-1;i>=0;i--){
      const e=g.events[i];
      const age=g.clock-e.t;
      if(age>=41||!['evade','impact','repel','shatter'].includes(e.tag))continue;
      if(e.tag==='impact'&&!e.n&&e.damage)hit=Math.max(hit,1-age/18);
      let el=nodes.get(e);
      if(!el){
        el=document.createElement('div');nodes.set(e,el);layer.append(el);
        el.className=e.n?'duelBlow':'duelHurt';
        const value=e.tag==='evade'?'闪避':e.tag==='repel'?'震散':e.tag==='shatter'?'破防':e.damage?'−'+e.damage:'格挡';
        const line=e.kind==='reflect'?'反相回路 · 返伤':e.shattered?'击碎护盾':e.follow?'COMBO ×'+e.combo:e.interrupted?'打断 · '+e.interrupted:e.combo>1?e.combo+' 连击':'';
        el.innerHTML='<b>'+value+'</b>'+(line?'<small>'+line+'</small>':'')+
          (e.bonus?'<em>增伤 +'+e.bonus+'</em>':'');
        if(e.follow)el.classList.add('duelCombo');
        if(!e.damage)el.classList.add('avoided');
      }
      const older=lanes[e.n]++;
      // Reserve space for the combo badge beside each fighter even when
      // the phone camera frames both full bodies in a narrow viewport.
      if(lens){
        const actor=g.fighters[e.n];
        p.set(actor.x,1.26,actor.z).project(camera);
        const offset=(e.n?-1:1)*Math.min(.134,106/innerWidth);
        const side=T.MathUtils.clamp((p.x+1)*.5+offset,e.n?.6:.14,e.n?.86:.4);
        el.style.left=side*100+'%';
        el.style.top=T.MathUtils.clamp((1-p.y)*50-8,29,53)+'%';
      }else{
        el.style.left=e.n?'min(calc(100% - 4.2em), calc('+x+'% + max(11%, 94px)))':'max(4.2em, 13%)';
        el.style.top=(e.n?y-6:35)+'%';
      }
      const opacity=older>1||older&&innerHeight<510?0:older?.65:1;
      el.style.opacity=opacity*Math.min(1,(41-age)/15);
      const size=older?.78:1+.25*Math.sin(Math.min(1,age/10)*Math.PI);
      const lift=older?Math.max(66,Math.min(106,innerWidth*.08)):0;
      el.style.transform='translate(-50%, '+(-age*.91-lift)+'px) scale('+size+')';
    }
    pulse.style.opacity=hit*(reduced?.12:.71);
  };
}
export function board($,state){
  const d=$('duelSession'),me=health($('duelSelf')),cpu=health($('duelCPU')),marks=markers($);
  const banner=$('duelBanner'),title=banner.querySelector('strong'),subtitle=banner.querySelector('span');
  const clock=$('duelClock'),watch=clock.querySelector('b'),round=clock.querySelector('span');
  const tell=$('duelTell'),enemy=$('duelEnemy'),ready=$('duelStart');
  text($('duelRate'),controlBonus+'%');
  let refresh,second;
  const categoryList=category=>category==='campus'?campusSchools:schools;
  function populate(category,hero,rival){
    const list=categoryList(category);
    $('duelPowers').innerHTML=list.map(s=>'<button data-duel-power="'+s.id+'" style="--ink:'+s.color+'">'+icon(s.id)+'<b>'+s.name+'</b></button>').join('');
    enemy.innerHTML=list.map(s=>'<option value="'+s.id+'">'+s.name+'　·　'+s.type+'</option>').join('');
    for(const btn of $('duelCategories').children)btn.setAttribute('aria-pressed',btn.dataset.duelCategory===category);
    for(const btn of $('duelPowers').children)btn.setAttribute('aria-pressed',btn.dataset.duelPower===hero);
    enemy.value=list.some(s=>s.id===rival)?rival:list[1].id;
  }
  $('duelRanks').innerHTML=ranks.map((v,i)=>'<button data-duel-rank="'+i+'">'+v+'</button>').join('');
  function view(which){if(which!==d.dataset.view)d.dataset.view=which}
  function setup({hero,rival,rank,record},loaded){
    view('setup');
    const category=d.dataset.category==='campus'?'campus':'classic';
    const s=getSchool(hero),against=getSchool(rival);
    populate(category,hero,rival);
    for(const btn of $('duelRanks').children)btn.setAttribute('aria-pressed',Number(btn.dataset.duelRank)===rank);
    d.style.setProperty('--hero',s.color);d.style.setProperty('--rival',against.color);
    enemy.value=rival;$('duelEnemyIcon').innerHTML=icon(rival);
    $('duelCrest').innerHTML=icon(hero);text($('duelSchool'),s.name);text($('duelType'),s.type);
    $('duelSkills').innerHTML=skillList(s);
    const [won,total]=record[hero+rank]||[0,0];
    text($('duelHistory'),total?s.name+' · '+ranks[rank]+'　'+won+' 胜 / '+total+' 场':'每局 60 秒　·　率先赢下两局获胜');
    ready.disabled=!loaded;text(ready,loaded?'开始对决　⟶':'准备擂台…');
    $('duelLearn').disabled=!loaded;
  }
  function play(g){
    view('play');
    const school=getSchool(g.hero);
    d.style.setProperty('--hero',school.color);d.style.setProperty('--rival',getSchool(g.rival).color);
    refresh=keys(g.fighters[0],$,g.localPair);
    second=g.localPair?keys(g.fighters[1],$,true):null;
    if(!g.localPair&&$('sdRack0')){$('sdRack0').replaceChildren();$('sdRack1').replaceChildren()}
    if(g.localPair)$('duelHand').replaceChildren();
    $('duelDrill').hidden=!g.drill;
    d.classList.toggle('drill',!!g.drill);
    for(const b of $('duelDrill').querySelectorAll('[data-drill]'))b.setAttribute('aria-pressed',b.dataset.drill===g.drill?.kind);
    $('duelResume').textContent=g.drill?'继续练习':'继续对决';
    $('duelGuide').innerHTML=g.localPair?duoGuide(g):skillList(getSchool(g.hero),true);
  }
  function frame(g,camera,lens=0){
    const [a,b]=g.fighters;
    me(a,g);cpu(b,g);marks(g,camera,state.duelFlash,lens);
    const canLink=refresh(a,b);
    const seconds=roundSeconds-Math.floor(g.tick/hz);
    text(watch,g.drill?g.drill.success+'/'+g.drill.tries:seconds>0?String(seconds).padStart(2,'0'):'加时');
    clock.classList.toggle('late',!g.drill&&seconds<10);
    text(round,g.drill?'成功':g.trial?'试炼 '+(g.trial.index+1)+'/4':'第 '+g.round+' 局');
    const announcement=!g.drill&&(g.stage==='ready'||g.stage==='break'||g.tick<22&&!a.action&&!a.motion&&!a.step);
    banner.hidden=!announcement;
    if(announcement){
      const step=g.trial?'试炼 · 第'+'一二三四'[g.trial.index]+'场':'第'+['','一','二','三'][g.round]+'局';
      text(title,g.stage==='break'?(g.localPair?g.winner+1+'P 拿下一局':g.winner===0?'本局胜利':'本局落败'):g.stage==='ready'?step:'开战');
      text(subtitle,g.stage==='break'?(g.trial?step:g.wins.join('　∶　')):g.stage==='ready'?getSchool(g.hero).name+'　对　'+getSchool(g.rival).name:'');
    }
    if(g.localPair){
      tell.hidden=true;
      signal($('sdCall0'),g,0,canLink);
      signal($('sdCall1'),g,1,second(b,a));
      return;
    }
    const incoming=g.bolts.find(m=>m.from===1&&m.slot>0)??b.action;
    const danger=incoming?.slot&&incoming.move.damage;
    let prompt='',cue='',fraction=0;
    if(a.lock){
      cue='bound';fraction=a.lock/a.lockDuration;
      const escape=getSchool(a.id).moves[2].escape&&!a.cd[3];
      prompt='我方受控 '+tenths(a.lock)+'s　·　'+(escape?'可用潜行解控':b.lock?'对手 '+tenths(b.lock)+'s':'敌方技能 +'+controlBonus+'%');
    }
    else if(danger){
      const left=incoming.due-g.tick,wind=incoming.at-g.tick;
      cue=counterCue(g,incoming);
      const action=cue==='palm'?'掌击可打断':cue==='slip'?'现在闪身':wind>0?'蓄力中':'来袭';
      prompt=incoming.move.name+'　·　'+action;
      fraction=Math.max(0,1-left/(incoming.due-incoming.start));
    }else if(b.lock){
      cue='follow';fraction=b.lock/b.lockDuration;
      const early=s=>s.from===0&&!s.echo&&followUp(s.move,b.lock-(s.due-g.tick));
      const linking=a.action&&early(a.action)||g.bolts.some(early);
      prompt='对手受控 '+tenths(b.lock)+'s'+(canLink||linking?'　·　技能 +'+controlBonus+'%':'');
    }
    if(g.drill){
      const guidance=lesson(g);
      if(guidance)[prompt,cue,fraction]=guidance;
    }
    if(tell.dataset.cue!==cue)tell.dataset.cue=cue;
    if(prompt)tell.style.setProperty('--charge',fraction*100+'%');
    tell.hidden=announcement||!prompt;text(tell,prompt);
  }
  function result(g){
    if(g.localPair){versusStats($,g,state);view('result');return}
    const {damage,dodges,best,interrupts,bonusDamage,followUps}=g.stats[0];
    text($('duelMatchup'),getSchool(g.hero).name+'　对　'+getSchool(g.rival).name+'　/　'+(g.peer?.rival??ranks[g.rank]));
    text($('duelVictory'),g.winner===0?'对决胜利':'惜败');
    text($('duelScore'),g.wins.join('　∶　'));
    const report=$('duelBonus');
    report.hidden=!followUps;
    text(report,'控制连击 '+followUps+' 次'+(bonusDamage?'　·　额外伤害 +'+bonusDamage:''));
    $('duelStats').innerHTML=[['造成伤害',damage],['最高连击',best],['打断蓄力',interrupts],['成功闪身',dodges]]
      .map(([k,n])=>'<div><b>'+n+'</b><span>'+k+'</span></div>').join('');
    view('result');
  }
  return {view,setup,play,frame,result,setCategory(category){
    d.dataset.category=category;
    const list=categoryList(category);
    populate(category,list[0].id,list[1].id);
  }};
}
