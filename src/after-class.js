import {namesFor} from './identity.js';
import {opposite,scenesForTwo} from './duet.js';

// Postcards are captured at the point of replying. A later relationship
// change never rewrites a previous summer, winter or graduation.
const texts=[
  [
    '车站人多。到了给我发个句号就行。',
    '你拍的年夜饭怎么只有一双筷子？我数到第五张才发现你在发菜谱。',
    '放假才半天，我已经在想开学那天了。来接你的时候，要举张什么牌子？'
  ],[
    '你那边也下雨吗？门洞的积水退了，我拍给你看。',
    '折页先给我留两张。下学期我想拉上室友，看看我们能不能照着走对。',
    '我看了十遍返校车次。只要换早一班，就能和你坐同一趟。'
  ],[
    '今天的末班车多等了十秒，我刚好跑上去。',
    '给你留了靠窗的座位。你坐过道，背着包也好下车。',
    '放假前最后那趟车，我其实赶得上。可你还在等下一班。'
  ],[
    '我借了个更大的箱子。开学试路的时候，你愿意来计时吗？',
    '把我也填进试走名单吧。箱子我拉，你负责记下哪家店有好吃的。',
    '考完那天你伸手接箱子，我差点把手也交给你。下次记得一起接住。'
  ],[
    '我听见录音里有人喊我的名字。是你吗？',
    '把那段笑场留着吧。到时候同学聚会，听一秒就能认出来。',
    '戴上耳机才听清，风声里有一句很轻的“想你”。再说一遍给我听好吗？'
  ],[
    '迎新棚我先去搭。去年的地图还有吗？',
    '大四不用抢座了。迎新棚那两把小板凳，咱俩一人一把。',
    '你的那件志愿者马甲我已经洗好了。明天见，老地方。'
  ]
];
const parting=[
  '又听见有人在问路。我们一人指向左边，一人指向右边，和开学那天一样。',
  '隔着一群新生，我们把手高高举起来，像大一时在队尾替对方留位置那样。',
  '迎新棚收起来以后，两个人还是拐进了那条远路。这回沿路的每一盏灯，都照见我们牵着手。'
];
const lane=pair=>pair.relation==='love'?2:pair.relation==='friend'?1:0;
const log=(pair,id)=>pair.log.find(m=>m.id===id)?.line;
export function messageFrom(state,i){
  const {pair,gender}=state;
  const old=log(pair,'postcard:'+i);
  if(old)return old;
  const sender=namesFor(state.profile)[opposite(gender)];
  const related=log(pair,'date:'+scenesForTwo[i].id);
  return sender+(related?'发来一张合照，背面写着“'+related+'”。':'发来消息。')+'\n“'+texts[i][lane(pair)]+'”';
}
export const lastPage=pair=>log(pair,'postscript')||parting[lane(pair)];
export function classEcho(state,i,j){
  const pair=state.pair,who=namesFor(state.profile)[opposite(state.gender)],moment=log(pair,'date:'+scenesForTwo[i].id);
  const note=[
    ['画完星号，把笔别到地图上。','读到第三句，已经能认出那扇门了。'],
    ['在第六把小伞下添了两个人。','把最后一段时间改长了十秒，给后面的人留一点余地。'],
    ['塞给我一支铅笔，方便下一位改。','在第十一个转角画了一盏亮着的灯。'],
    ['标出了第一段可以不用抬箱子的路。','把三张描图纸摞在一起，递到窗前。'],
    ['用指节在桌上轻敲了一下，刚好和录音的尾音合上。','听完以后没有说话，把耳机又递回给我。'],
    ['在旧图背后按下日期章。','把最后一页对折，替下一位写字的人留了一道边。']
  ][i][j];
  return who+note+(moment?' 那张合照也夹进了这一页。':'');
}
