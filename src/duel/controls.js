const keys={KeyJ:0,Digit1:1,Digit2:2,Digit3:3,Numpad1:1,Numpad2:2,Numpad3:3};
const directions={KeyA:-1,ArrowLeft:-1,KeyD:1,ArrowRight:1};

// Every attack and dodge is an edge-triggered input. Holding a key,
// pointer or finger down never starts a second action, even after cooldown.
export function bindings(dialog,{cast,start,pause,resume,retry,trial,review,shared,roster}){
  const live=()=>dialog.open&&dialog.dataset.view==='play';
  function escape(){
    if(review?.showing)review.quit();
    else if(dialog.dataset.view==='trial')trial.key({code:'Escape'});
    else if(live())pause();
    else if(dialog.dataset.view==='pause')resume();
    else dialog.close();
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();escape()});
  window.addEventListener('keydown',e=>{
    if(!dialog.open||e.metaKey||e.ctrlKey||e.altKey)return;
    e.stopImmediatePropagation();
    if(review?.showing){review.key(e);return}
    if(dialog.dataset.view==='trial'&&!e.isComposing){
      const entry=e.target?.tagName==='INPUT';
      if(e.code==='Escape'||e.code==='Enter'&&(entry||e.target?.dataset.trCard||e.target===dialog)||
         !entry&&(/^(Digit|Numpad)[123]$/.test(e.code)||e.code==='KeyR')){
        e.preventDefault();if(!e.repeat)trial.key(e);
      }
      return;
    }
    if(e.code==='Escape'){
      e.preventDefault();if(!e.repeat)escape();return;
    }
    if(dialog.dataset.view==='pairs'&&!e.isComposing){
      if(['KeyA','KeyD','KeyJ','KeyL','ArrowLeft','ArrowRight'].includes(e.code)||
          e.code==='Enter'&&!e.target.matches?.('button')){
        e.preventDefault();if(!e.repeat)roster.key(e.code);
      }
      return;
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
    if(dialog.classList.contains('sdActive')){shared(e.code);return}
    if(e.code==='KeyR'){retry();return}
    if(directions[e.code])cast(4,directions[e.code]);
    else if(keys[e.code]!==undefined)cast(keys[e.code]);
  },true);
  window.addEventListener('keyup',e=>{if(dialog.open)e.stopImmediatePropagation()},true);
  const run=b=>cast(Number(b.dataset.duelKey),Number(b.dataset.side||0),Number(b.dataset.duelSeat||0));
  dialog.addEventListener('pointerdown',e=>{
    if(!live()||e.button!==0)return;
    const b=e.target.closest('button');
    if(b?.hasAttribute('data-duel-key')){e.preventDefault();run(b)}
    else if(!b&&e.pointerType==='mouse'&&!dialog.classList.contains('sdActive')){e.preventDefault();cast(0)}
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
