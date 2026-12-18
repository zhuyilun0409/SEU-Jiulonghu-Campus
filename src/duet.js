import {namesFor} from './identity.js';
import cards from '../assets/duet.json' with {type:'json'};
// The two protagonists have a shared story clock and a two-sided diary.
// A remembered moment has one key for both points of view.

export const opposite=g=>g==='female'?'male':'female';
export const scenesForTwo=[
  {id:'steps',label:'图书馆的第一张合照',place:'李文正图书馆',hour:16.6,need:0,
    line:'台阶上落了一片银杏叶。拍照的同学倒数到二，风把那张地图直接刮到了镜头前。',answers:[
      ['等风过去，再挥挥手','“刚才那张，我们两个一个闭眼，一个只剩耳朵。还好他又多拍了一张。”','风停后的第一张合照'],
      ['把图书馆也拍进去','“站近一点。再往右一步，刚好能把图书馆也装进去。”','图书馆台阶上的合照']
    ]},
  {id:'cafe',label:'靠窗的第二杯',place:'健雄书院',inside:true,hour:15.45,need:8,
    line:'咖啡机响了一阵。窗边的空桌只有一张杯垫，背面画了个歪歪扭扭的心。',answers:[
      ['记住对方点的那杯','“热牛奶，少一点糖。下次换我猜猜你的，好吗？”','杯套上写着少糖'],
      ['在旁边画一只小船','“这下有点像九龙湖了。我来补两道水纹。”','一张画着小船的杯垫']
    ]},
  {id:'bridge',label:'雨停之前',place:'樱庭连桥',hour:17.15,need:15,
    line:'檐下的人越来越少。沿着连桥往回走只要四分钟，可两个人都还没迈步。',answers:[
      ['再等一会儿吧','“其实我有伞。只是今天聊到这里，忽然不大想回去了。”','等了两首歌的时间'],
      ['共撑一把伞回去','“你那边肩膀湿了。伞给我，我来撑下一段。”','一把向你倾斜的伞']
    ]},
  {id:'lawn',label:'草坪上的十年以后',place:'中央大草坪',hour:16.85,need:25,
    line:'草叶上还带着水。两张课程表并排摊开，空白的地方竟然完全一样。要给十年后的我们留个什么约定？',answers:[
      ['每年回来走一圈','“到时候谁先到，谁就在图书馆门口等。等多久都不许走。”','每年一次的回校约定'],
      ['约一个没有安排的下午','“我会记得把那一天空给你。什么都不做也行。”','日历上圈出的空白']
    ]},
  {id:'lake',label:'至善亭的第三秒',place:'至善亭',hour:17.8,need:35,
    line:'湖面被晚霞照亮了三秒。我们同时拿出手机，又同时把手机放下。',answers:[
      ['把这一刻留给两个人','“那我替你记住光落在水上的样子，你替我记住风的声音。”','两个人保管的晚霞'],
      ['说起第一次见面的样子','“我记得那天，你先回头看了我一眼。那一眼我一直记到现在。”','终于说出的初见']
    ]},
  {id:'long',label:'桃园夜灯',place:'桃七八宿舍区',hour:19.2,need:45,
    line:'门洞就在眼前。走近了才发现，灯光把两个人的影子接在了一起。',answers:[
      ['提议再走一小圈','“行。上次因为找不到路，这次是我们想走。”','特意绕远的回程'],
      ['约好明早一起去教室','“我会等你。今天的晚安和明天的早安，都当面说。”','不靠闹钟的约定']
    ]}
];
export const lines=[
  ['你的行李里，有没有一件看起来特别没用，却还是带来了的东西？','一本旧本子','“那就从翻开的第一页开始，记点这里才有的事。”','从家里带的杯子','“往里面倒杯热水，寝室就有一点家的味道了。”'],
  ['明天你愿意叫我起床吗？我有三个闹钟，今天一个也没听见。','我在楼下等你','“那我要提早五分钟。不能第一天就让你等。”','我们互相提醒','“成交。谁先醒就给对方发个太阳。”'],
  ['考完英语，最想做的一件事是什么？','吹吹湖边的风','“一起吗？这次我认识路了。”','回去抄一遍生词','“正好，最后一题我也想再看一眼。”'],
  ['如果你能在新地图上多画一件事，你会画什么？','标一个等人的地方','“我知道，图书馆台阶右边，下午那块地方有树荫。”','画一条容易走错的路','“那你画，我去试。下次就知道哪儿要补箭头了。”'],
  ['今天的雨下得好久。赶课和不淋雨，你更在意哪个？','书不能湿','“那我帮你拿书。连廊不远，慢慢走。”','早点到教室占两个座','“下次我来占，靠窗的两个。”'],
  ['接驳车开走了。下一班还有好一会儿。','要不我们走回去？','“好啊。正好告诉我你今天改了哪一行。”','坐在这儿再等等','“那我有时间给你讲一件很小的事了。”'],
  ['假如能发明一件让校园生活更轻松的小东西，你想做什么？','一个会记路的箱子','“我来做第一个试用的人，装满书也不怕。”','一把能认出主人的伞','“那它要学会认两个人才行。”'],
  ['毕业以后，什么声音会让你想起九龙湖？','车铃','“一到下课，连桥那头就特别热闹。”','叫我名字的声音','“那我再叫一次，你可得记住。”'],
  ['那张地图交出去之后，你想做什么？','去走一条没画过的路','“我想一起去。这回不用记时间。”','把草稿都留下来','“给我一张好吗？想看看我们当时怎么想的。”'],
  ['今天的课表是空的，接下来打算去哪儿？','去迎新棚帮忙','“带上那张图，也带上我。”','在这儿坐一会儿','“好。四年前急着赶到的地方，今天可以慢慢待了。”']
];
export const affection=pair=>Math.min(100,pair.log.reduce((total,m)=>total+m.gain,0));
export const relation=pair=>pair.relation==='love'?'恋人':pair.relation==='friend'?'挚友':affection(pair)>=45?'心意未明':affection(pair)>=25?'默契伙伴':affection(pair)>=10?'朋友':'同班同学';
export function addMoment(pair,by,id,line,gain,when){
  if(pair.log.some(m=>m.id===id))return 0;
  gain=Math.max(0,Math.min(gain,100-affection(pair)));
  pair.log.push({id,line,gain,by,when});return gain;
}
export function topic(term){
  const y=term.year;
  return term.stage<3?0:y.phase==='drill'?1:['exam','finish'].includes(y.phase)?2:y.index+3;
}
const threshold=45;
export function duetUI(ctx,partner,ui){
  const names=namesFor(ctx.state.profile);
  const {state,save,sounds}=ctx,{name,other,stamp,visit,near,call,meet,location,marker}=partner;
  const {say,open,close,book,point,talk}=ui,pair=state.pair;
  const end=()=>{talk.close();book.close()};
  const journal=()=>{close();open(3)};
  const sayTo=(t,line,items)=>say(t,line,items,name()+'  ×  '+other()+'　 /　 '+relation(pair)+'　·　'+affection(pair),'duo');
  const footer=()=>[['继续聊聊',chat],['一起去走走',dates],['下次见',close]];
  function talkDaily(){
    const idx=topic(state.term),[q,a,r,b,s]=lines[idx],key='chat:'+idx;
    const known=pair.log.some(m=>m.id===key);
    const respond=(answer,reply)=>{
      const earned=stamp(key,'聊起「'+answer+'」',5);
      sayTo(other(),reply+(earned?'\n好感 +'+earned+'　·　收进同行手记':''),footer());
    };
    sayTo(other(),q+(known?'\n这段话已经记在手记里。':''),[[a,()=>respond(a,r)],[b,()=>respond(b,s)],['改天再聊',close]]);
  }
  function confession(){
    if(affection(pair)<threshold)return;
    if(pair.relation!=='open'){
      sayTo('聊聊我们的关系',pair.relation==='love'?'“你还记得第一次来找我时说了什么吗？”':'“能一直有个聊得来的朋友，我很珍惜。”',[
        ['保持现在的关系',close],['重新谈谈彼此的心意',()=>choose()]
      ]);return
    }
    choose();
    function choose(){
      sayTo(name(),'“我好像越来越期待，课表上那些我们空下来的时间。往后，你愿意怎么走？”',[
        ['向'+other()+'表白',()=>{
          sayTo(other(),'“我也一直想找个合适的时候告诉你。其实，每次说顺路，有好几回我都绕了远。”',[
            ['确认彼此的心意',()=>decide('love')],['再给彼此一点时间',close]
          ]);
        }],
        ['想做一直并肩的朋友',()=>decide('friend')],['暂时不说',close]
      ]);
    }
    function decide(which){
      pair.relation=which;
      stamp('heart:'+which,which==='love'?'说出了那句喜欢，决定在一起':'约好做很久很久的朋友');sounds.success();save();
      sayTo(names.male+'  ×  '+names.female+'　·　'+relation(pair),which==='love'?'“还记得报到那天吗？那时候，我连你的名字都要对着班级名单找。”':'“那就说好了。好朋友也要一起回来，在同一棵树下再拍一张。”',[['记下今天',journal],['再走一会儿',close]]);
    }
  }
  function dates(){end();open(3);showDates()}
  function album(){
    const {add,entry,choices}=tools,{reset,heading,small}=pages;
    reset();const collected=scenesForTwo.filter(d=>pair.log.some(m=>m.id==='date:'+d.id));
    heading('两个人的相册　/　'+collected.length+' · 06');
    small('点开一张合照，可以重读当时写下的那句话。');
    const gallery=add(entry,'div','','filmstrip');
    for(const [i,d] of scenesForTwo.entries()){
      const m=pair.log.find(m=>m.id==='date:'+d.id);
      const b=add(gallery,'button','',m?'print':'print missing');
      if(m){
        const pic=add(b,'img','');pic.alt=d.place+' · 合照';pic.src=cards[d.id];
      }else add(b,'div','未收藏 · '+d.need+' 好感');
      add(b,'span','0'+(i+1)+'　'+d.label);b.onclick=m?()=>photo(d):showDates;
    }
    choices(entry,[['邀请对方',showDates],['返回同行手记',()=>open(3)]]);
  }
  function photo(d){
    const {add,entry,choices}=tools,{reset,heading,small}=pages;
    const m=pair.log.find(m=>m.id==='date:'+d.id);if(!m)return;
    reset();heading(d.label);
    const card=add(entry,'figure','','keepsake');
    const img=add(card,'img','');img.src=cards[d.id];img.alt=d.place+' · '+names.male+'与'+names.female;
    add(card,'figcaption',m.line);
    small(m.when+'　 /　 '+d.place+'　 /　 '+names[m.by]+' 记');
    const reply=d.answers.find(v=>v[2]===m.line)?.[1];
    if(reply)pages.text(names[opposite(m.by)]+'　'+reply);
    const savePhoto=()=>{
      const pic=cards[d.id],native=window.webkit?.messageHandlers?.campus;
      if(native)native.postMessage({type:'photo',data:pic.split(',')[1]});
      else{const a=document.createElement('a');a.href=pic;a.download=names.male+'和'+names.female+'-'+d.place+'.jpg';a.click()}
      sounds.shutter();
    };
    choices(entry,[['返回相册',album],['保存合照',savePhoto],['再次赴约',()=>{if(meet(d))end()}]]);
  }
  let pages,tools;
  function showDates(){
    const {reset,heading,row,small}=pages,{choices,entry}=tools;
    reset();heading('两个人的空课表');small('每段经历第一次完成会增加好感。点一张约定，两人会一起出发。');
    for(const d of scenesForTwo){
      const visited=pair.log.some(m=>m.id==='date:'+d.id),missing=d.need-affection(pair);
      row(d.label,d.place+(d.inside?' · 咖啡厅':'')+'　/　'+(d.hour<17?'午后':'傍晚'),
        missing>0?'好感 '+d.need:visited?'重温':'邀请',()=>{
          if(missing>0){small('再增加 '+missing+' 点好感可以发出这份邀请。');return}
          pair.invite=d.id;save();if(meet(d)){book.close();close()}
        }).disabled=missing>0;
    }
    choices(entry,[['返回同行',()=>open(3)]]);
  }
  function date(d){
    sayTo(d.label,d.line,d.answers.map(([a,r,token],i)=>[a,()=>{
      pair.invite='';
      const earned=stamp('date:'+d.id,token,8);sounds.success();save();
      const choices=[['收进同行手记',journal],['看合照',()=>{journal();photo(d)}],['再待一会儿',close]];
      if(affection(pair)>=threshold&&pair.relation==='open')choices.unshift(['说出心里话',confession]);
      sayTo(other(),r+'\n'+(earned?'好感 +'+earned+'　·　':'')+token,choices);
    }]));
  }
  function chat(){
    if(!near())return false;
    const invite=scenesForTwo.find(d=>d.id===pair.invite);
    if(invite&&partner.atRendezvous(invite)){date(invite);return true}
    const rank=affection(pair),opts=[['聊聊最近',talkDaily],['一起去走走',dates]];
    if(rank>=threshold)opts.push([pair.relation==='open'?'说出心里话':'聊聊我们的关系',confession]);
    if(!partner.inside())opts.push([pair.follow?'先各自走走':'并肩漫步',()=>{partner.follow(!pair.follow);close()}]);
    opts.push(['待会儿见',close]);
    const first=pair.log.find(m=>m.id.startsWith('date:'));
    const line=pair.relation==='love'?'“今晚食堂有新菜，帮你留个靠窗的位置？”':pair.relation==='friend'?'“老朋友，下一站去哪儿？我把地图带来了。”':first?'“还记得吗？'+first.line+'。我一直留着。”':topic(state.term)===0?'“你好，也是 JH01 班的吗？我在找健雄书院。要不要一起走？”':'“终于碰到你啦。我把今天的课表也带上了。”';
    sayTo(other(),line,opts);return true;
  }
  function page(components,items){
    pages=components;tools=items;
    const {banner,row,heading,small,note,strip,reset}=pages,{add,choices,entry}=tools;
    const score=affection(pair);
    banner('JH01　/　同行手记',names.male+'　×　'+names.female,relation(pair)+'　·　好感 '+score+' / 100',1);
    const rail=add(entry,'div','','feeling');add(rail,'span','').style.width=score+'%';
    heading(other()+'　·　'+location());
    const pending=scenesForTwo.find(d=>d.id===pair.invite);
    const opts=[];
    if(pending)opts.push(['继续赴约',()=>{if(meet(pending))end()}]);
    if(near())opts.push(['与'+other()+'说话',()=>{book.close();chat()}]);
    else opts.push(['去找'+other(),()=>{if(visit())end()}]);
    opts.push(['在地图标记',()=>point(marker())],['发出邀请',showDates],['双人相册',album]);
    if(!partner.inside())opts.push([pair.follow?'暂时分开':'叫到身边',()=>{if(pair.follow)partner.follow(false);else call();book.close()}]);
    choices(entry,opts);
    small('按 C 切换操控，按 L 和身边的同学交谈。两人共享课表和学期，空闲时各有位置，乘车、上课或对话中原地接手。');
    note(score>=threshold?'可以当面谈谈彼此的心意，关系由你选择。':'聊天、一起上课和赴约都会留下回忆。好感达到 45 后，可以当面说出心意。');
    const list=add(entry,'div','');
    function memories(filter=0){
      list.replaceChildren();
      const tabs=strip(['共同回忆',names.male+'视角',names.female+'视角'],filter,memories);tabs.classList.add('perspectives');list.append(tabs);
      const seen=pair.log.filter(m=>filter===0||m.by===(filter===1?'male':'female'));
      if(!seen.length)add(list,'div','这一页还是空的。先说声你好吧。','aside');
      for(const m of [...seen].reverse()){
        const item=add(list,'div','','memory');add(item,'small',m.when+'　/　'+names[m.by]+(m.gain?'　好感 +'+m.gain:''));add(item,'div',m.line);
      }
    }
    memories();
  }
  return {page,chat,album};
}
