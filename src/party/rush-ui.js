import {createElement,Bike,Coffee,ChevronUp,ChevronDown,ChevronsUp,ArrowLeft,ArrowRight,Sunrise,Timer,Origami,CreditCard} from 'lucide';
import {bikeTime,coffeeTime,classClock,rushCue,slideTime,watchTime,creditTime,powerNames} from './rush.js';
import {stages,rushLength} from './rush-route.js';
import css from './rush.css';

const $=id=>document.getElementById(id);
const svg=k=>createElement(k).outerHTML;
const put=(id,value)=>{const el=$(id);if(el.textContent!==String(value))el.textContent=value};
const leaf='<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="#ffe090" stroke="#f6b447" stroke-width="2"/><path d="M25 29l3 10-4 1-1-10C18 26 8 28 8 20Q8 8 22 9l2 8 3-9q13 2 13 11c0 7-9 6-15 10Z" fill="#9d5726"/></svg>';
export const rushHelp=touch=>touch?'左右滑动换道，上滑跳跃，再上滑二段跳。下滑压低身体，空中下滑快速落地。':
  'A / D 或 ← → 换道　空格或 ↑ 跳跃　再按一次二段跳　S 或 ↓ 下蹲　空中下蹲快速落地';
export const rushRule='避开黄圈同学，跳橙栏，滑过绿横幅。单车加速，咖啡吸章，学分卡积分翻倍。';
export const rushGear=touch=>(touch?'点道具':'按 E')+' 用怀表减速或展开纸翼。';
const arrow={left:[ArrowLeft,'左移','左滑'],right:[ArrowRight,'右移','右滑'],hurdle:[ChevronUp,'跳跃','上滑'],
  stack:[ChevronsUp,'二段跳','上滑两次'],second:[ChevronUp,'再跳一次','再上滑'],banner:[ChevronDown,'下蹲','下滑']};
export function installRush(){
  const sheet=document.createElement('style');sheet.textContent=css;document.head.append(sheet);
  const controls=[['left','←','左移'],['right','→','右移'],['duck','↓','下蹲'],['jump','↑','跳跃']];
  const icon=(action,symbol,name)=>'<button type="button" data-rush="'+action+'" aria-label="'+name+'"><b>'+symbol+'</b><small>'+name+'</small></button>';
  $('cupPlay').insertAdjacentHTML('beforeend',
    '<div id="rushHUD" hidden>'+
      '<div id="rushClock">'+svg(Sunrise)+'<div><small id="rushBell"></small><b id="rushTime"></b></div></div>'+
      '<div id="rushRoute"><div><span id="rushStop"></span><b id="rushDistance"></b></div>'+
        '<div class="rushTrack"><u></u>'+stages.slice(1).map(s=>'<i style="left:'+s.d/rushLength*100+'%"></i>').join('')+'</div></div>'+
      '<div id="rushWallet">'+leaf+'<b id="rushBadges"></b><span id="rushCombo"></span></div>'+
      '<div id="rushAction" hidden><i></i><b></b></div>'+
      '<div id="rushFlash" role="status"></div>'+
      '<div id="rushAbilities">'+
        '<div id="rushBoost">'+svg(Bike)+'<span>单车</span><b></b><i></i></div>'+
        '<div id="rushCoffee">'+svg(Coffee)+'<span>咖啡</span><b></b><i></i></div>'+
        '<div id="rushCredit">'+svg(CreditCard)+'<span>积分 ×2</span><b></b><i></i></div>'+
        '<div id="rushFocus">'+svg(Timer)+'<span>半速</span><b></b><i></i></div>'+
        '<div id="rushGlide">'+svg(Origami)+'<span>滑翔</span><b></b><i></i></div></div>'+
      '<button type="button" id="rushUse" data-rush="use" hidden>'+
        svg(Origami)+svg(Timer)+'<span><b></b><small></small></span><kbd>E</kbd></button>'+
      '<div id="rushStart"><small></small><strong></strong><span></span></div>'+
      '<div id="rushKeys"><kbd>A</kbd><kbd>D</kbd> 换道　<kbd>空格</kbd> 跳跃 · 可二段　<kbd>S</kbd><span>下蹲 / 快落</span></div>'+
      '<div id="rushTouch">'+controls.map(args=>icon(...args)).join('')+'</div>'+
      '<div id="rushMotion"></div></div>');
  const progress=$('rushRoute').querySelector('u'),start=$('rushStart'),notice=$('rushAction');
  const jump=$('rushTouch').querySelector('[data-rush="jump"]'),jumpLabel=jump.querySelector('small');
  const duck=$('rushTouch').querySelector('[data-rush="duck"]');
  const use=$('rushUse'),caption=use.querySelector('small'),name=use.querySelector('b');
  const duckLabel=duck.querySelector('small'),down=$('rushKeys').querySelector('span');
  const meters=[$('rushBoost'),$('rushCoffee'),$('rushCredit'),$('rushFocus'),$('rushGlide')]
    .map(el=>({el,text:el.querySelector('b'),bar:el.querySelector('i')}));
  let last='';
  function render(g,p,mobile){
    const ready=g.phase==='ready',end=g.phase==='arrival';
    const urgent=g.left<=10&&!ready,late=g.left<=0&&!ready&&!g.onTime;
    $('rushClock').classList.toggle('urgent',urgent&&!g.onTime);
    const compare=g.hasPace&&g.paceEnabled&&!ready&&!end&&Number.isFinite(g.paceGap);
    const delta=Math.abs(g.paceGap);
    put('rushBell',compare?(delta<.03?'与影子齐平':(g.paceGap<0?'领先 ':'落后 ')+delta.toFixed(2)+'s'):late?'已过上课时间':'08:00 上课');
    put('rushTime',classClock(g));
    put('rushStop',stages[g.stage].label);
    put('rushDistance','还剩 '+Math.ceil(rushLength-p.d)+' m');
    $('rushRoute').hidden=end||p.d>rushLength-11;
    progress.style.transform='scaleX('+p.d/rushLength+')';
    put('rushBadges',p.badges);
    put('rushCombo',p.glide?'空中 '+p.airBadges:p.credit&&p.creditGain?'奖励 +'+p.creditGain:
      p.wind?'顺风加速':p.streak>=5?'连收 '+p.streak:'');
    $('rushWallet').classList.toggle('wind',p.wind>0);
    $('rushWallet').classList.toggle('picked',g.pickup>.102);
    const cue=rushCue(g,p);
    notice.hidden=!cue;
    if(cue){
      const [symbol,key,swipe]=arrow[cue.action];
      const label=(mobile?swipe:key)+(cue.steps===2?(mobile?'两次':'两道'):'')+
        (cue.item==='bike'?' · 单车':cue.item==='coffee'?' · 咖啡':cue.crowd?' · 让行':'');
      if(last!==label){
        notice.firstElementChild.innerHTML=svg(symbol);
        notice.lastElementChild.textContent=label;last=label;
      }
      notice.classList.toggle('now',cue.now);
      notice.style.setProperty('--cue',cue.progress);
    }
    const choice=p.d>846&&p.d<868&&!p.pocket&&!p.glide;
    put('rushFlash',end||ready?'':g.signalTime?g.signal:choice?'左拿怀表 · 右拿纸翼':p.d>1100?'纪忠楼南门 · 即将到达':p.d>221&&p.d<257?'前方右转 · 自动过弯':'');
    $('rushFlash').classList.toggle('brake',!!p.hurt);
    const seconds=[p.boost,p.magnet,p.credit,p.focus,p.glide],total=[bikeTime,coffeeTime,creditTime,watchTime,p.glideTotal];
    for(const [i,{el,text,bar}] of meters.entries()){
      el.hidden=end||!seconds[i];
      if(el.hidden)continue;
      const s=Math.ceil(seconds[i]*10)/10;
      if(text.textContent!==s.toFixed(1)+' s')text.textContent=s.toFixed(1)+' s';
      bar.style.transform='scaleX('+seconds[i]/total[i]+')';
    }
    use.hidden=end||!p.pocket;
    if(!use.hidden){
      if(use.dataset.item!==p.pocket){
        use.dataset.item=p.pocket;name.textContent=powerNames[p.pocket];
      }
      use.disabled=!!(p.glide||p.focus||p.brake);
      const action=use.disabled?'稍候使用':(mobile?'点击':'')+(p.pocket==='wing'?'起飞':'放慢时间');
      if(caption.textContent!==action)caption.textContent=action;
    }
    const motion=end?'':p.brake?'brake':p.focus?'focus':p.glide?'fly':p.boost?'fast':p.jumps===2?'jump':p.wind?'wind':'';
    if($('rushMotion').dataset.fx!==motion)$('rushMotion').dataset.fx=motion;
    start.hidden=!ready&&!end;
    start.classList.toggle('arrived',end);
    if(!start.hidden){
      start.firstElementChild.textContent=end?'纪忠楼   /   南门打卡':'桃园    →    纪忠楼';
      start.querySelector('strong').textContent=end?(g.onTime?'准时到达':'迟到了'):Math.ceil(g.left);
      start.lastElementChild.textContent=end&&g.sprint?(g.sprint.remaining?'等 '+g.sprint.remaining+' 位同学冲线':'正在结算同跑成绩'):end?classClock(g)+'  ·  '+p.badges+' 枚银杏章':mobile?'左右滑换道 · 上滑可二段跳 · 下滑下蹲':'跟着银杏章走，提示变黄时行动';
    }
    $('rushTouch').hidden=ready||end;
    $('rushKeys').hidden=end;
    const canDouble=p.jumps===1&&!p.drop&&!p.repeat&&!p.glide;
    const upAction=p.glide?'滑翔中':canDouble?'二段跳':'跳跃';
    if(jumpLabel.textContent!==upAction)jumpLabel.textContent=upAction;
    if(duckLabel.textContent!==(p.glide?'收翼':'下蹲')){
      duckLabel.textContent=p.glide?'收翼':'下蹲';
      duck.setAttribute('aria-label',duckLabel.textContent);
      down.textContent=p.glide?'收翼俯冲':'下蹲 / 快落';
    }
    jump.disabled=!!p.glide;
    jump.classList.toggle('charged',canDouble);
    duck.classList.toggle('charged',p.slide>slideTime*.2);
  }
  return render;
}

export const rushPoster=`<svg class="rushSun" viewBox="0 0 244 112" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs><linearGradient id="morning" x2="0" y2="1"><stop stop-color="#ec7b51"/><stop offset="1" stop-color="#ffdf83"/></linearGradient></defs>
  <path fill="url(#morning)" d="M0 0H244V112H0z"/>
  <circle fill="#fff3bc" cx="147" cy="52" r="44"/>
  <path fill="#fff9de" d="M0 26h48q5-11 15-6 9-16 22-2 17-3 26 8zm163-2h53q-12-9-23-7-9-11-21 1z"/>
  <path fill="#bc8061" d="M0 69V48h39v-8h42v13h96V38h31v10h36v25z"/>
  <path fill="#285361" d="M0 49h38v-4h39v14h101V47h36v-4h30v69H0z"/>
  <path fill="#69966b" d="M0 64h24Q10 27 40 20q23-2 20 33 18-16 28 11h92q7-25 22-13-5-29 20-35 25 1 22 50L244 80H0z"/>
  <path fill="#368278" d="M0 56q19-9 35 3 10-18 33 7l67 1h57q21-17 29-7 10-15 23-10v35H0z"/>
  <path fill="#416a6e" d="M116 66h33l95 39v7H0v-10z"/>
  <path fill="#ffcd74" d="M0 97l116-31L0 103zm244 0-95-31 95 37z"/>
  <path fill="#ffecc0" d="M38 112l85-46-70 46zm178 0-79-46 62 46z"/>
  <g fill="none" stroke="#16353e" stroke-width="6"><circle cx="94" cy="85" r="20"/><circle cx="159" cy="85" r="20"/></g>
  <g fill="none" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
    <path stroke="#ffba39" d="M94 85l14-29 18 29H94l27-6 26-22-39 2m51 26-15-38"/>
    <path stroke="#112f39" d="M103 54h11m26-7h12M107 54l-2-5"/>
    <path stroke="#132e42" stroke-width="9" d="M111 49l23 11-10 27h7"/>
    <path stroke="#09425a" stroke-width="10" d="M107 48l-6 15 15 14h5"/>
    <path stroke="#fff6d1" stroke-width="16" d="M111 43l19-17"/>
    <path stroke="#f7ad73" stroke-width="6" d="M128 32l6 13 17 2"/>
    <path stroke="#0c6b73" stroke-width="13" d="M103 35l14-13"/>
  </g>
  <circle cx="139" cy="18" r="10" fill="#ffbc7a"/>
  <path fill="#163244" d="M131 24q-10-9 1-17t20 6l-13 2-6 11z"/>
  <g stroke="#ffffd5" stroke-linecap="round" stroke-width="3"><path d="M55 33h38M23 40h51M57 48h27"/></g>
</svg><div><b>早八冲刺</b><span>桃园 → 纪忠楼</span></div>`;
