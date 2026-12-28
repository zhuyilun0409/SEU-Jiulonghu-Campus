import {cards,clubs,ticket,maxCharge,maxAP,capacity,validDeck} from './cards.js';
export const home=s=>s?10:0,face=s=>home(s)+2,row=i=>Math.floor(i/5),middle=i=>i>=5&&i<10;
export const cells=Array.from({length:15},(_,k)=>k),lawn=[5,6,7,8,9];
export const zone=s=>[0,1,3,4].map(i=>home(s)+i);
export const inZone=(i,s)=>row(i)===2*s;
export const neighbors=i=>[i-1,i+1].filter(k=>row(k)===row(i));
export const own=(g,s)=>cells.filter(i=>g.board[i]?.s===s);
export const partners=(g,s)=>own(g,s).filter(i=>!g.board[i].cap);
export const attack=u=>u.atk+u.extra;
export const label=u=>u.cap?clubs[u.club].captain:cards[u.card].name;
export const has=(u,flag)=>!!(u&&(cards[u.cap?u.gear:u.card]?.[flag]||flag==='long'&&u.far||flag==='swift'&&u.burst));
export const hpLeader=(g,s)=>g.board[face(s)].hp;
export const spot=g=>[7,5,8,6,9][(g.round-1)%5];
export const price=(g,s,id)=>cards[id].cost;
const validCell=i=>Number.isInteger(i)&&i>=0&&i<15;
const inc=(p,n)=>p.charge=Math.min(maxCharge,p.charge+n);
function random(p,n){
 p.rng=(Math.imul(1664525,p.rng)+1013904223)>>>0;
 return Math.floor(p.rng/4294967296*n);
}
function shuffle(list,p){
 for(let i=list.length-1;i>0;i--){
   const j=random(p,i+1);
   [list[i],list[j]]=[list[j],list[i]];
 }
}
function emit(g,type,to,amount=0,from=-1,card=-1){
 g.fx.push({type,to,amount,from,card});
}
function note(g,s,msg){
 g.logs.unshift({s,msg,r:g.round});
 if(g.logs.length>32)g.logs.pop();
}
function actor(g,s,id,club){
 const c=cards[id],cap=id===-1;
 return {id:g.serial++,s,cap,club,card:id,atk:c?.atk||0,hp:c?.life||20,max:c?.life||20,
   extra:0,used:!c?.rush,moved:!c?.rush,shield:!!c?.shield,far:false,lock:0,
   gear:-1,dur:0,once:false};
}
function player(i,r,seed){
 if(!validDeck(r.deck,r.club))throw Error('Bad fair deck');
 const p={club:r.club,rng:(seed^Math.imul(i+7,0x9e3779b1))>>>0,hand:[],deck:r.deck.slice(),fatigue:0,
   ready:false,charge:0,usedSkill:false,ap:0,max:1,played:0,hits:0,gains:0,caught:0};
 shuffle(p.deck,p);
 return p;
}
export function deal(a,b,seed,first=(seed>>>5)&1){
 const g={p:[player(0,a,seed),player(1,b,seed)],board:Array(15).fill(null),serial:0,
   phase:'swap',turn:first,first,round:1,rev:0,fx:[],logs:[],winner:-2,reason:''};
 for(const [s,p] of g.p.entries()){
   g.board[face(s)]=actor(g,s,-1,p.club);
   p.hand=p.deck.splice(-3-Number(s!==first));
 }
 return g;
}
export function view(g,s){
 // A room guest never receives the RNG state, face-down cards or the order
 // of either draw pile. All visible choices are also checked at the host.
 const p=g.p.map(({rng,hand,deck,...rest},i)=>({...rest,deck:Array(deck.length).fill(-1),
   hand:s===i?hand.slice():Array(hand.length).fill(-1)}));
 return {...g,p,board:g.board.map(u=>u&&{...u}),fx:g.fx.slice(),logs:g.logs.slice()};
}
function replace(p,mask){
 const prev=p.hand.filter((_,i)=>mask&(1<<i));
 for(let i=0;i<p.hand.length;i++)if(mask&(1<<i))p.hand[i]=p.deck.pop();
 if(prev.length){p.deck.push(...prev);shuffle(p.deck,p)}
 p.ready=true;
}
function swap(g,s,m){
 const p=g.p[s];
 if(m.type!=='swap'||p.ready||!Number.isInteger(m.mask)||m.mask<0||m.mask>=1<<p.hand.length)return false;
 g.fx=[];replace(p,m.mask);g.rev++;
 if(g.p.every(x=>x.ready)){
   g.p[1-g.first].hand.push(ticket);g.phase='live';
   start(g);
 }
 return true;
}
function draw(g,s,n=1){
 const p=g.p[s];
 for(let k=0;k<n;k++){
   if(!p.deck.length){
     const v=++p.fatigue,h=g.board[face(s)];
     h.hp=Math.max(0,h.hp-v);
     emit(g,'hurt',face(s),v);note(g,s,'牌库已空，疲劳 −'+v);
     if(!h.hp)break;
     continue;
   }
   const id=p.deck.pop();
   if(p.hand.length>=capacity){
     note(g,s,'手牌已满，弃掉「'+(cards[id]?.name||'未知牌')+'」');emit(g,'discard',face(s),0,-1,id);
   }else{p.hand.push(id);emit(g,'draw',face(s),1)}
 }
}
function start(g){
 const {turn:s,round}=g,p=g.p[s];
 p.ap=p.max=Math.min(maxAP,round);p.usedSkill=false;
 for(const j of own(g,s)){
   const u=g.board[j];u.used=u.moved=false;
 }
 emit(g,'turn',face(s),round);
 if(round>1)draw(g,s);
}
function heal(g,i,n){
 const u=g.board[i];if(!u||u.hp<=0)return;
 const a=Math.min(u.max-u.hp,n);
 if(a>0){u.hp+=a;emit(g,'heal',i,a)}
}
function damage(g,i,n){
 const u=g.board[i];
 if(!u||u.hp<=0||n<=0)return;
 if(u.shield){u.shield=false;emit(g,'block',i);return}
 u.hp=Math.max(0,u.hp-n);
 emit(g,'hurt',i,n);
}
function buff(g,i,a,h=0,temp=false){
 const u=g.board[i];if(!u||!u.hp||u.cap)return;
 if(temp)u.extra+=a;else u.atk+=a;
 u.max+=h;u.hp+=h;emit(g,'boost',i,a);
}
function reap(g){
 // Remove a simultaneous set first. A departing courier can trigger a
 // second wave, but no member can receive its own leave effect twice.
 for(let k=0;k<15;k++){
   const dead=cells.filter(i=>g.board[i]?.hp<=0&&!g.board[i].cap);
   if(!dead.length)break;
   const out=dead.map(i=>g.board[i]);
   for(const i of dead){
     const u=g.board[i];emit(g,'out',i,u.s,-1,u.card);
     note(g,u.s,label(u)+' 离场');g.board[i]=null;
   }
   for(const {card,s} of out){
     if(card===9)draw(g,s);
     if(card===18||card===36)inc(g.p[s],card===18?2:1);
     if(card===20)for(const i of lawn)if(g.board[i]?.s===1-s)damage(g,i,1);
     if(card===29)heal(g,face(s),3);
   }
 }
 const a=!hpLeader(g,0),b=!hpLeader(g,1);
 if(a||b)finish(g,a&&b?-1:+a,'人气耗尽');
}
export function finish(g,winner,reason){
 g.phase='done';g.winner=winner;g.reason=reason;
}
function summon(g,s,id,to){
 const u=actor(g,s,id,g.p[s].club);g.board[to]=u;
 emit(g,'enter',to,s,-1,id);
 for(const i of partners(g,s))if(i!==to&&g.board[i].card===27)buff(g,i,1,0,true);
 entry(g,s,to);
}
function entry(g,s,i){
 const u=g.board[i],p=g.p[s],cap=g.board[face(s)];
 switch(u.card){
   case 5:for(const j of partners(g,s))if(middle(j))buff(g,j,1,1);break;
   case 11:heal(g,face(s),2);break;
   case 12:inc(p,1);break;
   case 14:draw(g,s,2);p.ap+=2;break;
   case 19:if(cap.gear>=0){cap.dur++;emit(g,'wrench',face(s),1)}else inc(p,1);break;
   case 22:{
     const j=zone(s).find(k=>!g.board[k]);
     if(j!==undefined)summon(g,s,20,j);
     break;
   }
   case 28:for(const j of neighbors(i))if(g.board[j]?.s===s)buff(g,j,1,1);break;
   case 30:if(partners(g,s).length>=3)draw(g,s);break;
   case 32:for(const j of lawn)if(g.board[j]?.s===1-s)damage(g,j,2);break;
   case 39:heal(g,face(s),3);break;
 }
}
function step(g,from,to){
 const u=g.board[from];
 g.board[to]=u;g.board[from]=null;
 emit(g,'move',to,u.s,from,u.card);
 if(middle(to)){
   if(u.card===40&&!u.once){u.once=true;draw(g,u.s)}
   if(u.card===41)buff(g,to,1,0,true);
 }
}
function gear(g,s,c){
 const hero=g.board[face(s)];
 hero.gear=c.id;hero.atk=c.atk;hero.dur=c.life;
 if(c.id===52)hero.shield=true;
 for(const i of partners(g,s))if(g.board[i].card===21)buff(g,i,2,1);
 emit(g,'equip',face(s),c.atk,-1,c.id);
}
function playEvent(g,s,id,j){
 const p=g.p[s],u=g.board[j];
 emit(g,'effect',j,s,face(s),id);
 switch(id){
   case 6:u.moved=false;buff(g,j,1,0,true);break;
   case 7:damage(g,j,4);if(u.hp<=0)draw(g,s);break;
   case 15:draw(g,s,2);break;
   case 16:damage(g,j,2);u.lock=1;emit(g,'lock',j);break;
   case 24:heal(g,j,3);u.shield=true;emit(g,'cover',j);break;
   case 25:damage(g,j,3);for(const i of neighbors(j))if(g.board[i]?.s===1-s)damage(g,i,2);break;
   case 33:for(const i of partners(g,s))buff(g,i,2,0,true);break;
   case 34:entry(g,s,j);buff(g,j,2,2);break;
   case 45:{
     const to=zone(1-s).find(k=>!g.board[k]);
     if(to===undefined)u.hp=0;else step(g,j,to);
     break;
   }
   case 46:step(g,j,openSpot(g));u.used=false;u.moved=true;break;
   case 47:for(const i of lawn)damage(g,i,3);break;
   case 48:heal(g,j,3);if(u.hp===u.max)draw(g,s);break;
   case 49:buff(g,j,2,1);u.far=true;break;
   case 50:heal(g,face(s),3);inc(p,2);break;
   case 54:p.ap++;break;
 }
 for(const i of partners(g,s))if(g.board[i].card===10)buff(g,i,1);
}
function power(g,s,i){
 const p=g.p[s];
 p.usedSkill=true;p.charge=0;p.ap--;
 emit(g,'skill',i,s,face(s),p.club);
 note(g,s,'释放「'+clubs[p.club].skill+'」');
 switch(p.club){
   case 0:{const u=g.board[i];u.moved=u.used=false;u.burst=true;buff(g,i,1,0,true);emit(g,'again',i);break}
   case 1:draw(g,s,2);heal(g,face(s),2);break;
   case 2:summon(g,s,20,i);g.board[i].used=g.board[i].moved=true;break;
   case 3:for(const j of lawn)if(g.board[j]?.s===s)heal(g,j,1);else damage(g,j,2);break;
 }
}
function end(g,s){
 const p=g.p[s],star=g.board[spot(g)]?.s===s;
 if(star){p.caught++;emit(g,'star',spot(g),1)}
 inc(p,Math.min(2,p.ap)+Number(star));
 for(const i of own(g,s)){
   const u=g.board[i];u.extra=0;u.burst=false;
   if(u.lock){u.lock--;continue}
   if(u.card===31)for(const j of own(g,s))if(i!==j&&row(i)===row(j))heal(g,j,1);
   if(u.card===42)for(const j of neighbors(i))if(g.board[j]?.s===s)heal(g,j,2);
 }
 note(g,s,'结束回合'+(star?' · 占领焦点位':'')+' · 灵感 '+p.charge+'/4');
 p.ap=0;
 g.turn=1-s;if(g.turn===g.first)g.round++;
 start(g);
}


export const openSpot=g=>!g.board[spot(g)]?spot(g):lawn.find(i=>!g.board[i]);
export function protectedBy(g,i){
 const u=g.board[i];
 if(!u||has(u,'guard'))return -1;
 return neighbors(i).find(j=>g.board[j]?.s===u.s&&has(g.board[j],'guard')&&!g.board[j].lock)??-1;
}
const reaches=(a,b,f,t)=>Math.abs(row(f)-row(t))<=1||(!b.cap&&has(a,'long'));
export function exchange(g,f,t){
 const a=g.board[f],b=g.board[t];
 const amount=attack(a),counter=!has(a,'safe')&&!b.lock&&reaches(b,a,t,f)?attack(b):0;
 const splash=has(a,'wave')?(a.card===3&&middle(f)?2:1):0;
 return {amount,counter,splash,
   give:b.shield?0:amount,take:a.shield?0:counter,
   sides:splash?neighbors(t).filter(i=>g.board[i]?.s===b.s):[]};
}
function clash(g,s,from,to){
 const a=g.board[from],b=g.board[to],p=g.p[s];
 const x=exchange(g,from,to);
 p.hits++;
 note(g,s,label(a)+' → '+label(b)+'　−'+x.give+(x.take?'　反击 −'+x.take:''));
 emit(g,'hit',to,s,from,a.cap?a.gear:a.card);
 damage(g,to,x.amount);
 damage(g,from,x.counter);
 for(const j of x.sides)damage(g,j,x.splash);
 a.used=true;if(!has(a,'swift'))a.moved=true;
 if(!a.cap){if(a.card===13)draw(g,s);return}
 if(a.gear===17)draw(g,s);
 if(a.gear===35)for(const i of partners(g,s))heal(g,i,1);
 if(!--a.dur){emit(g,'break',from,0,-1,a.gear);a.gear=-1;a.atk=0}
}
function aims(g,s,target,id){
 const {board}=g;
 if(id===46)return openSpot(g)===undefined?[]:partners(g,s).filter(i=>!middle(i)&&!board[i].lock);
 if(id===33&&!partners(g,s).length)return [];
 switch(target){
   case 'home':return zone(s).filter(i=>!board[i]);
   case 'ally':return own(g,s);
   case 'rival':return partners(g,1-s);
   case 'friend':return partners(g,s).filter(i=>id!==6||!board[i].lock);
   case 'midRival':return lawn.filter(i=>board[i]?.s===1-s);
   case 'spent':return partners(g,s).filter(i=>board[i].used&&!board[i].lock);
   case 'lawn':return lawn.filter(i=>!board[i]);
   case 'lawnAny':return lawn.some(i=>board[i])?[7]:[];
   default:return [face(s)];
 }
}
export function targets(g,s,m){
 if(!m||g.phase!=='live'||g.turn!==s||s!==0&&s!==1)return [];
 const p=g.p[s],u=g.board[m.from];
 if(m.type==='play'&&Number.isInteger(m.i)){
   const id=p.hand[m.i],c=cards[id];
   if(!c||p.ap<price(g,s,id))return [];
   return aims(g,s,c.target,id);
 }
 if(m.type==='skill'){
   if(p.usedSkill||p.ap<1||p.charge<maxCharge)return [];
   if(p.club===3&&!lawn.some(i=>g.board[i]))return [];
   return aims(g,s,clubs[p.club].target);
 }
 if(!validCell(m.from)||!u||u.s!==s||u.lock)return [];
 if(m.type==='move'&&!u.moved&&!u.cap)
   return (middle(m.from)?zone(s):lawn).filter(i=>!g.board[i]);
 if(m.type==='hit'&&!u.used&&attack(u)>0){
   return cells.filter(i=>{
     const q=g.board[i];
     return q&&q.s!==s&&reaches(u,q,m.from,i)&&protectedBy(g,i)<0;
   });
 }
 return [];
}
export function legal(g,s=g.turn){
 const result=[];
 if(g.phase!=='live'||s!==g.turn)return result;
 function add(m){
   for(const to of targets(g,s,m))result.push({...m,to});
 }
 for(const from of own(g,s)){
   add({type:'hit',from});add({type:'move',from});
 }
 const hand=g.p[s].hand;
 for(let i=0;i<hand.length;i++)add({type:'play',i});
 add({type:'skill'});
 result.push({type:'end'});return result;
}
export function act(g,s,m){
 if((s!==0&&s!==1)||!m||typeof m!=='object')return false;
 if(g.phase==='swap')return swap(g,s,m);
 if(g.phase!=='live'||g.turn!==s)return false;
 if(m.type!=='end'&&!targets(g,s,m).includes(m.to))return false;
 const p=g.p[s],to=m.to;
 g.fx=[];
 switch(m.type){
   case 'play':{
     const id=p.hand.splice(m.i,1)[0],c=cards[id];
     p.ap-=price(g,s,id);p.played++;
     note(g,s,'打出「'+c.name+'」'+(!['self','lawnAny','home'].includes(c.target)?' → '+label(g.board[to]):''));
     if(c.kind==='unit')summon(g,s,id,to);
     if(c.kind==='gear')gear(g,s,c);
     if(c.kind==='event')playEvent(g,s,id,to);
     break;
   }
   case 'skill':power(g,s,to);break;
   case 'move':{
     const a=g.board[m.from];a.moved=true;
     if(!has(a,'swift'))a.used=true;
     note(g,s,label(a)+(middle(to)?' 进入大草坪':' 回到后排'));
     step(g,m.from,to);break;
   }
   case 'hit':clash(g,s,m.from,to);break;
   case 'end':end(g,s);break;
 }
 reap(g);g.rev++;
 return true;
}
// Never persist or forward arbitrary properties supplied by a guest.
export function clean(m){
 switch(m?.type){
   case 'swap':return {type:'swap',mask:m.mask};
   case 'play':return {type:'play',i:m.i,to:m.to};
   case 'move':case 'hit':return {type:m.type,from:m.from,to:m.to};
   case 'skill':return {type:'skill',to:m.to};
   case 'end':return {type:'end'};
 }
 return null;
}
