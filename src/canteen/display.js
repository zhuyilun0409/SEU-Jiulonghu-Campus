import {ingredients,recipes,course} from './menu-data.js';
import {drawing} from './art.js';
import {label,selected} from './desk.js';
import {status,ticket,period,flipAt,flipEnd} from './shift.js';

const {max,min,round,ceil,floor}=Math;
const pct=v=>(100*v).toFixed(2)+'%';
const hint={idle:'等下一单',prep:'下料',sizzle:'翻炒中',flip:'颠锅',finish:'等绿区',serve:'出锅',gold:'完美出锅',burn:'糊锅了',miss:'已超时',plate:'出餐'};
function set(el,k,v){if(el.dataset[k]!==String(v))el.dataset[k]=String(v)}
function create(host,html,fn,cls){
 const b=document.createElement('button');b.type='button';b.innerHTML=html;
 if(cls)b.className=cls;
 b.onclick=fn;host.append(b);return b;
}
function stageLayout(stage){
 const rect=stage.getBoundingClientRect(),{width:w,height:h}=rect;
 const vertical=h>w*.846&&h>=281,compact=!vertical&&h<210;
 const spots=[];
 const overhead=compact?42:h>310?79:61;
 let u=1;
 if(vertical){
   u=min((h-8)/4.59,w/3.99);
   for(let i=0;i<2;i++){
    const x=i?w*.744:w*.26,y=h*(i?.747:.253);
    spots.push({x:rect.left+x,y:rect.top+y,railX:i?w*.26:w*.74,railY:y,railW:w*.438});
   }
 }else{
   u=max(31,min((h-overhead)/1.99,w/5.96));
   const gap=min(w*.246,max(u*1.54,w*.168));
   for(let i=0;i<2;i++){
     const x=w*.5+gap*(i?1:-1),y=(h-overhead)*.5;
     spots.push({x:rect.left+x,y:rect.top+y,railX:x,railY:h-.495*overhead,railW:min(w*.435,2*gap-14,max(190,2.54*u))});
   }
 }
 return {units:u,width:innerWidth,height:innerHeight,rect,spots,vertical,compact};
}
export function counterView(ctx,api){
 const {$}=ctx,root=$('kitchenHud'),stage=$('ktStage'),basket=$('ktBasket');
 const coarse=matchMedia('(any-pointer:coarse)').matches;
 const read=(id)=>$(id).lastElementChild;
 const score=read('ktScore'),count=read('ktCount'),chain=read('ktCombo'),cue=$('ktCue');
 const tabs=Array.from({length:3},(_,i)=>{
   const n=create($('ktOrders'),'',()=>api.order(i),'kt-slip');
   n.dataset.ticket=i;
   return {n,id:-1};
 });
 const meters=['左锅','右锅'].map((name,i)=>{
   const b=create(stage,`<span class="kt-stove-name"><kbd>${i?'D':'A'}</kbd>${name}</span><span class="kt-air"></span>`,()=>api.press(i),'kt-pot');
   b.dataset.pan=i;
   const m=create(stage,`<div class="kt-stove-top"><strong></strong><span></span></div>
    <div class="kt-cookline"><i class="kt-amber"></i><i class="kt-green"></i><i class="kt-gold"></i><i class="kt-pin"></i></div>
    <div class="kt-needed"></div>`,()=>api.press(i),'kt-meter');
   m.dataset.gauge=i;
   const [top,bar,need]=m.children;
   return {b,m,top,bar,need,last:-1,sign:'',air:b.lastElementChild};
 });
 const bins=[0,1].map(seat=>{
   const half=document.createElement('div');half.className='kt-side';basket.append(half);
   const buttons=ingredients.map((f,i)=>{
     const b=create(half,`<kbd>${seat?api.rightKeys[i]:i+1}</kbd>${drawing(i)}<strong>${f.name}</strong><i>✓</i>`,
        ()=>api.add(i,root.dataset.pair==='true'?seat:undefined),'kt-ing');
     b.style.setProperty('--dish',f.bg);b.style.setProperty('--accent',f.color);
     if(seat)b.dataset.rightFood=i;else b.dataset.food=i;
     return b;
   });
   return {half,buttons,mark:''};
 });
 const rush=create(basket,'<span>加餐 <kbd>F</kbd></span><b><i></i><i></i><i></i><i></i></b>',api.rush,'kt-rush');
 rush.id='ktRush';basket.insertBefore(rush,bins[1].half);
 function resize(world){
   const d=stageLayout(stage),{rect,units:u,spots}=d;
   set(root,'vertical',d.vertical);set(root,'compact',d.compact);
   meters.forEach(({b,m},i)=>{
     const p=spots[i];
     b.style.cssText=`left:${p.x-rect.left}px;top:${p.y-rect.top}px;width:${2.21*u}px;height:${2*u}px`;
     m.style.cssText=`left:${p.railX}px;top:${p.railY}px;width:${p.railW}px`;
   });
   world.resize(d);
 }
 function slip(item,o,i,g,focus){
   const {n}=item;
   if(!o){
     if(item.id!==0){
       item.id=0;n.innerHTML='<span class="kt-pending">等候取号</span>';
       n.disabled=true;set(n,'pan','none');selected(n,false);set(n,'hurry',false);
     }
     return;
   }
   const j=g.pans.findIndex(p=>p.ticket===o.id);
   const p=g.pans[j];
   if(o.id!==item.id){
     const f=recipes[o.recipe];
     item.id=o.id;n.disabled=false;
     n.innerHTML=`<div class="kt-slip-head"><small>#${String(o.id).padStart(2,'0')}</small><strong>${f.name}</strong><span></span></div>
       <div class="kt-food">${f.food.map(id=>`<span data-item="${id}">${drawing(id)}<b>${ingredients[id].name}</b></span>`).join('')}</div>
       <div class="kt-waitline"><i></i></div>`;
     item.badge=n.firstElementChild.lastElementChild;
     item.food=[...n.children[1].children];item.wait=n.lastElementChild.firstElementChild;
     n.title=g.localPair?'按顺序自动分配到两口锅':'选第 '+(i+1)+' 张小票 · '+['Q','W','E'][i];
   }
   set(n,'pan',j);set(n,'hurry',o.patience<o.limit*.25||o.urgent);
   selected(n,g.localPair?j>=0:j===focus);
   label(item.badge,j<0?'排队':g.localPair?(j?'2P':'1P'):j===0?'左锅':'右锅');
   for(const el of item.food)set(el,'done',!!p?.food.includes(+el.dataset.item));
   item.wait.style.transform='scaleX('+(o.patience/o.limit).toFixed(3)+')';
 }
 function gauge(item,g,i,focus){
   const {b,m,top,bar,need,air}=item,p=g.pans[i],q=status(g,p),d=recipes[p.recipe];
   const on=g.localPair||i===focus,shown=d&&p.phase!=='idle';
   selected(m,on);selected(b,on);
   set(m,'phase',q);set(b,'phase',q);
   const help=!g.localPair&&g.team&&p.who>=0&&p.who!==api.side()&&p.until>g.tick;
   let task=hint[q];
   if(p.phase==='prep')task=(help?'搭档':'待配')+' '+p.food.length+'/'+d.food.length;
   if(q==='plate')task='+'+p.score;
   if(q==='finish'&&g.tick-p.at<41)task='颠得好';
   label(top.firstElementChild,shown?d.name:(i?'右锅':'左锅'));
   label(top.lastElementChild,task);
   label(air,q==='plate'?(p.perfect?'完美 ':'')+'+'+p.score:q==='gold'||q==='flip'||q==='serve'?hint[q]:'');
   if(p.phase==='cook'){
     const {heat,start,stop,perfectStart,perfectEnd}=period(g,p);
     if(item.last!==p.ticket){
       item.last=p.ticket;
       const [a,c,k]=bar.children;
       a.style.left=pct(flipAt*heat/stop);a.style.width=pct((flipEnd-flipAt)*heat/stop);
       c.style.left=pct(start/stop);c.style.right=0;
       k.style.left=pct(perfectStart/stop);k.style.width=pct((perfectEnd-perfectStart)/stop);
     }
     bar.firstElementChild.style.opacity=p.flipped?'.18':'1';
     bar.lastElementChild.style.left=pct(min(1,p.elapsed/stop));
   }else{
     const text=q==='prep'?d.food.filter(n=>!p.food.includes(n)).map(id=>ingredients[id].name).join(' · '):
      q==='idle'?'自动接下一单':q==='burn'?'绿区点锅就能出餐':q==='miss'?'同学赶课去了':'正在送餐';
     label(need,text);
   }
   bar.hidden=p.phase!=='cook';need.hidden=!bar.hidden;
 }
 function guidance(g,i){
   const p=g.pans[i],q=status(g,p),other=status(g,g.pans[1-i]);
   const n=g.notes[api.side()];
   if(n&&n.until>g.tick)return n.msg;
   if(!g.live)return '先下番茄、鸡蛋，放齐自动开火';
   if(g.rush>0)return '加餐中 · 保持火候，同学耐心延长 '+ceil(g.rush/60)+' 秒';
   if(['serve','gold'].includes(other)&&q!=='gold'&&q!=='serve')return (i?'左':'右')+'锅熟了，点那口锅就能直接出餐';
   const use=coarse?'点锅':'按空格或点锅';
   if(q==='flip')return use+'颠锅，多拿分！';
   if(q==='gold'||q==='serve')return use+'出餐，金色中心分更高';
   if(q==='prep')return (i?'右锅':'左锅')+' · 按小票配齐食材，顺序随意';
   if(q==='sizzle')return '橙区颠锅，绿区出锅';
   if(q==='finish')return '快好了，等指针进入绿区';
   if(q==='plate')return g.chain>=2?g.chain+' 连单，继续保持！':'送到窗口了！';
   if(q==='burn')return '下一锅早点出餐，绿区就能起锅';
   return '点锅切换，也可以先看下一张小票';
 }
 function ingredientsFor(g,i,bin){
   const p=g.pans[i];
   const mark=[p.recipe,p.phase,p.food.join(''),i,g.feast].join('/');
   if(mark===bin.mark)return;
   bin.mark=mark;
   bin.buttons.forEach((node,j)=>{
     const added=p.food.includes(j),active=p.phase==='prep'&&recipes[p.recipe].food.includes(j);
     node.hidden=j===5&&!g.feast;
     set(node,'want',active&&!added);set(node,'done',added);
   });
 }
 function station(g,i){
   const p=g.pans[i],n=g.notes[i],q=status(g,p);
   const msg=n&&n.until>g.tick?n.msg:q==='prep'?'看单下料':
     q==='flip'||q==='serve'||q==='gold'?(i?'回车':'空格')+hint[q]:hint[q];
   return (i?'2P':'1P')+' · '+msg;
 }
 function draw(g,i,online){
   const compact=g.study;
   label($('ktWave'),compact?'跟班练习':course[g.stage]);label(score,g.score);label(count,g.served);label(chain,g.chain);
   const seconds=ceil(g.remaining);
   label($('ktTime'),compact?'不限时':floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'));
   set($('ktTime'),'hurry',!compact&&seconds<=15);
   tabs.forEach((entry,j)=>slip(entry,g.orders[j],j,g,i));
   meters.forEach((item,j)=>gauge(item,g,j,i));
   ingredientsFor(g,i,bins[0]);
   if(g.localPair)ingredientsFor(g,1,bins[1]);
   label(cue,g.localPair?station(g,0):guidance(g,i));
   rush.hidden=g.study;rush.disabled=g.energy<4||g.rush>0;
   set(rush,'power',g.rush>0);
   [...rush.lastElementChild.children].forEach((el,i)=>set(el,'charged',g.energy>i));
   const partner=$('ktPartner');partner.hidden=!online&&!g.localPair;
   if(g.localPair)label(partner,station(g,1));
   if(online)label(partner,online.name+' · '+g.hands[1-api.side()]+' 份');
   $('ktCountdown').hidden=!online||online.live;
   if(online&&!online.live)label($('ktCountdown'),online.countdown>=144?'等搭档就位':'准备　'+ceil(online.countdown/60));
 }
 return {resize,draw,reset(pair){
   set(root,'pair',!!pair);bins[1].half.hidden=!pair;
   for(const bin of bins)bin.mark='';
   for(const t of tabs)t.id=-1;
   meters.forEach((m,i)=>{
     m.last=-1;
     label(m.b.querySelector('kbd'),pair?(i?'2P':'1P'):(i?'D':'A'));
   });
 }};
}
