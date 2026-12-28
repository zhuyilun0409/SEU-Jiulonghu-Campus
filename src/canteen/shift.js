import {recipes,clockSeconds} from './menu-data.js';
const {min,max,round,floor}=Math;
export const action={toss:6,rush:7,switch:8};
export const flipAt=.31,flipEnd=.54,serveAt=.682,sweetAt=.752,sweetEnd=.878;
const rand=g=>((g.seed=(Math.imul(g.seed,1664525)+1013904223)>>>0)/4294967296);
const pan=(ticket=0)=>({ticket,food:[],added:[],elapsed:0,phase:ticket?'prep':'idle',recipe:-1,
  flipped:false,at:-500,score:0,perfect:false,servedAt:0,heat:0,lock:0,who:-1,until:0});
export function newShift({team=false,study=false,tool=0,feast=false,seed=floor(Math.random()*4294967296)}={}){
 const g={team,study:study&&!team,feast:feast||team,tool:[0,1,2].includes(tool)?tool:0,seed:seed>>>0,
   tick:0,live:team,over:false,stage:0,remaining:clockSeconds,score:0,served:0,
   perfect:0,chain:0,bestChain:0,flip:0,burnt:0,missed:0,wrong:0,menu:{},hands:[0,0],
   pans:[pan(),pan()],orders:[],lastId:0,recipe:-1,next:team?259:209,energy:0,rush:0,
   last:null,event:0,notes:[null,null],bag:[],recent:[]};
 nextTicket(g,0);
 if(team)nextTicket(g,1);
 return g;
}
function tell(g,key,station,points=0,by=-1){
 g.last={key,station,points,by,at:g.tick};g.event++;
}
function note(g,i,msg){
 g.notes[i]={msg,until:g.tick+48};return false;
}
function dish(g){
 if(g.lastId===0)return 0;
 if(g.lastId===1)return 1;
 if(g.lastId===2&&g.feast)return 6;
 if(g.lastId===3)return 2;
 if(g.lastId===6&&g.feast)return 11;
 if(g.lastId===9&&g.feast)return 10;
 const maxLevel=g.stage===0&&g.lastId<5?0:g.stage<2?1:2;
 const choices=[];
 for(let i=0;i<recipes.length;i++){
   const f=recipes[i];
   if(!g.feast&&f.fish||f.difficulty>maxLevel||i===g.recipe||g.orders.some(o=>o.recipe===i))continue;
   choices.push(i);
   if(!g.recent.includes(i))choices.push(i,i);
   if(f.difficulty===maxLevel)choices.push(i);
 }
 return choices[floor(rand(g)*choices.length)]??0;
}
export const ticket=(g,n)=>g.orders.find(x=>x.id===n);
function attach(g,i,order){
 const p=g.pans[i]=pan(order.id);p.recipe=order.recipe;
}
function allocate(g){
 for(let j=0;j<2;j++){
   if(g.pans[j].phase!=='idle')continue;
   const order=g.orders.find(o=>!g.pans.some(p=>p.ticket===o.id));
   if(order)attach(g,j,order);
 }
}
function nextTicket(g,n=dish(g)){
 const recipe=recipes[n],urgent=g.stage===2&&g.lastId%3===0;
 const maxWait=(g.team?20:24)-g.stage*2.1+recipe.difficulty*1.6+(g.tool===1?6:0)-(urgent?3.8:0);
 const limit=round(60*maxWait);
 const order={id:++g.lastId,recipe:n,limit,patience:limit,urgent,born:g.tick};
 g.orders.push(order);g.recipe=n;g.recent.push(n);if(g.recent.length>5)g.recent.shift();
 allocate(g);
}
export function period(g,p){
 const heat=recipes[p.recipe]?.heat||310;
 const cap=g.tool===0?54:0;
 return {heat,start:heat*serveAt,stop:heat+cap,perfectStart:heat*sweetAt,perfectEnd:heat*sweetEnd+cap*.42};
}
export function status(g,p){
 if(p.phase!=='cook')return p.phase;
 const {heat,start,stop,perfectStart,perfectEnd}=period(g,p);
 if(p.elapsed>=stop)return g.study?'serve':'burn';
 if(p.elapsed>=perfectStart&&p.elapsed<=perfectEnd)return 'gold';
 if(p.elapsed>=start)return 'serve';
 if(!p.flipped&&p.elapsed>=heat*flipAt&&p.elapsed<=heat*flipEnd)return 'flip';
 return p.elapsed>=heat*flipEnd||p.flipped?'finish':'sizzle';
}
function plate(g,j,i,perfect){
 const p=g.pans[j],o=ticket(g,p.ticket);if(!o)return false;
 const recipe=recipes[o.recipe];
 g.served++;g.hands[i]++;if(perfect)g.perfect++;
 g.chain++;g.bestChain=max(g.bestChain,g.chain);
 const bonus=p.flipped?(g.tool===2?40:18):0;
 const score=80+recipe.difficulty*18+(recipe.fish?22:0)+(o.urgent?32:0)+round(34*o.patience/o.limit)+
    (perfect?32:0)+min(g.chain-1,6)*6+bonus;
 g.score+=score;g.menu[o.recipe]=(g.menu[o.recipe]||0)+1;
 if(!g.study)g.energy=min(4,g.energy+(perfect&&p.flipped?2:1));
 p.phase='plate';p.servedAt=g.tick;p.score=score;p.lock=55;p.who=i;p.perfect=perfect;
 g.orders.splice(g.orders.indexOf(o),1);tell(g,'serve',j,score,i);
 if(!g.orders.length)g.next=min(g.next,24);
 return true;
}
// A command includes both a wok number and ticket identity. Repeated key
// events and late network input cannot spill into the following order.
export function cook(g,who,code,station,id){
 if(g.over||!Number.isInteger(who)||who<0||who>(g.team?1:0)||!Number.isInteger(code)||code<0||code>8)return false;
 if(code===action.rush){
   if(!g.live||g.study||g.energy<4||g.rush>0)return note(g,who,'攒满四格可以加餐');
   g.energy=0;g.rush=351;
   for(const o of g.orders)o.patience=min(o.limit,o.patience+4*60);
   tell(g,'rush',-1,0,who);return true;
 }
 if(station!==0&&station!==1)return false;
 const p=g.pans[station],o=ticket(g,id);
 if(!o)return false;
 if(code===action.switch){
   if(g.pans.some(a=>a.ticket===id))return false;
   if((p.phase!=='idle'&&p.phase!=='prep')||p.food.length)return note(g,who,'先把这一锅做好');
   attach(g,station,o);tell(g,'switch',station,0,who);return true;
 }
 if(p.ticket!==id||p.lock)return false;
 if(code<6){
   if(p.phase!=='prep')return note(g,who,'这锅已经下齐了');
   const recipe=recipes[o.recipe];
   if(p.food.includes(code))return note(g,who,'这份已经放过了');
   if(!recipe.food.includes(code)){
     if(!g.study&&g.live){
       g.wrong++;
       o.patience=max(1,o.patience-68);
     }
     return note(g,who,'看一下小票，换一种食材');
   }
   g.live=true;p.food.push(code);p.added.push(g.tick);p.who=who;p.until=g.tick+46;
   if(p.food.length===recipe.food.length){p.phase='cook';p.elapsed=0}
   g.notes[who]=null;tell(g,p.phase==='cook'?'cook':'drop',station,0,who);return true;
 }
 if(code!==action.toss)return false;
 if(p.phase==='prep')return note(g,who,'还差 '+(recipes[o.recipe].food.length-p.food.length)+' 份食材');
 if(p.phase!=='cook')return false;
 const stage=status(g,p);
 if(stage==='flip'){
   p.flipped=true;g.flip++;p.at=g.tick;p.who=who;p.until=g.tick+46;g.notes[who]=null;
   tell(g,'flip',station,0,who);return true;
 }
 if(stage==='serve'||stage==='gold'){
   g.notes[who]=null;return plate(g,station,who,stage==='gold');
 }
 return note(g,who,stage==='sizzle'?'再等一会儿，橙区颠锅':'等到绿区就能出锅');
}
function expire(g,o,burn){
 const j=g.pans.findIndex(p=>p.ticket===o.id);
 g.chain=0;
 if(burn)g.burnt++;else g.missed++;
 if(j>=0){const p=g.pans[j];p.phase=burn?'burn':'miss';p.lock=51;p.servedAt=g.tick}
 g.orders.splice(g.orders.indexOf(o),1);tell(g,burn?'burn':'miss',j);
 if(!g.orders.length)g.next=min(g.next,30);
}
export function stepShift(g){
 if(!g.live||g.over)return;
 g.tick++;
 if(!g.study){
   g.stage=g.tick<35*60?0:g.tick<74*60?1:2;
   g.remaining=max(0,clockSeconds-g.tick/60);
   if(!g.remaining){g.over=true;tell(g,'end',-1);return}
   if(g.rush>0)g.rush--;
   if(g.rush===0)for(let i=g.orders.length-1;i>=0;i--){
     const o=g.orders[i];
     if(--o.patience<=0)expire(g,o,false);
   }
 }else g.stage=g.served<4?0:g.served<9?1:2;
 for(let j=0;j<2;j++){
   const p=g.pans[j];
   if(p.lock){
     if(--p.lock===0)g.pans[j]=pan();
     continue;
   }
   if(p.phase!=='cook')continue;
   const {stop,heat}=period(g,p);
   const speed=p.flipped&&p.elapsed<heat*.682?g.tool===2?1.59:1.12:1;
   p.elapsed+=speed;
   if(g.study||g.rush>0){
     if(p.elapsed>=stop*.92)p.elapsed=stop*.92;
   }else if(p.elapsed>=stop)expire(g,ticket(g,p.ticket),true);
   p.heat=p.elapsed/heat;
 }
 allocate(g);
 if(g.next>0)g.next--;
 if(!g.next&&g.orders.length<3&&(g.study||g.remaining>4.8)){
   nextTicket(g);
   g.next=round(60*(g.team?[4.8,3.87,3.14]:[6.4,4.84,3.86])[g.stage]*(.89+.21*rand(g)));
 }
}
