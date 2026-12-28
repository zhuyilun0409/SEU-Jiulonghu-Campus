import {put} from './desk.js';
import {charge,windowFor} from './model.js';
import {flightTime} from './props.js';

// Give both riders independent feedback, including the window after the
// first rider's throw. Neither a pointer nor a held key switches ownership.
export function dualPost($,sounds,events){
 const panel=$('pmPair'),hud=$('postHud');
 const hands=[['A','D','W'],['←','→','↑']].map((keys,i)=>{
   const deck=document.createElement('div');
   deck.className='pmHand';
   deck.innerHTML=`<section><b>${i+1}P</b><span></span><em></em></section>
    <div>${[0,2,1].map(j=>`<button data-seat="${i}" data-toss="${j+1}"><b>${keys[j]}</b><span>${['左投','右投','顺风'][j]}</span></button>`).join('')}</div>`;
   panel.append(deck);
   const [left,boost,right]=deck.querySelectorAll('button');
   return {deck,cue:deck.querySelector('span'),points:deck.querySelector('em'),btn:[left,right],boost,wind:boost.lastElementChild};
 });
 function start(local){
   panel.hidden=!local;$('pmDock').hidden=local;
   hud.classList.toggle('pmDual',!!local);
   for(const h of hands){h.prev=h.heard=h.blown=0}
 }
 function draw(g,course,live){
   let whoosh=false,wind=false,heard='';
   for(let i=0;i<2;i++){
     const h=hands[i],p=g.seats[i],e=g.mail[p.index],r=p.results.at(-1);
     const gap=e?e.time-g.t:Infinity,hot=Math.abs(gap)<=windowFor(g,p),near=live&&gap<=95;
     const ready=e?.seal&&p.grip===e.side&&g.t-p.press>=charge;
     let message=live?'等待邮筒':'准备出发';
     if(r){
       const age=g.t-r.time-(r.hit?flightTime(g.mail[p.index-1],r,course):0);
       if(age>=0&&age<48)message=events[r.why]+(r.points?' +'+r.points:'');
       if(h.prev<p.index){h.prev=p.index;whoosh=whoosh||!!r.side}
       if(r.hit&&age>=0&&h.heard<p.index){
         h.heard=p.index;
         if(heard!=='perfect')heard=r.why;
       }
       if(!e&&age>48)message='到站';
     }
     if(near){
       const side=e.side===1?'左':'右';
       if(e.seal)message=!p.grip?'按住'+side:p.grip!==e.side?'另一边':ready?(hot?'松开！':'保持'):'蓄力…';
       else message=hot?side+'投！':'准备向'+side;
     }
     put(h.cue,message);put(h.points,p.score+' 分');
     for(const [j,button] of h.btn.entries()){
       const active=near&&e.side===j+1;
       button.classList.toggle('pmOn',active);
       button.classList.toggle('pmFire',!!(active&&hot&&(!e.seal||ready)));
     }
     if(p.bonus>h.blown){h.blown=p.bonus;wind=true}
     h.boost.classList.toggle('pmWindOn',!!p.wind||p.stamps===3);
     put(h.wind,p.wind?'× '+p.wind:p.stamps===3?'顺风':p.stamps+' / 3');
   }
   if(wind)sounds.post('wind');
   if(whoosh)sounds.post('throw');
   if(heard)sounds.post(heard);
 }
 return {start,draw};
}
