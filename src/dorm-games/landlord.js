import {shuffled,contains,remove,logMove,outcome,bins} from './deal.js';

// Physical card ids are unique. Suits never participate in trick comparison.
export const faces=['3','4','5','6','7','8','9','10','J','Q','K','A','2','小王','大王'];
export const value=id=>id>=52?id-39:id>>2;
export const symbols=['♠','♥','♣','♦'];
export const cardName=id=>(id<52?symbols[id%4]:'')+faces[value(id)];
export const combination={
  single:'单张',pair:'对子',triple:'三张',one:'三带一',two:'三带一对',
  run:'顺子',pairs:'连对',plane:'飞机',wings:'飞机带单',bundles:'飞机带对',
  quads:'四带二',quadPairs:'四带两对',bomb:'炸弹',rocket:'王炸'
};
const counts=cards=>bins(cards,15,value);
const higher=(a,b)=>b-a;
const isRun=list=>list.at(-1)<12&&list.at(-1)-list[0]===list.length-1;
const shape=(type,high,size)=>({type,high,size});
export function pattern(cards){
  if(!Array.isArray(cards)||!cards.length||cards.length>20||new Set(cards).size!==cards.length||
     !cards.every(id=>Number.isInteger(id)&&id>=0&&id<54))return null;
  const n=cards.length,q=counts(cards),groups=[[],[],[],[],[]];
  for(let r=0;r<15;r++)groups[q[r]].push(r);
  const [,s,p,t,f]=groups;
  const pack=(type,list)=>shape(type,list.at(-1),n);
  if(n===1)return pack('single',s);
  if(n===2&&q[13]&&q[14])return pack('rocket',s);
  if(n===2&&p.length)return pack('pair',p);
  if(n===3&&t.length)return pack('triple',t);
  if(f.length===1){
    if(n===4)return pack('bomb',f);
    if(n===6&&s.length===2&&!(q[13]&&q[14]))return pack('quads',f);
    if(n===8&&p.length===2)return pack('quadPairs',f);
  }
  if(f.length)return null;
  if(t.length===1){
    if(n===4)return pack('one',t);
    if(n===5&&p.length)return pack('two',t);
  }
  if(n>=5&&s.length===n&&isRun(s))return pack('run',s);
  if(p.length>=3&&2*p.length===n&&isRun(p))return pack('pairs',p);
  if(t.length>=2&&isRun(t)){
    if(3*t.length===n)return pack('plane',t);
    if(4*t.length===n&&!(q[13]&&q[14]))return pack('wings',t);
    if(5*t.length===n&&p.length===t.length)return pack('bundles',t);
  }
  return null;
}
export function beats(move,prior){
  if(!move)return false;
  if(!prior)return true;
  if(prior.type==='rocket')return false;
  if(move.type==='rocket')return true;
  if(move.type==='bomb'&&prior.type!=='bomb')return true;
  return move.type===prior.type&&move.size===prior.size&&move.high>prior.high;
}

// Generate rank combinations, never the 2^20 possible subsets of suits.
// Attachments do not use ranks in the core. Pairs are legal as two singles
// on an airplane, but a four-with-two requires two distinct side ranks.
export function plays(hand,prior=null){
  if(prior?.type==='rocket')return [];
  const by=Array.from({length:15},()=>[]);
  for(const card of hand)by[value(card)].push(card);
  const result=[];
  const wants=(name,n,top)=>n<=hand.length&&beats(shape(name,top,n),prior);
  function add(type,top,cards){
    if(!wants(type,cards.length,top))return;
    result.push({type,high:top,size:cards.length,cards:cards.slice().sort(higher)});
  }
  function attach(core,low,top,type,need,width){
    if(!wants(type,core.length+need*width,top))return;
    const spare=[];
    function visit(from,remain){
      if(!remain){add(type,top,core.concat(spare));return}
      for(let i=from;i<15;i++){
        if(i>=low&&i<=top||by[i].length<width)continue;
        if(i===14&&spare.includes(52))continue;
        spare.push(...by[i].slice(0,width));visit(i+1,remain-1);
        if(type==='wings'&&remain>=2&&by[i].length>=2){
          spare.push(by[i][1]);visit(i+1,remain-2);spare.pop();
        }
        spare.length-=width;
      }
    }
    visit(0,need);
  }
  for(let i=0;i<15;i++){
    const row=by[i];
    for(let count=1;count<=row.length;count++){
      const core=row.slice(0,count);
      add(['','single','pair','triple','bomb'][count],i,core);
      if(count===3){attach(core,i,i,'one',1,1);attach(core,i,i,'two',1,2)}
      if(count===4){attach(core,i,i,'quads',2,1);attach(core,i,i,'quadPairs',2,2)}
    }
    for(let width=1;width<=3;width++){
      const chain=[];
      for(let j=i;j<12&&by[j].length>=width;j++){
        const length=j-i+1;
        chain.push(...by[j].slice(0,width));
        if(width===1&&length>=5)add('run',j,chain);
        if(width===2&&length>=3)add('pairs',j,chain);
        if(width===3&&length>=2){
          add('plane',j,chain);
          attach(chain,i,j,'wings',length,1);
          attach(chain,i,j,'bundles',length,2);
        }
      }
    }
  }
  if(by[13].length&&by[14].length)add('rocket',14,[53,52]);
  return result;
}
function shapeCost(q){
  let effort=0,ones=0,threes=0;
  for(let r=0;r<15;r++){
    if(!q[r])continue;
    effort+=1;
    if(q[r]===1&&r<10)ones++;
    if(q[r]===3)threes++;
  }
  return effort+.5*ones-.8*Math.min(ones,threes);
}
export function suggestions(hand,prior=null,urgent=false){
  const q=counts(hand);
  const options=plays(hand,prior);
  function cost(m){
    if(m.size===hand.length)return -1000;
    const rest=q.slice();
    for(const id of m.cards)rest[value(id)]--;
    let c=shapeCost(rest)+(m.type==='rocket'?18:m.type==='bomb'?12:0);
    for(let i=0;i<15;i++){
      if(q[i]===rest[i])continue;
      if(q[i]===4&&rest[i])c+=12;
      if(q[i]===3&&rest[i])c+=2.6;
      if(q[i]===2&&rest[i])c+=1.67;
      if(i>=12)c+=(i-10)*.65;
    }
    if(q[13]&&q[14]&&(!rest[13]||!rest[14]))c+=9;
    if(prior)c+=m.high*(urgent?-.28:.49);
    else c+=m.high*.24-m.size*.39;
    return c;
  }
  return options.map(m=>({m,score:cost(m)})).sort((a,b)=>a.score-b.score||a.m.high-b.m.high).map(v=>v.m);
}
function sorted(cards){return cards.sort(higher)}
function deal(g,random){
  const deck=shuffled(54,random);
  for(const [i,p] of g.players.entries()){
    p.hand=sorted(deck.slice(i*17,i*17+17));p.bid=-1;p.times=0;p.show=null;
  }
  g.kitty=deck.slice(-3);g.landlord=-1;g.bid=0;g.bidder=-1;g.turn=g.first;g.passed=0;g.bids=0;
}
export function landlord(names,first=0,random=Math.random){
  const g={kind:'landlord',phase:'bid',players:names.map(name=>({name})),first,seq:0,
    log:[],last:null,bombs:0,deals:1,prior:null,leader:-1,spent:[]};
  deal(g,random);return g;
}
function bid(g,i,n,random){
  if(!Number.isInteger(n)||n<0||n>3||n!==0&&n<=g.bid)return false;
  g.players[i].bid=n;g.bids++;
  if(n){g.bid=n;g.bidder=i}
  logMove(g,i,n?'叫 '+n+' 分':'不叫');
  if(n===3||g.bids===3){
    if(g.bidder<0){
      g.deals++;g.first=(g.first+1)%3;
      deal(g,random);logMove(g,-1,'都不叫，重新发牌');return true;
    }
    g.landlord=g.bidder;g.phase='play';g.turn=g.landlord;
    const p=g.players[g.landlord];
    p.hand.push(...g.kitty);sorted(p.hand);
    logMove(g,g.landlord,'成为地主',g.kitty);
  }else g.turn=(i+1)%3;
  return true;
}
function finish(g,seat){
  const win=seat===g.landlord;
  const spring=win?g.players.every((p,i)=>i===seat||p.times===0):g.players[g.landlord].times===1;
  const base=g.bid*2**(g.bombs+Number(spring));
  const reason=(win?'地主胜':'农民胜')+(spring?win?' · 春天':' · 反春':'');
  g.spring=spring;
  outcome(g,seat,reason,g.players.map((_,i)=>(i===g.landlord?2:-1)*base*(win?1:-1)));
}
export function cardAction(g,seat,a,random=Math.random){
  if(!a||g.phase==='over'||seat!==g.turn||!g.players[seat])return false;
  const p=g.players[seat];
  if(g.phase==='bid'){
    if(a.type!=='bid'||!bid(g,seat,a.n,random))return false;
  }else if(a.type==='pass'){
    if(!g.prior)return false;
    p.show=logMove(g,seat,'不出');g.passed++;
    if(g.passed===2){
      g.turn=g.leader;g.passed=0;g.prior=null;
      for(const v of g.players)v.show=null;
    }else g.turn=(seat+1)%3;
  }else if(a.type==='play'){
    const m=pattern(a.cards);
    if(!beats(m,g.prior)||!contains(p.hand,a.cards))return false;
    const cards=sorted(a.cards.slice());
    remove(p.hand,cards);p.times++;g.spent.push(...cards);
    if(m.type==='bomb'||m.type==='rocket')g.bombs++;
    p.show=logMove(g,seat,combination[m.type],cards);
    g.prior={...m,cards};g.leader=seat;g.passed=0;
    if(!p.hand.length)finish(g,seat);
    else {g.turn=(seat+1)%3;g.players[g.turn].show=null}
  }else return false;
  g.seq++;return true;
}
function bidBot(g,p){
  const q=counts(p.hand);
  let strength=q[13]*2.2+q[14]*3+q[12]*1.7+q[11]*.8+q[10]*.4;
  for(let i=0;i<13;i++)strength+=q[i]===4?4:q[i]===3?.6:0;
  const aim=strength>=9?3:strength>=6?2:strength>=4.1||g.deals>=2?1:0;
  return {type:'bid',n:aim>g.bid?aim:0};
}
// The computer can only see its own cards and opponents' public hand sizes.
export function cardBot(g,i){
  const p=g.players[i];
  if(g.phase==='bid')return bidBot(g,p);
  const next=(i+1)%3,hand=p.hand;
  const rival=k=>k!==i&&(i===g.landlord||k===g.landlord);
  const urgent=g.players.some((x,k)=>rival(k)&&x.hand.length<=2);
  const opts=suggestions(hand,g.prior,urgent);
  const best=opts[0],play=m=>({type:'play',cards:m.cards}),pass={type:'pass'};
  if(!best)return pass;
  if(best.size===hand.length)return play(best);
  const power=m=>m.type==='bomb'||m.type==='rocket';
  if(i!==g.landlord){
    const mate=3-i-g.landlord,ally=g.players[mate].hand.length;
    const enemy=g.players[g.landlord].hand.length,before=next===g.landlord;
    // First try to leave a single legal combination in hand. Don't cut
    // across a partner who already has a clear path to the finish.
    if(hand.length<=12&&(!g.prior||g.leader===g.landlord||ally>=4)){
      const finish=opts.filter(m=>pattern(hand.filter(id=>!m.cards.includes(id))));
      if(finish.length){
        finish.sort((a,b)=>b.high-a.high);
        return play(finish.find(power)||finish[0]);
      }
    }
    if(!g.prior){
      if(before&&enemy<=4&&best.size===enemy){
        const safe=opts.find(m=>m.size!==enemy&&!power(m));
        if(safe)return play(safe);
      }
      if(ally<=2&&enemy>1){
        const feeds=opts.filter(m=>m.type===(ally===1?'single':'pair')&&m.high<9);
        if(feeds.length)return play(feeds.sort((a,b)=>a.high-b.high)[0]);
      }
    }else if(g.leader===mate){
      // Cover a small lead just before the landlord, otherwise give way.
      if(before&&ally>2&&g.prior.high<10&&best.size<=2&&best.high<13){
        const cover=opts.find(m=>m.type===g.prior.type&&m.high>=8&&m.high<=11);
        if(cover)return play(cover);
      }
      return pass;
    }
  }
  if(!g.prior&&rival(next)&&g.players[next].hand.length===1){
    return play(opts.find(m=>m.size>1)||opts.reduce((x,y)=>x.high>y.high?x:y));
  }
  return play(best);
}
export function cardView(g,i){
  const {spent,...v}=g;
  return {...v,kitty:g.landlord<0?[]:g.kitty,players:g.players.map(({hand,...x},j)=>
    ({...x,count:hand.length,hand:i===j||g.phase==='over'?hand:[]}))};
}
