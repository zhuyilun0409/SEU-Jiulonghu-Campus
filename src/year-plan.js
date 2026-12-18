import {namesFor} from './identity.js';
import {byId,semesters} from './semester-data.js';

// Semester dates identify chapters. Free time and the day/night cycle never
// silently advance a chapter. An input record contains choices, not HTML.
export const chapters=[
  {
    start:'2023.09.18',end:'2024.01.21',break:'01.22 — 02.18',name:'一张画反的地图',feature:'新生研讨课',event:'ten',
    lead:'开学第一周，阿禾把一张纸按在我的桌上。红笔是从桃八到教一的路，蓝笔是我们真正走过的路。两条线在门洞前打了个结。',
    classLine:'“下次谁再问路，你给他看红线还是蓝线？”先到一间教室，给这张图补上第一个地标。',
    invite:'讲座海报贴上了书院的玻璃门。阿禾攥着两张纸条，想在散场前把其中一张递上去。',
    where:'李文正图书馆',field:'在台阶上等阿禾',detail:'台阶上有两个人在问教一怎么走。阿禾指着纸上歪歪扭扭的蓝线，小声说：“我们真的要把走错的地方也画上去吗？”',
    paths:[['把岔路画出来','蓝线没有擦掉。我们在容易走错的门旁边画了一颗空心五角星。','岔路旁的星号'],['把路线写成三句话','纸翻到背面，第一句是“看到书院玻璃门，先别转身”。','三句话的路标']],
    ending:'自习室熄灯前，第一张地图从打印机里滑出来。边上还有一条白边，正好够写一句话。',
    letter:'阿禾发来一张年夜饭的照片。桌边的小表弟在研究我们的地图，居然把李文正图书馆认成了火车站。',
    gifts:[['寄一张手绘明信片','一枚红色邮戳'],['发一条十秒语音','一段带笑的语音']]
  },
  {
    start:'2024.02.19',end:'2024.06.21',break:'06.24 — 08.18',name:'雨天要多走几步',feature:'离散数学',event:'meet',
    lead:'返校那天南京下了雨。阿禾撑着伞站在门洞外，手机上的路线很短，鞋里却全是水。',
    classLine:'我们决定给地图加一种走法。先听一节课，想想两点之间还能怎么连。',
    invite:'专业方向的选择也像走岔路。去健雄书院的导师室，把你的犹豫说具体一点。',
    where:'樱庭连桥',field:'沿连桥试走',detail:'连桥底下的地砖干干的。直穿广场可以省两分钟，绕廊却能让怀里的书保持干燥。阿禾问，哪一条放在第一页？',
    paths:[['先标有遮挡的路','我们沿途画了六把小伞，在最后一把伞旁写下“当心台阶”。','六把小伞'],['先标赶课的路','每个转角都记下了时间。最短的那条线旁多了一行字，“下雨时请翻面”。','转角计时表']],
    ending:'期末考完，阿禾把地图贴在 C310 的门背后。第二天它就被借走了，借条上只画了一把小伞。',
    letter:'暑假里，小程问我们能不能在迎新那天把图借给志愿者。阿禾已经在群里敲出了半行字。',
    gifts:[['打印二十份试试','迎新棚的一摞折页'],['做一张手机长图','新生群里的一张长图']]
  },
  {
    start:'2024.09',end:'2025.01',break:'冬日来信',name:'最后一班接驳车',feature:'数据结构',event:'writing',
    lead:'第一批反馈只有八个字，“我到了，车刚好开走。”阿禾把它钉在书桌前，让我每天都能看见。',
    classLine:'先从课表里选一堂课。我们得给静止的地图加上时间。',
    invite:'要把错过车的原因写给一个没见过校园的人。去健雄书院上一节写作与交流。',
    where:'九龙湖体育馆',field:'记下候车时间',detail:'阿禾到了站牌下，车却满了。后面还有人拖着行李赶来。原来站在这里的人也有自己的时间。',
    paths:[['记下等下一班的时间','地图边上多了一块能写能擦的空白。每个等车的人都能给后来的人留个估计。','站牌旁的空白格'],['画出没赶上车的走法','我们从站牌走回宿舍，沿着有路灯的一侧数了十一个转角。','十一处转角']],
    ending:'期末最冷的那个晚上，阿禾把新的折页递给我。车来了，我们第一次没急着上去。',
    letter:'群里的路人补了一张模糊的夜景。图上的箭头被路灯照得发白。',
    gifts:[['调深箭头的颜色','一套夜间配色'],['给地图补上文字','一页大字版说明']]
  },
  {
    start:'2025.02',end:'2025.06',break:'盛夏来信',name:'把慢路也画上',feature:'算法设计与分析',event:'lab',
    lead:'阿禾带了一个装满书的拉杆箱来找我。我们第一次用它试走“最快”的路，轮子就卡在了台阶上。',
    classLine:'课表上有算法，也有信号和机器人。带一个新问题进教室，出来时把它变成一次实验。',
    invite:'健雄书院的研讨桌上摆着项目样例。预约“走进实验室”的书院专场，决定下次怎么测。',
    where:'大学生活动中心',field:'和阿禾拉着箱子试路',detail:'到达门口时，背包的人快了一分半。拖箱子的人绕过台阶，反倒先找到了入口。',
    paths:[['把坡道单列成一层','阿禾擦掉了“慢”字，在图例上重新写了“少台阶”。','少台阶图层'],['让不同的人各走一次','三条颜色不一样的线连到了一起。我们把每个人的用时都留在了旁边。','三种脚步']],
    ending:'汇报时有人问了句，“如果我不赶时间呢？”窗外的树影刚好落在投影幕的一角。',
    letter:'盛夏的蝉声从语音条里漏出来。有人想把自己的校园也画进去。',
    gifts:[['分享空白底图','一张留白的底图'],['约一次开学试走','一封试走邀请']]
  },
  {
    start:'2025.09',end:'2026.01',break:'冬日来信',name:'一座有声音的校园',feature:'语音信息处理(研讨)',event:'garden',
    lead:'地图上开始出现别人画的记号。有人标下湖面最亮的时刻，还有人问，能不能把一阵风也装进去？',
    classLine:'从本学期的课里找一把钥匙。可以用一段声音，也可以用一帧画面。',
    invite:'健雄书院的江南园林讲座谈到借景。带着地图去听，想想在转弯之前，应该先看到什么。',
    where:'至善亭',field:'收集湖边的声音',detail:'桥上响了一声车铃，水面上有风。阿禾说：“将来要是回不来，听哪个声音能想起这儿？”',
    paths:[['收下那声车铃','铃声被画成一个很小的圆圈，点开就是从湖边回寝的路。','湖边的车铃'],['等风穿过树梢','我们等了七分钟。那阵风只有三秒，恰好够从纸的一角翻到另一角。','三秒钟的风']],
    ending:'最后一门考试交卷时，我把笔放回文具袋，突然发现纸地图已经被折出了白色的折痕。',
    letter:'放假后，阿禾传来一段空教室的环境声。最后有很轻的一声“明年见”。',
    gifts:[['剪成片头','一小段开场白'],['保留整段原声','一间教室的回响']]
  },
  {
    start:'2026.03',end:'2026.06',break:'盛夏来信',name:'交给下一个人',feature:'软件工程',event:'career',
    lead:'软件工程小组要交最后一版。小程在群里发来了新一届迎新志愿者的名单。我们第一次意识到，自己终究会离开这张图。',
    classLine:'去上大三下的一堂课。最后要交付的东西，得让第一次看到它的人也能接手。',
    invite:'最后一次带着这份项目去书院。找导师聊聊去向，也聊聊怎么告别。',
    where:'桃七八宿舍区',field:'把地图交给志愿者',detail:'新志愿者在门洞外翻来翻去。“哪一页是你们自己的故事？”阿禾没说话，把笔递给了我。',
    paths:[['把第一张草稿留在末页','红蓝两条线在门洞前打了个结。下面是两个人的名字。','那张画反的地图'],['留一页给接手的人','我只在纸上写了日期。下一笔从哪里开始，都由拿到它的人决定。','一页新的开始']],
    ending:'最后一次小组汇报，投影上只有一张照片。那是开学第一天，桃八 C310 门口还没有贴任何东西。',
    letter:'小程寄来两件志愿者马甲。阿禾发消息问：“今年到我们站在红棚下面了？”',
    gifts:[['带上那张旧地图','一张折了三年的地图'],['带一叠空白卡片','还没写字的卡片']]
  }
];
export const questions=[
  ['走进大学，我想先学会什么？','从一件能在本周完成的小事开始。','一个人找到教室','主动认识一位同学'],
  ['热爱和擅长不一样，先追哪一个？','把两个选择各自最吸引你的地方留下来。','先去旁听喜欢的课','把拿手的事做深一点'],
  ['没有人排满我的一天，我会做什么？','试着留一格只由自己支配的时间。','留一个不设闹钟的早晨','每周去湖边走一圈'],
  ['选专业前，能先试一试吗？','想象一次能让你改变主意的体验。','找个小项目做两周','约一次导师交流'],
  ['遇到不会的题，我愿意举手吗？','把第一次卡住的那一步写下来。','当堂把问题说清楚','下课后约同学再算一遍'],
  ['当我走得比别人慢，还能看见什么？','两条路线，沿途的细节也会不同。','记住路上的人','多看一眼没走过的路'],
  ['一段友谊从哪里开始？','想一个小到今天就能做到的邀请。','给室友在食堂留个座','约同学一起去看晚霞'],
  ['技术可以照顾到谁？','先找一个会真正用到作品的人。','第一次来学校的人','走路需要多一点时间的人'],
  ['如果试错不留分数，我会试什么？','给自己一次可以撤回的小实验。','上台做一次短讲','做一个只有寝室会用的程序'],
  ['四年以后，我想对今天的自己说什么？','这句话会跟着你回到迎新棚。','谢谢你把这张地图留了下来','别急，你还有很多条路可以走']
];
export const examItems=[
  {part:'听力',q:'Where should the two students meet?',choices:['At the bus stop','By the library steps','Outside the gym'],right:1,
   transcript:'The bus stop is crowded. Let’s meet by the library steps instead. From there we can walk to the gym together.',note:'听到 instead，前面的地点就被换掉了。碰头点在图书馆台阶旁。'},
  {part:'词汇',q:'A volunteer offered to ___ us around the campus.',choices:['show','watch','look'],right:0,note:'show someone around 表示带人参观。'},
  {part:'语法',q:'When we got to the classroom, the teacher ___ the door.',choices:['already opens','is already opening','had already opened'],right:2,note:'开门发生在到达之前，用过去完成时。'},
  {part:'阅读',text:'The shortcut saves five minutes on a dry day. After rain, the stone steps get slippery, so Mei takes the covered passage.',q:'Why does Mei choose the passage after rain?',choices:['She wants to save five minutes.','The steps are slippery.','The passage is shorter.'],right:1,note:'原文用 so 引出了下雨后改走连廊的原因。'},
  {part:'交流',q:'“Thanks for waiting. I got lost on the way.” Which reply sounds most welcoming?',choices:['No worries. Let’s go in together.','You should leave now.','I have never waited for a bus.'],right:0,note:'先回应对方的歉意，再邀请同行，符合这段对话的语境。'}
];
export const markOf=a=>examItems.reduce((n,item,i)=>n+Number(a[i]===item.right),0);
export const examLine=n=>n===5?'阿禾看着我的答题卡笑了，“那下次有交换生问路，你可得站在前面。”':n>=3?'最难忘的是那道下雨绕路的阅读题。阿禾说，下次下雨，一起去找那条连廊。':'阿禾把不熟的词写在了背面。“方向感不好也没事，先学会问路。”';
export const termNumber=id=>semesters.findIndex(t=>t.sessions.some(s=>s.id===id));
export const selectedClass=(y,index=y.index)=>semesters[index]?.sessions.find(s=>s.name===chapters[index]?.feature);
export const taken=(y,i=y.index)=>semesters[i]?.sessions.filter(s=>y.attended.includes(s.id))||[];
export const yearName=y=>semesters[y.index].label;
export const phaseName=y=>({drill:'军训',exam:'军训 · 英语分级',finish:'军训结营',term:yearName(y),holiday:'大'+['一','二','三'][Math.floor(y.index/2)]+(y.index%2?'暑假':'寒假'),senior:'大四 · 自由学年',done:'大四 · 自由漫游'})[y.phase];
export function goal(y){
  if(y.phase!=='term')return y.phase;
  if(!taken(y).length)return 'course';
  const event=chapters[y.index].event;
  if(!y.visits.includes(event))return 'event';
  if(y.paths[y.index]===undefined)return 'field';
  return 'final';
}
export const dateTag=y=>{
  const g=goal(y),ch=chapters[y.index];
  if(g==='drill')return y.drill===2?'2023.08.31':'2023.08.23';
  if(g==='exam')return '08.31　18:30';
  if(g==='finish')return '09.12';
  if(g==='senior'||g==='done')return '2026 — 2027';
  if(g==='holiday')return ch.break;
  return g==='final'?ch.end:g==='course'?ch.start:semesters[y.index].label+' · '+(g==='event'?'书院':'校园');
};


// The opening and all chapter transitions are commits. Moving between
// points, returning to a room, or reloading never completes a task.
const choice=n=>n===0||n===1?n:undefined;
const binaryList=(a,max)=>Array.from({length:max},(_,i)=>choice(a?.[i]));
const clean=v=>typeof v==='string'?Array.from(v.trim().replace(/[\u0000-\u001f]/g,' ')).slice(0,54).join(''):'';
function page(raw){
  const p=raw||{};
  return {question:Number.isInteger(p.question)&&questions[p.question]?p.question:0,
    responses:binaryList(p.responses,questions.length),inscription:clean(p.inscription),draft:clean(p.draft),
    draftAt:Number.isInteger(p.draftAt)&&questions[p.draftAt]?p.draftAt:0};
}
export function restoreYear(raw,events){
  const r=raw&&typeof raw==='object'?raw:{};
  const phase=['drill','exam','finish','term','holiday','senior','done'].includes(r.phase)?r.phase:'drill';
  const index=['senior','done'].includes(phase)?6:['term','holiday'].includes(phase)&&Number.isInteger(r.index)&&chapters[r.index]?r.index:0;
  const answers=[];
  for(const v of Array.isArray(r.answers)?r.answers:[]){
    if(!Number.isInteger(v)||!examItems[answers.length]?.choices[v])break;
    answers.push(v);
  }
  const record={},visits=[],attended=[],result={};
  for(const [id,event] of Object.entries(events)){
    if(event.from>index)continue;
    if(typeof r.record?.[id]==='object')record[id]=binaryList(r.record[id],2);
    if(Array.isArray(r.visits)&&r.visits.includes(id))visits.push(id);
  }
  if(Array.isArray(r.attended))for(const id of r.attended){
    if(!byId.has(id)||termNumber(id)>index||attended.includes(id))continue;
    attended.push(id);result[id]=choice(r.result?.[id]);
  }
  return {phase,index,answers,checked:r.checked===true,bond:choice(r.bond),drill:[1,2].includes(r.drill)?r.drill:0,
    attended,result,visits,record,
    booking:typeof r.booking==='string'&&Object.hasOwn(events,r.booking)&&events[r.booking].from<=index?r.booking:'',
    lesson:byId.has(r.lesson)&&termNumber(r.lesson)<=index?r.lesson:'',
    enroute:byId.has(r.enroute)&&termNumber(r.enroute)<=index?r.enroute:'',
    paths:binaryList(r.paths,6),gifts:binaryList(r.gifts,6),finals:binaryList(r.finals,6),
    letters:{male:page(r.letters?.male??r),female:page(r.letters?.female)},
    last:choice(r.last)};
}
export const thought=(y,role)=>y.letters[role]?.inscription||y.letters.male.inscription||y.letters.female.inscription||'下次见面，一起走吧。';
export function letters(y,profile){
  const names=namesFor(profile);
  return Object.entries(y.letters).filter(([,p])=>p.inscription).map(([key,p])=>
    names[key]+'　'+questions[p.question][0]+'\n“'+p.inscription+'”').join('\n');
}
export const keepsake=(y,i=y.index)=>chapters[i]?.paths[y.paths[i]]?.[2]||'折起的手绘地图';
export const mail=(y,i)=>chapters[i]?.gifts[y.gifts[i]]?.[1]||'阿禾的来信';
export const inCollege=y=>['term','holiday','senior','done'].includes(y.phase);
export const canJoin=(y,e)=>inCollege(y)&&(e.from<y.index||e.from===y.index&&(!e.main||!!taken(y).length));
export const canStudy=(y,i)=>inCollege(y)&&Number.isInteger(i)&&i>=0&&i<=y.index&&i<6;
export const stem=y=>goal(y)==='course'&&termNumber(y.enroute||y.lesson)===y.index?byId.get(y.enroute||y.lesson):selectedClass(y);
export function turnover(y,option){
  if(goal(y)!=='holiday'||choice(option)===undefined)return false;
  y.gifts[y.index]=option;y.index++;
  y.phase=y.index===6?'senior':'term';
  y.booking=y.enroute=y.lesson='';return true;
}
export function graduate(y,option){
  if(y.phase!=='senior'||choice(option)===undefined)return false;
  y.last=option;y.phase='done';return true;
}
export const imprint=y=>y.last===1?'门洞旁边的墙上多了一张空白纸。傍晚再去看，已经有人在上面画了一把蓝色的小伞。':'我们陪新同学从红棚走到健雄书院。有人接过那张手绘地图，指了指纸角。这里连哪儿能寄行李都画了。';
