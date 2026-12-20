import {castNames} from './identity.js';
import * as T from 'three';
import {plans,destinations} from './term-plan.js';
import {origin} from './academy-kit.js';
import {academyArrival} from './taoyuan-plan.js';
import {flightCeiling} from './blink-landing.js';
import {attending,minute} from './handset/model.js';
import {events} from './year-activities.js';
import {byId} from './semester-data.js';
import {siteFor,sports,venue} from './year-courses.js';
import {goal,phaseName,canStudy,termNumber,canJoin} from './year-plan.js';
import {duetUI,opposite,addMoment,scenesForTwo} from './duet.js';
const $=id=>document.getElementById(id);
const safe=(v,n=70)=>typeof v==='string'?v.slice(0,n):'';
const fixed=(room,x,z,a,label,extra={})=>({room,x,y:0,z,a,label,...extra});
const inBounds=v=>v.room==='world'?Math.abs(v.x)<1300&&Math.abs(v.z)<1090:
  v.room==='academy'?Math.abs(v.x-origin)<23&&Math.abs(v.z)<7.24:
    Object.hasOwn(plans,v.room)&&plans[v.room].inside(v.x-plans[v.room].x,v.z);
function locationData(v){
  if(!v||![v.x,v.y,v.z,v.a].every(Number.isFinite)||!inBounds(v)||v.y>(v.room==='world'?flightCeiling:9)||v.y<-.4)return null;
  if(v.room==='classroom'&&!byId.has(v.lesson))return null;
  return fixed(v.room,v.x,v.z,v.a,safe(v.label,42),{y:v.y,lesson:byId.has(v.lesson)?v.lesson:'',
    booking:Object.hasOwn(events,v.booking)?v.booking:'',seated:v.seated===true,mode:safe(v.mode,18)});
}
export function restorePair(raw){
  const r=raw||{},log=[],ids=new Set();
  if(Array.isArray(r.log))for(const m of r.log.slice(0,200)){
    if(!m||!safe(m.id)||ids.has(m.id)||!['male','female'].includes(m.by))continue;
    ids.add(m.id);log.push({id:safe(m.id),line:safe(m.line,160),when:safe(m.when,33),by:m.by,
      gain:Number.isInteger(m.gain)?Math.max(0,Math.min(m.gain,8)):0});
  }
  return {log,other:locationData(r.other),follow:r.follow===true,invite:scenesForTwo.some(d=>d.id===r.invite)?r.invite:'',
    relation:['friend','love'].includes(r.relation)?r.relation:'open'};
}
function shadow(){
  const c=document.createElement('canvas');c.width=c.height=64;
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'#19172786');g.addColorStop(.48,'#20132831');g.addColorStop(1,'#18132600');
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
  const s=new T.Mesh(new T.PlaneGeometry(1.03,.76),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));
  s.rotation.x=-Math.PI/2;return s;
}
export function companions(ctx){
  const {state,actor,peer,places,foot,ground,clear,campus,notify,sounds,save,warp,go,paused}=ctx;
  const pair=state.pair,term=state.term,y=term.year,shade=shadow();
  const names=castNames(state);
  const name=()=>names[state.gender],other=()=>names[opposite(state.gender)];
  const lookup=n=>places.find(p=>p[0]===n)||destinations.teaching;
  const room=()=>state.academy?'academy':state.interior?.id||'world',inside=()=>room()!=='world';
  const stage=()=>term.stage<3?'迎新日':phaseName(y);
  const localName=(x,z)=>{
    let result='九龙湖畔',best=180;
    for(const [name,u,v] of places){const d=Math.hypot(x-u,z-v);if(d<best){best=d;result=name}}
    return result;
  };
  const labelNode=document.createElement('button');labelNode.id='pairTalk';labelNode.hidden=true;
  labelNode.setAttribute('aria-keyshortcuts','L');$('hud').append(labelNode);
  const tag=new T.Vector3(),portrait=new T.PerspectiveCamera(35,1,.034,180);
  portrait.userData.portrait=true;
  let ui,duet,lastKey='',target=null,previous,range=Infinity;
  const homeOf=v=>v.room==='academy'?academyArrival:v.room==='classroom'?siteFor(byId.get(v.lesson),lookup):plans[v.room]?.outside;
  function stamp(id,line,gain=0){
    if(gain&&/^(lesson:|event:|field:)/.test(id)){
      const v=current();
      if(!same(v)||Math.hypot(foot.x-v.x,foot.y-v.y,foot.z-v.z)>18)gain=0;
    }
    const earned=addMoment(pair,state.gender,id,line,gain,stage());
    save();return earned;
  }
  function capture(){
    const id=room(),label=id==='world'?localName(foot.x,foot.z):id==='academy'?'健雄书院':id==='classroom'&&byId.has(y.lesson)?venue(byId.get(y.lesson)):plans[id].title;
    return fixed(id,foot.x,foot.z,state.angle,label,{y:foot.y,lesson:id==='classroom'?y.lesson:'',booking:id==='academy'?y.booking:'',mode:'manual'});
  }
  // Check against the actual collision world including walls, stairs and furniture.
  function space(x,z,reference=0,exceptX=Infinity,exceptZ=Infinity){
    if(Math.hypot(x-exceptX,z-exceptZ)<.85)return;
    const top=Math.max(.9,reference+.78),height=ground(x,z,top);
    if(height==null||height<-.045||Math.abs(height-reference)>.46||!clear(x,height,z))return;
    return height+.018;
  }
  function spot(x,z,a,base=0,d=1.6){
    for(let j=0;j<26;j++){
      const b=a+j*2.39996,r=d+Math.floor(j/8)*.42;
      const u=x+Math.sin(b)*r,v=z+Math.cos(b)*r,h=space(u,v,base);
      if(h!==undefined)return {x:u,y:h,z:v,a:b};
    }
    return null;
  }
  function positionAt(p,mode='agenda'){
    const [label,x,z,a]=p;
    const base=ground(x,z,2.24)??0;
    const v=spot(x,z,a+2.38,base,1.86)||spot(x,z,a+2.38,0,1.86)||{x,z,a:a+Math.PI,y:base+.019};
    return fixed('world',v.x,v.z,v.a,label,{y:v.y,mode});
  }
  function desk(id,lesson=''){
    return fixed(id,plans[id].x+2.682,-.229,0,id==='exam'?'教一 211':venue(byId.get(lesson)),{seated:true,lesson,mode:'lesson'});
  }
  let classKey='',lessonNow=null;
  function scheduled(){
    const g=goal(y),time=state.hour;
    // The other student still waits at the residential court, clear of the north gate queue.
    if(term.stage<2)return positionAt(lookup('桃七八宿舍区'));
    if(term.stage===2)return positionAt(destinations.dorm);
    if(g==='drill'||g==='finish')return positionAt(lookup('体育馆南广场'));
    if(g==='exam'&&campus()?.active&&state.interior?.id==='exam')return desk('exam');
    if(g==='exam')return positionAt(destinations.teaching);
    if(lessonNow)return positionAt(siteFor(lessonNow,lookup));
    if(g==='field'||g==='senior')return positionAt(campus().year.nextPlace());
    if(time<7.5||time>=21)return positionAt(lookup('桃七八宿舍区'));
    if(time<11.7)return positionAt(destinations.teaching);
    if(time<13.55)return positionAt(lookup('桃园食堂'));
    if(time<17.45)return positionAt(lookup('李文正图书馆'));
    return positionAt(lookup('至善亭'));
  }
  function current(){
    // Class seats and appointments only reserve a place for the duration of the visit.
    // A manual switch leaves the partner in place until a jump needs that spot.
    const v=pair.other;
    if(v?.mode==='event'&&(v.booking!==y.booking||!state.academy&&y.visits.includes(v.booking))||
      v?.mode==='lesson'&&(v.lesson!==y.lesson||y.attended.includes(v.lesson)&&
        (v.room!==room()||v.room==='world'&&Math.hypot(foot.x-v.x,foot.z-v.z)>24))){
      pair.other=null;lastKey='';
    }
    if(pair.other)return pair.other;
    if(state.handset){
      const stamp=term.stage+'-'+y.phase+'-'+y.index+'-'+state.handset.day+'-'+minute(state.hour);
      if(classKey!==stamp){classKey=stamp;lessonNow=attending(state)}
    }
    const key=[term.stage,y.index,goal(y),room(),lessonNow?.id,[7.5,11.7,13.55,17.45,21].filter(n=>state.hour>=n).length].join('-');
    if(!target||key!==lastKey){target=scheduled();lastKey=key}
    return target;
  }
  function same(v=current()){
    return v.room===room()&&(v.room!=='classroom'||v.lesson===y.lesson);
  }
  function marker(){
    const v=current(),q=homeOf(v);
    return ['同行 · '+other(),...(q?q.slice(1):[v.x,v.z,v.a])];
  }
  const isMarker=p=>p?.[0]==='同行 · '+names.male||p?.[0]==='同行 · '+names.female;
  function location(){return current().label+(pair.follow?' · 同行中':'')}
  function unobstructed(v){
    if(range<.4)return true;
    const from=tag.set(foot.x,foot.y+1.28,foot.z);
    const dx=v.x-from.x,dy=v.y+(v.seated?1.15:1.3)-from.y,dz=v.z-from.z,d=Math.hypot(dx,dy,dz);
    return d<.4||ctx.cast(from,{x:dx/d,y:dy/d,z:dz/d},d-.14)==null;
  }
  const near=()=>!ctx.inputLocked()&&same()&&range<3.65&&unobstructed(current());
  function occupied(seat){
    const v=current();return v.seated&&Math.hypot(seat.point.x-v.x,seat.point.z-v.z)<.22;
  }
  function switchLocation(v,visiting){
    const a=v.a;
    if(v.room==='world'){
      const around=visiting?spot(v.x,v.z,v.a+Math.PI,v.y,1.9):null;
      if(visiting&&!around)return false;
      return go([v.label,around?.x??v.x,around?.z??v.z,around?.a??a],around?.y??v.y);
    }
    if(v.room==='suite'&&term.stage<2)return false;
    if(v.room==='classroom'){
      if(!byId.has(v.lesson)||!canStudy(y,termNumber(v.lesson)))return false;
      y.lesson=v.lesson;
    }
    if(v.room==='academy'){
      const e=events[v.booking];
      if(e&&canJoin(y,e))y.booking=e.id;
    }
    const base=v.room==='academy'?origin:plans[v.room].x;
    let spawn=[v.x-base,v.z,a];
    if(v.seated){
      if(v.room==='academy')spawn=v.mode==='cafe'?[17.32,1.28,-Math.PI/2]:[...(events[v.booking]?.space.spawn||[-13.34,2.21]),0];
      else spawn=[0,.15,-Math.PI/2];
    }else if(visiting&&same(v)){
      const q=spot(v.x,v.z,v.a+Math.PI,0,1.54);
      if(q)spawn=[q.x-base,q.z,q.a];
    }
    if(!warp(v.room,spawn))return false;
    if(visiting&&!v.seated&&Math.hypot(foot.x-v.x,foot.z-v.z)<.8){
      const q=spot(v.x,v.z,v.a+Math.PI,0,1.4);
      if(q)warp(v.room,[q.x-base,q.z,q.a]);
    }
    return true;
  }
  // Switching and jumping straight back can put two avatars on the same
  // spot. Give the arrival priority, keeping seats and nearby walls intact.
  function clearLanding(){
    const v=current();
    if(!same(v)||v.seated||Math.abs(v.y-foot.y)>1.7||Math.hypot(v.x-foot.x,v.z-foot.z)>.82)return;
    const from=tag.set(foot.x,foot.y+.93,foot.z);
    const ray=new T.Vector3();
    for(const d of [1.35,.92]){
      for(const offset of [1.57,-1.57,2.35,-2.35,.78,-.78,3.14,0]){
        const a=state.yaw+offset;
        ray.set(Math.sin(a),0,Math.cos(a));
        const x=foot.x+ray.x*d,z=foot.z+ray.z*d;
        const h=space(x,z,foot.y);
        if(h===undefined||!inBounds({room:v.room,x,z})||ctx.cast(from,ray,d)!=null)continue;
        Object.assign(v,{x,y:h,z,a});return;
      }
    }
  }
  function switchTo(value){
    const old=capture(),v=current();
    if(isMarker(state.pin))state.pin=null;
    if(!ctx.inPlace()){
      pair.follow=false;
      if(switchLocation(v,false))pair.other=old;
    }

  }
  function afterSwitch(){
    labelNode.hidden=true;
    if($('journal').open)ui.open([...$('journal').querySelectorAll('nav button')].findIndex(b=>b.getAttribute('aria-pressed')==='true'));
    ui.roleChanged();
    if(ui.talk.open&&ui.talk.dataset.view==='duo')duet.chat();
  }
  function visit(){
    const v=current();
    if(!switchLocation(v,true)){notify('附近没有空位，试试叫到身边');return false}
    pair.other=v;pair.follow=false;state.pin=null;save();return true;
  }
  function call(){
    if(inside()||ctx.inputLocked()){notify('步行时可以在校园里碰面');return false}
    const v=spot(foot.x,foot.z,state.yaw+2.5,foot.y);
    if(!v){notify('换个开阔一点的地方会面');return false}
    pair.other={...v,room:'world',label:localName(v.x,v.z),mode:'invite'};
    pair.follow=false;pair.invite='';save();notify(other()+' 已到身边 · L 交谈');return true;
  }
  function follow(value){
    if(value)pair.other={...current(),mode:'walk'};
    pair.follow=value;save();notify(value?'两人一起走 · 随时按 L 分开':'会在这里等你');
  }
  function joinCourse(s){
    pair.follow=false;pair.invite='';
    if(sports(s))pair.other=positionAt(siteFor(s,lookup),'lesson');
    else if(s.room)pair.other=desk('classroom',s.id);
    else pair.other=fixed('suite',2800.88,1.69,.25,'C310 · 一起自修',{mode:'lesson'});
    pair.other.lesson=s.id;save();
  }
  function joinEvent(e){
    pair.follow=false;pair.invite='';
    const x={hall:-15.26,room:-5.469,tutor:.223}[e.place];
    pair.other=fixed('academy',origin+x,e.place==='hall'?2.599:-4.333,0,'健雄书院 · '+e.space.name,{seated:true,booking:e.id,mode:'event'});save();
  }
  function meet(d){
    let ok;
    if(d.inside){
      ok=warp('academy',[17.32,1.28,-Math.PI/2]);
      if(ok)pair.other=fixed('academy',origin+18.321,1.015,-Math.PI/2,'健雄书院 · 咖啡厅',{seated:true,mode:'cafe'});
    }else{
      ok=go(lookup(d.place));
      if(ok){
        const v=spot(foot.x,foot.z,state.yaw+2.42,foot.y,1.95);
        pair.other=v?{...v,room:'world',label:d.place,mode:'invite'}:positionAt(lookup(d.place),'invite');
      }
    }
    if(!ok){notify('等到能自由活动时再赴约');return false}
    state.hour=d.hour;state.pin=null;pair.follow=false;pair.invite=d.id;save();notify('到达约定地点 · 按 L 或点名字');return true;
  }
  function atRendezvous(d){
    const [,x,z]=lookup(d.place);
    return d.inside?state.academy&&foot.x>origin+13:!inside()&&Math.hypot(foot.x-x,foot.z-z)<12;
  }

  function walk(v,dt){
    if(!dt||inside()||v.room!=='world'||ctx.inputLocked())return 0;
    const angle=state.angle,dx=foot.x+Math.cos(angle)*1.13+Math.sin(angle)*.62-v.x,
      dz=foot.z-Math.sin(angle)*1.13+Math.cos(angle)*.62-v.z,d=Math.hypot(dx,dz);
    if(d>13){
      const q=spot(foot.x,foot.z,angle+1.22,foot.y,1.41);
      if(q)Object.assign(v,q);
      return 0;
    }
    if(d<.16)return 0;
    const speed=Math.min(6.45,d*3.65),step=Math.min(speed*dt,d);
    const yaw=Math.atan2(dx,dz);
    for(const a of [yaw,yaw+.79,yaw-.79]){
      const x=v.x+Math.sin(a)*step,z=v.z+Math.cos(a)*step,h=space(x,z,v.y,foot.x,foot.z);
      if(h!==undefined){
        v.x=x;v.z=z;v.y=h;v.a=a+Math.PI;return speed;
      }
    }
    return 0;
  }
  function frame(p,time,camera,dt){
    const v=current(),local=same(v),root=peer.root;
    if(isMarker(state.pin)&&(v!==previous||pair.follow))state.pin=marker();
    const speed=pair.follow?walk(v,dt):0;
    if(pair.follow&&local&&Math.floor(time)%2===0&&v.room==='world'&&Math.abs(time-(v.stamp||-100))>1.8){v.label=localName(v.x,v.z);v.stamp=time}
    range=local?Math.hypot(p.x-v.x,p.y-v.y,p.z-v.z):Infinity;
    root.visible=range<33;labelNode.hidden=true;shade.visible=false;
    if(!root.visible)return;
    if(root.parent!==campus().scene)campus().scene.add(root,shade);
    let a=range<4&&!v.seated&&speed<.25?Math.atan2(v.x-p.x,v.z-p.z):v.a;
    if(previous===v&&dt>0)a=root.rotation.y+Math.atan2(Math.sin(a-root.rotation.y),Math.cos(a-root.rotation.y))*(1-Math.exp(-dt*6));
    root.rotation.y=a;root.position.set(v.x,v.y,v.z);
    if(v!==previous||dt)peer.animate(dt||.017,speed,false,false,0,0,false,false,false,v.seated?1:0);
    previous=v;
    shade.visible=!v.seated;shade.position.set(v.x,v.y+.009,v.z);
    if(paused()||range>12||ctx.inputLocked()||!unobstructed(v))return;
    camera.updateMatrixWorld();
    tag.set(v.x,v.y+(v.seated?1.43:1.94),v.z).project(camera);
    if(Math.abs(tag.x)>.91||Math.abs(tag.y)>.88||tag.z>1||tag.z< -1)return;
    const label=other()+(range<3.65?'　L · '+(pair.invite?'赴约':'交谈'):'　'+Math.ceil(range)+' m');
    if(labelNode.textContent!==label)labelNode.textContent=label;
    labelNode.style.left=(.5+.5*tag.x)*100+'%';labelNode.style.top=(.5-.5*tag.y)*100+'%';labelNode.hidden=false;
  }
  function view(camera){
    if(!ui.talk.open||ui.talk.dataset.view!=='duo'||!peer.root.visible)return;
    const p=peer.root.position,angle=peer.root.rotation.y,high=current().seated?1.22:1.61;
    const narrow=camera.aspect<.91,wide=innerHeight<=560&&camera.aspect>=1.45,d=narrow?1.92:1.56;
    portrait.aspect=camera.aspect;portrait.fov=narrow?46:34;portrait.updateProjectionMatrix();
    const a=angle+.18;
    portrait.position.set(p.x-d*Math.sin(a),p.y+high+.015,p.z-d*Math.cos(a));
    portrait.lookAt(p.x,p.y+high-(narrow?.344:wide?.104:.209),p.z);
    if(wide)portrait.setViewOffset(innerWidth,innerHeight,innerWidth*.244,0,innerWidth,innerHeight);
    else portrait.clearViewOffset();
    actor.root.visible=false;labelNode.hidden=true;
    return portrait;
  }
  function chat(){return duet.chat()}
  labelNode.onclick=()=>{if(!chat())ui.open(3)};
  const partner={name,other,stamp,visit,near,call,meet,location,marker,inside,follow,atRendezvous};
  return {...partner,clearLanding,switchTo,afterSwitch,joinCourse,joinEvent,occupied,isMarker,frame,view,chat,current,
    album(){ui.open(3);duet.album()},page:(...args)=>duet.page(...args),
    connect(handlers){ui=handlers;duet=duetUI(ctx,partner,ui)}};
}
