import {rank,ordered} from './deal.js';
import {waitsFor} from './mahjong.js';

// One physical id per tile. Digits are characters, a–i dots and A–I
// bamboo. All exercises call the same live, visible-only scoring preview.
const alphabet='123456789abcdefghiABCDEFGHI东南西北中发白';
export const verdicts=['都不足','只能点和','只能自摸','两种都行'];
const kind={吃:'eat',碰:'peng',明:'exposed',暗:'hidden'};
export function studyHand(d){
  const q=new Uint8Array(34);
  const allocate=str=>[...str].map(letter=>{
    const r=alphabet.indexOf(letter);
    if(r<0||q[r]===4)throw Error('无效的练习牌 '+letter);
    return 4*r+q[r]++;
  });
  const melds=(d.sets||[]).map(s=>({type:kind[s[0]],cards:allocate(s.slice(1))}));
  const hand=ordered(allocate(d.hand));
  const river=allocate(d.seen||''),flowers=Array.from({length:d.flowers||0},(_,i)=>i+136);
  const g={players:[{hand,melds,river,flowers}],order:[],round:d.round||0};
  g.order[d.wind||0]=0;
  const target=d.tile?alphabet.indexOf(d.tile):null;
  if(target!=null){
    const o=waitsFor(g,0,null,true).find(x=>x.r===target);
    if(!o)throw Error('没有这个听口 '+d.name);
    return {g,hand,melds,river,target,outs:[o],choices:[Number(o.claim>=8)+Number(o.draw>=8)*2]};
  }
  const cuts=[];
  for(const id of hand){
    if(cuts.at(-1)?.r===rank(id))continue;
    const outs=waitsFor(g,0,id,true);
    const n=outs.reduce((sum,o)=>sum+(o.claim>=8?o.left:0),0);
    const top=Math.max(0,...outs.map(o=>o.draw>=8?o.draw:0));
    cuts.push({id,r:rank(id),outs,score:d.high?top:n});
  }
  cuts.sort((a,b)=>b.score-a.score);
  const best=cuts[0].score;
  return {g,hand,melds,river,target,cuts,best,choices:cuts.filter(x=>x.score===best).map(x=>x.r)};
}
export const lessons=[
  {name:'一番之差',hand:'555ccefEEE',sets:['明9999'],tile:'d',flowers:3,
    hint:'先暂时挡住花牌，数一数两组暗刻和明杠。',
    note:'点和只有 7 番，三张花也不能补足门槛。自己摸到四筒，多计自摸 1 番，达到 8 番后再计 3 张花。'},
  {name:'双箭刻',hand:'6699abc白白白',sets:['碰中中中'],tile:'6',flowers:1,
    hint:'六万是由别人打来，还是自己摸成？这会改变暗刻数量。',
    note:'点和时只有双箭刻和缺一门。自摸后六万、白板都算暗刻，可以再计双暗刻与自摸。'},
  {name:'一张也要等',hand:'B',sets:['吃EFG','碰AAA','吃ghi','吃789'],tile:'B',flowers:2,
    hint:'四副牌都已经亮在桌面。全求人最后一张该由谁打出？',
    note:'四副牌全明，点和可计全求人 6 番，不重复计单调将。自摸失去全求人，只剩 5 番。'},
  {name:'无番有番',hand:'567bcDDD中中',sets:['吃345'],tile:'a',wind:3,
    hint:'有副露，中是一对。一项番种也凑不出时，有没有特殊计法？',
    note:'点和没有任何其他番种，符合无番和，计 8 番。自摸本身有 1 番，因此不能再按无番和计。'},
  {name:'春夏秋冬',hand:'234567ghiABC东',tile:'东',flowers:4,
    hint:'花牌要放在最后。先留意东风是对子还是刻子。',
    note:'东风只是对子，没有圈风刻和门风刻。即使春夏秋冬齐全，花牌也无法帮助起和。'},
  {name:'远来的客人',hand:'2CDEIIIcdehhh',tile:'2',wind:2,round:1,
    hint:'找找跨花色的相同顺子，再看看这手牌能和几种将牌。',
    note:'三四五筒和三四五条有喜相逢。两组暗刻、幺九刻及单调将也能计番。小番相加同样可以达到起和线。'},
  {name:'清一色的岔路',hand:'aaabbceeefg',sets:['碰iii'],
    hint:'不要急着拆掉六七筒。想一想同一张牌能不能既做刻子又做顺子。',
    note:'打二筒后，一、四、五、八筒都可点和。已有三张一筒和三张五筒，合计还有 1 + 4 + 1 + 4 = 10 张未见。'},
  {name:'三门相逢',hand:'123456abcABC东东',
    hint:'保留三种花色的一二三，比较剩余搭子的两头各有几张。',
    note:'打四万，五六万等四、七万，共 7 张未见。打六万只能等三、六万，手里已经用去一张三万，只余 6 张。'},
  {name:'从牌河找答案',hand:'66899abc白白白',sets:['碰中中中'],seen:'777',
    hint:'七万做坎张能加番，但桌上已经打出几张七万了？',
    note:'弃八万，六万点和只有 7 番，九万可点和且有 2 张未见。改听七万尽管有和绝张，最多只剩 1 张。'},
  {name:'哪一头的龙',hand:'123345678cde南南',wind:1,round:1,
    hint:'三、六、九万都可能成牌，但要区分形状齐全和达到 8 番。',
    note:'打一张三万，点和九万可做清龙，4 张九万都未见。打八万也有机会做清龙，但能点和的五万只剩 3 张。'},
  {name:'顺子还是对子',hand:'11223344556679',high:true,
    hint:'清一色之上，还有一种由七个连续对子组成的高番牌型。',
    note:'打九万再摸七万，连七对 88 番加自摸 1 番。清一色、七对等不再重复计入。'},
  {name:'最后一门',hand:'1112345678999东',
    hint:'这次不追求单次高番。有没有一打能让整个花色都成为听口？',
    note:'打东，形如九莲宝灯。一到九万全部可点和，36 张万子减去手中的 13 张，最多还有 23 张未见。'}
];
