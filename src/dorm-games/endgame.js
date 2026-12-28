import {plays,pattern,combination,value,cardAction,faces} from './landlord.js';

// Fully exposed endgames only. Never pass an ordinary game (or a room
// observation) into this solver. It is bounded by the hand-picked deals.
const charset='3456789TJQKA2xy';
export function endgame(deal){
  const q=new Uint8Array(15);
  const players=deal.split(' ').map((part,i)=>{
    const hand=[...part].map(symbol=>{
      const v=charset.indexOf(symbol);
      if(v<0||++q[v]>(v<13?4:1))throw Error('残局重复或无效的牌 '+symbol);
      return v<13?v*4+q[v]-1:v+39;
    }).sort((a,b)=>b-a);
    return {hand,times:2,show:null,name:['你','下家','上家'][i]};
  });
  if(players.length!==3||players.some(p=>!p.hand.length))throw Error('残局座次不完整');
  return {kind:'landlord',players,turn:0,phase:'play',leader:0,prior:null,spent:[],log:[],seq:0,
    passed:0,bid:1,landlord:0,bombs:0};
}
export const symbolKey=cards=>cards.map(c=>charset[value(c)]).sort().join('');
export const phrase=cards=>cards.length?(combination[pattern(cards).type]+' '+cards.map(n=>faces[value(n)]).join(' ')):'不出';
function advance(hands,turn,prior,passed,choice){
  const next=(turn+1)%3;
  if(!choice)return [hands,next,passed?null:prior,passed?0:1];
  const after=hands.slice();
  after[turn]=hands[turn].filter(c=>!choice.cards.includes(c));
  return [after,next,choice,0];
}
function searchKey(hands,seat,prior,passed){
  // Preserve the actual remaining suit ids. A user can split a pair
  // either way and a cached move must still be a subset of that hand.
  return hands.map(h=>h.map(c=>String.fromCharCode(65+c)).join('')).join('/')+'-'+seat+
    (prior?prior.type+prior.high+'_'+prior.size+'_'+passed:'');
}
export function endgameSolver(){
  const memory=new Map();
  function visit(hands,seat,prior,passed){
    const key=searchKey(hands,seat,prior,passed);
    if(memory.has(key))return memory.get(key);
    const choices=plays(hands[seat],prior),side=seat===0?1:-1;
    if(prior)choices.push(null);
    let best=null;
    for(const option of choices){
      const cards=option?.cards||[];
      // Positive values are forced landlord wins. Both sides prefer
      // winning sooner and delaying a forced loss for as long as possible.
      let score=side*100;
      if(cards.length!==hands[seat].length){
        const child=visit(...advance(hands,seat,prior,passed,option));
        score=child.score-Math.sign(child.score);
      }
      if(!best||side*score>side*best.score)best={cards,score};
      if(score===side*100)break;
    }
    memory.set(key,best);
    return best;
  }
  const ask=g=>visit(g.players.map(p=>p.hand),g.turn,g.prior,g.passed);
  function evaluate(g){
    const hands=g.players.map(p=>p.hand),{turn,prior,passed}=g;
    const choices=plays(hands[turn],prior);
    if(prior)choices.push(null);
    return choices.map(c=>{
      const cards=c?.cards||[];
      if(cards.length===hands[turn].length)return {cards,score:turn?-100:100};
      const child=visit(...advance(hands,turn,prior,passed,c));
      return {cards,score:child.score-Math.sign(child.score)};
    });
  }
  return {ask,evaluate,get size(){return memory.size}};
}
export function moveEndgame(g,cards){
  return cardAction(g,g.turn,cards.length?{type:'play',cards}:{type:'pass'});
}

export const deals=[
  ['守住牌权','499 7 y','两家农民都已经报单。','先出对 9，没人能接。剩下的 4 再小也能直接走完。'],
  ['换个次序','33Q JJ 5Q','对手手里的最大单张，能不能压过你的 Q？','先出 Q，两家都接不了。反过来先出对 3，下家就可以用对 J 结束。'],
  ['一气呵成','45678T AAJ y','一张张打很容易被大王截走。','先用 4 到 8 的顺子拿住牌权，再打 10 收尾。单独一张大王压不了顺子。'],
  ['三道门','5566774 KK 6Q','两张 K 可以压一对，能压三对连在一起吗？','5、6、7 三连对起手。对手都凑不齐同长度的连对，留下 4 就能收官。'],
  ['不上不下','49A 48T 6','下家有 10，上家只剩 6。第一手必须兼顾两边。','先打 9 挡住上家的 6。下家用 10 时再用 A 接回，剩下的 4 就安全了。'],
  ['引出大对','899KK QQy 6','如果对手拆不掉你的大对，不妨先用较小的对子问路。','对 9 起手。下家出对 Q 就用对 K 接回，不出则继续打对 K，最后留 8。'],
  ['双王留到何时','334xy 6KK 2','双王可以帮你拿回牌权，但只有一次机会。','先出对 3，看对手是否出对 K。留住双王，才能在需要时截住对子。'],
  ['三张怎么带','3335Q JJ3 888Q','你的三张比上家的三张小，最好等最后再出。','先打 Q。上家只有同点数的 Q，压不住。最后一手三带一直接出完。'],
  ['拆开一对','338JJ 55 38Q','先出不成对的那张，想想上家出 Q 后还剩几张。','8 起手逼出 Q。等小单张时拆开对 J 夺回牌权，再用剩下的 J 和对 3 结束。'],
  ['带走哪张','9994TA 6 4QK2','保留能挡住下家 6 的单张，还要防上家的 2。','三张 9 带 4。手里留下 10 和 A，先出 10 逼上家的 2，等较小的单张回来。'],
  ['四张的新用法','TTTT7JA K 9Jxy','四张 10 不只可以当炸弹。设法让上家用完双王后只剩小单张。','四个 10 带 7 和 J。上家用王炸后还剩 9 和 J，留 A 就能收官。'],
  ['飞机还是炸弹','999TTT9 22 62xy','一口气出六张看起来很快，但对方还有双王。','先出三张 10。对手即使用王炸抢到牌权，也无法阻止你下一次打完四张 9。']
].map(([name,deal,hint,note])=>({name,deal,hint,note}));
