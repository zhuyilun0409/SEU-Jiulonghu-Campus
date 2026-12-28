import {shuffled,ordered,remove,logMove,outcome,rank,bins} from './deal.js';
import {handPlan,orderedDiscards} from './advice.js';
import {handType,shanten,visibleTiles,tileName,waiting} from './tile-shapes.js';
import {scoreHand,settle} from './mcr.js';

export const actions={eat:'吃',peng:'碰',exposed:'明杠',hidden:'暗杠',add:'补杠',win:'和牌',self:'自摸',pass:'过'};
export const winds=['东','南','西','北'];
const rotation=[[0,1,2,3],[1,0,3,2],[2,3,1,0],[3,2,0,1]];
const next=(g,i,n=1)=>g.order[(g.order.indexOf(i)+n)%4];
const like=(hand,r)=>hand.filter(id=>rank(id)===r);
const select=(type,cards=[])=>({type,cards});
export const handLabel=g=>winds[g.round]+'风圈 · 第'+'一二三四'[g.handNo%4]+'盘';

function supplement(g,i,id){
  const p=g.players[i],revealed=[];
  while(id>=136&&g.stock.length){
    revealed.push(id);p.flowers.push(id);
    id=g.stock.shift();g.extra=false;
  }
  if(revealed.length)logMove(g,i,'补花',revealed);
  return id;
}
function draw(g,seat,extra=false){
  g.pending=null;g.queue=[];g.drawn=null;
  const p=g.players[seat];
  g.extra=extra;
  if(g.stock.length){
    const id=supplement(g,seat,extra?g.stock.shift():g.stock.pop());
    if(id<136){
      g.drawn=id;p.hand.push(id);ordered(p.hand);
      g.turn=seat;g.phase='play';return;
    }
    // The very last tile cannot be used to draw a supplement.
    p.river.push(id);logMove(g,seat,'末张花牌打出',[id]);
  }
  logMove(g,-1,'牌墙摸完');outcome(g,-1,'荒牌',[0,0,0,0]);
}
export function mahjong(names,first=0,random=Math.random,handNo=0,legacyDeal=false){
  handNo=handNo%16;
  const round=Math.floor(handNo/4),stock=shuffled(144,random);
  // Keep seat ids stable for room connections and score totals. Move
  // the chairs at each change of round wind, rotate dealer every hand.
  const seats=rotation[round].map(i=>(first+i)%4);
  const order=seats.slice(handNo%4).concat(seats.slice(0,handNo%4));
  const dealer=order[0];
  const players=names.map((name,i)=>({name,wind:winds[order.indexOf(i)],
    hand:[],river:[],melds:[],flowers:[]}));
  const g={kind:'mahjong',players,dealer,handNo,round,order,seq:0,stock,log:[],last:null,
    turn:dealer,phase:'play',extra:false};
  for(let pass=0;pass<3;pass++)for(const i of order)for(let j=0;j<4;j++)players[i].hand.push(stock.pop());
  for(const i of order)players[i].hand.push(stock.pop());
  // The two top tiles taken by East are numbers 49 and 53. Reserve both
  // before replacement starts so even a flower on 53 is resolved in turn.
  // v1 saves replayed that last tile as an ordinary draw.
  if(!legacyDeal)players[dealer].hand.push(stock.pop());
  for(const i of order){
    const p=players[i];
    p.hand=p.hand.map(id=>{
      const tile=supplement(g,i,id);
      if(i===dealer&&id>=136)g.drawn=tile;
      return tile;
    });
    if(i===dealer&&!legacyDeal)g.drawn??=p.hand.at(-1);
    ordered(p.hand);
  }
  if(legacyDeal)draw(g,dealer);
  else {g.pending=null;g.queue=[]}
  return g;
}

// The fourth visible copy is a table property, never inferred by
// inspecting opponents' concealed hands or the wall.
function exposedCount(players,r,skip){
  let n=0;
  for(const p of players){
    for(const id of p.river)if(id!==skip&&rank(id)===r)n++;
    for(const m of p.melds)if(m.type!=='hidden')for(const id of m.cards)if(rank(id)===r)n++;
  }
  return n;
}
export function bidScore(g,i,id,rob=false,self=false){
  const p=g.players[i],hand=self?p.hand:p.hand.concat(id);
  if(!handType(hand,p.melds.length))return null;
  return scoreHand({hand,melds:p.melds,win:id,wind:g.order.indexOf(i),round:g.round,
    flowers:p.flowers.length,self,fourth:!rob&&exposedCount(g.players,rank(id),id)===3,
    kong:self?g.extra:rob,last:g.stock.length===0,
    initial:self&&g.seq===0});
}

// Scoring preview after discarding a tile or while listening. Use only
// public discards, exposed sets and the viewer's own hand. Unseen is an
// upper bound, not a promise that any of these tiles are in the wall.
export function waitsFor(g,i,discard=null,detail=false){
  const p=g.players[i],hand=p.hand.filter(id=>id!==discard);
  if(hand.length!==13-p.melds.length*3)return [];
  const seen=visibleTiles(g.players,i),known=hand.concat(...p.melds.map(m=>m.cards));
  const outs=[];
  for(const r of waiting(hand,p.melds.length)){
    let win=r*4;
    while(known.includes(win))win++;
    if(rank(win)!==r||seen[r]>=4)continue;
    const common={hand:[...hand,win],win,melds:p.melds,wind:g.order.indexOf(i),round:g.round,
      fourth:exposedCount(g.players,r)+(discard!=null&&rank(discard)===r?1:0)===3};
    const onClaim=scoreHand(common),onDraw=scoreHand({...common,self:true});
    if(onClaim&&onDraw){
      const entry={r,left:4-seen[r],claim:onClaim.core,draw:onDraw.core};
      if(detail){entry.claimFan=onClaim.fan;entry.drawFan=onDraw.fan}
      outs.push(entry);
    }
  }
  return outs;
}

// The queue is private to the host. Let every winning hand pass before
// offering an open kong/pung, and only then allow the next seat to chow.
export function claims(g,seat,id,rob=false){
  const top=[],middle=[],end=[],r=rank(id);
  for(let d=1;d<=3;d++){
    const i=next(g,seat,d),p=g.players[i],same=like(p.hand,r);
    if(bidScore(g,i,id,rob)?.canWin)top.push({seat:i,choices:[select('win')]});
    if(rob||!g.stock.length)continue;
    const choices=[];
    if(same.length===3)choices.push(select('exposed',same));
    if(same.length>=2)choices.push(select('peng',same.slice(0,2)));
    if(d===1&&r<27)for(let first=r-2;first<=r;first++){
      if(first<0||first%9>6||Math.floor(first/9)!==Math.floor(r/9))continue;
      const cards=[first,first+1,first+2].filter(k=>k!==r).map(v=>like(p.hand,v)[0]);
      if(cards.every(Number.isInteger))choices.push(select('eat',cards));
    }
    if(choices.length)(same.length>=2?middle:end).push({seat:i,choices});
  }
  return [...top,...middle,...end];
}
export function tileChoices(g,i){
  if(g.turn!==i||g.phase==='over')return [];
  if(g.phase==='claim')return [...g.queue[0].choices,select('pass')];
  const p=g.players[i],options=[];
  if(g.drawn==null)return options;
  if(bidScore(g,i,g.drawn,false,true)?.canWin)options.push(select('self'));
  if(!g.stock.length)return options;
  const q=bins(p.hand);
  for(let r=0;r<34;r++)if(q[r]===4)options.push(select('hidden',like(p.hand,r)));
  for(const m of p.melds){
    const r=rank(m.cards[0]);
    if(m.type==='peng'&&q[r])options.push(select('add',like(p.hand,r)));
  }
  return options;
}
function nextClaim(g){
  if(g.queue.length){
    g.phase='claim';g.turn=g.queue[0].seat;return;
  }
  const {from,id,rob}=g.pending;
  if(rob){
    const p=g.players[from];
    const m=p.melds.find(m=>m.type==='peng'&&rank(m.cards[0])===rank(id));
    m.cards.push(id);ordered(m.cards);m.type='add';
    logMove(g,from,'补杠',m.cards);draw(g,from,true);
  }else draw(g,next(g,from));
}
function offer(g,from,id,rob=false){
  g.drawn=null;g.extra=false;
  g.pending={id,from,rob};
  g.queue=claims(g,from,id,rob);
  nextClaim(g);
}
function win(g,i,self){
  const p=g.players[i],other=self?-1:g.pending.from;
  const winningTile=self?g.drawn:g.pending.id;
  const scored=bidScore(g,i,winningTile,!!g.pending?.rob,self);
  if(!scored?.canWin)return;
  const method=self?g.extra?'杠上开花':!g.stock.length?'妙手回春':'自摸':
    g.pending.rob?'抢杠和':!g.stock.length?'海底捞月':'点和';
  if(!self){
    if(!g.pending.rob)g.players[other].river.pop();
    p.hand.push(winningTile);ordered(p.hand);
  }
  const big=scored.fan.find(f=>f.name!==method&&f.name!=='花牌')?.name;
  const reason=method+(big?' · '+big:'')+' · '+scored.total+' 番';
  g.scored=scored;g.method=method;g.from=other;g.winningTile=winningTile;g.queue=[];g.pending=null;
  logMove(g,i,reason,[winningTile]);outcome(g,i,reason,settle(scored.total,i,other));
}
function take(g,i,action){
  const p=g.players[i],{type,cards}=action;
  if(type==='self'||type==='win'){win(g,i,type==='self');return}
  if(type==='pass'){g.queue.shift();nextClaim(g);return}
  remove(p.hand,cards);
  if(type==='add'){
    logMove(g,i,'准备补杠',cards);offer(g,i,cards[0],true);return;
  }
  const concealed=type==='hidden';
  const from=concealed?i:g.pending.from;
  const joined=concealed?cards.slice():ordered(cards.concat(g.pending.id));
  if(!concealed)g.players[from].river.pop();
  p.melds.push({type,cards:joined,from});
  logMove(g,i,actions[type],concealed?[]:joined);
  if(type==='exposed'||concealed){draw(g,i,true);return}
  g.turn=i;g.queue=[];g.pending=null;g.drawn=null;g.extra=false;g.phase='play';
}
export function tileAction(g,seat,a){
  if(!a||g.phase==='over'||seat!==g.turn||!g.players[seat])return false;
  const p=g.players[seat];
  if(a.type==='discard'){
    if(g.phase!=='play'||!p.hand.includes(a.id))return false;
    remove(p.hand,[a.id]);p.river.push(a.id);
    logMove(g,seat,'打出',[a.id]);offer(g,seat,a.id);
  }else{
    const opt=tileChoices(g,seat).find(m=>m.type===a.type&&(!m.cards.length||
      Array.isArray(a.cards)&&a.cards.length===m.cards.length&&m.cards.every((id,j)=>id===a.cards[j])));
    if(!opt)return false;
    take(g,seat,opt);
  }
  g.seq++;return true;
}
function choiceQuality(p,a){
  const rest=p.hand.filter(id=>!a.cards.includes(id));
  return shanten(rest,p.melds.length+(a.type==='add'?0:1));
}
// Eating just to wait on a hand below eight fan can destroy the only
// viable route. Re-evaluate the proposed exposed set on a private copy.
function eligibleAfterChow(g,i,a){
  const {id,from}=g.pending;
  const me=g.players[i],hand=me.hand.filter(k=>!a.cards.includes(k));
  if(shanten(hand,me.melds.length+1)>0)return true;
  const players=g.players.slice(),other=players[from];
  players[i]={...me,hand,melds:me.melds.concat([{type:'eat',from,cards:ordered(a.cards.concat(id))}])};
  players[from]={...other,river:other.river.slice(0,-1)};
  return orderedDiscards({...g,players},i,waitsFor).some(a=>a.outs?.some(v=>v.draw>=8||v.claim>=8));
}
export function tileBot(g,i){
  const p=g.players[i],choices=tileChoices(g,i);
  const win=choices.find(a=>a.type==='win'||a.type==='self');
  if(win)return win;
  const before=shanten(p.hand,p.melds.length);
  let best=null,quality=before+.01;
  for(const a of choices){
    if(a.type==='pass')continue;
    const cost=choiceQuality(p,a)+(a.type==='eat'?.15:0);
    if(cost<quality){quality=cost;best=a}
  }
  if(best&&g.phase==='claim'){
    const plan=handPlan(g,i),r=rank(g.pending.id);
    if(plan.flush&&r<27&&Math.floor(r/9)!==plan.dominant)best=null;
    else if(best.type==='peng'&&!p.melds.length&&!plan.valuable(r)&&!plan.flush)best=null;
    else if(best.type==='eat'&&!plan.flush&&!eligibleAfterChow(g,i,best))best=null;
  }
  if(best)return best;
  if(g.phase==='claim')return {type:'pass'};
  const options=orderedDiscards(g,i,waitsFor);
  return {type:'discard',id:options[0].id};
}
export function tileView(g,i){
  const {stock,queue,drawn,players,...v}=g;
  const ended=g.phase==='over';
  const bid=!ended&&g.turn===i?(g.phase==='claim'?bidScore(g,i,g.pending.id,g.pending.rob):
    drawn!=null?bidScore(g,i,drawn,false,true):null):null;
  return {...v,remaining:stock.length,bid,drawn:g.turn===i||ended?drawn:null,choices:tileChoices(g,i),
    turn:g.phase==='claim'&&g.turn!==i?-1:g.turn,players:players.map((p,j)=>{
      const show=i===j||ended;
      return {...p,count:p.hand.length,hand:show?p.hand:[],
        melds:p.melds.map(m=>m.type==='hidden'&&!show?{type:m.type,cards:[],from:m.from}:m)};
    })};
}
export function tileSummary(g){
  if(g.winner===-1)return '牌墙已空，大家握手言和。';
  return tileName(rank(g.winningTile))+' · '+(g.from<0?'自己摸入':g.players[g.from].name+' 放铳');
}
