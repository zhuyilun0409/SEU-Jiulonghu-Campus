import {rank} from './deal.js';
import {discardOptions,visibleTiles} from './tile-shapes.js';

// Keep the recommendations based strictly on the current player's view.
export function handPlan(g,i,visible=visibleTiles(g.players,i)){
  const p=g.players[i],q=new Uint8Array(34),suits=[0,0,0];
  let honors=0,pairs=0,open=0;
  for(const id of p.hand){
    const r=rank(id);
    if(r>=27)honors++;
    else suits[Math.floor(r/9)]++;
    if(++q[r]%2===0)pairs++;
  }
  for(const m of p.melds){
    const r=rank(m.cards[0]);open++;
    if(r>=27)honors+=3;
    else suits[Math.floor(r/9)]+=3;
  }
  const dominant=suits.indexOf(Math.max(...suits));
  const flush=suits[dominant]>=7&&suits[dominant]+honors>=10&&p.melds.every(m=>{
    const r=rank(m.cards[0]);return r>=27||Math.floor(r/9)===dominant;
  });
  const seven=pairs>=4&&!open;
  const wind=27+g.order.indexOf(i);
  const valuable=r=>r===wind||r===27+g.round||r>=31;
  return {dominant,flush,seven,valuable,visible,q};
}

export function orderedDiscards(g,i,waits){
  const p=g.players[i],plan=handPlan(g,i);
  const options=discardOptions(p.hand,p.melds.length,plan.visible);
  for(const a of options){
    const r=a.r,k=Math.floor(r/9),n=plan.q[r];
    let cost=a.steps*4+a.glue;
    if(!a.steps){
      a.outs=waits(g,i,a.id);
      const w=a.outs.reduce((c,v)=>c+v.left*((v.claim>=8?2:0)+(v.draw>=8?1:0)),0);
      // A shape with no legal eight-fan win can be inferior to staying
      // one away. A discardable win matters more than a self-draw only.
      cost=w>0?-12-Math.min(30,w)*.24-a.outs.reduce((m,v)=>Math.max(m,Math.min(v.claim,24)),0)*.05:
        a.outs.length?4.9-.08*a.left:6.8;
    }else{
      if(plan.seven)cost+=n>=2?2:0;
      if(plan.flush&&r<27)cost+=k===plan.dominant?1.15:-1.45;
      if(plan.valuable(r)&&plan.visible[r]<4)cost+=n===2?1.2:n===1?.34:0;
      if(n===1&&plan.visible[r]===4)cost-=.32;
      if(r<27){
        // Complementary runs across the other two suits are valuable.
        const neighbor=[0,1,2].filter(j=>j!==k&&plan.q[j*9+r%9]).length;
        if(neighbor===2)cost+=.38;
      }
    }
    a.cost=cost;
  }
  const threshold=Math.min(...options.map(a=>a.cost))+3.2;
  for(const a of options){
    if(a.cost>threshold)continue;
    const r=a.r;
    a.cost+=risk(g,i,r,plan);
    if(a.cost< -4)a.cost-=potential(a.outs);
    if(a.steps>0){
      if(plan.seven&&plan.q[r]>=2)a.cost+=1.6;
      if(plan.flush&&r<27)a.cost+=Math.floor(r/9)===plan.dominant?1.6:-2;
      if(r>=27&&plan.visible[r]>=3&&plan.q[r]===2)a.cost-=2;
    }
  }
  return options.sort((x,y)=>x.cost-y.cost);
}

// Tie-break close decisions by public risk. Four melds leave a single
// wait, so a rank exhausted by public tiles + our own hand cannot pair.
// Concealed kongs may affect hand size, but never disclose their suit.
function risk(g,i,r,plan){
  const honors=r>=27,shown=plan.visible[r]-plan.q[r];
  const suit=Math.floor(r/9),middle=Math.min(r%9,8-r%9);
  let danger=honors?(shown>=2||plan.visible[r]===4?-.75:.13):.085*(middle-1);
  if(!honors&&shown===3)danger+=.75;
  let late=Math.min(1,Math.max(0,g.players[i].river.length-5)/7);
  for(const [seat,p] of g.players.entries()){
    if(seat===i)continue;
    const groups=p.melds;
    if(groups.length===4){
      danger+=plan.visible[r]<4?1.16:-1.1;late=1;
    }else if(groups.length>=2){
      const suits=groups.filter(x=>x.type!=='hidden').map(x=>Math.floor(rank(x.cards[0])/9)).filter(v=>v<3);
      if(suits.length>=2&&suits.every(k=>k===suits[0]))danger+=suits[0]===suit?.54:honors&&shown<2?.23:-.12;
      late=Math.max(late,groups.length===3?.95:.56);
    }
  }
  return danger*late*.5;
}
function potential(outs){
  let points=0,n=0;
  for(const x of outs){
    const draw=x.draw>=8?x.draw:0,claim=x.claim>=8?x.claim:0;
    points+=x.left*(draw*1.5+claim);
    n+=x.left*((draw?1.5:0)+(claim?1:0));
  }
  return .12*Math.min(35,points/Math.max(n,1));
}
