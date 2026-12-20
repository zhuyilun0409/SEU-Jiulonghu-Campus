// Menus pause the 3D render loop. All motion here runs on the document timeline.
let preference;
const reduce=()=>preference??=matchMedia('(prefers-reduced-motion: reduce)');
const enabled=()=>!!Element.prototype.animate&&!document.documentElement.hasAttribute('data-still-ui')&&!reduce().matches;

export function selectTab(bar,button){
  const tabs=Array.from(bar.querySelectorAll('button'));
  const previous=tabs.findIndex(el=>el.getAttribute('aria-pressed')==='true'),current=tabs.indexOf(button);
  for(const el of tabs)el.setAttribute('aria-pressed',el===button);
  bar.style.setProperty('--tab-width',100/tabs.length+'%');
  bar.style.setProperty('--tab-offset',100*current+'%');
  return Math.sign(current-previous);
}

export function turnPage(page,step,oldHeight){
  const book=page.parentElement;
  for(const a of book.getAnimations?.({subtree:true})||[]){
    if(a.id==='journal-leaf'||a.id==='journal-size')a.cancel();
  }
  if(!step||!enabled())return;
  const timing={duration:175,easing:'cubic-bezier(.2,.75,.3,1)'};
  // A timetable is often taller than a letter. Keep the header and tab
  // strip together while the flexed reading area reveals the extra rows.
  const height=book.offsetHeight;
  if(oldHeight!==height)book.animate([{height:oldHeight+'px'},{height:height+'px'}],{...timing,id:'journal-size'});
  page.animate([
    {opacity:.28,transformOrigin:step>0?'left':'right',
      transform:'perspective(880px) translateX('+step*12+'px) rotateY('+step*9+'deg)'},
    {opacity:1,transformOrigin:step>0?'left':'right',transform:'perspective(880px) translateX(0px) rotateY(0deg)'}
  ],{...timing,id:'journal-leaf'});
}

// The atlas uses object-fit:contain. Drawing, picking and the paper must all
// agree on the printed rectangle, including the margins on phone screens.
export function paperRect(canvas){
  const r=canvas.getBoundingClientRect();
  const scale=Math.min(r.width/canvas.width,r.height/canvas.height);
  const width=canvas.width*scale,height=canvas.height*scale;
  return {left:r.left+(r.width-width)/2,top:r.top+(r.height-height)/2,width,height,scale};
}

export function clearPulse(canvas){
  canvas.parentNode.querySelector('.mapPulse')?.remove();
}
export function pulse(canvas,rect,u,v,focus=false){
  clearPulse(canvas);
  if(!enabled()||u<0||u>rect.width||v<0||v>rect.height)return;
  const ring=document.createElement('i');
  ring.className='mapPulse';
  ring.setAttribute('aria-hidden','true');
  ring.style.left=rect.left+u+'px';
  ring.style.top=rect.top+v+'px';
  canvas.after(ring);
  const a=ring.animate([
    {opacity:0,transform:focus?'scale(1.8)':'scale(.28)'},{opacity:1,offset:.16},
    {opacity:0,transform:focus?'scale(.45)':'scale(1.26)'}
  ],{id:'map-pulse',duration:420,easing:'cubic-bezier(.18,.57,.38,1)'});
  a.onfinish=a.oncancel=()=>ring.remove();
}

// Four hinged strips. For each hinge, integrate its projected width and depth
// so adjacent edges stay together. The two outer folds lag the middle one.
function creases(width){
  const q=width/4,frames=[[],[],[],[]];
  const ease=t=>.5-.5*Math.cos(Math.PI*Math.max(0,t));
  for(let k=0;k<=20;k++){
    const t=k/20,a=1.30*(1-ease(t)),b=1.45*(1-ease((t-.09)/.91));
    let x=width/2-q*(Math.cos(a)+Math.cos(b)),z=0;
    for(const [i,angle] of [b,-a,a,-b].entries()){
      frames[i].push({transform:'translate3d('+x+'px,0,'+z+'px) rotateY('+angle+'rad)'});
      x+=q*Math.cos(angle);
      z-=q*Math.sin(angle);
    }
  }
  return frames;
}

export function atlasMotion(dialog,canvas){
  let active;
  function finish(){
    if(active){
      for(const effect of active.effects)effect.cancel();
      active.paper.remove();
      // Release the backing stores on WebKit even during rapid reversals.
      for(const image of active.paper.querySelectorAll('canvas'))image.width=0;
      active.frame.remove();
      active.veil?.remove();
      dialog.removeAttribute('data-unfolding');
      active=null;
    }
  }
  function fold(opening){
    const progress=active?.opening?active.effects[0].effect.getComputedTiming().progress:1;
    finish();
    if(!enabled()||!dialog.open||(!opening&&progress<.08))return;
    const {left,top,width,height}=paperRect(canvas);
    if(!width||!height)return;
    const paper=document.createElement('div');
    paper.className='atlasPaper';paper.inert=true;paper.setAttribute('aria-hidden','true');
    Object.assign(paper.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px',
      perspective:Math.max(620,width*1.6)+'px'});
    // Copy only the visible map, once. Never read the backing pixels into JS.
    const dpi=Math.min(devicePixelRatio,1.5),faces=creases(width);
    for(let i=0;i<4;i++){
      const leaf=document.createElement('div'),image=document.createElement('canvas');
      image.width=Math.ceil(width*dpi/4);image.height=Math.ceil(height*dpi);
      const ctx=image.getContext('2d');
      if(!ctx)return;
      ctx.drawImage(canvas,i*canvas.width/4,0,canvas.width/4,canvas.height,0,0,image.width,image.height);
      leaf.append(image,document.createElement('i'));paper.append(leaf);
    }
    const duration=opening?310:155,effects=[];
    function play(node,frames){
      const effect=node.animate(frames,{id:'atlas-fold',duration,fill:'both',direction:opening?'normal':'reverse'});
      if(!opening&&progress<1)effect.currentTime=duration*(1-progress);
      effects.push(effect);
    }
    const dx=innerWidth/2-left-width/2;
    play(paper,[
      {opacity:0,transform:'translate('+dx+'px,16px) scale(.73)'},
      {opacity:1,offset:.12},
      {transform:'translate('+dx*.28+'px,2px) scale(.957)',offset:.55},
      {opacity:1,transform:'translate(0px,0px) scale(1)'}
    ]);
    for(const [i,leaf] of Array.from(paper.children).entries()){
      play(leaf,faces[i]);
      play(leaf.lastChild,[{opacity:1},{opacity:.83,offset:.4},{opacity:0,offset:.94},{opacity:0}]);
    }
    const frame=document.createElement('div'),bounds=dialog.getBoundingClientRect();
    frame.className='atlasMount';frame.inert=true;
    Object.assign(frame.style,{left:bounds.left+'px',top:bounds.top+'px',width:bounds.width+'px',height:bounds.height+'px'});
    play(frame,[{opacity:0,transform:'scale(.92)'},{opacity:0,offset:.18},{opacity:1,transform:'scale(1)',offset:.87},{opacity:1}]);
    active={paper,frame,effects,opening};
    if(opening){
      dialog.prepend(frame);
      dialog.setAttribute('data-unfolding','');
      for(const el of dialog.querySelectorAll('.top,.atlas-side')){
        play(el,[{opacity:0},{opacity:0,offset:.43},{opacity:1}]);
      }
      dialog.append(paper);
    }else{
      // Close the real dialog synchronously: movement and focus never wait.
      const veil=document.createElement('div');
      veil.className='atlasVeil';veil.inert=true;
      active.veil=veil;
      play(veil,[{opacity:0},{opacity:1,offset:.85},{opacity:1}]);
      document.body.append(veil,frame,paper);
    }
    effects[0].onfinish=()=>{if(active?.paper===paper)finish()};
  }
  function close(){
    clearPulse(canvas);
    fold(false);
    dialog.close();
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
  dialog.addEventListener('close',()=>{
    if(!dialog.open){clearPulse(canvas);if(active?.opening)finish()}
  });
  // An input event immediately reveals the actual controls at their final
  // positions. No animated hit targets, timeouts or queued game actions.
  const interrupt=()=>{finish();clearPulse(canvas)};
  for(const type of ['pointerdown','input','wheel'])dialog.addEventListener(type,interrupt,{capture:true,passive:true});
  dialog.addEventListener('scroll',interrupt,{passive:true});
  document.addEventListener('beforetoggle',e=>{
    if(active&&e.target!==dialog&&e.newState==='open')finish();
  },true);
  window.addEventListener('resize',interrupt);
  document.addEventListener('visibilitychange',interrupt);
  reduce().addEventListener('change',interrupt);
  return {open:()=>fold(true),close,finish};
}
