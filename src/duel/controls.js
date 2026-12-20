const keys={KeyJ:0,Digit1:1,Digit2:2,Digit3:3,Numpad1:1,Numpad2:2,Numpad3:3};
const directions={KeyA:-1,ArrowLeft:-1,KeyD:1,ArrowRight:1};

// Every attack and dodge is an edge-triggered input. Holding a key,
// pointer or finger down never starts a second action, even after cooldown.
export function bindings(dialog,{cast,start,pause,resume}){
  const live=()=>dialog.open&&dialog.dataset.view==='play';
  function escape(){
    if(live())pause();
    else if(dialog.dataset.view==='pause')resume();
    else dialog.close();
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();escape()});
  window.addEventListener('keydown',e=>{
    if(!dialog.open||e.metaKey||e.ctrlKey||e.altKey)return;
    e.stopImmediatePropagation();
    if(e.code==='Escape'){
      e.preventDefault();if(!e.repeat)escape();return;
    }
    if(!live()){
      if(e.code==='KeyP'&&dialog.dataset.view==='pause'){e.preventDefault();if(!e.repeat)resume()}
      if(e.code==='Enter'&&!e.target.matches?.('select,button')){
        e.preventDefault();
        if(!e.repeat&&['setup','result'].includes(dialog.dataset.view))start();
      }
      return;
    }
    e.preventDefault();
    if(e.repeat)return;
    if(e.code==='KeyP'){pause();return}
    if(directions[e.code])cast(4,directions[e.code]);
    else if(keys[e.code]!==undefined)cast(keys[e.code]);
  },true);
  window.addEventListener('keyup',e=>{if(dialog.open)e.stopImmediatePropagation()},true);
  const run=b=>cast(Number(b.dataset.duelKey),Number(b.dataset.side||0));
  dialog.addEventListener('pointerdown',e=>{
    if(!live()||e.button!==0)return;
    const b=e.target.closest('button');
    if(b?.hasAttribute('data-duel-key')){e.preventDefault();run(b)}
    else if(!b&&e.pointerType==='mouse'){e.preventDefault();cast(0)}
  });
  dialog.addEventListener('click',e=>{
    const b=e.target.closest('[data-duel-key]');
    if(live()&&b&&e.detail===0)run(b);
  });
  dialog.addEventListener('contextmenu',e=>{if(live())e.preventDefault()});
  const away=()=>{if(live())pause()};
  window.addEventListener('blur',away);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)away()});
}
