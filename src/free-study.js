import {teachingName,teachingPorches} from './academics.js';

// Map markers and the actual porches overlap so the prompt stays visible
// when walking from a fast-travel landing to the building.
export function studyAreas(places){
  const entries=[...places,...teachingPorches].filter(([name])=>teachingName(name))
    .map(([name,x,z])=>({name:teachingName(name),x,z}));
  return (p,room,outside)=>{
    if(room==='teaching'||room==='exam')return '教一';
    if(room==='lecture')return '纪忠楼';
    if(room==='classroom')return teachingName(outside?.[0])||'教室';
    if(room||Math.abs(p.y)>.86)return '';
    for(const door of entries){
      const dx=p.x-door.x,dz=p.z-door.z;
      if(dx*dx+dz*dz<36)return door.name;
    }
    return '';
  };
}

export function freeStudy({$,locate,pause}){
  const link=$('freeStudy'),dialog=$('studyBreak'),address=$('studyURL'),feedback=$('studyFeedback');
  const fallback=feedback.textContent;
  const url=link.href;
  address.value=url;
  let previous='';
  function frame(){
    const place=locate();
    if(place===previous)return;
    previous=place;link.hidden=!place;
    if(place)$('studyPlace').textContent=place+' · 东大云课堂';
  }
  link.onclick=event=>{
    if(link.hidden||dialog.open||!locate()){event.preventDefault();return}
    // Use the anchor's native action in the same user gesture. Keep the game
    // in its original tab, paused at the door, even when pop-ups are blocked.
    const app=window.webkit?.messageHandlers?.courseSite;
    if(app)event.preventDefault();
    pause();
    feedback.textContent=fallback;
    dialog.showModal();
    if(app){
      const unavailable=()=>{feedback.textContent='未能启动浏览器，请复制网址后打开。'};
      try{app.postMessage('open').then(ok=>{if(!ok)unavailable()},unavailable)}
      catch{unavailable()}
    }
  };
  $('studyCopy').onclick=async()=>{
    try{
      await navigator.clipboard.writeText(url);
      feedback.textContent='已复制云课堂网址。';
    }catch{
      address.focus();address.select();
      feedback.textContent='已选中网址，请手动复制。';
    }
  };
  address.onclick=()=>address.select();
  return {frame,open(){if(!link.hidden)link.click()},dialog};
}
