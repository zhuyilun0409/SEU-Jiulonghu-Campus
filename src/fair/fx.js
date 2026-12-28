import {clubs,cards} from './cards.js';
import {face} from './model.js';
import {artwork} from './bits.js';

export function feedback(root,layer,v,sounds){
 const g=v.g,fx=g?.fx;
 if(!fx?.length||v.pass)return;
 const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
 const slot=i=>root.querySelector('[data-f="cell"][data-i="'+i+'"]');
 const float=(from,text,cls,delay=0)=>{
   const node=slot(from);if(!node)return;
   const a=node.getBoundingClientRect(),part=document.createElement('b');
   part.className='frFloat '+cls;part.textContent=text;
   part.style.left=a.left+a.width/2+'px';part.style.top=a.top+a.height*.43+'px';
   layer.append(part);
   const lift=motion?Math.min(48,a.height*.55):3;
   const anim=part.animate([{opacity:0,translate:'0 5px'},{opacity:1,translate:'0 0',offset:.14},
    {opacity:1,translate:'0 -'+lift*.65+'px',offset:.7},{opacity:0,translate:'0 -'+lift+'px'}],
   {duration:v.book.pace===2?490:790,easing:'ease-out',delay,fill:'both'});
   anim.onfinish=()=>part.remove();
 };
 const at=(to,k)=>fx.find(a=>a.type===k&&a.to===to);
 const main=fx.find(e=>['skill','effect','hit','enter','move','equip','turn'].includes(e.type));
 if(main){
   if(main.type==='turn'){if(main.to===face(v.side))sounds.putt?.('leaf')}
   else if(main.type==='hit')sounds.putt?.('putt');
   else if(main.type==='skill')sounds.putt?.('jump');
   else sounds.table?.(false,'打出');
 }
 for(const {type,to,from,amount:n,card:id} of fx){
   const el=slot(to);
   if(!el)continue;
   if(type==='hurt')float(to,'−'+n,'debit',65);
   if(type==='heal')float(to,'+'+n,'credit',40);
   if(type==='boost')float(to,'+'+n+' 攻','credit',90);
   if(type==='star')float(to,'+1 灵感','bonus');
   if(type==='block')float(to,'抵消','bonus',70);
   if(type==='skill'||type==='effect'||type==='equip'){
     float(type==='skill'?from:to,type==='skill'?clubs[id].skill:cards[id].name,'cast',type==='skill'?0:20);
   }
   if(!motion)continue;
   if(type==='hit'){
     const a=slot(from),r=a.getBoundingClientRect(),b=el.getBoundingClientRect();
     const dx=b.x-r.x,dy=b.y-r.y,k=22/Math.max(20,Math.hypot(dx,dy));
     a.animate([{translate:'0 0'},{translate:k*dx+'px '+k*dy+'px',offset:.36},{translate:'0 0'}],{duration:216,easing:'ease-out'});
   }
   if(type==='enter'||type==='move'){
     const a=slot(from)?.getBoundingClientRect(),b=el.getBoundingClientRect();
     el.animate([{opacity:.55,translate:a?(a.x-b.x)+'px '+(a.y-b.y)+'px':'0 20px'},{opacity:1,translate:'0 0'}],{duration:205,easing:'ease-out'});
   }
   if(type==='hurt'&&!at(to,'out'))el.animate([{opacity:1},{opacity:.4},{opacity:1}],{duration:190,delay:78});
   if(type==='out'){
     const ghost=document.createElement('i'),b=el.getBoundingClientRect();
     ghost.className='frGhost';ghost.innerHTML=artwork(id);
     ghost.style.cssText='left:'+b.left+'px;top:'+b.top+'px;width:'+b.width+'px;height:'+b.height+'px';
     layer.prepend(ghost);
     const gone=ghost.animate([{opacity:.65},{opacity:0,translate:'0 -10px'}],{duration:270,fill:'both'});
     gone.onfinish=()=>ghost.remove();
   }
 }
}
