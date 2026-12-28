const one={KeyA:1,KeyD:2,Space:4,KeyW:4,KeyS:8,KeyE:16,KeyQ:32,KeyF:64,ShiftLeft:64};
const two={ArrowLeft:1,ArrowRight:2,ArrowUp:4,Enter:4,NumpadEnter:4,ArrowDown:8,KeyJ:16,KeyK:32,KeyL:64,ShiftRight:64};
const icons=[
 'M21 12H3M11 4l-8 8 8 8',
 'M3 12h18M13 4l8 8-8 8',
 'M4 14l8-8 8 8m-8-8v16M5 2h14',
 'M5 12l7 6 7-6m-7 6V3M5 22h14',
 'M13 3l8 8-9 9-8-8zM9 8l7 7M3 21l3-3M2 16l2-2m5 8 2-2M17 2l5 5',
 'M7 6h10l1 3v10l-1 2H7l-1-2V9zM7 3h10M13 9l-4 5h6l-4 4',
 'M2 8h6m-6 4h4m-4 4h6m1-12 7 8-7 8m7-16 6 8-6 8'
];
const actions=['向左','向右','跳跃','下穿','连射','汽水','冲刺'];
export function arenaKeys($,paired,send,pause,active,switchGun){
 const pressed=[new Map(),new Map()],coarse=matchMedia('(pointer:coarse)').matches;
 const bar=$('baHands');
 let auto=false;
 const lock=document.createElement('button');
 lock.id='baLock';lock.setAttribute('aria-label','自动连射');
 lock.innerHTML='<svg viewBox="0 0 24 24"><path d="M15 7a6 6 0 1 1 2 8L7 6a6 6 0 1 0-1 10l4-4"/></svg><b>自动</b>';
 function toggle(v){
   auto=v;lock.setAttribute('aria-pressed',String(v));
   if(v)hold(0,'auto',16);else up('auto');
 }
 lock.onclick=()=>{if(active())toggle(!auto)};
 function packet(i){
   let k=0;
   for(const b of pressed[i].values()){
     if(b<4)k&=~3;
     k|=b;
   }
   send(i,k);
 }
 function hold(i,id,k){
   if(!active()||pressed[i].get(id)===k)return;
   pressed[i].set(id,k);packet(i);
 }
 function up(id){
   for(let i=0;i<2;i++)if(pressed[i].delete(id))packet(i);
 }
 const pads=[['A','D','W','S','E','Q','F'],['←','→','↑','↓','J','K','L']].map((names,i)=>{
   const el=document.createElement('div');el.className='baPad';
   el.innerHTML='<i>'+(i+1)+'P</i>'+actions.map((v,j)=>
     `<button data-ba-pad="${i}" data-ba-key="${1<<j}" aria-label="${i+1}P ${v}"><svg viewBox="0 0 24 24"><path d="${icons[j]}"></path></svg><b>${coarse?'':'<em>'+names[j]+'</em>'}<span>${v}</span></b></button>`).join('');
   bar.append(el);
   const buttons=[...el.querySelectorAll('button')];
   for(const [j,b] of buttons.entries()){
     b.onpointerdown=e=>{
       if(!i&&j===4&&auto)toggle(false);
       if(e.button!==0)return;
       e.preventDefault();b.setPointerCapture(e.pointerId);hold(i,e.pointerId,1<<j);
     };
     b.onpointermove=e=>{
       if(!pressed[i].has(e.pointerId)||j>1)return;
       const dest=document.elementFromPoint(e.clientX,e.clientY);
       const k=buttons.findIndex(o=>o.contains(dest));
       if(k===0||k===1)hold(i,e.pointerId,1<<k);
     };
     b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>up(e.pointerId);
     b.oncontextmenu=e=>e.preventDefault();
     b.onclick=e=>{if(!e.detail&&active()){hold(i,'click',1<<j);up('click')}};
   }
   return {el,buttons};
 });
 pads[0].el.append(lock);
 function down(e){
   if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return false;
   if(e.repeat)return true;
   const k=e.code;
   if(k==='Escape'||k==='KeyP')pause();
   else if(paired()&&two[k])hold(1,k,two[k]);
   else if(one[k]||two[k])hold(0,k,one[k]||two[k]);
   else if(/^Digit[1-7]$/.test(k))switchGun(+k.slice(-1)-1);
   else if(k==='KeyR')switchGun(-1);
   else if(k==='KeyT')switchGun(-2);
   return true;
 }
 function start(g){
   pads[1].el.hidden=!g.localPair;
   lock.hidden=g.localPair||!coarse;toggle(false);
   bar.classList.toggle('baDuo',!!g.localPair);
   for(const pad of pads)for(const b of pad.buttons)b.classList.remove('baActive','baCool');
 }
 function draw(g,side){
   for(let i=0;i<(g.localPair?2:1);i++){
     const p=g.seats[g.localPair?i:side],buttons=pads[i].buttons;
     for(const [j,b] of buttons.entries()){
       b.classList.toggle('baActive',!!(p.go&(1<<j)));
     }
     const can=g.cans.some(b=>b.owner===p.id);
     const a=buttons[5].querySelector('span'),text=can?'引爆':'汽水';
     if(a.textContent!==text)a.textContent=text;
     buttons[5].classList.toggle('baPrimed',can);
     buttons[5].classList.toggle('baCool',!can&&!p.cans);
     buttons[6].classList.toggle('baCool',!!p.dashCd||!!p.dashAir);
   }
 }
 function clear(release){
   if(auto)toggle(false);
   for(let i=0;i<2;i++){pressed[i].clear();if(release&&active())packet(i)}
 }
 return {start,down,up:e=>up(e.code),draw,clear,repeat(){packet(0);if(paired())packet(1)}};
}
