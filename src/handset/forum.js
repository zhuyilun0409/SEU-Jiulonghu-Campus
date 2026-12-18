import * as T from 'three';
import {plans} from '../term-plan.js';
import {clean,weekDay,time,minute} from './model.js';
import {namesFor} from '../identity.js';
import {tag,title,act,panel,line,hint,btn,icon,chat,when} from './ui.js';

const threads=[
  ['失物招领','方也','谁见到过一本橙色封皮的速写本？','昨晚在李文正图书馆三楼画桥，出门时只装了笔。封皮贴了白色的小船，夹着一张画了一半的地图。','林栀','你昨天坐西窗那张红沙发，是不是落在旁边的圆桌上了？'],
  ['自习搭子','何畅','想找张能把地图铺开的桌子','小组里有三个人想一起改图纸。普通教室的排桌太窄了，求推荐。','阿禾','教一 109 进门那张圆桌中间没有屏幕。借用之前记得先查课表。','rooms','查教一的空教室'],
  ['食堂','周沅','下了晚课还想来一碗小馄饨','我只认得桃北一楼，哪位带个路？','陈屿','到二楼风味窗口就能看到。下次我把那几级楼梯也画上。','meals','去翻翻菜单'],
  ['球场','陈屿','有空来体育馆踩个点吗？','周末想约班里的人打球，拿不准看台从哪边上，先去主馆转转。','方也','从南门进，记一下集合点，到时候我带迟到的同学过去。','sports','体育馆和泳池']
];
const labels=['寻物中','我去看看','已拾到','已归还'];
const task=['有人在寻找速写本','西窗红沙发旁的圆桌','交到二楼借阅台','方也领回了速写本'];

function sketchbook(){
  const group=new T.Group(),g=new T.BoxGeometry();
  function box(x,y,z,w,h,d,color){
    const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color}));
    mesh.scale.set(w,h,d);mesh.position.set(x,y,z);group.add(mesh);return mesh;
  }
  box(0,0,0,.233,.025,.175,0xf0d6a5);
  for(const y of [-.014,.014])box(0,y,0,.244,.005,.182,0xe77624);
  box(-.119,0,0,.01,.033,.182,0xb94f15);
  box(.095,.018,0,.009,.003,.184,0x8f2d12);
  box(.037,.017,.096,.024,.002,.021,0xffe49a);
  box(-.016,.018,.011,.08,.002,.008,0xfffcee);
  for(const [w,h,x] of [[.028,.044,-.032],[.021,.037,-.001]]){
    const sail=new T.Shape();sail.moveTo(0,0);sail.lineTo(w,0);sail.lineTo(w,h);
    const mesh=new T.Mesh(new T.ShapeGeometry(sail),new T.MeshBasicMaterial({color:0xfffada}));
    mesh.position.set(x-w/2,.019,0);mesh.rotation.x=-Math.PI/2;group.add(mesh);
  }
  const mark=new T.Mesh(new T.OctahedronGeometry(.068),new T.MeshBasicMaterial({color:0xffc85f,transparent:true,opacity:.95}));
  mark.scale.y=1.63;group.add(mark);group.name='方也的速写本';
  group.rotation.y=.45;group.position.set(plans.reading.x-16.81,.735,-.98);
  return {group,mark};
}
export function bulletinBoard(ctx,ui){
  const names=namesFor(ctx.state.profile);
  const {state,save,foot,warp,notify,sounds}=ctx,p=state.handset;
  let prop;
  function frame(t){
    const visible=p.lost===1&&state.interior?.id==='reading';
    if(!visible){if(prop?.group.parent)prop.group.removeFromParent();return}
    prop??=sketchbook();
    if(!prop.group.parent)ctx.hall.scene.add(prop.group);
    prop.mark.position.y=.29+.044*Math.sin(t*2.7);prop.mark.rotation.y=t*2;
  }
  function near(){
    if(p.lost===1&&state.interior?.id==='reading'&&Math.hypot(foot.x-plans.reading.x+16.81,foot.z+.98)<2.05)return '拾起橙色速写本';
    if(p.lost===2&&state.interior?.id==='library'&&Math.hypot(foot.x-plans.library.x+7.7,foot.z+1.05)<2.45)return '把速写本交给服务台';
    return '';
  }
  function collect(){
    if(!near())return;
    p.lost++;sounds.success();save();ui.open('post:0');
  }
  function list(){
    return title('虎踞龙蟠',tag('游戏论坛'))+
      panel(...threads.map(([area,author,name],i)=>line('post:'+i,name,area+' · '+author,i?'MessageSquareText':'BookHeart',i===0?labels[p.lost]:'',i?i:3)))+
      hint('这里是离线剧情。回帖只留在当前存档里。');
  }
  function post(i){
    const [area,author,name,body,person,reply,link,verb]=threads[i];
    return `<article class="h-post">${tag(area)}<small>${author}</small><b>${name}</b><p>${body}</p></article>`+
      chat(person,reply,i+1)+
      (i===0&&p.lost?chat('我','我去西窗找找。',0,true):'')+
      (i===0&&p.lost>=2?chat('我','是白色小船贴纸，找到了！我送去二楼服务台。',0,true):'')+
      (i===0&&p.lost===3?chat(author,'领到啦，谢谢班长！翻开最后一页看，画上那座桥现在终于接到了岸边。',3):'')+
      p.replies.filter(r=>r.thread===i).map(r=>when(names[r.by]+'　'+r.stamp)+chat(names[r.by],r.text,0,r.by===state.gender)).join('')+
      (i===0?title(task[p.lost],tag(labels[p.lost]))+[
        act('accept','回帖，帮忙找找','BookHeart','major'),
        act('trace','去三楼西窗找找','MapPin','major'),
        act('trace','送到二楼服务台','Navigation','major'),
        act('lib','翻翻图书馆的小辑','LibraryBig')
      ][p.lost]:act(link,verb,'ArrowRight','major'))+
      panel(`<form id="hReply" class="h-compose"><input name="reply" aria-label="回帖内容" placeholder="写下回复，仅游戏可见" maxlength="64" autocomplete="off" required>${btn('reply:'+i,icon('Send'),'h-more','aria-label="发送回复"')}</form>`);
  }
  function run(k,i){
    switch(k){
      case 'accept':
        if(!p.lost){p.lost=1;save();ui.refresh('bottom');sounds.confirm()}break;
      case 'trace':
        if(![1,2].includes(p.lost))break;
        ui.leave(()=>{
          const found=p.lost===2;
          if(!warp(found?'library':'reading',found?[-7.7,-.85,0]:[-15.23,-.095,1.39]))return false;
          notify(found?'交到二楼服务台':'看看红沙发旁边的圆桌');return true;
        });break;
      case 'reply':{
        const value=clean(document.querySelector('#hReply input')?.value,64);
        if(!value){ui.toast('写点内容再回复吧');break}
        p.replies.push({thread:+i,text:value,by:state.gender,stamp:weekDay(p.day)+' '+time(minute(state.hour))});
        p.replies=p.replies.slice(-12);save();sounds.confirm();ui.refresh('bottom');break;
      }
      default:return false;
    }
    return true;
  }
  return {frame,near,collect,run,page(key,i){if(key==='post')return post(+i);if(key==='forum')return list()}};
}
