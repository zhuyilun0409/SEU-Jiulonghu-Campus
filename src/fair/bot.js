import {cards,maxCharge} from './cards.js';
import {act,legal,view,attack,face,middle,protectedBy,hpLeader,has,spot,targets} from './model.js';
export function opening(hand){
 let cheap=0,high=0,mask=0;
 hand.forEach((id,i)=>{
   const c=cards[id];
   if(c.cost<=2&&c.kind==='unit')cheap++;
   if(c.cost>=3)high++;
 });
 const kept=new Set();
 hand.forEach((id,i)=>{
   const c=cards[id];
   if(c.cost>=5||c.cost>=3&&(!cheap||high>=3)||c.kind!=='unit'&&(!cheap||kept.has(id))||
      c.kind==='unit'&&c.cost>1&&kept.has(id))mask|=1<<i;
   kept.add(id);
 });
 return mask;
}
// Evaluate only public information. Unknown future draws stay face down
// (card -1), even in the extra look-ahead used by the strongest opponent.
function boardValue(g,s){
 if(g.phase==='done')return g.winner<0?0:g.winner===s?20000-g.rev:-20000;
 let value=0;
 for(let j=0;j<2;j++){
   const p=g.p[j],hero=g.board[face(j)],h=hero.hp;
   let n=h*1.26-1.2*Math.max(0,9-h)+p.hand.length*1.92+p.charge*.43+
    (p.charge>=maxCharge?.9:0)+hero.atk*(.58+.49*hero.dur)+(hero.shield?2.3:0);
   if(protectedBy(g,face(j))>=0)n+=h<9?2.25:.8;
   if(p.deck.length<=1)n-=1.15*(p.fatigue+1);
   value+=(j===s?1:-1)*n;
 }
 let nextDamage=0;
 for(let i=0;i<15;i++){
   const u=g.board[i];if(!u||u.cap)continue;
   const mine=u.s===s,front=middle(i),c=cards[u.card];
   let v=1.15+u.hp*.71+u.atk*.99+u.extra*.46;
   if(u.shield)v+=2.02;
   if(has(u,'guard'))v+=.48;
   if(has(u,'long'))v+=.58;
   if(c.safe)v+=.93;
   if(c.swift||c.wave)v+=.26;
   if(c.id===9||c.id===10||c.id===13||c.id===20||c.id===31||c.id===42)v+=.61;
   if(front){
     v+=.79+.36*u.atk;
     if(spot(g)===i&&g.p[u.s].charge<maxCharge)v+=.58;
     if(!mine&&!u.lock)nextDamage+=u.atk;
   }
   if(u.lock)v*=.52;
   if(protectedBy(g,i)>=0)v+=.7;
   if(mine&&!u.lock&&!u.used)v+=attack(u)*(front?.31:.15);
   value+=mine?v:-v;
 }
 if(nextDamage>=hpLeader(g,s)&&protectedBy(g,face(s))<0)value-=14;
 return value;
}
function branch(g){
 return {...g,p:g.p.map(p=>({...p,hand:p.hand.slice(),deck:p.deck.slice()})),board:g.board.map(v=>v&&{...v}),fx:[],logs:[]};
}
function options(g,s){
 const seen=new Set(),rows=[];
 for(const m of legal(g,s)){
   if(m.type==='play'){
     const key=g.p[s].hand[m.i]+':'+m.to;
     if(seen.has(key))continue;
     seen.add(key);
   }
   if(m.type==='move'&&middle(m.from)&&!g.board[m.from].used&&
    targets(g,s,{type:'hit',from:m.from}).includes(face(1-s)))continue;
   const after=branch(g);
   if(!act(after,s,m))continue;
   const score=boardValue(after,s);
   const before=g.p[s].ap;
   let priority=0;
   if(m.type==='end')priority=-.14;
   if(g.p[s].deck.length<6){
     // Avoid burning through a nearly empty library for no tempo, but
     // keep lethal hits and the president's emergency heal available.
     const spent=g.p[s].deck.length-after.p[s].deck.length;
     if(spent>0&&m.type!=='end')priority-=Math.max(0,2.45-.17*g.p[s].deck.length)*spent;
   }
   if(m.type==='play'){
     const c=cards[g.p[s].hand[m.i]];
     if(c.id===54||c.id===50&&g.p[s].charge>=3){
       const payable=g.p[s].hand.some(id=>cards[id]?.cost===before+1);
       priority=payable?3.5:-3.7;
     }
     if(c.kind==='unit'){
       const near=m.to%5===1||m.to%5===3;
       priority+=near&&c.guard?.5:!near&&!c.guard?.09:0;
     }
   }
   if(m.type==='hit'&&m.to===face(1-s))priority+=.82;
   if(m.type==='move'&&middle(m.to))priority+=.18;
   rows.push({m,after,score:score+priority,base:score});
 }
 return rows.sort((a,b)=>b.score-a.score);
}
function noise(g,idx){
 let x=Math.imul(g.serial+idx*47+g.rev*7+23,0x9e3779b1);
 x^=x>>>16;x=Math.imul(x,0x85ebca6b);x^=x>>>13;
 return (x>>>0)/4294967296;
}
export function choose(g,s,level=1){
 if(g.phase==='swap')return {type:'swap',mask:opening(g.p[s].hand)};
 if(g.phase!=='live'||s!==g.turn)return null;
 const data=view(g,s),rows=options(data,s);
 if(rows.length===1||rows[0].score>10000)return rows[0].m;
 if(level===2){
   // Include moves that enable a second action even if their immediate
   // value is low (e.g. shuttle, baton, ticket, skill or a fresh gear).
   const test=rows.filter(({m},i)=>i<6||m.type==='skill'||
     m.type==='play'&&[6,33,46,54].includes(data.p[s].hand[m.i]));
   for(const item of test.slice(0,12)){
     if(item.m.type==='end'||item.after.phase!=='live')continue;
     const reply=options(item.after,s)[0];
     if(reply)item.score+=Math.max(0,reply.score-item.base)*.72;
   }
 }
 rows.forEach((r,i)=>{
   if(level<2)r.score+=noise(data,i)*(level?1.1:5.1);
 });
 rows.sort((a,b)=>b.score-a.score);
 return rows[0].m;
}
