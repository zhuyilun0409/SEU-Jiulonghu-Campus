// The title lives in a shadow root. Both it and the in-game controls must
// target the window / document, since the title is removed after loading.
let controls;
function createControls(){
  const native=window.webkit?.messageHandlers?.campusWindow;
  const root=document.documentElement;
  const request=root.requestFullscreen||root.webkitRequestFullscreen;
  const exit=document.exitFullscreen||document.webkitExitFullscreen;
  const supported=document.fullscreenEnabled??document.webkitFullscreenEnabled;
  if(!native&&(!request||!exit||supported===false))return null;

  const buttons=new Set();
  const expand='M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4';
  const shrink='M4 8h4V4m8 0v4h4M4 16h4v4m8 0v-4h4';
  const browserState=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
  let active=browserState(),pending=false;
  function update(value){
    active=!!value;
    const name=active?'退出全屏':'进入全屏';
    for(const button of buttons){
      if(!button.isConnected){buttons.delete(button);continue}
      button.title=name+(native?' · ⌘F':' · F11');
      button.setAttribute('aria-label',name);
      button.setAttribute('aria-pressed',String(active));
      button.querySelector('path').setAttribute('d',active?shrink:expand);
      const caption=button.querySelector('span');
      if(caption)caption.textContent=active?name:'全屏';
    }
  }
  async function toggle(){
    if(pending)return;
    pending=true;
    try{
      if(native){
        // AppKit reports completion for clicks, keyboard and the green window button.
        await native.postMessage('toggle');
      }else{
        if(browserState())await exit.call(document);
        else await request.call(root);
        update(browserState());
      }
    }catch{
      const hint=native?'当前窗口无法切换全屏':'此窗口不支持全屏，请在独立浏览器里打开';
      for(const button of buttons)button.title=hint;
      window.campusNotice?.(hint);
    }finally{pending=false}
  }
  if(native){
    window.addEventListener('campus-fullscreen',e=>update(e.detail));
    native.postMessage('state').then(update).catch(()=>{});
  }else{
    for(const name of ['fullscreenchange','webkitfullscreenchange']){
      document.addEventListener(name,()=>update(browserState()));
    }
  }
  window.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.isComposing||e.altKey||e.shiftKey)return;
    const shortcut=e.code==='F11'&&!e.metaKey&&!e.ctrlKey;
    if(!shortcut&&!(native&&e.code==='KeyF'&&e.metaKey&&e.ctrlKey))return;
    e.preventDefault();e.stopImmediatePropagation();
    if(!e.repeat)toggle();
  },true);
  return button=>{
    button.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path/></svg>');
    button.setAttribute('aria-keyshortcuts',native?'Meta+F Control+Meta+F F11':'F11');
    button.onclick=toggle;
    buttons.add(button);
    update(active);
    button.hidden=false;
  };
}
export function bindFullscreen(...buttons){
  if(controls===undefined)controls=createControls();
  if(controls)buttons.forEach(controls);
}
