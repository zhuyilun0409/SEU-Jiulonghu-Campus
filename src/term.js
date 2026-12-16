import {destinations,plans,lessons} from './term-plan.js';
import {restoreYear} from './year-plan.js';
import {events} from './year-activities.js';
import {venue} from './year-courses.js';
import {chapterStudio} from './year-art.js';
import {journalUI} from './term-journal.js';
import {outdoorSigns,reception} from './term-art.js';
import {teachingOne} from './teaching-one.js';
import {peachC} from './peach-c.js';
export {installJournal} from './term-journal.js';

const $=id=>document.getElementById(id);
const labels={welcome:'与迎新志愿者交谈',teaching:'进入教一',dorm:'桃八 C · 上三楼',suite:'用钥匙打开 C310',
  locked:'查看 C310 门牌',corridor:'回到三层走廊',exitDorm:'下楼回中庭',exitClass:'走出教一',exitLecture:'离开教室',up:'上二楼 · 211',down:'下楼 · 103 / 109',
  unpack:'收拾行李',desk:'查看室友便签',machine:'买杯咖啡',lamp:'开关台灯',balcony:'在阳台歇一会儿'};
export function restoreTerm(saved,current='male'){
  const ids=(values)=>lessons.map((_,i)=>i).filter(i=>Array.isArray(values)&&values.includes(i));
  const notes=ids(saved?.notes);
  const resident=['male','female'].includes(saved?.resident)?saved.resident:current;
  return {year:restoreYear(saved?.year,events),resident,stage:[0,1,2,3].includes(saved?.stage)?saved.stage:0,selected:[0,1,2].includes(saved?.selected)?saved.selected:0,
    notes,reviewed:ids(saved?.reviewed).filter(i=>notes.includes(i)),lamp:saved?.lamp!==false};
}
function drawRoom(p,id,yaw,lesson){
  const k=plans[id],x=p.x-k.x,z=p.z,course=id==='classroom',up=id==='exam'||course,classroom=up||id==='teaching',suite=id==='suite';
  $('area').textContent=classroom?(z>4.3?'教学楼走廊':course&&lesson?venue(lesson):up?'211 · 英语':x<0?'103 · 微积分':'109 · 线性代数'):suite?(z< -2.91?'阳台':'四人寝室'):'C 区走廊';
  const c=$('mini').getContext('2d');c.fillStyle='#162f32';c.fillRect(0,0,360,360);
  function rect(a,b,w,h,label,color='#42766c'){
    c.fillStyle=color;c.fillRect(a,b,w,h);c.fillStyle='#fff4db';c.font='bold 22px system-ui';c.textAlign='center';c.fillText(label,a+w/2,b+h/2+8,w-4);
  }
  let u,v;
  if(classroom){
    if(up)rect(86,68,188,131,course&&lesson?venue(lesson).slice(-10):'211');else{rect(28,68,149,131,'103');rect(183,68,149,131,'109','#41647c')}
    rect(up?86:28,205,up?188:304,52,course?'出口':up?'下楼':'二楼      出口      咖啡','#885c42');
    u=180+x*(up?11.7:10.8);v=157+z*11.6;
  }else if(suite){
    rect(94,52,172,58,'阳台');rect(94,114,172,191,'');
    for(const a of [94,222])for(const b of [128,206])rect(a,b,44,72,'床','#997450');
    u=180+x*34;v=199+z*25;
  }else{
    for(let i=-2;i<=2;i++)rect(153+i*58,107,54,57,''+(310+i),i?'#527577':'#aa653b');
    rect(34,172,292,64,'');u=180+14.4*x;v=204+17*z;
  }
  c.save();c.translate(u,v);c.rotate(-yaw);c.fillStyle='#ffdc8a';c.strokeStyle='#1b363b';c.lineWidth=3;
  c.beginPath();c.moveTo(0,-16);c.lineTo(12,11);c.lineTo(0,6);c.lineTo(-12,11);c.closePath();c.fill();c.stroke();c.restore();
  c.fillStyle='#f5ead6';c.font='600 19px system-ui';c.textAlign='center';
  if(!suite)c.fillText(classroom?k.title:'← 下楼     桃八 C',180,281);
}

export function schoolLife(ctx){
  const {original,scene,actor,world,seats,state,sounds,save,contactShadow,ground,enter,leave,notify,porch}=ctx;
  const journal=journalUI(ctx),rooms=new Map(),outdoors=outdoorSigns(scene,world,ground);
  const progress=state.term,place=$('place').querySelector('span'),leaveText=$('academyLeave').lastChild;
  const overlay=$('quest'),name=$('questName'),chapter=$('questChapter'),distance=$('questDistance');
  const year=journal.year,art=chapterStudio(ctx,year);
  let id=null,checkIn;
  function useScene(on){
    id=null;delete state.interior;delete state.academy;original.useScene(on);leaveText.nodeValue='离开健雄书院';
    if(on&&!checkIn){checkIn=reception(original.room.scene,world);world.step()}
  }
  function load(next){
    if(!rooms.has(next)){
      const create=['teaching','exam','classroom'].includes(next)?teachingOne:peachC;
      const room=create(world,seats,next);room.shadow=contactShadow(room.scene);rooms.set(next,room);
    }
    id=next;delete state.academy;rooms.get(id).scene.add(actor.root);
    document.body.classList.add('jx-inside');place.textContent=id==='classroom'&&year.lesson()?venue(year.lesson())+' · 课堂':plans[id].title;
    leaveText.nodeValue=id==='classroom'?'离开教室':['teaching','exam'].includes(id)?'离开教一':'离开桃八 C';
    for(const key of ['target','mentorTag','academyUse','board'])$(key).hidden=true;
  }
  function action(p){
    const story=year.near(p,id);
    if(story)return story;
    if(original.active)return original.action(p);
    if(!id){
      if(p.y<.72)for(const [key,[,x,z]] of Object.entries(destinations)){
        if(Math.hypot(p.x-x,p.z-z)<(key==='welcome'?2.37:3.36))return key;
      }
      return original.action(p);
    }
    const x=p.x-plans[id].x,z=p.z;
    if(id==='corridor'){
      if(Math.abs(x)<1.52&&z<.91)return progress.stage>=2?'suite':'locked';
      if(x< -8.14)return 'exitDorm';
    }else if(id==='suite'){
      if(z>3.29&&Math.abs(x)<.819)return 'corridor';
      if(z>2.32&&x<.69)return progress.stage===2?'unpack':'desk';
      if(z>2.264&&x>.85)return 'lamp';
      if(z< -3.7)return 'balcony';
    }else if(id==='exam'||id==='classroom'){
      if(z>6.62&&Math.abs(x)<1.67)return id==='exam'?'down':'exitLecture';
    }else if(z>5.04){
      if(Math.abs(x+6)<1.42)return 'up';
      if(Math.abs(x-5.5)<1.21)return 'machine';
      if(Math.abs(x)<1.55&&z>6.82)return 'exitClass';
    }
    return '';
  }
  function interact(opt){
    if(year.interact(opt))return true;
    if(!labels[opt])return false;
    if(opt==='welcome')journal.welcome();
    else if(opt==='teaching')enter('teaching');
    else if(opt==='exitDorm'||opt==='exitClass'||opt==='exitLecture')leave();
    else if(opt==='up')enter('exam');
    else if(opt==='down')enter('teaching',[-6,6,0]);
    else if(opt==='dorm')enter('corridor');
    else if(opt==='locked')journal.say('C310  /  门锁着','先到健雄书院内的 JH01 班报到席，找林老师领取钥匙。',[...journal.links(porch),['回走廊',journal.close]]);
    else if(opt==='suite')enter('suite');
    else if(opt==='corridor')enter('corridor',[0,.16,Math.PI/2]);
    else if(opt==='unpack')journal.unpack();
    else if(opt==='desk')journal.open();
    else if(opt==='lamp'){progress.lamp=!progress.lamp;sounds.confirm();notify(progress.lamp?'台灯亮了':'台灯已关闭');save()}
    else if(opt==='balcony')journal.say('晚风从桃园吹来','隔壁阳台上传来收衣架的声音。再歇一会儿，还是回去写笔记？',[
      ['等到傍晚',()=>{state.hour=18.25;journal.close();save()}],['回去吧',journal.close]
    ],'桃八 C310　 /　 阳台');
    return true;
  }
  function hint(p,t,opt){
    const special=year.label(opt);
    if(!id)original.hint(p,t,labels[opt]||special?'':opt);
    if(opt==='mentor'&&progress.stage<2)$('academyLabel').textContent='找林老师报到';
    const label=special||labels[opt]||(id&&opt==='dismount'?'下车步行':'');
    if(!id&&!label)return;
    $('academyUse').hidden=!label||original.busy;
    if(label&&$('academyLabel').textContent!==label)$('academyLabel').textContent=label;
  }
  function frame(p,t,seat,hidden,frames){
    outdoors(p,t,!!id||original.active);
    if(original.active)checkIn(progress.stage>=2);
    art.update(p,t,id);
    overlay.hidden=!!seat||hidden;
    if(frames%6||overlay.hidden)return;
    const stage=progress.stage;
    let s='开学第一天　/　0'+(stage+1)+' · 03';
    let title=['找迎新志愿者小程','前往健雄书院报到','入住桃八 C310'][stage];
    if(original.active&&stage<2)title='到 JH01 班报到席';
    if(id==='corridor'&&stage===2)title='找到中间的 C310';
    if(id==='suite'&&stage===2)title='收好门边的行李';
    if(id==='teaching')title='左侧 103　右侧 109';
    if(id==='exam')title='211　英语分级练习';
    if(stage===3)[s,title]=year.title(id);
    if(chapter.textContent!==s)chapter.textContent=s;
    if(name.textContent!==title)name.textContent=title;
    const [,x,z]=journal.nextPlace();
    const meters=id||original.active||stage===3&&['holiday','done'].includes(progress.year.phase)?'':Math.round(Math.hypot(p.x-x,p.z-z))+' m';
    if(distance.textContent!==meters)distance.textContent=meters;
  }
  function complete(i,review){
    const list=review?progress.reviewed:progress.notes;
    if(!list.includes(i))list.push(i);
    progress.selected=i;save();sounds.success();
  }
  return {load,useScene,action,interact,hint,frame,complete,year,view:art.view,mentor:journal.mentor,journal:journal.open,
    switchRoom:original.switchRoom,step:original.step,
    draw(p){if(id)drawRoom(p,id,state.yaw,year.lesson());else original.draw(p)},
    get outside(){return id==='classroom'?year.outside():id?plans[id].outside:porch},get room(){return id?rooms.get(id):original.room},
    get scene(){return id?rooms.get(id).scene:original.scene},get active(){return !!id||original.active},get busy(){return original.busy}};
}
