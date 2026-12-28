// GB 1998 + Mahjong International League supplements dated 2023-01-14.
// https://www.sanbaiman.com/old_blogs/tools/rules/MIL-MCR.pdf
// Chinese Official / MCR. Inputs use the actual tile ids (including the
// winning tile); the score is obtained by maximizing across decompositions.
// This file has no renderer, storage, networking or turn-order dependencies.
import {rank,bins} from './deal.js';
import {knitted,handType,waiting} from './tile-shapes.js';

const schedule=[
 [88,'大四喜 大三元 绿一色 九莲宝灯 四杠 连七对 十三幺'],
 [64,'清幺九 小四喜 小三元 字一色 四暗刻 一色双龙会'],
 [48,'一色四同顺 一色四节高'],
 [32,'一色四步高 三杠 混幺九'],
 [24,'七对 七星不靠 全双刻 清一色 一色三同顺 一色三节高 全大 全中 全小'],
 [16,'清龙 三色双龙会 一色三步高 全带五 三同刻 三暗刻'],
 [12,'全不靠 组合龙 大于五 小于五 三风刻'],
 [8,'花龙 推不倒 三色三同顺 三色三节高 无番和 妙手回春 海底捞月 杠上开花 抢杠和'],
 [6,'双暗杠 碰碰和 混一色 三色三步高 五门齐 全求人 双箭刻'],
 [4,'全带幺 不求人 双明杠 和绝张'],
 [2,'箭刻 圈风刻 门风刻 门前清 平和 四归一 双同刻 双暗刻 暗杠 断幺'],
 [1,'一般高 喜相逢 连六 老少副 幺九刻 明杠 缺一门 无字 边张 坎张 单调将 自摸 花牌']
];
export const fans=Object.freeze(Object.fromEntries(schedule.flatMap(([n,s])=>s.split(' ').map(k=>[k,n]))));
// A mixed exposed/concealed pair of kongs is a five-point exception
// to the 81-fan catalogue. It must not also score the component kongs.
const order=Object.keys(fans);
order.splice(order.indexOf('全带幺'),0,'明暗杠');
const suit=r=>(r/9)|0,number=r=>r%9+1,sort=(a,b)=>a-b;
const terminal=r=>r<27&&(r%9===0||r%9===8);
const edge=r=>r>=27||terminal(r);
const green=[19,20,21,23,25,32];
const reversible=[9,10,11,12,13,16,17,19,21,22,23,25,26,33];
const distinct=a=>new Set(a).size;
const openSet=m=>({run:m.type==='eat',r:rank(Math.min(...m.cards)),kong:m.cards.length===4,open:m.type!=='hidden',fixed:true});
const shape=(r,run=false)=>({run,r,kong:false,open:false,fixed:false});

// Enumerate eyes and then peel a set from the lowest remaining tile. A
// flexible hand (e.g. seven pairs or four sequences) may score several ways.
function split(q,packs,knit,visit){
  function step(pair){
    let r=0;
    while(r<34&&!q[r])r++;
    if(r===34){visit(packs,pair,knit);return}
    if(q[r]>=3){
      packs.push(shape(r));q[r]-=3;
      step(pair);q[r]+=3;packs.pop();
    }
    if(r<27&&r%9<=6&&q[r+1]&&q[r+2]){
      packs.push(shape(r,true));q[r]--;q[r+1]--;q[r+2]--;
      step(pair);q[r]++;q[r+1]++;q[r+2]++;packs.pop();
    }
  }
  for(let r=0;r<34;r++)if(q[r]>=2){
    q[r]-=2;step(r);q[r]+=2;
  }
}

function series(a,k){return a.every((n,i)=>n===a[0]+i*k)}
function groupFan(ranks,chow){
  const a=ranks.map(number).sort(sort);
  const kinds=distinct(ranks.map(suit));
  if(kinds===1){
    if(a.length===4){
      if(!chow)return series(a,1)?'一色四节高':'';
      if(series(a,0))return '一色四同顺';
      return series(a,1)||series(a,2)?'一色四步高':'';
    }
    if(!chow)return series(a,1)?'一色三节高':'';
    if(series(a,0))return '一色三同顺';
    if(series(a,1)||series(a,2))return '一色三步高';
    if(series(a,3))return '清龙';
  }
  if(a.length===3&&kinds===3){
    if(series(a,0))return chow?'三色三同顺':'三同刻';
    if(series(a,1))return chow?'三色三步高':'三色三节高';
    if(chow&&series(a,3))return '花龙';
  }
  return '';
}
function pairFan(x,y,chow){
  if(number(x)===number(y))return chow?(x===y?'一般高':'喜相逢'):'双同刻';
  if(chow&&suit(x)===suit(y)){
    const d=Math.abs(x-y);
    if(d===3)return '连六';
    if(d===6)return '老少副';
  }
  return '';
}

// Sets already used as the main combination can contribute only one
// additional link per new set. An edge may not reuse the same fan twice
// on either endpoint, and a closed chain cannot earn another point.
function links(ranks,chow){
  const n=ranks.length;
  if(n<2)return [];
  const whole=n>=3&&groupFan(ranks,chow);
  if(whole)return [whole];
  let best=[],points=0;
  function pick(list){
    const score=list.reduce((t,key)=>t+fans[key],0);
    if(score>points){points=score;best=list.slice()}
  }
  if(n===4){
    for(let i=0;i<n;i++){
      const other=ranks.filter((_,j)=>i!==j);
      const key=groupFan(other,chow);
      if(key){
        pick([key]);
        for(const r of other){
          const link=pairFan(r,ranks[i],chow);
          if(link)pick([key,link]);
        }
      }
    }
    if(points)return best;
  }
  const edges=[];
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
    const code=pairFan(ranks[i],ranks[j],chow);
    if(code)edges.push([i,j,code]);
  }
  function walk(k,parts,used){
    if(used.length)pick(used.map(e=>e[2]));
    for(let i=k;i<edges.length;i++){
      const [a,b,fan]=edges[i];
      if(parts[a]===parts[b]||used.some(([x,y,f])=>f===fan&&(a===x||a===y||b===x||b===y)))continue;
      walk(i+1,parts.map(t=>t===parts[b]?parts[a]:t),[...used,edges[i]]);
    }
  }
  walk(0,[0,1,2,3],[]);
  return best;
}
function twin(runs,pair){
  if(runs.length!==4||pair>=27||number(pair)!==5)return '';
  const [a,b,c,d]=runs.slice().sort(sort);
  if(number(a)!==1||number(d)!==7)return '';
  if(a===b&&c===d&&suit(a)===suit(d)&&suit(pair)===suit(a))return '一色双龙会';
  if(b-a===6&&d-c===6&&distinct([suit(a),suit(c),suit(pair)])===3)return '三色双龙会';
  return '';
}
function gates(hand,r){
  if(r>=27)return false;
  const start=suit(r)*9;
  for(let k=start;k<start+9;k++)if(hand[k]!==Number(k===r)+(terminal(k)?3:1))return false;
  return true;
}

function common(ranks,q,packs,ctx){
  const a=[],num=ranks.filter(r=>r<27),digits=num.map(number),suits=distinct(num.map(suit));
  const hasHonors=ranks.length>num.length,short=!hasHonors;
  if(ctx.last)a.push(ctx.self?'妙手回春':'海底捞月');
  if(ctx.kong)a.push(ctx.self?'杠上开花':'抢杠和');
  if(ctx.fourth&&!(ctx.kong&&!ctx.self))a.push('和绝张');
  if(!packs.some(p=>p.open))a.push(ctx.self?'不求人':'门前清');
  else if(ctx.self&&!ctx.last&&!ctx.kong)a.push('自摸');
  else if(!ctx.self&&packs.filter(p=>p.open).length===4)a.push('全求人');
  if(ranks.every(r=>green.includes(r)))a.push('绿一色');
  if(ranks.every(r=>reversible.includes(r)))a.push('推不倒');
  if(!suits)a.push('字一色');
  else if(suits===1)a.push(short?'清一色':'混一色');
  else if(suits===2)a.push('缺一门');
  else if(ranks.some(r=>r>=31)&&ranks.some(r=>r>=27&&r<=30))a.push('五门齐');
  if(short){
    a.push('无字');
    if(!digits.some(n=>n===1||n===9))a.push('断幺');
    if(digits.every(n=>n>6))a.push('全大');
    else if(digits.every(n=>n<4))a.push('全小');
    else if(digits.every(n=>n>=4&&n<=6))a.push('全中');
    else if(digits.every(n=>n>5))a.push('大于五');
    else if(digits.every(n=>n<5))a.push('小于五');
  }
  if(num.length&&num.every(terminal))a.push(hasHonors?'混幺九':'清幺九');
  for(let r=0;r<34;r++)if(q[r]===4&&!packs.some(p=>p.kong&&p.r===r))a.push('四归一');
  return a;
}
function tripletFans(list,sets,pair,discardSet,ctx){
  const trip=sets.filter(p=>!p.run),pungs=trip.map(p=>p.r);
  const winds=pungs.filter(r=>r>=27&&r<31),arrows=pungs.filter(r=>r>=31);
  const seat=27+ctx.wind,round=27+ctx.round;
  if(winds.length===4)list.push('大四喜');
  else if(winds.length===3)list.push(pair>=27&&pair<31?'小四喜':'三风刻');
  if(winds.includes(seat))list.push('门风刻');
  if(winds.includes(round))list.push('圈风刻');
  if(arrows.length===3)list.push('大三元');
  else if(arrows.length===2)list.push(pair>=31?'小三元':'双箭刻');
  else if(arrows.length===1)list.push('箭刻');
  for(const r of pungs)if(terminal(r)||r>=27&&r<31&&winds.length<3&&r!==seat&&r!==round)list.push('幺九刻');
  const kongs=trip.filter(t=>t.kong),k=kongs.length;
  const hidden=kongs.filter(p=>!p.open).length;
  const secret=trip.filter(t=>!t.open&&t!==discardSet).length;
  if(k===4)list.push('四杠');
  else if(k===3)list.push('三杠');
  else if(k===2)list.push(hidden===2?'双暗杠':hidden===1?'明暗杠':'双明杠');
  else if(k===1&&!hidden)list.push('明杠');
  if(k===1&&hidden)list.push('暗杠');
  if(secret===4)list.push('四暗刻');
  else if(secret===3)list.push('三暗刻');
  else if(secret===2&&(hidden!==2||k>2))list.push('双暗刻');
  if(trip.length===4){
    list.push('碰碰和');
    if([...pungs,pair].every(r=>r<27&&number(r)%2===0))list.push('全双刻');
  }
  list.push(...links(pungs.filter(r=>r<27),false));
}

// Exclusions which span multiple categories. Other mutually exclusive
// patterns (for example honor pungs) are handled where they are created.
const excludes={
  大四喜:'碰碰和 圈风刻 门风刻',九莲宝灯:'清一色 门前清 无字',四杠:'单调将 碰碰和',
  连七对:'七对 清一色 门前清 单调将 无字',十三幺:'五门齐 门前清 单调将 混幺九',
  绿一色:'混一色',清幺九:'碰碰和 全带幺 幺九刻 无字 双同刻',字一色:'碰碰和 全带幺 幺九刻',
  四暗刻:'碰碰和 门前清',一色双龙会:'清一色 平和 无字',一色四同顺:'四归一',
  一色四节高:'碰碰和',混幺九:'碰碰和 全带幺 幺九刻',
  七对:'门前清 单调将',七星不靠:'五门齐 门前清',全不靠:'五门齐 门前清',
  全双刻:'碰碰和 断幺 无字',清一色:'无字',全大:'无字',全小:'无字',全中:'断幺 无字',
  三色双龙会:'平和 无字',全带五:'断幺 无字',大于五:'无字',小于五:'无字',
  推不倒:'缺一门',全求人:'单调将',平和:'无字',断幺:'无字'
};
function result(list,flowers){
  const hit={};
  for(const key of list)hit[key]=(hit[key]||0)+1;
  for(const key of Object.keys(hit))if(Object.hasOwn(excludes,key)){
    for(const excluded of excludes[key].split(' '))delete hit[excluded];
  }
  // Nine gates necessarily contains one terminal pung but can have two.
  if(hit.九莲宝灯&&hit.幺九刻)hit.幺九刻--;
  if(hit.不求人&&['九莲宝灯','连七对','十三幺','四暗刻','七对','七星不靠','全不靠'].some(k=>hit[k])){
    delete hit.不求人;
    if(!hit.杠上开花&&!hit.妙手回春)hit.自摸=1;
  }
  if(!Object.values(hit).some(Boolean))hit.无番和=1;
  const fan=[],core=order.reduce((total,name)=>{
    const n=hit[name]||0;
    if(!n)return total;
    const points=name==='明暗杠'?5:fans[name]*n;
    fan.push({name,n,points});return total+points;
  },0);
  const canWin=core>=8;
  if(canWin&&flowers)fan.push({name:'花牌',n:flowers,points:flowers});
  return {fan,core,flowers,total:core+(canWin?flowers:0),canWin};
}

export function scoreHand({hand,melds=[],win,wind=0,round=0,self=false,flowers=0,
  fourth=false,last=false,kong=false,initial=false}){
  if(!hand.includes(win)||!handType(hand,melds.length))return null;
  const ctx={wind,round,self,fourth,last,kong},r=rank(win),q=bins(hand);
  const all=hand.concat(...melds.map(m=>m.cards));
  if(new Set(all).size!==all.length||all.some(id=>!Number.isInteger(id)||id<0||id>=136))return null;
  const ranks=[...new Set(all.map(rank))].sort(sort),packs=melds.map(openSet);
  const base=common(ranks,bins(all),packs,ctx);
  const sole=!initial&&waiting(hand.filter(id=>id!==win),melds.length,true).length===1;
  let best=null;
  function consider(list){
    const out=result(list,flowers);
    if(!best||out.core>best.core||out.core===best.core&&out.fan.length<best.fan.length)best=out;
  }
  if(!packs.length){
    if(q.every(v=>v%2===0)){
      const consecutive=ranks.length===7&&ranks[6]<27&&suit(ranks[0])===suit(ranks[6])&&series(ranks,1);
      consider([...base,consecutive?'连七对':'七对']);
    }
    if(ranks.length===13&&ranks.every(edge))consider([...base,'十三幺']);
    if(!initial&&gates(q,r))base.push('九莲宝灯');
  }
  function evaluate(sets,pair,knit){
    const runs=sets.filter(s=>s.run).map(s=>s.r),commonList=base.slice();
    if(knit)commonList.push('组合龙');
    const dragon=twin(runs,pair);
    if(dragon)commonList.push(dragon);
    else commonList.push(...links(runs,true));
    if(runs.length===sets.length&&pair<27)commonList.push('平和');
    if(!knit){
      if(edge(pair)&&sets.every(s=>s.run?s.r%9===0||s.r%9===6:edge(s.r)))commonList.push('全带幺');
      if(pair<27&&number(pair)===5&&sets.every(s=>s.r<27&&
         (s.run?number(s.r)>=3&&number(s.r)<=5:number(s.r)===5)))commonList.push('全带五');
    }
    // The incoming discard only opens the pung it actually completes.
    // A tile that could also belong to a chow must be evaluated both ways.
    function finish(within,wait){
      const list=commonList.slice();
      tripletFans(list,sets,pair,self?null:within,ctx);
      if(sole&&wait)list.push(wait);
      consider(list);
    }
    if(pair===r)finish(null,'单调将');
    for(const s of sets)if(!s.fixed){
      if(!s.run&&r===s.r)finish(s,'');
      if(s.run&&s.r<=r&&r<=s.r+2){
        const closed=r===s.r+1,edgeWait=s.r%9===0&&r===s.r+2||s.r%9===6&&r===s.r;
        finish(s,closed?'坎张':edgeWait?'边张':'');
      }
    }
    if(knit?.includes(r))finish(null,'');
  }
  split(q,packs,null,evaluate);
  if(packs.length<=1)for(const row of knitted){
    if(!packs.length&&ranks.length===14&&ranks.every(k=>k>=27||row.includes(k))){
      const digits=ranks.filter(k=>k<27).length;
      const list=[...base,digits===7?'七星不靠':'全不靠'];
      if(digits===9)list.push('组合龙');
      consider(list);
    }
    if(!row.every(k=>q[k]))continue;
    for(const k of row)q[k]--;
    split(q,packs,row,evaluate);
    for(const k of row)q[k]++;
  }
  return best;
}

// Eight base points from each non-winner. The winner's fan are paid
// by every opponent on a self-draw, or by the discarder alone.
export function settle(points,winner,from){
  return [0,1,2,3].map(i=>i===winner?24+points*(from<0?3:1):-8-(from===i||from<0?points:0));
}
