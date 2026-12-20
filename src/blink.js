import css from './blink.css';
import {blinkChart} from './blink-chart.js';
import {catalogue,groups,manualPoint,matchSpot} from './blink-list.js';
import {origin as academyX} from './academy-kit.js';
import {plans} from './term-plan.js';

const $=id=>document.getElementById(id);
const icon='<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M14 1.6C14 9.6 12 12 5 14c7 1.8 9 4.5 9 12.4 0-7.9 2-10.4 9-12.4-7-2-9-4.4-9-12.4Z" fill="currentColor" fill-opacity=".28"/><path d="M7.8 6C-1 9.8-.4 19.2 7.8 22m12.4 0c8.6-3.2 8.1-12.4 0-16"/></svg>';
export function installBlink(){
  const style=document.createElement('style');style.textContent=css;document.head.append(style);
  $('flight').insertAdjacentHTML('beforebegin','<button id="blink" title="异能 · 瞬移  X" aria-label="异能瞬移" aria-keyshortcuts="X">'+icon+'<span>X</span></button>');
  $('mapOpen').insertAdjacentHTML('beforebegin','<button class="action" id="blinkMenu">'+icon+'异能瞬移　X</button>');
  $('album').insertAdjacentHTML('afterend','<button id="blinkInMap" title="打开瞬移地图">'+icon+'瞬移</button>');
  document.body.insertAdjacentHTML('beforeend',`
  <dialog id="blinkWindow" aria-labelledby="blinkTitle">
    <div class="top"><h2 id="blinkTitle">${icon} 瞬移</h2><small>九龙湖校区　／　自由选点</small>
      <button class="close" aria-label="收起瞬移地图" title="收起 · X"><i data-lucide="x"></i></button>
    </div>
    <div class="foldMap">
      <section class="chartArea">
        <canvas id="blinkChart" width="864" height="696" aria-label="点击选点，拖动平移，滚轮或双指缩放"></canvas>
        <div class="magnify">
          <button id="zoomPlus" aria-label="放大地图">＋</button><button id="zoomMinus" aria-label="缩小地图">−</button>
          <button id="myPosition" aria-label="定位到我" title="定位到我">◎</button><button id="zoomHome" aria-label="全校地图">全校</button>
        </div>
        <div class="hintStrip"><span>点地图选落点 · 放大后可拖动</span><span><i></i>我 <i></i>同伴 <i></i>落点</span></div>
      </section>
      <section class="foldPanel">
        <div class="finder"><i data-lucide="search"></i><input id="blinkQuery" type="search" autocomplete="off" placeholder="搜索地点、教一、C310 或姓名" aria-label="搜索瞬移地点"></div>
        <div id="blinkTabs" role="group" aria-label="地点分类"></div>
        <div id="blinkPlaces" aria-label="地点列表"></div>
        <div id="blinkCard">
          <div class="blinkWhere"><div><strong id="blinkName">请选择落点</strong><small id="blinkHint" role="status" aria-live="polite"></small></div>
          <button id="blinkFav" aria-label="收藏位置" title="收藏位置" aria-pressed="false">☆</button></div>
          <div class="blinkDecide"><div role="group" aria-label="落地方式"><button id="byLand" aria-pressed="true">落地</button><button id="byAir" aria-pressed="false">悬停</button></div>
            <button id="blinkGo" disabled>${icon} 瞬移</button></div>
        </div>
      </section>
    </div>
  </dialog>`);
}

export function instantTravel(ctx){
  const {map,places,foot,hall,state,social,flight,warp,resolve,save,notify,resetInput,sounds}=ctx;
  const book=catalogue(places).filter(s=>social||(!s.room&&!s.singlePlayer)),byKey=new Map(book.map(s=>[s.key,s]));
  const dialog=$('blinkWindow'),tabs=$('blinkTabs'),list=$('blinkPlaces'),query=$('blinkQuery');
  let marks=[],selected,landing,group='全部',air=false,previous,starred=[];
  function read(){
    return {marks,group,selected,landing,player:state.pos,friend:social?.marker()};
  }
  const chart=blinkChart($('blinkChart'),map.sheet,read,(x,z)=>select(manualPoint(x,z,state.yaw),false));
  function favorites(){
    starred=state.stars.map(e=>Array.isArray(e)?manualPoint(...e):byKey.get(e)).filter(Boolean);
  }
  function capture(){
    const room=state.interior?.id||(state.academy?'academy':'');
    const pin=['上一处',...state.pos,state.yaw];
    const v={key:'back',label:'返回上一处',pin,group:'往返'};
    if(room){
      v.room=room;v.info=room==='academy'?'健雄书院':plans[room].title;
      v.spawn=[foot.x-(room==='academy'?academyX:plans[room].x),foot.z,state.yaw];
      if(room==='classroom')v.lesson=state.term.year.lesson;
    }else{
      const local=places.find(p=>Math.hypot(p[1]-foot.x,p[2]-foot.z)<15);
      v.info=local?.[0]||'上一处坐标';
      if(flight.active)v.alt=foot.y;
    }
    return v;
  }
  function renderList(){
    for(const el of tabs.children)el.setAttribute('aria-pressed',el.textContent===group);
    const friend=social&&{key:'peer',label:social.marker()[0],pin:social.marker(),partner:true,group:'同行',words:'同伴 主角 好友 同学'};
    const source=group==='收藏'?starred:group==='全部'?[...(previous?[previous]:[]),...(friend?[friend]:[]),...book]:book.filter(b=>b.group===group);
    const q=query.value;
    marks=source.filter(p=>matchSpot(p,q,map.match));
    list.replaceChildren();
    if(!marks.length){
      const hint=document.createElement('p');
      hint.textContent=group==='收藏'&&!q?'选好地点后点 ☆，下次可以直接回来。':'这个分类中没有找到，试试「全部」。';list.append(hint);
    }
    for(const dest of marks){
      const b=document.createElement('button'),text=document.createElement('span'),sub=document.createElement('small');
      const [,x,z]=dest.pin;
      const km=Math.round(Math.hypot(x-state.pos[0],z-state.pos[1]));
      b.dataset.key=dest.key;b.setAttribute('aria-pressed',dest.key===selected?.key);b.className='blinkItem';
      text.textContent=dest.label;
      sub.textContent=dest.room?'室内':dest.partner?'同行':dest.key==='back'?dest.info:km+' m';
      b.append(text,sub);b.onclick=()=>select(dest);list.append(b);
    }
    chart.request();
  }
  function preview(){
    if(!selected)return null;
    const s=selected;
    if(s.room==='suite'&&state.term.stage<2)return {error:'请先在健雄书院内领取钥匙'};
    if(s.room||s.partner)return {info:s.partner?'到'+social.other()+'身边 · '+social.location():s.info};
    const [,x,z]=s.pin,named=byKey.has(s.key);
    if(!map.onCampus(x,z)&&(!named||air))return {error:'校界之外 · 请在校内选点'};
    const plan=resolve(x,z,{named,air:air?Math.max(25,s.alt||0,flight.active?foot.y:0):0});
    if(!plan)return {error:air?'上空空间不足，试试落地':'这里无法落脚，换个位置试试'};
    plan.info=air?'空中 '+Math.round(plan.y)+' m · 抵达后保持飞行':
      plan.offset>.56?'移至附近可站立处 · 偏移 '+Math.max(1,Math.round(plan.offset))+' m':
      (s.info||'原地落脚')+' · '+Math.round(Math.hypot(x-state.pos[0],z-state.pos[1]))+' m';
    return plan;
  }
  function refresh(){
    const locked=!!(selected?.room||selected?.partner);
    if(locked)air=false;
    $('byAir').disabled=locked;
    $('byLand').setAttribute('aria-pressed',!air);$('byAir').setAttribute('aria-pressed',air);
    landing=preview();
    const favorite=starred.some(e=>e.key===selected?.key);
    $('blinkFav').disabled=!selected||selected.key==='back'||selected.partner;
    $('blinkFav').setAttribute('aria-pressed',favorite);
    $('blinkFav').setAttribute('aria-label',favorite?'取消收藏':'收藏位置');
    $('blinkFav').title=favorite?'取消收藏':'收藏位置';
    $('blinkFav').textContent=favorite?'★':'☆';
    $('blinkName').textContent=selected?.label||'选择一个目的地';
    $('blinkHint').textContent=landing?.error||landing?.info||(air?'点选校内任意位置，保持飞行':'可在地图上精确选点，或选择列表中的地点');
    $('blinkHint').classList.toggle('issue',!!landing?.error);
    $('blinkGo').disabled=!landing||!!landing.error;
    for(const el of list.querySelectorAll('button'))el.setAttribute('aria-pressed',el.dataset.key===selected?.key);
    chart.request();
  }
  function select(s,reveal=true){
    selected=s;
    if(s?.key==='back')air=!!s.alt;
    if(reveal&&s)chart.reveal(s.pin);refresh();
    chart.highlight();
  }
  function setGroup(name){
    group=name;query.value='';renderList();list.scrollTop=0;
  }
  for(const group of groups){
    if(!social&&group==='室内')continue;
    const b=document.createElement('button');b.textContent=group;b.onclick=()=>setGroup(group);tabs.append(b);
  }
  query.oninput=()=>{renderList();list.scrollTop=0};
  query.onkeydown=e=>{
    if(e.key==='Enter'&&!e.isComposing&&marks.length){e.preventDefault();select(marks[0]);$('blinkGo').focus()}
  };
  $('blinkFav').onclick=()=>{
    if(!selected||$('blinkFav').disabled)return;
    const i=starred.findIndex(e=>e.key===selected.key);
    if(i>=0)starred.splice(i,1);
    else{
      if(starred.length>=24){$('blinkHint').textContent='已收藏 24 个地点，先取消一处收藏';return}
      starred.unshift(selected);
    }
    state.stars=starred.map(s=>s.group==='自选'?s.pin.slice(1,4):s.key);
    if(group==='收藏')renderList();refresh();save();
  };
  $('byAir').onclick=()=>{air=true;refresh()};
  $('byLand').onclick=()=>{air=false;refresh()};
  $('myPosition').onclick=()=>chart.here(...state.pos);
  $('zoomHome').onclick=chart.reset;
  $('zoomPlus').onclick=()=>chart.adjust(1.75);
  $('zoomMinus').onclick=()=>chart.adjust(1/1.75);
  function enter(s){
    const y=state.term.year;
    if(s.partner)return social.visit();
    if(s.room){
      const [oldClass,oldEvent]=[y.lesson,y.booking];
      if(s.key==='in-welcome'&&hall.year.booked()?.place==='hall')y.booking='';
      if(s.lesson)y.lesson=s.lesson;
      if(warp(s.room,s.spawn)){
        // The cafe chairs have open backs. Look down the aisle at the
        // landing while keeping the avatar facing the counter.
        if(s.key==='in-coffee')state.yaw=0;
        return true;
      }
      [y.lesson,y.booking]=[oldClass,oldEvent];return false;
    }
    return ctx.arrive(landing,s.pin[3]);
  }
  function open(){
    if(dialog.open||hall.busy||ctx.blocked())return;
    resetInput();
    if($('panel').open)$('panel').close();
    if($('atlas').open)$('atlas').close();
    air=flight.active;selected=landing=null;
    dialog.showModal();favorites();chart.reset();setGroup('全部');
    const pin=state.pin;
    if(pin)select(social?.isMarker(pin)?marks.find(p=>p.partner):byKey.get('out-'+pin[0])||manualPoint(...pin.slice(1)));
    else {refresh();chart.highlight()}
  }
  $('blinkGo').onclick=()=>{
    if(!dialog.open||!selected||!landing||landing.error||ctx.blocked())return;
    const origin=capture();
    if(!enter(selected)){$('blinkHint').textContent='现在无法到达，请换一处落点';return}
    previous=origin;
    const d=landing.offset>.56?' · 已偏移 '+Math.max(1,Math.round(landing.offset))+' m':landing.air?' · 悬停':'';
    state.pin=null;dialog.close();resetInput();
    ctx.materialize();
    if(!flight.active)social?.clearLanding();
    sounds.blink();save();
    notify('瞬移 · '+selected.label+d);
  };
  $('blink').onclick=$('blinkMenu').onclick=$('blinkInMap').onclick=open;
  return {open,dialog,read,redraw:chart.request};
}
