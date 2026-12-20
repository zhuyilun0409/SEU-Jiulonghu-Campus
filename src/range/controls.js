// Mouse, touch and keyboard share the same point of aim on the target plane.
// Pointer lock is optional. WKWebView and browsers that deny it still allow
// relative movement and fine adjustment with the arrow keys.
export function rangeControls({$,dialog,live,move,stride,draw,loose,cancel,pause}){
  const look=$('rangeLook'),trigger=$('rangeFire'),zoom=$('rangeZoom');
  const pad=$('rangeMove'),thumb=pad.querySelector('span');
  const held=new Set(),touches=new Map(),stick={x:0,y:0,id:null};
  let active=null,right=false,magnify=false,locked=false,prev=null;
  const keys={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]};
  function clearPad(){
    stick.x=stick.y=0;stick.id=null;pad.classList.remove('rgMoving');
  }
  pad.onpointerdown=e=>{
    if(!live()||stick.id!==null)return;
    e.preventDefault();pad.setPointerCapture(e.pointerId);stick.id=e.pointerId;
    stick.u=e.clientX;stick.v=e.clientY;stick.radius=pad.clientWidth*.36;
    pad.classList.add('rgMoving');pad.onpointermove(e);
  };
  pad.onpointermove=e=>{
    if(e.pointerId!==stick.id)return;
    const x=e.clientX-stick.u,y=stick.v-e.clientY,scale=Math.max(stick.radius,Math.hypot(x,y),1);
    stick.x=x/scale;stick.y=y/scale;
    thumb.style.transform='translate('+(-50+stick.x*62)+'%,'+(-50-stick.y*62)+'%)';
  };
  pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(e.pointerId===stick.id)clearPad()};
  function release(id,abort=false){
    if(active!==id)return;
    active=null;
    if(!live()||abort)cancel();else loose();
  }
  function fire(id){
    if(active===null&&live()&&draw())active=id;
  }
  function lower(){
    if(active!==null&&live()){active=null;cancel(true)}
  }
  $('rangeLower').onpointerdown=e=>{e.preventDefault();lower()};
  function reset(){
    active=null;right=magnify=false;touches.clear();held.clear();prev=null;cancel();clearPad();
    zoom.setAttribute('aria-pressed','false');
    if(document.pointerLockElement===look){locked=false;document.exitPointerLock?.()}
  }
  function capture(){
    look.focus({preventScroll:true});
    if(!look.requestPointerLock||!matchMedia('(pointer:fine)').matches)return;
    try{look.requestPointerLock()?.catch(()=>{})}catch{/* optional in a WebView */}
  }
  document.addEventListener('pointerlockchange',()=>{
    const before=locked;
    locked=document.pointerLockElement===look;prev=null;
    if(locked&&!live())document.exitPointerLock?.();
    if(before&&!locked&&live())pause();
  });
  dialog.oncancel=e=>{
    e.preventDefault();
    if(live())pause();
    else if(dialog.dataset.view==='pause')$('rangeResume').click();
    else dialog.close();
  };
  dialog.oncontextmenu=e=>e.preventDefault();
  look.onmousedown=e=>{
    if(!live()||e.sourceCapabilities?.firesTouchEvents)return;
    if(e.button===2)right=true;
    if(e.button===0)fire('mouse');
    e.preventDefault();
  };
  window.addEventListener('mouseup',e=>{
    if(!dialog.open)return;
    if(e.button===2)right=false;
    if(e.button===0)release('mouse');
  });
  look.addEventListener('mousemove',e=>{
    if(!live()||e.sourceCapabilities?.firesTouchEvents)return;
    if(locked)move(e.movementX,-e.movementY);
    else if(prev)move(e.clientX-prev.x,prev.y-e.clientY);
    prev={x:e.clientX,y:e.clientY};
  });
  look.onmouseleave=()=>{prev=null};
  for(const item of [look,trigger]){
    item.onpointerdown=e=>{
      if(!live()||item===look&&e.pointerType==='mouse')return;
      e.preventDefault();item.setPointerCapture(e.pointerId);
      touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(item===trigger)fire(e.pointerId);
    };
    item.onpointermove=e=>{
      const old=touches.get(e.pointerId);if(!live()||!old)return;
      const gain=item===trigger?.68:1.28;
      move((e.clientX-old.x)*gain,(old.y-e.clientY)*gain);
      old.x=e.clientX;old.y=e.clientY;
    };
    item.onpointerup=e=>{if(touches.delete(e.pointerId))release(e.pointerId)};
    item.onlostpointercapture=item.onpointercancel=e=>{
      if(touches.delete(e.pointerId))release(e.pointerId,true);
    };
  }
  zoom.onclick=()=>{magnify=!magnify;zoom.setAttribute('aria-pressed',String(magnify))};
  window.addEventListener('keydown',e=>{
    if(!dialog.open||e.metaKey||e.ctrlKey||e.altKey)return;
    e.stopImmediatePropagation();
    if(e.code==='Escape'){
      e.preventDefault();
      if(!e.repeat){
        if(live())pause();else if(dialog.dataset.view==='pause')$('rangeResume').click();else dialog.close();
      }
      return;
    }
    if(!live())return;
    if(e.code==='Tab'||e.target.closest?.('button')&&e.code==='Enter')return;
    e.preventDefault();
    if(e.repeat)return;
    if(e.code==='KeyP'){pause();return}
    if(e.code==='KeyR'){lower();return}
    if(e.code==='Space')fire('key');
    const v=keys[e.code];
    if(v)move(v[0]*2,v[1]*2);
    if(v||/^Key[WASD]$/.test(e.code)||e.code.startsWith('Shift'))held.add(e.code);
  },true);
  window.addEventListener('keyup',e=>{
    if(!dialog.open)return;
    e.stopImmediatePropagation();held.delete(e.code);
    if(e.code==='Space')release('key');
  },true);
  const away=()=>{if(live())pause()};
  window.addEventListener('blur',away);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)away()});
  return {reset,capture,get zoom(){return right||magnify||held.has('ShiftLeft')||held.has('ShiftRight')},
    step(dt){
      const x=stick.x+held.has('KeyD')-held.has('KeyA'),y=stick.y+held.has('KeyW')-held.has('KeyS');
      const scale=dt/Math.max(1,Math.hypot(x,y));
      stride(x*scale,y*scale);
      for(const code of held){
        const v=keys[code];
        if(v)move(v[0]*dt*innerHeight*.32,v[1]*dt*innerHeight*.32);
      }
    }
  };
}
