import * as T from 'three';
import {origin,V} from '../academy-kit.js';
import {plans} from '../term-plan.js';
import {studyPartner} from '../songfeng.js';
import {captain,photographer} from './committee.js';
import {deskPose} from '../indoor-pose.js';
import {print,text} from '../term-art.js';
import {rooms,meetings,className} from './campus.js';
import {ready,closeMeeting,time,weekDay,minute,rollMeeting} from './model.js';
import {esc,btn,icon} from './ui.js';

const deskX=5.334,deskZ=-5.166,roundX=3.94,roundZ=1.64;
// The table is anchored to the actual chairs in academy-interior and teaching-one.
// The three representatives use the campus student's shared skinned geometry.
function committee(){
  const group=new T.Group();group.name='班委 · 碰头会';
  const seats=[[0xe8a356,0x53342e],[0x486c96,0x282637],[0x579683,0x694637]].map(([shirt,hair],i)=>{
    const character=studyPartner(group,{shirt,hair,glasses:i===0,style:[null,captain,photographer][i]});
    return {character,pose:deskPose(character.root)};
  });
  const stand=print(group,0,.925,0,.56,.231,0,()=>{},512);
  const paper=new T.Mesh(new T.BoxGeometry(.306,.016,.222),new T.MeshStandardMaterial({color:0xfdf4e3}));
  paper.rotation.y=-.27;group.add(paper);
  const notes=print(paper,0,.009,0,.303,.219,0,c=>{
    c.fillStyle='#fff8df';c.fillRect(0,0,1000,730);
    c.fillStyle='#176657';c.fillRect(51,56,897,22);
    text(c,className+'　/　班会记录',52,171,64,'#185750');
    for(let i=0;i<5;i++){
      c.fillStyle='#bbbfaf';c.fillRect(49,274+i*94,902,4);
      c.fillStyle='#c27043';c.fillRect(54,237+i*94,20,20);
      c.fillStyle='#586964';c.fillRect(105,242+i*94,[672,416,518,650,327][i],12);
    }
  },256);
  notes.face.rotation.x=-Math.PI/2;
  const pen=new T.Mesh(new T.CylinderGeometry(.006,.006,.162,8),new T.MeshStandardMaterial({color:0x183d51}));
  pen.position.set(.109,.016,.009);pen.rotation.set(1.57,0,.21);paper.add(pen);
  let previous;
  function layout(m){
    if(previous===m)return;
    previous=m;
    const east=!m.place;
    group.position.set(east?origin+deskX:plans.teaching.x+roundX,0,east?deskZ:roundZ);
    for(const [i,{character:{root}}] of seats.entries()){
      const a=east?(i===2?0:Math.PI):[4,3,5][i]*Math.PI/3;
      root.position.set(east?(i===1?.581:-.581):Math.sin(a)*1.395,0,east?(i===2?.833:-.833):Math.cos(a)*1.395);
      root.rotation.y=a;
    }
    paper.position.set(east?.38:.39,.809,east?.21:.68);
    stand.face.position.set(east?.065:.221,east?.928:.904,east?-.145:.116);
    stand.face.rotation.y=east?1.17:.986;
    stand.draw((c,h)=>{
      c.fillStyle='#164941';c.fillRect(0,0,1000,h);c.textAlign='center';
      text(c,className+'  班委会',500,151,105,'#fdd49b');
      text(c,meetings[m.id].title,500,320,111,'#fff7ea','system-ui',900);
    });
  }
  function update(t,talking){
    for(const [i,{character,pose}] of seats.entries()){
      const a=2.4*i+t;character.animate(a);
      const speaking=talking===i,signal=speaking?Math.max(0,Math.sin(t*2.3)):0;
      const look=(i===2?-.33:.26)+.105*Math.sin(i+a*.86);
      pose.posture(1,[-.095,-.06,-.12][i],-.051+.063*Math.cos(a*1.45)-signal*.088,look,speaking?.12+.113*Math.cos(t*18):0);
      pose.right(V(.19-.113*signal,.847+.17*signal,-.39+.029*i),.16+i*.065,1.78-.43*signal);
      pose.left(V(-.18+.031*i,.837,-.394-.019*i),.15);
    }
  }
  return {group,layout,update};
}

export function meetingScene(ctx,show){
  const {state,hall,foot,actor,sounds,save,resetInput,warp,notify}=ctx;
  const phone=state.handset,dialog=document.getElementById('classSession');
  const camera=new T.PerspectiveCamera(42,1,.046,70);
  let team;
  const located=m=>m.place===0?!!state.academy:state.interior?.id==='teaching';
  const inArea=m=>m.place===0?Math.abs(foot.x-origin-deskX)<2.58&&foot.z< -3.35:
    foot.z<4.15&&Math.hypot(foot.x-plans.teaching.x-roundX,foot.z-roundZ)<3.77;
  const near=()=>ready(phone.meet)&&located(phone.meet)&&inArea(phone.meet);
  // Entering a room early only offers an explicit wait. No clock changes until
  // the player chooses to host or uses the phone's travel-to-meeting action.
  function assemble(m){
    if(!m.startedOn){
      rollMeeting(state);
      if(phone.day!==m.day||minute(state.hour)<m.at)state.hour=m.at/60;
      phone.day=m.day;
    }
    m.called=true;
  }
  function visit(){
    const m=phone.meet;if(!ready(m))return false;
    const r=rooms[m.place];
    if(!warp(r.id,r.spawn))return false;
    assemble(m);state.pin=null;save();notify('班委到齐了 · 靠近桌边主持班会');
    return true;
  }
  function frame(t){
    const m=phone.meet;
    if(!ready(m)||!located(m)||(!m.called&&!(phone.day===m.day&&Math.abs(minute(state.hour)-m.at)<=25))){
      if(team)team.group.visible=false;
      return;
    }
    team??=committee();
    if(team.group.parent!==hall.scene)hall.scene.add(team.group);
    team.group.visible=true;team.layout(m);team.update(t,dialog.open?(m.roll===1?m.task:m.roll===2?0:-1):-1);
  }
  function view(source,photo=false){
    if(!dialog.open||!phone.meet||!team)return;
    actor.root.visible=false;
    const a=!phone.meet.place,f=team.group.position,wide=source.aspect>1.12;
    camera.aspect=source.aspect;
    camera.fov=wide?42:Math.min(102,66/camera.aspect**.41);if(!photo&&innerHeight<=540&&innerWidth>innerHeight)camera.setViewOffset(innerWidth,innerHeight,innerWidth*.207,0,innerWidth,innerHeight);
    else camera.clearViewOffset();
    camera.position.set(f.x+(a?2.49:3.01),wide?1.93:2.23,f.z+(a?.92:1.92));
    camera.lookAt(f.x-.26,photo?1.04:wide?.75:.25,f.z-(a?.26:.12));return camera;
  }
  function display(){
    const m=phone.meet;if(!near())return;
    const c=meetings[m.id],r=rooms[m.place];
    const lines=[
      ['班长点名','群里六份回执都收齐了。阿禾、陈屿和林栀到桌边坐下，其他三位同学把意见发到了群里。'],
      [m.task===1?'陈屿 · 计时':'林栀 · 记录',m.task===1?'“我看着时间。大家轮流说，最后五分钟留给班长拍板。”':'“今天的纪要我来写。意见不一样的地方，我给两边都留一行。”'],
      ['阿禾 · 轮到你拍板',c.motion]
    ];
    const [name,body]=lines[m.roll];
    dialog.innerHTML=`<div class="h-session-head"><span>${esc(className)}　/　${esc(r.short)}　 ·　${time(m.at)}</span>${btn('snap',icon(m.photo?'Check':'Camera')+(m.photo?'重拍':'拍照'),'h-press','aria-label="拍下班会现场" aria-live="polite"')}${btn('later',icon('X'),'','aria-label="稍后继续"')}</div>
      <h2>${esc(c.title)}</h2><b>${esc(name)}</b><p>${esc(body)}</p>
      <div class="h-actions">${m.roll<2?btn('next',m.roll?'讨论议题':'开始班会'+icon('ArrowRight')):c.options.map(([s],n)=>btn('vote'+n,esc(s))).join('')}</div>`;
    dialog.dataset.view='motion'+m.roll;
    if(!dialog.open)dialog.showModal();
    dialog.querySelector('.h-actions button')?.focus({preventScroll:true});
  }
  dialog.addEventListener('click',e=>{
    const id=e.target.closest('[data-do]')?.dataset.do,m=phone.meet;
    if(!id||!m||!dialog.open)return;
    if(id==='later'){dialog.close();return}
    if(!near())return;
    if(id==='snap'){
      frame(performance.now()*.001);
      const ok=ctx.capture(true),item=e.target.closest('button');
      if(ok!==null)save();
      item.innerHTML=icon(ok?'Check':'Camera')+(ok===null?'再试一次':ok?'已拍':'会话内');
      item.title=ok?'已附在纪要里，点击重拍':ok===null?'未能拍下，请重试':'只在本次游戏里保留这张照片';
      return;
    }
    if(id==='next'&&m.roll<2){m.roll++;sounds.paper();save();display();return}
    if(!/^vote[01]$/.test(id)||!closeMeeting(state,+id.slice(-1)))return;
    sounds.success();save();dialog.close();show('minute:'+m.id);
  });
  return {visit,frame,view,near,dialog,
    label(){
      const m=phone.meet;
      if(m?.startedOn)return '继续班会 · '+meetings[m.id].title;
      return m?.called?'主持班会 · '+meetings[m.id].title:'等到'+weekDay(m.day)+' '+time(m.at)+' 开班会';
    },
    host(){
      if(!near())return;
      resetInput();assemble(phone.meet);
      phone.meet.startedOn||=phone.key;
      save();display();
    }
  };
}
