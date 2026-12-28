import {markKey} from './match.js';

// Coordinates are relative to the centre of the active paper at impact.
// Don't fold a wrong lane or a very wide miss onto the paper for analysis.
export function reviewRound({shots,mode}){
  const count=shots.length;
  if(!count)return '本轮还没有落点。';
  const wrong=shots.filter(s=>s.wrong).length;
  const short=shots.filter(s=>s.short).length;
  const inner=shots.filter(s=>s.points>=9).length;
  if(wrong)return wrong+' 发错靶，留意金标切换。';
  if(short>=2)return short+' 发蓄力不足，等拉弓圈亮满再松手。';
  if(mode!=='fixed')return '九环及以上 '+inner+' 发，其他落点 '+(count-inner)+' 发。';
  const paper=shots.filter(s=>s.points>0);
  if(paper.length<3)return '命中 '+paper.length+' 发，落点样本还不够。';
  const side=(axis,positive,negative)=>{
    const mean=paper.reduce((sum,s)=>sum+s[axis],0)/paper.length;
    const same=paper.filter(s=>s[axis]*Math.sign(mean)>.05).length;
    return Math.abs(mean)>=.105&&same>=paper.length*.6?(mean>0?positive:negative):'';
  };
  const direction=side('x','右','左')+side('y','上','下');
  if(direction)return '靶上落点整体偏'+direction+'，下一轮试试往中心微调。';
  if(inner===count)return '每发都在九环或十环，落点很集中。';
  return '九环及以上 '+inner+' 发，未见明显的方向偏差。';
}

// A comparison lasts only for this session. Keep at most one round per ruleset.
export function roundHistory(){
  const recent=new Map();
  return round=>{
    const key=markKey(round),last=recent.get(key);
    if(!round.shots.length)return null;
    recent.set(key,{shots:round.shots.map(({x,y})=>({x,y})),score:round.score});
    return last||null;
  };
}
