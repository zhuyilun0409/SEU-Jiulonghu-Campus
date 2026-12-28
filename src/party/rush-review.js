import {createElement,Play,Pause,RotateCcw,StepForward,StepBack,EyeOff,Clapperboard,Camera,Video,ArrowLeft} from 'lucide';
import style from './rush-review.css';
import {runnerColor} from './sprint-ui.js';

const $=id=>document.getElementById(id);
const glyph=g=>createElement(g).outerHTML;
const put=(el,s)=>{if(el.textContent!==s)el.textContent=s};
const pad=n=>String(n).padStart(2,'0');
const time=t=>{const n=Math.floor(Math.max(0,t)/60);return Math.floor(n/60)+':'+pad(n%60)};
const rates=[1,2,.5,.25];
const views=['跟随','侧后','迎面'];
const option=(s,v)=>new Option(s,String(v));
export function rushReview(dialog,{actor,redraw,sounds,network,canvas}){
  const css=document.createElement('style');css.textContent=style;document.head.append(css);
  const open=$('rrOpen');open.innerHTML=glyph(Clapperboard)+'本局回放';
  dialog.insertAdjacentHTML('beforeend',`
    <div id="rrHud" hidden aria-label="本局回放">
      <div id="rrTop">
        <div class="rrWho">
          <div><i></i><b>早八回放</b><span id="rrDetails"></span></div>
          <select id="rrSeat" aria-label="跟拍同学"></select>
        </div>
        <div class="rrTools">
          <button id="rrClose" title="返回成绩单 · Esc">${glyph(ArrowLeft)}成绩</button>
          <button id="rrSnap" title="拍照 · P" aria-label="拍照">${glyph(Camera)}</button>
        </div>
      </div>
      <div id="rrBar">
        <div class="rrTrack">
          <time id="rrNow">0:00</time>
          <div><div id="rrDots"></div><input type="range" id="rrRange" aria-label="回放时间" min="0" step="1"></div>
          <time id="rrEnd"></time>
        </div>
        <div class="rrButtons">
          <button id="rrPrev" title="上一处关键动作" aria-label="上一动作">${glyph(StepBack)}</button>
          <button id="rrPlay" title="播放或暂停 · 空格" aria-label="暂停">${glyph(Play)}${glyph(Pause)}${glyph(RotateCcw)}</button>
          <button id="rrNext" title="下一处关键动作" aria-label="下一动作">${glyph(StepForward)}</button>
          <select id="rrMarks" aria-label="跳转到关键动作"></select>
          <button id="rrSpeed" title="切换回放速度">1×</button>
          <button id="rrView" title="切换机位 · V">${glyph(Video)}<span>跟随</span></button>
          <button id="rrHide" title="隐藏按钮 · 点画面恢复" aria-label="隐藏回放面板，点画面恢复">${glyph(EyeOff)}</button>
        </div>
      </div>
      <div id="rrPhoto" hidden>
        <img id="rrImage" alt="本局回放实拍">
        <div><button id="rrReturn">继续取景</button><button id="rrSave">保存原图</button></div>
        <small id="rrStatus" role="status"></small>
      </div>
    </div>`);
  const hud=$('rrHud'),seek=$('rrRange'),play=$('rrPlay'),seat=$('rrSeat'),marks=$('rrMarks'),dots=$('rrDots');
  let recorded=null,review=null,rate=0,angle=0,cursor=0,playing=false,cut=false,original;
  const photo=$('rrPhoto'),image=$('rrImage'),status=$('rrStatus');
  const native=window.webkit?.messageHandlers?.campus;
  let printing=false;
  function snap(){
    if(!review||printing||!photo.hidden)return;
    printing=true;playing=false;redraw();
  }
  function printed(){
    printing=false;
    sounds.shutter();
    image.src=canvas.toDataURL('image/jpeg',.95);
    hud.classList.remove('rrClean');photo.hidden=false;
    $('rrBar').inert=$('rrTop').inert=true;
    put(status,'');
    $('rrReturn').focus({preventScroll:true});
  }
  image.onload=()=>{
    if(!photo.hidden)put(status,image.naturalWidth+' × '+image.naturalHeight+
      (!native&&navigator.maxTouchPoints?'   ·   也可长按照片保存':'   ·   仅保存在本机'));
  };
  function discard(){
    printing=false;photo.hidden=true;image.removeAttribute('src');
    $('rrBar').inert=$('rrTop').inert=false;
    dialog.focus({preventScroll:true});
  }
  $('rrSnap').onclick=snap;
  $('rrReturn').onclick=discard;
  $('rrSave').onclick=()=>{
    if(photo.hidden||!image.complete)return;
    try{
      if(native){
        native.postMessage({type:network?'roomPhoto':'photo',data:image.src.split(',')[1]});
        put(status,network?'已交给 Mac 保存到「联机照片」':'已交给 Mac 保存到当前学生的存档目录');
      }else{
        const link=document.createElement('a');
        link.download='九龙湖来信-早八回放-'+Date.now()+'.jpg';link.href=image.src;
        document.body.append(link);link.click();link.remove();
        put(status,navigator.maxTouchPoints?'如果没有下载，请长按照片保存':'已请求下载原图');
      }
    }catch{put(status,'未能导出照片，请检查存储空间和浏览器权限。')}
  };
  const wake=()=>{cut=true;redraw()};
  const startAt=()=>Math.min(180,review.duration);
  const jump=t=>{cursor=Math.max(startAt(),Math.min(review.duration,t));wake()};
  const markStart=m=>Math.max(startAt(),m.tick-65);
  function select(){
    const {actor:a}=review;
    const gender=review.seat===review.slot?original:a.female?'female':'male';
    if(actor.gender!==gender)actor.setGender(gender);
    seat.value=String(review.seat);
    hud.style.setProperty('--runner',runnerColor(review.seat));
    marks.replaceChildren(option('关键动作',''));
    dots.replaceChildren();
    for(const m of a.marks){
      const t=markStart(m);
      marks.add(option(time(m.tick-startAt())+'　'+m.caption,t));
      const dot=document.createElement('i');
      dot.style.left=100*(m.tick-startAt())/Math.max(1,review.duration-startAt())+'%';
      if(m.caption==='碰撞')dot.className='rrHit';
      dots.append(dot);
    }
    marks.disabled=!a.marks.length;
    seek.min=String(startAt());seek.max=String(review.duration);
    put($('rrEnd'),time(review.duration-startAt()));
    jump(cursor);
  }
  function toggle(){
    if(cursor>=review.duration){jump(startAt());playing=true}
    else playing=!playing;
    redraw();
  }
  function skip(n){
    const list=review.actor.marks;
    if(n<0){
      let i=list.length-1;
      while(i>=0&&markStart(list[i])>=cursor-12)i--;
      jump(i<0?startAt():markStart(list[i]));
    }else{
      const m=list.find(m=>markStart(m)>cursor+12);
      jump(m?markStart(m):review.duration);
    }
  }
  function cycle(){angle=(angle+1)%views.length;put($('rrView').lastElementChild,views[angle]);wake()}
  function close(){
    if(!review)return;
    discard();
    if(actor.gender!==original)actor.setGender(original);
    playing=false;review=null;
    hud.hidden=true;dialog.dataset.view='summary';
    seat.replaceChildren();marks.replaceChildren();dots.replaceChildren();
    open.focus({preventScroll:true});sounds.frame(0,0,0,false,true);redraw();
  }
  open.onclick=()=>{
    if(!recorded||review)return;
    review=recorded.open();original=actor.gender;rate=angle=0;
    cursor=startAt();playing=true;hud.classList.remove('rrClean');
    dialog.dataset.view='review';hud.hidden=false;
    seat.replaceChildren();
    review.riders.forEach((p,i)=>{
      if(!p.out)seat.add(option((i===review.slot?'我 · ':'')+p.name,i));
    });
    seat.hidden=seat.length<2;
    put($('rrView').lastElementChild,views[angle]);put($('rrSpeed'),'1×');
    select();dialog.focus({preventScroll:true});
  };
  seat.onchange=()=>{if(review?.watch(Number(seat.value)))select()};
  marks.onchange=()=>{
    if(review&&marks.value!==''){jump(Number(marks.value));marks.selectedIndex=0}
  };
  play.onclick=()=>{if(review)toggle()};
  $('rrPrev').onclick=()=>skip(-1);$('rrNext').onclick=()=>skip(1);
  $('rrSpeed').onclick=()=>{rate=(rate+1)%rates.length;put($('rrSpeed'),rates[rate]+'×');redraw()};
  $('rrView').onclick=cycle;
  $('rrClose').onclick=close;
  function clean(){hud.classList.toggle('rrClean');dialog.focus({preventScroll:true})}
  $('rrHide').onclick=clean;
  hud.addEventListener('click',e=>{if(e.target===hud)clean()});
  seek.oninput=()=>{if(review){playing=false;jump(+seek.value)}};
  dialog.addEventListener('keydown',e=>{
    if(!review||!photo.hidden||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||e.target.nodeName==='SELECT')return;
    if(e.code==='Space'){if(!e.repeat)toggle()}
    else if(e.code==='ArrowLeft'||e.code==='ArrowRight'){jump(cursor+(e.code==='ArrowLeft'?-1:1)*(e.shiftKey?1:300));if(e.shiftKey)playing=false}
    else if(e.code==='KeyV'){if(!e.repeat)cycle()}
    else if(e.code==='KeyH'){if(!e.repeat)clean()}
    else if(e.code==='KeyP'){if(!e.repeat)snap()}
    else return;
    e.preventDefault();e.stopPropagation();
  });
  function frame(dt){
    const at=review.tick;
    if(playing&&!cut)cursor=Math.min(review.duration,cursor+dt*60*rates[rate]);
    if(cursor>=review.duration)playing=false;
    const g=review.jump(cursor),p=g.players[0];
    const tick=review.tick;
    const state=tick>=review.duration?'end':playing?'run':'hold';
    if(play.dataset.mode!==state){
      play.dataset.mode=state;
      play.setAttribute('aria-label',state==='end'?'从头回放':playing?'暂停':'继续播放');
    }
    if(+seek.value!==tick)seek.value=String(tick);
    const elapsed=time(tick-startAt());
    put($('rrNow'),elapsed);
    put($('rrDetails'),p.badges+' 枚　'+p.hits+' 次碰撞');
    const jumpCut=cut;cut=false;
    return {g,p,angle,cut:jumpCut,dt:jumpCut?0:Math.max(0,tick-at)/60};
  }
  return {show(tape){recorded=tape;open.hidden=!tape||tape.length<181},close,frame,printed,
    back(){if(photo.hidden)close();else discard()},
    get printing(){return printing},
    clear(){close();recorded=null;open.hidden=true},
    pause(){if(review){playing=false;redraw()}},
    get active(){return !!review},get halted(){return !playing}};
}
