// The match ticket and its identity never enter a save. A new normal match
// of the same sport, including after restarting the app, cannot score it.
export const events=['football','shuttle','party:basket','party:duel'];
export const names=['三人足球','羽毛球','半场篮球','异能对决'];
export const colors=['#175c86','#b04e36'];
const tickets=new WeakMap(),claimed=new WeakSet();
const orderOK=a=>Array.isArray(a)&&a.length===4&&new Set(a).size===4&&a.every(n=>Number.isInteger(n)&&n>=0&&n<4);
export const nick=(s,i)=>{
 const name=typeof s==='string'?s.normalize('NFC').replace(/[\p{C}\u2028\u2029]/gu,'').trim():'';
 return Array.from(name).slice(0,8).join('')||(i?'赤橙':'湖蓝');
};
export const winner=([a,b])=>a===b?-1:a>b?0:1;
export function tally(card){
 const total=[0,0];
 for(const score of card.scores){
   const i=winner(score);
   if(i===-1){total[0]++;total[1]++}else total[i]+=2;
 }
 return total;
}
export function nextLeg(card){
 const i=card.scores.length;
 return i<4?card.order[i]:i===4&&winner(tally(card))<0?1:null;
}
export function validScore(which,score){
 if(!Array.isArray(score)||score.length!==2||!score.every(n=>Number.isInteger(n)&&n>=0&&n<=999))return false;
 const hi=Math.max(...score),lo=Math.min(...score);
 if(which===0)return hi<=3&&(hi!==3||hi!==lo);
 if(which===1)return hi===7?lo===5||lo===6:hi>=5&&hi<=6&&hi-lo>=2&&(hi===5||lo===4);
 if(which===3)return hi===2&&lo<=1;
 return which===2&&hi<=13&&lo<=10&&lo!==1&&hi!==1;
}
export function create(players=[],order=[0,1,2,3],venue='gym'){
 return {players:[nick(players?.[0],0),nick(players?.[1],1)],order:orderOK(order)?order.slice():[0,1,2,3],
   venue:venue==='outdoor'?venue:'gym',scores:[]};
}
export function readCard(raw){
 if(!raw||!orderOK(raw.order)||!Array.isArray(raw.scores)||raw.scores.length>5)return null;
 const card=create(raw.players,raw.order,raw.venue);
 for(const score of raw.scores){
   if(!validScore(nextLeg(card),score))return null;
   card.scores.push([...score]);
 }
 return card;
}
export function restore(raw){
 const history=Array.isArray(raw?.history)?raw.history.slice(0,6).map(readCard).filter(c=>c&&nextLeg(c)===null):[];
 const card=readCard(raw?.card);
 return {card:card&&nextLeg(card)!==null?card:null,history};
}
export function arm(book,id){
 if(!book?.card||tickets.has(book)||events[nextLeg(book.card)]!==id)return false;
 tickets.set(book,{id,card:book.card,index:book.card.scores.length});
 return true;
}
export const disarm=book=>tickets.delete(book);
export const inMeet=(book,id)=>tickets.get(book)?.id===id;
export const official=g=>claimed.has(g);
export function award(book,id,g,side){
 const t=tickets.get(book);
 if(!t||!g?.localPair||t.id!==id||!book.card||book.card!==t.card||t.index!==book.card.scores.length||claimed.has(g))return false;
 const card=t.card,leg=nextLeg(card);
 const score=leg===2?g.players?.map(p=>p.points):leg===3?g.wins:g.score;
 if(!validScore(leg,score)||winner(score)!==side)return false;
 card.scores.push(score.slice());claimed.add(g);
 if(nextLeg(card)===null){
   book.history.unshift(card);book.history.length=Math.min(book.history.length,6);book.card=null;
 }
 return true;
}
export function rotate(order,head){
 const i=order.indexOf(head);
 return i<0?order:order.slice(i).concat(order.slice(0,i));
}
export function shuffle(order,random=Math.random){
 const a=order.slice();
 for(let i=a.length-1;i>0;i--){
   const j=Math.floor(random()*(i+1));
   [a[i],a[j]]=[a[j],a[i]];
 }
 return a.every((v,i)=>v===order[i])?rotate(a,a[1]):a;
}
