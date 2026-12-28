export function gumPanel($,look){
  $('shoot').insertAdjacentHTML('beforebegin',`
    <button id="bubble" aria-label="泡泡糖弹" aria-keyshortcuts="R" title="泡泡糖弹 · 按住 R 瞄准，松开发射 · 中键瞄准，左键发射" hidden>
      <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path d="M3 21l5-3m-2 8 4-3m2 6 3-4" stroke="#fedbb0" stroke-width="1.9" stroke-linecap="round"/>
        <circle cx="18" cy="14" r="10" fill="#f07ca8" stroke="#ffe2ee" stroke-width="1.6"/>
        <path d="M12 14a6 6 0 0 1 5-6" stroke="#fffaf5" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="25.5" cy="23.5" r="3.2" fill="#82e7d4" stroke="#ffeef0" stroke-width="1.4"/>
      </svg>
      <span>R</span>
    </button>`);
  $('hud').insertAdjacentHTML('beforeend',`
    <div id="gumStreak" hidden><b></b><i></i><span></span></div>
    <div id="bubbleAim" hidden aria-hidden="true">
      <svg viewBox="0 0 48 48" fill="none" stroke-linecap="round">
        <path d="M24 3v7m21 14h-7M24 45v-7M3 24h7" stroke="#1d2d3b" stroke-width="4.2" opacity=".72"/>
        <path d="M24 3v7m21 14h-7M24 45v-7M3 24h7" stroke="#fff" stroke-width="2.4"/>
        <circle cx="24" cy="24" r="12" stroke="#182b3c" stroke-opacity=".58" stroke-width="2.7"/>
        <circle class="sugar" cx="24" cy="24" r="12" stroke="currentColor" pathLength="100" transform="rotate(-90 24 24)" stroke-width="2.1"/>
        <circle cx="24" cy="24" r="3.5" fill="#182633" fill-opacity=".72"/>
        <circle cx="24" cy="24" r="2.25" fill="#fff"/>
      </svg>
      <output></output>
      <i hidden></i>
    </div>`);
  const button=$('bubble'),panel=$('bubbleAim'),meter=panel.querySelector('.sugar');
  const distance=panel.querySelector('output'),mark=panel.querySelector('i');
  function bind(down,up,cancel){
    let pointer=null;
    button.onpointerdown=e=>{
      if(pointer||e.button!==0)return;
      pointer=e;button.setPointerCapture(e.pointerId);down();e.preventDefault();
    };
    button.onpointermove=e=>{
      if(e.pointerId!==pointer?.pointerId)return;
      look(e.clientX-pointer.clientX,e.clientY-pointer.clientY);
      pointer=e;
    };
    button.onpointerup=e=>{if(e.pointerId===pointer?.pointerId){pointer=null;up()}};
    button.onpointercancel=button.onlostpointercapture=e=>{
      if(e.pointerId===pointer?.pointerId){pointer=null;cancel()}
    };
    button.oncontextmenu=e=>e.preventDefault();
    button.onclick=e=>{if(e.detail===0){down();up()}};
  }
  function hide(){panel.hidden=true;button.classList.remove('charging');$('game').classList.remove('sighting')}
  function aim(power,metres,blocked,point,cooldown){
    if(panel.hidden){
      panel.hidden=false;button.classList.add('charging');$('game').classList.add('sighting');
    }
    panel.classList.toggle('obstructed',blocked);
    meter.setAttribute('stroke-dasharray',Math.round(100*power)+' 101');
    panel.classList.toggle('fired',cooldown>.215);
    const s=blocked?'前方遮挡':metres==null?'':metres.toFixed(1)+' m';
    if(distance.textContent!==s)distance.textContent=s;
    mark.hidden=!point||Math.abs(point.x)>.98||Math.abs(point.y)>.97||point.z>1;
    if(!mark.hidden){mark.style.left=(point.x+1)*50+'%';mark.style.top=(1-point.y)*50+'%'}
  }
  const badge=$('gumStreak'),title=badge.querySelector('b'),height=badge.querySelector('span');
  function streak(run){
    if(!run){if(!badge.hidden)badge.hidden=true;return}
    if(badge.hidden)badge.hidden=false;
    const count=run.count===1?'泡泡弹跳':run.count+' 连跳';
    const top='最高 '+run.peak.toFixed(1)+' m';
    if(title.textContent!==count)title.textContent=count;
    if(height.textContent!==top)height.textContent=top;
    badge.classList.toggle('multi',run.count>1);
    badge.style.opacity=run.air?1:Math.min(1,run.hold*3);
  }
  return {bind,hide,aim,streak,setPossible(on){if(button.hidden===!!on)button.hidden=!on}};
}
