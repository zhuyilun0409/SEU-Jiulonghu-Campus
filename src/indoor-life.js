import * as T from 'three';
import {deskPose} from './indoor-pose.js';
import {notebook,ceramic,laptop,group,guide,chapters,mealTray} from './indoor-props.js';
import {studyPartner} from './songfeng.js';
import {origin} from './academy-kit.js';
import {lessons} from './term-plan.js';

const $=id=>document.getElementById(id);
const V=(...p)=>new T.Vector3(...p),up=V(0,1,0);
const {smoothstep:ease,lerp,clamp}=T.MathUtils;
const sin=Math.sin,pi=Math.PI;
const pulse=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d));
export const seatLabels={reading:'坐下阅读',study:'坐下自习',meeting:'参加小组会',coffee:'坐下喝咖啡',lakeCoffee:'坐下喝咖啡',tea:'坐下品茶',meal:'入座'};
const subjects=['微积分','电磁学','线性代数','英语'];
for(const [i,l] of lessons.entries())seatLabels['lesson'+i]='入座 · '+l.name;
const choices=[['南门','东门'],['带队讲解','拍照记录']];
function say(el,value){if(el.textContent!==value)el.textContent=value}

function studyScene(parent,sounds,state,school){
  const {nib,write}=notebook(parent);
  let page,elapsed,turn,review;
  return {
    reset(){page=lessons[state.term.selected].page;elapsed=0;turn=-1;review=false},
    act(){if(turn<0){turn=0;sounds.paper()}},
    update(dt,t,hero,w,hud){
      if(turn>=0){
        turn+=dt;
        if(turn>=1.33){page++;elapsed=0;turn=-1;review=false}
      }else if(t>.65)elapsed+=dt;
      const flip=ease(turn,.29,.99),reach=pulse(turn,0,.29,.91,1.33);
      const progress=Math.min(1,elapsed/12),stop=ease(progress,.975,1);
      const nibPoint=write(page,progress,flip);
      const lift=stop*.022;
      nibPoint.y+=lift;
      const park=V(.228,.786,-.547);
      nib.position.copy(nibPoint).lerp(park,reach);
      nib.position.y+=sin(pi*reach)*.033;
      nib.rotation.x=.42+reach*1.15;nib.rotation.z=-.47+.39*reach;
      hero.posture(w,-.244+.012*sin(2*t)+.077*stop,-.394+.018*sin(t*1.6)+.142*stop,
        -.12-.104*sin(progress*8*pi)+reach*.38*flip);
      const grip=nibPoint.clone().add(V(.112,.048,.053));
      const start=V(.133,.841,-.381);
      const putDown=ease(turn,0,.221),pickUp=ease(turn,1.02,1.33);
      const sweep=V(.181*Math.cos(pi*flip)+.076,.845+.179*sin(pi*flip),-.354);
      hero.right(grip.lerp(start,putDown).lerp(sweep,reach).lerp(start,pickUp),[.8-reach*.63,.96-reach*.7,1.01-reach*.69,1.1-reach*.7],2.28-.14*reach,-.14,.75-.68*reach,null,0,1-reach);
      hero.left(V(-.196,.819+.01*reach,-.353),.115,1.98,-.097,.047);
      const i=lessons.findIndex(l=>l.page===page%4),known=state.term.notes.includes(i);
      if(known&&progress===1&&!review){school.complete(i,true);review=true}
      hud((known?'课后复习':'自习')+'  /  '+subjects[page%4]+'　·　第 '+(page+1)+' 页',
        turn>=0?'翻到下一页…':stop===1?review?'这页记完了，复习已记录。':'这页记完了，翻页继续吧。':'正在整理课堂笔记','翻页',progress,turn>=0);
    }
  };
}
function lessonScene(parent,sounds,i,school){
  const lesson=lessons[i],{nib,write}=notebook(parent),title='教一 '+lesson.room+'   /   '+lesson.name;
  let stage,elapsed,wrong;
  function next(value){stage=value;elapsed=0}
  return {
    reset(){next('listen');wrong=false},
    act(second){
      if(stage==='listen'||stage==='retry'){
        if(second){next('hint');return}
        next('question');sounds.paper();
      }else if(stage==='hint')next('question');
      else if(stage==='question'){
        wrong=Number(second)!==lesson.right;next('answer');
      }else if(stage==='done')next('listen');
    },
    update(dt,t,hero,w,hud){
      elapsed+=dt;
      if(stage==='answer'&&elapsed>1.28){next(wrong?'retry':'writing');if(!wrong)sounds.paper()}
      if(stage==='writing'&&elapsed>3.95){next('done');school.complete(i,false)}
      const raise=stage==='answer'?pulse(elapsed,0,.37,.86,1.23):0;
      const writing=stage==='writing',progress=writing?clamp(elapsed/3.75,0,1):stage==='done'?1:0;
      const stroke=write(lesson.page,progress,0);
      nib.position.copy(writing?stroke:V(.236,.786,-.476));nib.rotation.set(writing?.42:1.57,0,writing?-.47:0);
      hero.posture(w,writing?-.238:-.056,writing?-.341:.035+.044*sin(t*2.3),.069*sin(t*1.6),raise*(.17+.11*sin(24*t)));
      hero.left(V(-.186,.814,-.349),.15,1.95,-.017,.042);
      if(writing)hero.right(stroke.add(V(.112,.048,.053)),[.8,.96,1.01,1.1],2.28,-.14,.75,null,0,1);
      else hero.right(V(.232+.055*raise,.83+.663*raise,-.339+.125*raise),.16,1.78,.11*raise,1.53*raise);
      if(stage==='question')hud(title,lesson.question,lesson.answers[0],.38,false,lesson.answers[1]);
      else if(stage==='hint'||stage==='retry')hud(title,lesson.hint,stage==='retry'?'再答一次':'我明白了',.32,false);
      else if(stage==='answer')hud(title,'我的回答：'+lesson.answers[wrong?1-lesson.right:lesson.right],'发言中',.46,true);
      else if(writing)hud(title,lesson.note,'记笔记',.5+progress*.5,true);
      else if(stage==='done')hud(title,'笔记已收进新生日志，回书院或宿舍可以复习。','再听一遍',1,false);
      else hud(title,lesson.topic+'　·　'+lesson.question,'回答',.12,false,'提示');
    },
    get close(){return stage==='writing'||stage==='done'}
  };
}
function readingScene(parent,sounds){
  const book=guide(parent);
  let page,turn;
  return {
    reset(){page=0;turn=-1},
    act(){if(turn<0){turn=0;sounds.paper()}},
    update(dt,t,hero,w,hud){
      if(turn>=0){
        turn+=dt;
        if(turn>=1.38){page=(page+1)%chapters.length;turn=-1}
      }
      const flip=ease(turn,.18,.93),reach=pulse(turn,0,.2,.92,1.38);
      const height=book(page,flip,t);
      hero.posture(w,-.097+.014*sin(t*1.84),-.324+.025*sin(t),.121*sin(t*1.55)+.15*reach);
      hero.left(V(-.193,height-.048,-.254),.46,2.19,-.021,2.11);
      const support=V(.193,height-.048,-.254);
      const tip=V(.07+.135*Math.cos(pi*flip),height+.121*sin(pi*flip),-.229+.053*sin(pi*flip));
      hero.right(support.lerp(tip,reach),.46-.22*reach,2.19,-.021,2.11-1.33*reach);
      hud('卡座阅读  /  九龙湖手记　·　0'+(page+1)+' / 03',chapters[page],
        page===2?'从头读':'翻页',(page+1)/3,turn>=0);
    }
  };
}
function lunch(parent,sounds,state){
  const tray=mealTray(parent);let elapsed,count;
  return {
    reset(){elapsed=2;count=0;tray(state.term.meal)},
    act(){if(elapsed>1.56&&state.term.meal){elapsed=0;sounds.porcelain();count++}},
    update(dt,t,hero,w,hud){
      elapsed+=dt;const bite=pulse(elapsed,0,.6,.93,1.51);
      hero.posture(w,-.12-.08*bite,-.18+.07*bite,.044*sin(t));
      hero.left(V(-.227,.81,-.414),.12);
      hero.right(V(.16,.855,-.398).lerp(hero.lips().add(V(.047,-.036,.046)),bite),.24+.42*bite);
      hud(state.interior?.id==='hubin'?'湖滨餐厅':'桃园北食堂',state.term.meal||'窗边还有空位。',count?'再吃一口':'吃一口',Math.min(1,elapsed/1.55),!state.term.meal||elapsed<1.56);
    }
  };
}
function coffeeScene(parent,sounds,standing,machine,kind){
  const tea=kind==='tea';
  const {home,cup,steam}=ceramic(parent,standing,tea);
  let timer,count;
  return {
    reset(){timer=0;count=0},
    act(){if(timer>=4.6)timer=0},
    update(dt,t,hero,w,hud){
      const before=timer;timer+=dt;
      const grab=pulse(timer,.14,.77,3.86,4.62);
      const lift=pulse(timer,.77,2.12,2.91,3.86);
      const sip=pulse(timer,1.98,2.48,2.71,3.16);
      if(before<3.86&&timer>=3.86){sounds.porcelain();count++}
      hero.posture(w,(standing?-.04:-.135)-grab*.106+lift*.194+.013*sin(2*t),
        -.088-.16*grab+.208*lift+.12*sip,-.125*(1-lift));
      cup.rotation.x=.08*lift+.44*sip;
      const drink=hero.lips().sub(V(0,.1,.05).applyQuaternion(cup.quaternion));
      cup.position.copy(home).lerp(drink,lift);
      cup.position.x+=.056*sin(pi*lift);cup.position.y+=.042*sin(pi*lift);
      steam(t,sip);
      const wrist=V(.117,.053,.089).applyQuaternion(cup.quaternion).add(cup.position);
      const rest=standing?V(.264,.891,-.117):V(.183,.692,-.17);
      rest.lerp(wrist,grab);rest.y+=sin(grab*pi)*.125;
      hero.right(rest,.25+grab*.721,1.77,standing?-1.08:-.037,0,cup.quaternion,grab);
      hero.left(standing?V(-.207,1.111,-.356):V(-.163,.798,-.348),.14,1.89,-.119);
      hud(kind==='lakeCoffee'?'湖滨餐厅  /  午后咖啡':tea?'秉文书院  /  茶室　·　雨花茶':machine?'教一  /  课间咖啡　·　热拿铁':'健雄咖啡厅  /  '+(standing?'吧台':'圆桌')+'　·　热拿铁',
        timer<.82?(tea?'新沏的茶。':'刚做好的咖啡。'):timer<3.05?'慢慢喝一口。':timer<4.6?'放回杯碟…':'已经喝了 '+count+' 口，歇一会儿吧。','再喝一口',timer/4.6,timer<4.6);
    }
  };
}
function openSide(x,yaw){return Math.sign((x<0?x+6.05:x-5.334)*Math.cos(yaw))}
function meetingScene(parent,sounds){
  const friend=studyPartner(parent),peer=deskPose(friend.root),slides=laptop(parent);
  friend.root.position.set(0,0,-1.666);friend.root.rotation.y=pi;
  let stage,route,role,reply,answer;
  return {
    reset(){stage=0;route='';role='';reply=-1;answer=''},
    act(second){
      if(reply>=0)return;
      if(stage===2){this.reset();return}
      answer=choices[stage][second?1:0];reply=0;
    },
    update(dt,t,hero,w,hud){
      if(reply>=0){
        reply+=dt;
        if(reply>=2.15){
          if(stage===0)route=answer;else {role=answer;sounds.confirm()}
          stage++;reply=-1;
        }
      }
      slides(stage,route,role,openSide(parent.position.x-origin,parent.rotation.y));
      const lead=stage<2?pulse(t%5.7,0,.64,2.39,3.11)*(1-ease(reply,0,.33)):0;
      const respond=pulse(reply,0,.47,1.23,1.87),nod=pulse(reply,1,1.42,1.51,2.08);
      const talk=.24+.165*sin(21*t);
      hero.posture(w,-.108-.069*respond,-.067+.048*respond+.025*sin(2*t),.058,respond*talk);
      hero.right(V(.235+.049*respond,.842+.201*respond,.0-.345-.037*respond),
        .226,1.78+.31*respond,-.07+.43*respond,1.73*respond);
      hero.left(V(-.214,.842,-.362),.16,1.85,-.139);
      friend.animate(t);
      peer.posture(1,-.138-.032*lead,-.056+.03*sin(3.14*t)-.19*nod,-.066+.092*sin(t),lead*talk);
      peer.left(V(-.211,.847+.163*lead+.035*lead*sin(6*t),-.361-.061*lead),
        .19,1.91+.21*lead,-.11+.41*lead,1.73*lead);
      peer.right(V(.227,.839,-.37),.163,2.09,-.089);
      const prompt=['新生校园漫步，在哪个门集合？','好，'+route+'集合。你想负责什么？',route+'集合，你负责'+role+'。就这么定了！'];
      const line=reply<0?prompt[stage]:stage?'我来'+answer+'吧。':'在'+answer+'见，先去李文正图书馆。';
      hud('迎新小组会  /  '+['01　选路线','02　定分工','03　计划确认'][stage],
        (reply<0?'小程　':'我　')+line,choices[stage]?.[0]||'再开一轮',(stage+Math.max(0,reply)/2.15)/2,
        reply>=0,choices[stage]?.[1]);
    }
  };
}

// The meeting camera looks across the table. The other shots favor the
// writing hand and the rim of the cup. Dragging and wheel zoom remain live.
function closeUp(camera,state,seat,cast,w,detail){
  const lesson=seat.activity.startsWith('lesson');
  const meeting=seat.activity==='meeting',study=seat.activity==='study'||lesson;
  const tall=seat.standing,narrow=camera.aspect<1.1;
  const target=V(0,tall?1.37:meeting?1.043:.997,meeting?-.833:-.207);
  const side=meeting?openSide(seat.point.x-origin,seat.facing):1;
  const offset=seat.activity==='reading'?V(seat.facing>0?-.87:.87,.273,-.898):meeting?V(side*1.71,.481,.625):
    tall?V(seat.point.x>origin+20? -1.17:1.17,.219,-.375):study?V(.998,.504,-.694):V(.946,.295,-.838);
  if(narrow){
    if(meeting)offset.set(.787,.68,-2.08);
    else offset.multiplyScalar(1.34);
    target.y-=.035;
  }
  if(lesson){offset.set(.65,.64,1.78);target.set(0,1.218,-.63)}
  if(seat.activity==='study'&&seat.point.x>2750){offset.set(1.11,.413,.056);target.set(0,1.015,-.227)}
  if(seat.activity==='reading'&&state.interior?.id==='reading'){
    // Frame the bridge above the book, looking out over the reader's shoulder.
    target.set(0,1.18,-.64);offset.set(narrow?.73:.94,.55,narrow?2.37:2.04);
  }
  if(seat.activity==='lakeCoffee'&&seat.facing===pi/2){target.set(0,1.06,-.53);offset.set(.828,.61,narrow?2.12:1.76)}
  if(detail>0){
    target.lerp(study?V(0,.782,-.458):V(0,.84,-.323),detail);
    const top=study?V(.012,.436,.147):V(0,.272,.243);
    if(narrow){
      // Keep the lens in front of the eyes. Widening the view is safer
      // than moving the camera back through the student's hair.
      if(study)top.set(.006,.583,.089);
      else top.set(0,.324,.222);
    }
    offset.lerp(top,detail);
    offset.y+=.18*Math.sin(pi*detail);
  }
  const zoom=lerp(1,clamp(camera.aspect*1.32,.38,1),detail);
  if(camera.zoom!==zoom){camera.zoom=zoom;camera.updateProjectionMatrix()}
  const azimuth=seat.facing+(state.yaw-seat.yawBefore)*(1-detail);
  const polar=clamp(Math.acos(offset.y/offset.length())+(state.pitch-seat.pitch)*(1-detail),.22,1.77);
  const distance=offset.length()*clamp(1+(state.zoom-seat.zoomBefore)*.128*(1-detail),.72,1.42);
  const dir=V().setFromSphericalCoords(1,polar,Math.atan2(offset.x,offset.z)+azimuth);
  target.applyAxisAngle(up,seat.facing).add(seat.point);
  const hit=cast(target,dir,distance+.145);
  const end=target.clone().addScaledVector(dir,Math.min(distance,Math.max(.46,(hit??99)-.145)));
  camera.position.lerp(end,w);
  const current=camera.quaternion.clone();
  camera.lookAt(target);
  camera.quaternion.slerpQuaternions(current,camera.quaternion.clone(),w);
}
export function indoorLife(actor,sounds,state,paused,school){
  const bar=$('deskBar'),info=$('deskInfo'),meter=$('deskMeter').firstElementChild;
  const action=$('deskAct'),alt=$('deskAlt');
  const hero=deskPose(actor.root),cache=new Map();
  let seat,active,time,inspect,detail,view;
  function hud(title,line,verb,progress,busy,other){
    say($('deskTitle'),title);say($('deskLine'),line);say($('deskVerb'),verb);
    if(seat.activity==='study'||seat.activity==='reading')other=inspect?'看人物':'看书页';
    alt.hidden=!other;if(other)say($('deskOther'),other);
    action.disabled=alt.disabled=busy;
    meter.style.transform='scaleX('+clamp(progress,0,1)+')';
  }
  function start(place,scene){
    seat=place;time=0;inspect=false;detail=0;
    const type=seat.activity,key=seat.machine?'machine':seat.standing?'bar':type;
    bar.classList.toggle('lesson',type.startsWith('lesson'));
    if(!cache.has(key)){
      const root=group(scene);
      const motion=type.startsWith('lesson')?lessonScene(root,sounds,+type.at(-1),school):
        type==='meal'?lunch(root,sounds,state):type==='reading'?readingScene(root,sounds):type==='study'?studyScene(root,sounds,state,school):
        ['coffee','tea','lakeCoffee'].includes(type)?coffeeScene(root,sounds,seat.standing,seat.machine,type):meetingScene(root,sounds);
      cache.set(key,{root,motion});
    }
    active=cache.get(key);
    if(active.root.parent!==scene)scene.add(active.root);
    active.root.position.copy(seat.point);active.root.rotation.y=seat.facing;
    active.root.visible=true;active.motion.reset();
    action.disabled=alt.disabled=true;alt.hidden=true;
    bar.classList.add('engaged');info.hidden=action.hidden=false;
  }
  function leave(){
    if(view&&view.zoom!==1){view.zoom=1;view.updateProjectionMatrix()}
    view=null;
    active.root.visible=false;active.root.removeFromParent();active=seat=null;bar.classList.remove('engaged','rising','lesson');
    info.hidden=action.hidden=alt.hidden=true;
  }
  function act(second=false){
    if(!active||paused()||seat.rising||time<.38||second&&alt.hidden)return;
    if(action.disabled)return;
    if(second&&['reading','study'].includes(seat.activity)){inspect=!inspect;return}
    active.motion.act(second);
  }
  function frame(dt,blend,camera,cast){
    view=camera;time+=dt;
    if(seat.rising){
      inspect=false;bar.classList.add('rising');info.hidden=action.hidden=alt.hidden=true;
      if(dt)active.motion.update(0,time,hero,ease(blend,.79,1),()=>{});
      active.root.visible=blend>.78;
    }else if(dt)active.motion.update(dt,time,hero,ease(blend,.52,.966),hud);
    actor.root.visible=true;
    detail=clamp(detail+(!seat.rising&&(inspect||active.motion.close)?1:-1)*dt*(seat.rising?5.8:2.35),0,1);
    closeUp(camera,state,seat,cast,ease(blend,.14,.986),ease(detail,0,1));
  }
  action.onclick=()=>act();alt.onclick=()=>act(true);
  return {start,leave,frame,act,get activity(){return seat?.activity},get time(){return time}};
}
