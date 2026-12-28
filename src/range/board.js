import {paper} from './targets.js';
import {roundSize,equipment,events,markKey} from './match.js';
import {reviewRound,roundHistory} from './review.js';

function plot(canvas,shots,prior=[]){
  const ctx=canvas.getContext('2d'),r=canvas.width*.448;
  ctx.save();ctx.clearRect(0,0,canvas.width,canvas.height);ctx.translate(canvas.width/2,canvas.height/2);
  paper(ctx,r,false);
  for(const hit of prior){
    const limit=Math.max(1,Math.hypot(hit.x,hit.y)/1.025);
    ctx.beginPath();ctx.arc(r*hit.x/limit,-r*hit.y/limit,r*.083,0,Math.PI*2);
    ctx.lineWidth=r*.045;ctx.strokeStyle='#fff9';ctx.stroke();
    ctx.lineWidth=r*.03;ctx.strokeStyle='#2c53ccdf';ctx.stroke();
  }
  for(const hit of shots){
    const latest=hit===shots.at(-1),limit=Math.max(1,Math.hypot(hit.x,hit.y)/1.025);
    ctx.beginPath();ctx.arc(r*hit.x/limit,-r*hit.y/limit,r*(latest?.065:.043),0,Math.PI*2);
    ctx.fillStyle=hit.points?(latest?'#073138':'#102227ba'):'#f57451';ctx.fill();
    ctx.strokeStyle='white';ctx.lineWidth=r*.018;ctx.stroke();
  }
  ctx.restore();
}
const hitStyle=n=>n===10?'rgTen':n?'rgHit':'rgMiss';
export function rangeBoard($,dialog){
  const remember=roundHistory();
  const touch=()=>matchMedia('(any-pointer:coarse),(max-width:830px)').matches;
  const fill=(id,txt)=>{
    const el=$(id);
    if(el.textContent!==String(txt))el.textContent=txt;
  };
  const pips=Array.from({length:roundSize},()=>$('rangePips').appendChild(document.createElement('i')));
  const series=Array.from({length:roundSize},()=>$('rangeSeries').appendChild(document.createElement('span')));
  function help(g){
    if(touch())return g.tool==='bow'?'滑动瞄准 · 满弓后松手 · 拖动左下角靶纸走位':'滑动瞄准 · 点按射击 · 拖动左下角靶纸走位';
    return g.tool==='bow'?'按住左键蓄力，满弓后松开 · 右键精瞄':'左键点射 · 按住右键精瞄';
  }
  function show(view){
    dialog.dataset.view=view;
    for(const id of ['Setup','Play','Pause','Result'])$('range'+id).hidden=id.toLowerCase()!==view;
    $('rangeLeave').hidden=view!=='setup';
  }
  function guide(point,done){
    const el=$('rangeGuide'),x=point.x,y=-point.y;
    const offscreen=!done&&(Math.abs(x)>.94||Math.abs(y)>.87);
    if(el.hidden===offscreen)el.hidden=!offscreen;
    if(!offscreen)return;
    // Stay inside the safe area without covering the score or the trigger.
    const scale=Math.max(Math.abs(x)/.81,Math.abs(y)/.55);
    el.style.left=50*(1+x/scale)+'%';el.style.top=50*(1+y/scale)+'%';
    el.firstElementChild.style.transform='rotate('+Math.atan2(y*innerHeight,x*innerWidth)+'rad)';
  }
  function choices(g,records){
    for(const name of ['tool','mode','distance']){
      for(const b of dialog.querySelectorAll('[data-'+name+']'))b.setAttribute('aria-pressed',String(b.dataset[name]===String(g[name])));
    }
    fill('rangeRule',events[g.mode].hint);fill('rangeHelp',help(g));
    const best=records?.[markKey(g)];
    fill('rangeBest',best===undefined?'暂无纪录':'个人最佳  '+best+' 环');
  }
  function progress(g){
    fill('rangeIndex','第 '+Math.min(roundSize,g.shots.length+1)+' 发');
    fill('rangeScore',g.score);
    const n=g.last?.points;
    fill('rangeLast',g.last?(g.last.wrong?'错靶':n?n+' 环':'脱靶'):'待发');
    fill('rangeCombo',g.streak>1?g.streak+' 连中':g.shots.length+' / '+roundSize+' 发');
    pips.forEach((item,i)=>{item.className=g.shots[i]?hitStyle(g.shots[i].points):''});
    plot($('rangeCard'),g.shots);
    fill('rangeToast',g.last?(g.last.wrong?'请瞄准亮靶':n===10?'十环！':n?'+'+n+' 环':g.last.short?'试试满弓再松手':'脱靶'):'');
  }
  function begin(g){
    show('play');progress(g);
    const bow=g.tool==='bow';
    fill('rangeMode',events[g.mode].name);
    fill('rangeMetres',g.distance+' m');
    fill('rangeTool',equipment[g.tool]);
    fill('rangeFireText',bow?'按住左键拉弓 · 松开发射 · R 收弓':'左键点射');
    fill('rangeFire',bow?'蓄力':'射击');
    fill('rangeHint','WASD 走位　·　鼠标瞄准　·　右键精瞄　·　Esc 暂停');
    fill('rangePauseHelp',help(g)+(touch()?'。点「精瞄」可以放大。':'。WASD 走位，鼠标或方向键瞄准。也可以用空格发射，按住 Shift 精瞄。'));
    $('rangeTimer').hidden=g.left===null;
    $('rangeCross').dataset.tool=g.tool;
  }
  function frame(g){
    if(g.left!==null){
      fill('rangeTimer',g.left.toFixed(1)+' s');$('rangeTimer').classList.toggle('rgRush',g.left<=5);
    }
    $('rangeDraw').style.strokeDashoffset=100-100*g.draw;
    $('rangeCross').classList.toggle('rgDrawing',g.held);
    $('rangeCross').classList.toggle('rgFull',g.draw===1);
    $('rangeLower').hidden=!(g.held||g.queued);
    $('rangeConfirm').style.opacity=g.last?.points?Math.min(1,g.flash*11):0;
    $('rangeCross').firstElementChild.style.transform=g.kick?'scale('+(1+g.kick*.31)+')':'';
    $('rangeToast').style.opacity=Math.min(1,g.feedback*4);
    fill('rangePower',g.held?g.draw>=1?'满弓':Math.floor(g.draw*100)+'%':'');
    if(g.tool==='bow')fill('rangeFire',g.held?(g.draw===1?'松手':'拉弓'):g.ready?'搭箭':g.lowering?'收弓':'蓄力');
  }
  function result(g,record){
    show('result');
    fill('rangeTotal',g.score);
    fill('rangeSummary',equipment[g.tool]+' · '+events[g.mode].name+' · '+g.distance+' m');
    $('rangeRecord').hidden=!record;
    const hits=g.shots.filter(s=>s.points>0).length,tens=g.shots.filter(s=>s.points===10).length;
    const labels=[g.left===0?'时间到':'本轮完成','命中 '+hits+'/'+g.shots.length,'十环 '+tens+' 次','连中 '+g.bestStreak+' 发'];
    $('rangeStats').replaceChildren(...labels.map(label=>{const el=document.createElement('span');el.textContent=label;return el}));
    series.forEach((item,i)=>{
      const s=g.shots[i];
      item.textContent=s?s.points:'–';item.className=s?hitStyle(s.points):'';
      item.title='第 '+(i+1)+' 发 · '+(!s?'未发射':s.wrong?'错靶':s.points+' 环');
    });
    const last=remember(g),compare=$('rangeCompare');
    fill('rangeNote',reviewRound(g));
    compare.hidden=!last;
    function draw(compareOn){
      plot($('rangePlot'),g.shots,compareOn?last.shots:[]);
      compare.setAttribute('aria-pressed',String(compareOn));
      const delta=last?g.score-last.score:0;
      fill('rangeCompare',compareOn?'蓝圈为上轮 · '+(delta===0?'持平':(delta>0?'+':'')+delta+' 环'):'叠看上轮落点');
    }
    compare.onclick=()=>draw(!!last&&compare.getAttribute('aria-pressed')!=='true');
    draw(false);
    $('rangeReplay').focus({preventScroll:true});
  }
  return {show,choices,progress,frame,begin,result,guide};
}
