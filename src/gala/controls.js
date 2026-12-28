import {orient,vertical,games,toolName,dashCost} from './rules.js';
const first={KeyA:1,KeyD:2,KeyW:4,KeyS:8,KeyE:16,KeyQ:32,Space:32};
const second={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,KeyJ:16,KeyK:32};
export function controls($,active,pair,game,emit,pause){
 const held=[new Map(),new Map()];
 const base=$('gaHands'),coarse=matchMedia('(pointer:coarse)').matches;
 const aim=i=>{
   let raw=0;
   for(const k of held[i].values()){
     if(k&3)raw&=~3;
     if(k&12)raw&=~12;
     raw|=k;
   }
   return raw;
 };
 function send(i){
   if(!active()||i&&!pair())return;
   emit(i,orient(aim(i),vertical(innerWidth,innerHeight),game()?.id===4));
 }
 function press(i,id,b){
   if(!active()||held[i].get(id)===b)return;
   held[i].set(id,b);send(i);
 }
 function up(id){
   for(let i=0;i<2;i++)if(held[i].delete(id))send(i);
 }
 function down(e){
   if(e.ctrlKey||e.altKey||e.isComposing||e.metaKey)return false;
   if(e.repeat)return true;
   const k=e.code;
   if(k==='Escape'||k==='KeyP')pause();
   else if(pair()&&second[k])press(1,k,second[k]);
   else if(first[k]||second[k])press(0,k,first[k]||second[k]);
   return true;
 }
 const pads=Array.from({length:2},(_,i)=>{
   const a=document.createElement('div');a.className='gaPad';
   a.innerHTML='<b>'+(i+1)+'P</b><div class="gaStick" aria-label="方向"><i></i></div>'+
    '<span class="gaKey">'+(i?'方向键':'WASD')+'</span><span class="gaAxis">移动</span>'+
    '<button data-ga-btn="16"><em>'+(i?'J':'E')+'</em><b></b><small></small></button>'+
    '<button data-ga-btn="32"><em>'+(i?'K':'空格')+'</em><b></b><small></small></button>';
   base.append(a);
   const stick=a.querySelector('.gaStick'),knob=stick.firstElementChild;
   let owner=null,rect;
   const move=e=>{
     if(e.pointerId!==owner)return;
     const x=(e.clientX-rect.left-rect.width*.5)/(rect.width*.5),y=(e.clientY-rect.top-rect.height*.5)/(rect.height*.5);
     const r=Math.min(1,Math.sqrt(x*x+y*y)),scale=Math.max(1,Math.sqrt(x*x+y*y));
     const dx=Math.abs(x),dz=Math.abs(y);
     const mask=r<.153?0:(dx>dz*.393?(x>0?2:1):0)|(dz>dx*.393?(y>0?8:4):0);
     knob.style.transform='translate('+x/scale*76+'%,'+y/scale*76+'%)';
     press(i,e.pointerId,mask);
   };
   const release=()=>{if(owner!=null)up(owner);owner=null;knob.style.transform=''};
   stick.onpointerdown=e=>{
     if(owner!==null||e.button!==0||!active())return;
     owner=e.pointerId;rect=stick.getBoundingClientRect();
     e.preventDefault();stick.setPointerCapture(owner);move(e);
   };
   stick.onpointermove=move;
   stick.onpointercancel=stick.onpointerup=stick.onlostpointercapture=e=>{if(e.pointerId===owner)release()};
   const buttons=[...a.querySelectorAll('button')].map((b,j)=>{
     const bit=16<<j,label=b.querySelector('b'),number=b.querySelector('small');
     b.onpointerdown=e=>{
       if(e.button!==0||!active())return;
       e.preventDefault();b.setPointerCapture(e.pointerId);press(i,e.pointerId,bit);
     };
     b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>up(e.pointerId);
     b.onclick=e=>{if(!e.detail){press(i,'assist',bit);up('assist')}};
     let old=-1;
     return (p,text,cool,total,force)=>{
       if(label.textContent!==text){label.textContent=text;b.setAttribute('aria-label',text)}
       if(old===cool&&!force)return;old=cool;
       b.classList.toggle('gaCool',!!cool);
       b.style.setProperty('--cool',Math.round(100*cool/total)+'%');
       const n=cool?(cool/60).toFixed(1):'';
       if(n!==number.textContent)number.textContent=n;
     };
   });
   return {a,buttons,release,axis:a.querySelector('.gaAxis')};
 });
 base.oncontextmenu=e=>e.preventDefault();
 function clear(reset){
   for(let i=0;i<2;i++){held[i].clear();pads[i].release();if(reset)send(i)}
 }
 function start(g){
   clear(false);pads[1].a.hidden=!g.localPair;
   base.classList.toggle('gaTwin',!!g.localPair);
   base.classList.toggle('gaTouch',coarse);
   base.classList.toggle('gaKeyboard',!coarse);
 }
 function draw(g,side,force=false){
   for(let i=0;i<(g.localPair?2:1);i++){
     const p=g.seats[g.localPair?i:side],pad=pads[i];
     const b=g.id===4?'切换内外道':'移动';
     if(pad.axis.textContent!==b)pad.axis.textContent=b;
     pad.buttons[0](p,p.gum?'挣脱':g.id===4?'加速':'冲撞',p.cd,dashCost(g.id),force);
     pad.buttons[1](p,toolName(g,p),p.tool,games[g.id].cd,force);
   }
 }
 return {down,up:e=>up(e.code),repeat(){send(0);send(1)},clear,start,draw};
}
