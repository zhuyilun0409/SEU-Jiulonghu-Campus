const single={KeyA:1,KeyD:2,ArrowLeft:1,ArrowRight:2,Space:4,KeyW:4,ArrowUp:4,KeyE:8,KeyR:16};
const right={ArrowLeft:1,ArrowRight:2,Enter:4,NumpadEnter:4,ArrowUp:4,KeyM:8,ArrowDown:16};
export function controls($,paired,send,pause,active){
 const held=[new Map(),new Map()];
 function packet(side){
   let state=0;
   for(const v of held[side].values())state|=v;
   if((state&3)===3)state&=~3;
   send(side,state);
 }
 function hold(side,id,key){
   if(!active()||held[side].has(id))return;
   held[side].set(id,key);packet(side);
 }
 function up(id){
   for(let i=0;i<2;i++)if(held[i].delete(id))packet(i);
 }
 function down(e){
   if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return false;
   if(e.repeat)return true;
   const k=e.code;
   if(k==='Escape'||k==='KeyP')pause();
   else if(paired()&&right[k])hold(1,k,right[k]);
   else if(single[k])hold(0,k,single[k]);
   return true;
 }
 const arrows='<path d="M14 4 6 12l8 8M6 12h15"/>';
 const jump='<path d="M4 14 12 6l8 8M12 6v15M5 2h14"/>';
 const knot='<path d="M13 6a4 4 0 1 0-8 0v10a3 3 0 1 0 6 0v-5a4 4 0 1 1 8 0v8m-3-4 3 4 3-4"/>';
 const back='<path d="M3 5v6h6M3 11a9 9 0 1 1 1 6"/>';
 const actionBar=$('sbHands');
 const touch=matchMedia('(pointer:coarse)').matches;
 const sides=[['A','D','空格','E','R'],['←','→','回车','M','↓']].map((names,i)=>{
   if(touch)names=['向左','向右','起跳','救援','回退'];
   const section=document.createElement('section');
   section.className='sbPad';
   section.innerHTML=`<i>${i+1}P</i>`+[arrows,arrows,jump,knot,back].map((d,j)=>
     `<button data-sb-pad="${i}" data-sb-key="${1<<j}" aria-label="${i+1}P ${['向左','向右','跳跃或展开纸翼','书签救援','回存档点'][j]}"><svg viewBox="0 0 24 24">${d}</svg><b>${names[j]}</b></button>`).join('');
   actionBar.append(section);
   const buttons=[...section.querySelectorAll('button')];
   for(const [j,b] of buttons.entries()){
     b.onpointerdown=e=>{
       if(e.button!==0)return;
       e.preventDefault();b.setPointerCapture(e.pointerId);hold(i,e.pointerId,1<<j);
     };
     b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>up(e.pointerId);
     b.oncontextmenu=e=>e.preventDefault();
     b.onclick=e=>{if(!e.detail&&active()){hold(i,'single',1<<j);up('single')}};
   }
   return {section,buttons};
 });
 function start(g){
   sides[1].section.hidden=!g.localPair;
   for(const deck of sides){
     deck.buttons[3].hidden=!g.team;
     deck.buttons[4].hidden=g.team;
   }
 }
 function draw(g,side){
   for(let j=0;j<(g.localPair?2:1);j++){
     const p=g.seats[g.localPair?j:side],{buttons}=sides[j];
     for(const [k,b] of buttons.entries()){
       b.classList.toggle('sbActive',!!(p.go&(1<<k)));
     }
     buttons[2].classList.toggle('sbWing',!!p.flying);
     if(touch){
       const v=p.flying?'滑翔':'起跳';
       if(buttons[2].lastElementChild.textContent!==v)buttons[2].lastElementChild.textContent=v;
     }
     if(g.team){
       const help=buttons[3];
       const t=g.cool?Math.ceil(g.cool/60)+'s':p.link?'✓':touch?'救援':j?'M':'E';
       if(help.lastElementChild.textContent!==t)help.lastElementChild.textContent=t;
       help.classList.toggle('sbCall',!p.link&&!!g.seats[1-p.side].link);
     }
   }
 }
 return {start,draw,down,up:e=>up(e.code),repeat(){packet(0);if(paired())packet(1)},clear(signal=false){
   held[0].clear();held[1].clear();if(signal){send(0,0);if(paired())send(1,0)}
 }};
}
