import {libraryDoor,storeDoor,diningDoor,hubinDoor,poolDoor,theatreDoor,gymDoor,lectureDoor,destinations} from '../term-plan.js';
import {academyArrival,bingwenArrival} from '../taoyuan-plan.js';
import {rangePin} from '../range/plan.js';
import {stock} from '../library.js';
import {className,rooms,meetings} from './campus.js';
import {loadShots,keepShots,pictureKey} from './album.js';
import {brief,transact,mealPrices,basketCost,weekDay,time,minute} from './model.js';
import {btn,title,esc,act,pair,panel,group,tag,hint,line,icon,detail,skyline} from './ui.js';

export function destinationsFor(places){
  const find=name=>places.find(p=>p[0]===name);
  return {...destinations,academy:academyArrival,library:libraryDoor,dining:diningDoor,hubin:hubinDoor,
    gym:gymDoor,training:find('体育馆南广场')||gymDoor,bingwen:bingwenArrival,pool:poolDoor,theatre:theatreDoor,lecture:lectureDoor,store:storeDoor,
    lake:find('至善亭'),bridge:find('樱庭连桥'),gate:find('南门'),range:rangePin};
}
// Accessible positions on the customer side of the counters, in room coordinates.
const counters={
  canteen:['canteen',[-2.75,-9.35,0],'桃北一楼 · 基本大伙'],
  flavour:['dining',[-13.75,-9.35,0],'桃北二楼 · 风味窗口'],
  lake:['hubin',[-5.1,-6.76,0],'湖滨餐厅 · 智慧自选'],
  shelf:['store',[-6.23,.51,Math.PI/2],'橘园超市 · 文具纸品'],
  checkout:['store',[7.5,4.68,Math.PI],'橘园超市 · 收银台'],
  tray:['canteen',[-4.26,11.45,Math.PI],'桃北一楼 · 归还餐盘'],
  lakeTray:['hubin',[5.77,9.28,Math.PI],'湖滨餐厅 · 归还餐盘']
};
export function services(ctx,ui){
  const {state,social,save,sounds,bus,warp,notify}=ctx,p=state.handset,t=state.term;
  const distance=(x,z)=>Math.round(Math.hypot(x-state.pos[0],z-state.pos[1]));
  const nearby=v=>v.stops.reduce((n,s,i)=>distance(s.x,s.z)<distance(v.stops[n].x,v.stops[n].z)?i:n,0);
  const data=v=>v.parked>=0?'停靠 · '+v.stops[v.parked].label:'开往 · '+v.stops[v.next].label;
  function transit(){
    const rows=bus.fleet.map((v,i)=>{
      const r=v.line,near=v.stops[nearby(v)];
      return btn('line:'+i,`<div class="h-route"><div><b style="background:${r.color}">${r.number}</b><strong>${esc(r.name)}</strong>${icon('ChevronRight')}</div>
        <span>${icon('BusFront')}${esc(data(v))}</span>
        <small>最近站　${esc(near.label)} · ${distance(near.x,near.z)} m　　 ${r.loop?'环线':'双向'}</small></div>`,'h-routeBtn');
    }).join('');
    return title('校园接驳车',tag('游戏内车辆','BusFront'))+rows+act('transit','在地图上看线路','Map')+
      hint('站点和车辆位置来自当前存档。打开手机时校园暂停，收起后继续行驶。');
  }
  function route(i,a,b){
    const v=bus.fleet[i],r=v.line,from=a==null?nearby(v):+a,to=b==null?(from+1)%v.stops.length:+b;
    const picker=(label,f,n)=>`<label>${esc(label)}<select data-field="${f}" aria-label="${esc(label)}">${v.stops.map((s,j)=>`<option value="${j}" ${n===j?'selected':''} ${f==='to'&&j===from?'disabled':''}>${esc(s.label)}</option>`).join('')}</select></label>`;
    return detail(r.number+'   ·   '+(r.loop?'环线':'双向'),r.name,data(v))+
      panel(`<div class="h-pickers">${picker('上车站','from',from)}${picker('下车站','to',to)}</div>`)+
      act(`take:${i}:${from}:${to}`,'上车去'+v.stops[to].label,'BusFront','major')+
      title('沿线站点',tag('点站名选终点'))+
      panel(`<div class="h-stops" style="--line:${r.color}">${v.stops.map((s,j)=>{
        const note=[v.parked===j?'停靠':v.parked<0&&v.next===j?'下一站':'',j===from?'上车':j===to?'下车':''].filter(Boolean).join(' · ');
        return btn('line:'+i+':'+from+':'+j,`<i></i><span class="h-grow">${esc(s.label)}</span><small>${esc(note)}</small>`,'',j===from?'disabled':`aria-pressed="${j===to}"`);
      }).join('')}</div>`);
  }
  function wallet(){
    return `<div class="h-pass">${skyline(ui.night())}<div>${icon('CreditCard')}校园卡　·　游戏内</div>
      <small>可用余额</small><strong><span>¥</span> ${p.balance.toFixed(2)}</strong><b>${esc(social.name())}　/　${className} 班</b></div>`+
      pair(act('recharge','模拟充值','Plus','major'),act('meals','用餐与购物','Utensils'))+
      title('最近收支',tag('虚拟余额'))+panel(p.ledger.length?p.ledger.map(l=>
        `<div class="h-line">${l.value>0?icon('Plus'):icon('ReceiptText')}<span class="h-grow"><b>${esc(l.item)}</b><small>${esc(l.stamp)}</small></span><b>${l.value>0?'+':''}${l.value.toFixed(2)}</b></div>`).join(''):hint('开卡赠送 120 元游戏余额。去食堂取餐，或在橘园超市结账，收支就会显示在这里。'))+
      hint('单机道具，余额可免费补充。不能用于现实支付或身份验证。');
  }
  function meals(){
    const shops=[['dining','桃园北食堂','一楼基本大伙 · 二楼风味餐厅'],['hubin','湖滨餐厅','智慧自选 · 靠窗用餐'],['store','橘园超市',t.basket?.length?'购物篮 '+t.basket.length+' 件 · ¥'+basketCost(t.basket):'零食、日用品与文具']];
    return detail('校园卡 · 可用 ¥'+p.balance.toFixed(2),t.meal?'餐盘里有'+t.meal:'这顿吃点什么？',t.meal?'找个位子坐下吃，吃完到回收台归还餐盘。':'到窗口挑餐，校园卡自动结算。')+
      (t.meal?act('counter:'+(state.interior?.id==='hubin'?'lakeTray':'tray'),'前往回收台','Utensils'):
        group('到窗口点餐',line('counter:canteen','桃北一楼 · 基本大伙','番茄炒蛋　时蔬饭　红烧肉饭','Utensils','到窗口',3),
          line('counter:flavour','桃北二楼 · 风味窗口','小馄饨　牛肉面　鸡排饭','Utensils','到窗口',4),
          line('counter:lake','湖滨餐厅 · 智慧自选','番茄炒蛋　时蔬饭　红烧肉饭','Utensils','到窗口',0)))+
      group('来窗口帮厨',line('canteenRush','桃北午高峰','帮同学做一份热饭 · 不扣余额','Utensils','开火',4))+
      group('橘园超市',line('counter:shelf','文具纸品','方格本　黑色中性笔　便签纸','ShoppingBag','去货架',2),
        t.basket.length?line('counter:checkout','收银台',t.basket.length+' 件 · ¥'+basketCost(t.basket),'ReceiptText','去结账',3):'')+
      group('自己逛逛',...shops.map(([key,n,note],i)=>line('go:'+key,n,note,i===2?'ShoppingBag':'Utensils','前往',i+1)))+
      group('食堂参考价 · 游戏内',`<div class="h-menu">${Object.entries(mealPrices).map(([food,n])=>`<span>${food}<b>¥${n}</b></span>`).join('')}</div>`)+
      act('card','查看校园卡','CreditCard');
  }
  function library(){
    const b=stock[t.loan],held=p.study===1;
    return detail('李文正图书馆 · B303','西窗阅览区',held?'已经留了一个靠窗阅读位。到三楼西窗的沙发坐下，自动签到。':p.study===2?'上一次预约已经到座。想再挑个靠湖的位置吗？':'预约一个西窗阅读位。靠窗坐下后，就能开始读借来的书。',tag(held?'待到座':p.study===2?'已签到':'可预约','Armchair'))+
      (held?pair(act('window','前往西窗','Navigation','major'),act('reserve','取消预约','X')):act('reserve','预约西窗阅读位','CalendarCheck2','major'))+
      group('我的借阅',line('loan',b?'《'+b[0]+'》':'暂无借阅',b?'在借 · 去服务台归还':'去二楼服务台选书','BookOpen','前往',2))+
      title('馆藏小辑')+panel(stock.map(([name,category],i)=>line('book:'+i,name,category,'BookMarked',i===t.loan?'在借':'',i)).join(''))+
      act('cinema','去追光剧场看场电影','MonitorPlay');
  }
  function explore(){
    const open=Object.entries(ui.pins).filter(([,v])=>v).map(([k,[name,x,z]])=>({id:k,label:name,meters:distance(x,z)})).sort((a,b)=>a.meters-b.meters);
    return pair(act('atlas','校园地图','Map','major'),act('blink','自由瞬移','Navigation'))+
      title('从近到远',tag('直线距离'))+panel(open.map(({id,label,meters})=>line('site:'+id,label,meters+' m','MapPin','',1)).join(''));
  }

  // Keep JPEG thumbnails out of the game save (the macOS bridge limits its
  // JSON to 512 KiB). A denied storage write leaves the session gallery usable.
  const albumKey=ctx.key+'-handset-photos-v1';
  const nativeAlbum=Array.isArray(window.offlineAlbum)&&window.webkit?.messageHandlers?.campus;
  let shots;
  function album(){
    if(shots)return shots;
    try{
      const a=nativeAlbum?window.offlineAlbum:JSON.parse(localStorage.getItem(albumKey));
      shots=loadShots(a,true);
    }catch{shots=[]}
    return shots;
  }
  function findPhoto(key){
    return key?album().find(item=>pictureKey(item)===key):null;
  }
  function preview(key){
    const item=findPhoto(key);
    return item?btn('photo:'+key,`<img src="${item.url}" alt=""><span>${esc(item.caption)} ${icon('ChevronRight')}</span>`,'h-shot'):'';
  }
  function snapshot(canvas,portrait=null){
    const m=!portrait&&ui.scene.dialog.open&&p.meet;
    const current=portrait&&state.catBook?.pages?.[portrait.index];
    let photoId,updated;
    try{
      const out=document.createElement('canvas'),s=560/Math.max(canvas.width,canvas.height);
      out.width=Math.round(canvas.width*s);out.height=Math.round(canvas.height*s);
      out.getContext('2d').drawImage(canvas,0,0,out.width,out.height);
      const caption=current||portrait?.sport?portrait.caption:m?meetings[m.id].title+' · '+rooms[m.place].short+' '+time(m.at):
        brief(t)+' · '+weekDay(p.day)+' '+time(minute(state.hour))+'  '+document.getElementById('area').textContent.slice(0,28);
      let url=out.toDataURL('image/jpeg',.8);
      if(url.length>=180000)url=out.toDataURL('image/jpeg',.55);
      const [shot]=loadShots([{url,caption}]);
      if(!shot)return null;
      photoId=pictureKey(shot);
      const pins=state.catBook?.pages.map(a=>a===current?photoId:a.picture);
      updated=keepShots([shot,...album()],m?{...p,meet:{...m,photo:photoId}}:p,pins);
    }catch{return null}
    try{
      if(nativeAlbum)nativeAlbum.postMessage({type:'album',items:updated});
      else localStorage.setItem(albumKey,JSON.stringify(updated));
      shots=updated;
      if(m)m.photo=photoId;
      if(current)current.picture=photoId;
      return true;
    }catch{return false}
  }
  function picture(key){
    const item=findPhoto(key);
    if(!item)return hint('这张照片已不在本机相册中。')+act('album','打开相册','Images');
    const shared=p.sharedPhoto===key;
    return `<img class="h-photo" src="${item.url}" alt="校园实拍">`+hint(item.caption)+
      (shared?pair(act('thread','查看班群','MessagesSquare','major'),act('unshare','撤回照片','RotateCcw')):
        act('share:'+key,findPhoto(p.sharedPhoto)?'替换班群照片':'发到班级群','Send','major'))+
      hint('只在游戏班群展示一张照片。同学的回复和照片都留在本机。');
  }
  function page(key,v,w,u){
    switch(key){
      case 'sports':return detail('九龙湖 · 运动场馆','今天去哪儿运动？','从手机直接到场，也可以先在地图上标好入口。')+
        group('室内场馆',line('sport:pool','九龙湖游泳馆','池畔入水 · 十条泳道','Trophy','进馆',1),
          line('sport:arena','九龙湖体育馆','主赛场 · 场边与看台','Flag','进馆',3))+
        group('校园运动',line('party:basket','篮球 1 对 1','半场练习 · 人机对抗','Trophy','选场地',2),
          line('party:rush','早八冲刺','桃园到纪忠楼 · 竞速与收集','Flag','选路线',3),
          line('canteenRush','桃北午高峰','桃北 · 双锅出餐挑战','Utensils','去帮厨',4),
          line('angling','湖畔垂钓','九龙湖 · 游鱼志与限时赛','Fish','去钓鱼',0),
          line('disc','飞盘接力','中央大草坪 · 传接和连击','Disc3','去接力',0),
          line('kite','风起九龙湖','中央大草坪 · 工坊与放飞','Wind','放风筝',2),
          line('site:range','桃园射箭场','反曲弓 · 运动手枪','MapPin','前往',1))+
        group('门口集合',line('pin:pool','游泳馆正门','在地图上标记集合点','MapPin'),
          line('pin:gym','体育馆主馆南门','在地图上标记集合点','MapPin'))+
        act('schedule','查看体育课安排','CalendarDays');
      case 'bus':return transit();
      case 'line':return route(+v,w,u);
      case 'card':return wallet();
      case 'recharge':return detail('虚拟余额 · ¥'+p.balance.toFixed(2),'模拟充值','只在游戏里增加余额，选择后直接到账。')+
        pair(...[20,50,100].map(n=>act('fund:'+n,'¥'+n,'Plus')))+act('back','先不充','ChevronLeft');
      case 'meals':return meals();
      case 'lib':return library();
      case 'book':{const [name,c,s]=stock[+v];return detail(c,'《'+name+'》',s)+act('loan','前往借阅台','LibraryBig','major')}
      case 'explore':return explore();
      case 'site':return detail('校园地图 · 九龙湖',ui.pins[v][0],'标记后跟着地图走，也可以直接前往。')+pair(act('pin:'+v,'标记','MapPin'),act('go:'+v,'快速前往','Navigation','major'));
      case 'album':return title('校园相册',tag('最近六张'))+pair(act('snap','拍下眼前','Camera','major'),act('duoAlbum','双人相册','Images'))+
        (album().length?`<div class="h-photos">${album().slice(0,6).map(item=>btn('photo:'+pictureKey(item),`<img src="${item.url}" alt=""><small>${esc(item.caption)}</small>`)).join('')}</div>`:hint('用手机拍下当前镜头，或用游戏相机保存原图，这里会留下缩略图。'))+
        hint('相册展示最近六张。每场班会留存一张现场照，另可在游戏班群里展示一张。');
      case 'photo':return picture(v);
    }
  }
  function run(action,v,w,u){
    switch(action){
      case 'counter':{
        const [id,pos,label]=counters[v];
        ui.leave(()=>{if(!warp(id,pos))return false;notify(label);return true});break;
      }
      case 'sport':if(['pool','arena'].includes(v))ui.leave(()=>warp(v));break;
      case 'share':if(findPhoto(v)){p.sharedPhoto=v;save();sounds.confirm();ui.to('thread');ui.refresh('top');ui.toast('已发到游戏班群')}break;
      case 'unshare':p.sharedPhoto='';save();ui.refresh('top');ui.toast('班群照片已撤回');break;
      case 'snap':ui.leave(()=>{const ok=ctx.capture(true);notify(ok===null?'未能拍下，请重试':ok?'已收入校园相册':'仅在本次游戏保留缩略图')});break;
      case 'duoAlbum':ui.leave(()=>social.album());break;
      case 'take':ui.leave(()=>ctx.ride({line:+v,from:+w,to:+u}));break;
      case 'line':ui.to([action,v,w,u].filter(a=>a!=null).join(':'),ui.current()==='line');break;
      case 'fund':if([20,50,100].includes(+v)&&transact(state,'模拟充值',+v)){save();sounds.confirm();ui.back();ui.toast('游戏余额 +¥'+v)}else ui.toast('当前余额已达上限');break;
      case 'reserve':p.study=p.study===1?0:1;save();ui.refresh();ui.toast(p.study?'已预约 · 三楼 B303':'预约已取消');break;
      case 'window':case 'loan':case 'cinema':
        ui.leave(()=>{
          const loan=action==='loan';
          if(!warp(loan?'library':'reading',loan?[-7.7,-.85,0]:action==='cinema'?[-8.47,-7.22,0]:[-15.0,0,Math.PI/2]))return false;
          notify(loan?'和服务台互动借阅':action==='cinema'?'追光剧场 · 互动开始放映':'西窗阅读位 · 坐下签到');return true;
        });break;
      case 'atlas':case 'transit':ui.leave(()=>ctx.map.open(action==='transit'?'transit':'landmarks'));break;
      case 'blink':ui.leave(()=>ctx.blink.open());break;
      case 'go':ui.leave(()=>{const point=ui.pins[v];if(!point||!ctx.go(point))return false;state.pin=null;save();notify('已到达 · '+point[0]);return true});break;
      case 'pin':ui.pin(ui.pins[v]);break;
      default:return false;
    }
    return true;
  }
  function change(field,n,route){
    const [,i,a,b]=route.split(':'),v=bus.fleet[+i],from=a==null?nearby(v):+a,to=b==null?(from+1)%v.stops.length:+b;
    ui.to('line:'+i+':'+(field==='from'?n:from)+':'+(field==='to'?n:to===n?(n+1)%v.stops.length:to),true);
  }
  return {page,run,change,snapshot,preview,findPhoto};
}
