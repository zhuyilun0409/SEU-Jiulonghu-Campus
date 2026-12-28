import {routes,courses} from './curriculum.js';
import {act,harvest} from './combat.js';
import {startWave,swarm} from './swarm.js';
import {choice,heal,compact,revive} from './rules.js';

export const selectKey=256;
export function packet(keys,x){
 if(!Number.isInteger(keys)||keys<0)return false;
 if(keys===selectKey)return Number.isInteger(x)&&x>=0&&x<=11;
 return x==null&&keys<256&&(keys&63)<=32;
}
export function vigil(mode,seed,list=[0]){
 const g={mode,rand:seed>>>0,seed:seed>>>0,team:list.length>1,t:0,id:0,kills:0,pattern:0,wave:0,
  over:false,phase:'',wait:0,score:0,reason:'',splits:[],seats:list.map((major,side)=>{
    const max=routes[mode].hp;
    return {major,side,max,hp:max,charge:35,kills:0,loss:0,casts:0,sent:0,got:0,saves:0,echo:0,reborn:false,
     c:Array(courses.length).fill(0),offers:[],picked:-1,revive:0,down:0};
  })};
 startWave(g);return g;
}
export function resetHeld(g){for(const p of g.seats)p.held=p.action=0}
export function steer(g,side,keys,x){
 const p=g.seats[side];
 if(g.over||!p||!packet(keys,x))return;
 if(keys===selectKey){
   // A retransmitted click may arrive after a round transition. The
   // four possible lamp numbers are included in the selection itself.
   if(g.phase==='study'&&p.picked===-1&&Math.floor(x/3)===g.wave-1)p.picked=x%3;
   return;
 }
 if(g.phase==='study'||!p.hp)return;
 p.held=keys&63;p.action|=keys&192;
}
function deal(g,p){
 const pool=p.c.flatMap((n,i)=>n?[]:[i]);
 const offers=[];
 // Include one potential double major when available. Keep two free
 // choices so that a third course can start a different pair.
 const links=pool.filter(i=>p.c[i^1]);
 if(links.length&&choice(g,5)!==0){
   const id=links[choice(g,links.length)];
   offers.push(id);pool.splice(pool.indexOf(id),1);
 }
 while(offers.length<3)offers.push(pool.splice(choice(g,pool.length),1)[0]);
 return offers;
}
function study(g){
 g.phase='study';g.wait=g.team&&!g.localPair?60*20:0;
 g.splits.push(g.age);g.wave++;
 g.score+=200+Math.floor(g.remaining/10);
 resetHeld(g);
 for(const p of g.seats){
   p.offers=deal(g,p);p.picked=-1;
 }
}
function install(g){
 for(const p of g.seats){
   if(!p.hp)revive(g,p);else heal(p,g.mode===0?24:15);
   const id=p.offers[Math.max(0,p.picked)];
   p.c[id]=g.wave;
   if(id===6){p.max+=28;heal(p,36)}
   if(id===8)p.charge=100;
   p.offers=[];p.picked=-1;
 }
 startWave(g);
}
function end(g,reason){
 g.reason=reason;g.over=true;
 g.score+=g.kills*10+g.seats.reduce((n,p)=>n+p.sent*4,0);
 if(reason==='clear'){
   g.splits.push(g.age);
   g.score+=800+Math.floor(g.remaining/6)+g.seats.reduce((n,p)=>n+p.hp,0);
 }
 resetHeld(g);
}
export function advance(g){
 if(g.over)return;
 if(g.phase==='study'){
   if(g.seats.every(p=>p.picked>=0)||g.team&&!g.localPair&&--g.wait<=0)install(g);
   return;
 }
 g.t++;g.age++;g.remaining--;
 compact(g.fx,e=>g.t-e.start<e.ttl);
 for(const p of g.seats)act(g,p);
 if(g.phase==='boss'&&!g.foes[0].hp)return end(g,'clear');
 swarm(g);harvest(g);
 if(g.phase==='boss'&&!g.foes[0].hp)return end(g,'clear');
 compact(g.foes,e=>e.hp>0);compact(g.lights,l=>l.value>0);
 if(!g.seats.some(p=>p.hp))return end(g,'down');
 if(g.phase==='wave'&&g.light>=g.target)return study(g);
 if(g.remaining<=0)end(g,'time');
}
