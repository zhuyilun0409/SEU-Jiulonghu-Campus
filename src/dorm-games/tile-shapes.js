import {bins,rank} from './deal.js';

const winds=['东','南','西','北','中','发','白','春','夏','秋','冬','梅','兰','竹','菊'];
// Each suit takes a different one of 147, 258 and 369.
export const knitted=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]].map(row=>
  row.flatMap((start,suit)=>[0,3,6].map(offset=>suit*9+start+offset)));
export const tileName=r=>r>=27?winds[r-27]:('一二三四五六七八九'[r%9]+['万','筒','条'][Math.floor(r/9)]);
const edges=[0,8,9,17,18,26,27,28,29,30,31,32,33];
const canRun=i=>i<27&&i%9<=6;

function melds(q){
  let i=0;
  while(i<34&&!q[i])i++;
  if(i===34)return true;
  if(q[i]>=3){
    q[i]-=3;const ok=melds(q);q[i]+=3;
    if(ok)return true;
  }
  if(!canRun(i)||!q[i+1]||!q[i+2])return false;
  q[i]--;q[i+1]--;q[i+2]--;
  const ok=melds(q);
  q[i]++;q[i+1]++;q[i+2]++;
  return ok;
}
function winning(q,open){
  if(!open){
    if(edges.every(i=>q[i])&&edges.some(i=>q[i]===2))return '十三幺';
    if(q.every(n=>n%2===0))return '七对';
  }
  if(standard(q))return '平胡';
  if(open<=1)for(const row of knitted){
    if(!open&&q.every((v,r)=>!v||v===1&&(r>=27||row.includes(r)))){
      return q.subarray(27).every(n=>n===1)?'七星不靠':'全不靠';
    }
    if(!row.every(k=>q[k]))continue;
    for(const k of row)q[k]--;
    const ok=standard(q);
    for(const k of row)q[k]++;
    if(ok)return '组合龙';
  }
  return '';
}
function standard(q){
  for(let i=0;i<34;i++)if(q[i]>=2){
    q[i]-=2;const ok=melds(q);q[i]+=2;
    if(ok)return true;
  }
  return false;
}
export function handType(cards,open=0){
  if(!Number.isInteger(open)||open<0||open>4||cards.length!==14-3*open||
    new Set(cards).size!==cards.length||!cards.every(id=>Number.isInteger(id)&&id>=0&&id<136))return '';
  return winning(bins(cards),open);
}
export function waiting(cards,open=0,formal=false){
  if(cards.length!==13-3*open)return [];
  const q=bins(cards),out=[];
  // Scoring a closed/edge/single wait uses formal shapes, including a
  // fifth copy. Never show an impossible fifth tile as a live out.
  for(let i=0;i<34;i++)if(q[i]<4||formal){
    q[i]++;
    if(winning(q,open))out.push(i);
    q[i]--;
  }
  return out;
}

// Decompose each suit once, sharing results across all discard candidates.
// For a fixed number of completed sets and chosen eyes only the largest
// count of incomplete sets can improve the distance to a winning hand.
const cache=new Map();
function pieces(q,honor=false){
  let key=honor?2:1;
  for(const n of q)key=key*5+n;
  if(cache.has(key))return cache.get(key);
  const i=q.findIndex(n=>n>0);
  if(i<0)return [[0,0,0]];
  const best=new Map();
  function use(indices,m,t,e){
    for(const k of indices)q[k]--;
    for(const [a,b,c] of pieces(q,honor)){
      if(e+c>1||m+a>4)continue;
      const id=(m+a)*2+(e+c);
      if(!best.has(id)||best.get(id)[1]<t+b)best.set(id,[m+a,t+b,e+c]);
    }
    for(const k of indices)q[k]++;
  }
  use([i],0,0,0);
  if(q[i]>=3)use([i,i,i],1,0,0);
  if(q[i]>=2){use([i,i],0,0,1);use([i,i],0,1,0)}
  if(!honor){
    if(q[i+1]&&q[i+2])use([i,i+1,i+2],1,0,0);
    if(q[i+1])use([i,i+1],0,1,0);
    if(q[i+2])use([i,i+2],0,1,0);
  }
  const out=[...best.values()];
  if(cache.size>=6144)cache.clear();
  cache.set(key,out);
  return out;
}
function distance(q,open){
  const sets=[pieces(q.slice(0,9)),pieces(q.slice(9,18)),pieces(q.slice(18,27)),pieces(q.slice(27),true)];
  let best=8;
  function join(i,m,t,e){
    if(i===sets.length){best=Math.min(best,8-m*2-Math.min(4-m,t)-e);return}
    for(const [a,b,c] of sets[i])if(c+e<=1&&a+m<=4)join(i+1,m+a,t+b,e+c);
  }
  join(0,open,0,0);
  if(!open){
    const pairs=q.reduce((n,v)=>n+(v>>1),0);
    best=Math.min(best,6-pairs,13-edges.filter(i=>q[i]).length-Number(edges.some(i=>q[i]>1)));
  }
  if(open<=1){
    let unique=0;
    for(let i=27;i<34;i++)if(q[i])unique++;
    for(const row of knitted){
      let matched=0;
      for(const k of row)if(q[k])matched++;
      if(!open)best=Math.min(best,13-unique-matched);
      if(matched<=8-best)continue;
      // After the knitted straight, only a pair and (unless open)
      // a single set can remain. Count the best use of leftover tiles.
      const r=q.slice();
      for(const k of row)if(r[k])r[k]--;
      if(open)best=Math.min(best,10-matched-Math.min(2,Math.max(...r)));
      else{
        let saved=0;
        const pair=()=>Math.min(2,Math.max(...r));
        for(let k=0;k<34;k++)if(r[k]){
          const n=Math.min(3,r[k]);r[k]-=n;
          saved=Math.max(saved,n+pair());r[k]+=n;
          if(k<27){
            const start=Math.min(k,Math.floor(k/9)*9+6);
            const a=r[start]?1:0,b=r[start+1]?1:0,c=r[start+2]?1:0;
            r[start]-=a;r[start+1]-=b;r[start+2]-=c;
            saved=Math.max(saved,a+b+c+pair());
            r[start]+=a;r[start+1]+=b;r[start+2]+=c;
          }
        }
        best=Math.min(best,13-matched-saved);
      }
    }
  }
  return best;
}
export const shanten=(cards,open=0)=>distance(bins(cards),open);

export function visibleTiles(players,viewer){
  const q=bins(players[viewer].hand);
  for(const [i,p] of players.entries()){
    for(const id of p.river)q[rank(id)]++;
    for(const m of p.melds)if(i===viewer||m.type!=='hidden')for(const id of m.cards)q[rank(id)]++;
  }
  return q;
}
export function discardOptions(hand,open,visible=bins(hand)){
  const q=bins(hand),options=[];
  let prev=-1;
  for(const id of hand){
    const r=rank(id);
    if(r===prev)continue;
    prev=r;q[r]--;
    const steps=distance(q,open),waits=[];
    let left=0;
    if(steps===0)for(let i=0;i<34;i++)if(q[i]<4){
      q[i]++;
      if(winning(q,open)){waits.push(i);left+=Math.max(0,4-visible[i])}
      q[i]--;
    }
    // Prefer releasing a lone honor or isolated edge when equally close.
    const d=r%9;
    let glue=q[r]*2.5;
    if(r<27){
      if(d)glue+=Math.min(1,q[r-1]);
      if(d<8)glue+=Math.min(1,q[r+1]);
      if(d>1)glue+=.65*Math.min(1,q[r-2]);
      if(d<7)glue+=.65*Math.min(1,q[r+2]);
      glue+=.1+.046*Math.min(d,8-d);
    }
    options.push({id,r,steps,waits,left,glue});
    q[r]++;
  }
  return options.sort((a,b)=>a.steps-b.steps||b.left-a.left||a.glue-b.glue||b.r-a.r);
}


// Count the unseen copies of a rank that would reduce the distance to
// a formal hand. The eighth fan is handled separately by waitsFor. This
// helper has no wall or other players' hands as input.
export function improvingTiles(cards,open,visible,discard,steps){
  if(steps<1||cards.length!==14-3*open||!cards.includes(discard))return [];
  const q=bins(cards),out=[];
  q[rank(discard)]--;
  for(let r=0;r<34;r++){
    if(visible[r]>=4||q[r]===4)continue;
    q[r]++;
    if(distance(q,open)<steps)out.push({r,left:4-visible[r]});
    q[r]--;
  }
  return out;
}
