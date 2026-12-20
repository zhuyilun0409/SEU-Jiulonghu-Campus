import * as T from 'three';
import {title,nameLine,roman,sans} from './lettering.js';
import {origin} from './academy-kit.js';
import {print,text} from './term-art.js';
import {studyPartner} from './songfeng.js';
import {deskPose} from './indoor-pose.js';
import {pivot,part,V} from './student-geometry.js';
import {goal,chapters} from './year-plan.js';
import {nextSession} from './handset/model.js';
import {seminarBoard} from './seminar-board.js';
import {scholar} from './scholar.js';
import {lecturer} from './lecturer.js';

const pi=Math.PI;
function block(parent,color,x,y,z,w,h,d){
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.77}));
  m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function classmate(parent,x,z,a,shirt,hair,standing=false){
  const model=studyPartner(parent,{standing,shirt,hair});
  model.root.position.set(x,0,z);model.root.rotation.y=a;model.animate(.6);
  if(!standing){
    const pose=deskPose(model.root);
    pose.posture(1,-.08,-.03,.14);
    pose.right(V(.193,.845,-.356),.24);pose.left(V(-.167,.816,-.363),.18);
  }
  return model;
}
function seminar(room){
  const root=pivot(room.scene,origin),talk=pivot(root),desk=pivot(root);
  root.name='健雄书院 · 特色活动';talk.name='人文讲座 · 展陈';
  const stage=pivot(talk,-14.321,0,-2.16);
  const speaker=lecturer(stage);
  const garden=classmate(stage,0,0,pi-.15,0x343950,0x28252a,true);
  block(stage,0x654031,.385,.427,.545,2.462,.854,.543);
  block(stage,0x292937,.385,.082,.545,2.49,.164,.567);
  block(stage,0x9a5c3d,.385,.853,.545,2.51,.061,.61);
  block(stage,0x6d3c2a,0,.92,.46,1,.291,.411);
  block(stage,0x925139,0,1.054,.46,1.053,.062,.451);
  block(stage,0xf5eedc,-.05,1.093,.486,.347,.014,.241).rotation.y=.12;
  block(stage,0x41404a,.206,1.094,.496,.016,.015,.194).rotation.y=-.196;
  part(stage,'college.mic',({tube,ball,box})=>{
    box(0x262933,-.268,1.098,.483,.13,.023,.087,.008);
    tube(0x272b31,.007,[-.265,1.104,.48],[-.261,1.247,.451],[-.207,1.348,.37],[-.106,1.474,.234]);
    ball(0x303441,-.098,1.481,.224,.017,.031,.016,[-.76,0,-.56]);
  });
  block(stage,0x663730,0,.856,.838,.981,.271,.042);
  print(stage,0,.856,.862,.975,.265,0,(c,h)=>{
    c.fillStyle='#7c2b30';c.fillRect(0,0,1000,h);
    c.strokeStyle='#d4a35c';c.lineWidth=3;c.strokeRect(15,15,970,h-30);
    c.fillStyle='#ffebae';title(c,'健雄书院',500,h/2,766,176);
  });
  const focus=print(talk,-13.12,1.794,-2.422,3.858,1.821,0,()=>{},1536);
  const audience=pivot(talk);
  for(const [x,z,shirt,hair] of [[-11.42,2.599,0x617799,0x352d38],[-10.504,3.888,0xb88f63,0x473632],[-16.176,5.177,0x617866,0x2e2832],[-12.336,5.177,0x84435b,0x302341]]){
    classmate(audience,x,z,0,shirt,hair);
  }
  const leader=classmate(desk,0,-5.999,pi-.12,0x3e5672,0x282633);
  leader.root.position.x=-.581;leader.root.scale.setScalar(1.03);
  const tutor=scholar(desk),redraw=seminarBoard(desk);
  // Folders, notebook, pen, and a folded table tent facing the two students.
  block(desk,0x8b3435,.544,.799,-5.384,.312,.037,.226).rotation.y=-.17;
  block(desk,0xe5bb8d,.566,.825,-5.366,.322,.021,.21).rotation.y=-.084;
  block(desk,0xf2f1ea,-.387,.79,-5.32,.354,.018,.24).rotation.y=.148;
  block(desk,0x2a3747,-.215,.807,-5.35,.014,.014,.177).rotation.y=.28;
  const memo=print(desk,-.388,.801,-5.319,.313,.204,0,(c,h)=>{
    c.fillStyle='#fbf5e6';c.fillRect(0,0,1000,h);
    text(c,'JH01 ｜ 试走记录',58,93,49,'#295a55');
    for(let i=0;i<8;i++){c.fillStyle='#a7b9b2';c.fillRect(58,135+i*61,876,5)}
    c.strokeStyle='#ad5746';c.lineWidth=14;c.beginPath();c.moveTo(123,194);c.lineTo(365,302);c.lineTo(659,232);c.lineTo(850,487);c.stroke();
  },256);
  memo.face.rotation.order='YXZ';memo.face.rotation.y=.148;memo.face.rotation.x=-Math.PI/2;
  block(desk,0x1d5552,.069,.88,-5.026,.61,.213,.107);
  const tent=print(desk,.069,.883,-4.968,.595,.19,0,()=>{},512);
  let last;
  return e=>{
    if(last===e)return;last=e;root.visible=!!e;desk.visible=e?.place!=='hall';talk.visible=e?.place==='hall';
    room.adviser.model.root.visible=!talk.visible;
    room.scene.getObjectByName('健雄书院 · JH01 报到席').visible=!talk.visible;
    if(!e)return;
    if(talk.visible){
      speaker.visible=e.id==='ten';garden.root.visible=!speaker.visible;
      focus.draw((c,h)=>{
        const base=c.createLinearGradient(0,0,1000,h);
        base.addColorStop(0,'#f6e7c7');base.addColorStop(.68,'#fff8e7');base.addColorStop(1,'#f2e4c1');
        c.fillStyle=base;c.fillRect(0,0,1000,h);
        const ink=speaker.visible?'#782e31':'#175a53';
        c.fillStyle=ink;c.fillRect(0,0,1000,13);
        for(let i=0;i<14;i++){c.strokeStyle='#b48d4837';c.lineWidth=2;c.beginPath();c.arc(929,482,78+15*i,0,2*pi);c.stroke()}
        c.fillStyle='#be8d50';c.fillRect(285,158,45,4);
        c.fillStyle=ink;nameLine(c,['东南大学','吴健雄学院','健雄书院'],285,131,390,28);
        text(c,e.title,280,241,speaker.visible?74:53,ink,'"Songti SC",serif',385);
        text(c,speaker.visible?'如何度过我们人生的黄金时代':'从一扇漏窗看见江南',285,285,23,'#4e4435');
        text(c,speaker.visible?'主讲人　江老师':'人文讲座　 /　 园林与生活',285,345,24,ink);
      });
    }else{
      redraw(e);tutor.visible=e.place==='tutor';leader.root.visible=!tutor.visible;
      desk.position.x=e.place==='tutor'?-.358:-6.05;
      tent.draw((c,h)=>{c.fillStyle='#185753';c.fillRect(0,0,1000,h);c.textAlign='center';text(c,e.kind,500,122,73,'#edcf8f');text(c,e.title,500,246,92,'#fff8da','system-ui',951)});
    }
  };
}
function muster(scene,x,y,z,a){
  const root=pivot(scene,x,y,z);root.rotation.y=a;root.name='体育馆南广场 · 新生集合';
  const pole=pivot(root,-2.03,0,-2.02);
  block(pole,0x835136,0,1.42,0,.047,2.84,.045);
  block(pole,0x2c4041,0,.117,0,.597,.234,.597);
  block(pole,0x8e252b,-.796,2.325,0,1.579,.861,.033);
  print(pole,-.796,2.325,.02,1.576,.854,0,(c,h)=>{
    c.fillStyle='#ac3530';c.fillRect(0,0,1000,h);c.textAlign='center';
    c.fillStyle='#fff3c6';nameLine(c,['东南大学','吴健雄学院'],500,108,810,89,true);
    c.fillStyle='#efc581';c.fillRect(98,181,804,3);
    c.fillStyle='#ffe5a3';title(c,'JH01',500,291,780,200,11,roman,600);
    c.fillStyle='#ffecd1';title(c,'2023    /    新生军训',500,450,770,58,5,sans,500);
  });
  block(pole,0xd59a54,0,2.838,0,.081,.083,.081);
  for(const [n,x,z] of [[0,2.8,-2.65],[1,3.58,-2.65]]){
    const m=pivot(root,x,0,z);
    block(m,0xac783f,0,.18,0,.661,.36,.46);
    for(let k=0;k<9;k++){
      const u=(k%3-1)*.151,v=(Math.floor(k/3)-1)*.132;
      block(m,0xaac8c9,u,.437,v,.084,.206,.09);block(m,n?0xad3432:0x326575,u,.56,v,.049,.042,.053);
    }
  }
  for(let j=0;j<12;j++){
    const height=.963+.038*Math.sin(281*j),x=-2.68+j%4*1.32,z=-4.04-Math.floor(j/4)*1.56;
    const g=pivot(root,x,0,z);g.scale.setScalar(height);
    g.rotation.y=(j===3?pi+.08:0)+.047*Math.sin(j*42);
    const olive=j%3===0?0x617861:j%3===1?0x5e7567:0x596952;
    const skin=[0xe8b490,0xd8a078,0xeabaa1][j%3];
    part(g,'gathering.'+(j%3),({section,ball,tube,box})=>{
      for(const d of [-1,1]){
        const dx=.103*d;
        section(0x425646,[[.087,.073,.08,0,dx],[.19,.061,.069,-.005,dx],[.42,.082,.082,0,dx],
          [.63,.085,.103,-.005,dx],[.923,.104,.116,-.006,dx]],12,.91,1);
        box(0x202829,dx,.065,-.053,.135,.107,.255,.029);
        section(olive,[[.88,.049,.061,0,d*.247],[1.131,.056,.066,0,d*.229],[1.36,.075,.081,0,d*.179],
          [1.414,.042,.052,0,d*.17]],12,.874);
        ball(skin,d*.242,.828,-.01,.031,.079,.04);
      }
      section(olive,[[.833,.19,.136],[1.06,.163,.112],[1.324,.203,.124],[1.404,.184,.106],[1.442,.082,.066]],16,.88);
      box(0x374738,0,1.035,0,.353,.072,.251,.014);
      for(let k=0;k<27;k++){
        const u=Math.cos(k*13)*.127,v=.866+(k*27%126)*.004;
        box([0x7d865d,0x495c4e,0x849386][k%3],u,v,(k%2?1:-1)*(.122-Math.abs(u)*.18),.055,.019,.016,.003);
      }
      ball(skin,0,1.561,-.006,.092,.127,.104);ball(skin,0,1.452,0,.065,.094,.074);
      ball(0x28232a,0,1.586,.027,.099,.119,.097);
      for(const d of [-1,1]){ball(0x271f28,.034*d,1.563,-.102,.011,.004,.004);ball(skin,.09*d,1.559,0,.013,.026,.019)}
      section(0x3c5447,[[1.604,.113,.121],[1.655,.117,.129],[1.701,.111,.114],[1.717,.078,.093]],12,.88);
      ball(0x354e42,0,1.613,-.104,.109,.012,.088);box(0xbb4a33,0,1.658,-.13,.021,.025,.004);
      if(j%3===1)ball(0x30282e,0,1.55,.108,.052,.055,.064);
    });
  }
  return root;
}
export function chapterStudio(ctx,year){
  const {state,scene,actor,ground,original}=ctx;
  const y=state.term.year,film=new T.PerspectiveCamera(38,1,.05,900),episode=document.getElementById('episode');
  let reception,students,field,flag,event;
  const hideAvatar=()=>{actor.root.visible=false};
  function update(p,t,id){
    const g=goal(y),outside=!id&&!state.academy&&year.active();
    const [,x,z,a]=year.training;
    const duty=outside&&(g==='drill'||g==='finish')&&Math.hypot(p.x-x,p.z-z)<68;
    if(duty&&!students)students=muster(scene,x,ground(x,z)??0,z,a);
    if(students)students.visible=duty;
    const place=outside&&g==='field'?year.nextPlace():null;
    const waiting=place&&Math.hypot(p.x-place[1],p.z-place[2])<48;
    if(waiting&&!field){
      field=pivot(scene);field.name='阿禾 · 踩点';
      classmate(field,0,0,pi-.12,0xdf955a,0x50352c,true);
      flag=print(field,0,2.08,0,1.28,.28,0,(c,h)=>{
        c.fillStyle='#164c45';c.fillRect(0,0,1000,h);c.textAlign='center';text(c,'阿 禾　/　JH01',500,147,95,'#ffdea6');
      },512);
    }
    if(field){
      field.visible=!!waiting;
      if(waiting){
        const [,u,v,b]=place,xx=u-1.53*Math.cos(b)-1.21*Math.sin(b),zz=v+1.53*Math.sin(b)-1.21*Math.cos(b);
        field.position.set(xx,ground(xx,zz,p.y+1.31)??p.y,zz);
        field.rotation.y=Math.atan2(p.x-xx,p.z-zz);flag.face.position.y=2.018+.035*Math.sin(t*2.75);
      }
    }
    event=state.academy?year.booked():null;
    // Keep the lecturer for the closing dialogue, including the second
    // character's notes, but not while waiting for a future booking.
    if(event&&!nextSession(state,event).live&&
      !(episode.open&&[event.place,'lectern'].includes(episode.dataset.view)))event=null;
    if(state.academy&&event&&!reception)reception=seminar(original.room);
    if(state.academy&&reception)reception(event);
    if(event?.place==='hall')document.getElementById('mentorTag').hidden=true;
  }
  function view(camera){
    if(!episode.open)return;
    const kind=state.academy&&episode.dataset.office==='true'?'office':episode.dataset.view;
    if(!kind||kind==='duo'||kind==='sports')return;
    const mobile=camera.aspect<.91,wide=innerHeight<=560&&camera.aspect>=1.45;
    function aim(x,h,z,u,b,v,fov){
      film.aspect=camera.aspect;film.fov=fov;film.clearViewOffset();
      film.userData.portrait=kind==='lectern';
      film.position.set(x,h,z);film.lookAt(u,b,v);
      if(wide&&kind!=='lectern')film.setViewOffset(innerWidth,innerHeight,innerWidth*.248,-innerHeight*.18,innerWidth,innerHeight);
      film.updateProjectionMatrix();
      return film;
    }
    // Frame the physical wall at its own depth. The dialog sits to its
    // right on short screens, below it on tall ones. Shift the lens so the
    // name strip stays level without changing the player's orbit camera.
    function wallShot(x,y,z,distance,span,rise){
      const a=camera.aspect;
      const height=Math.max(rise,span/(a*(wide?.425:1)));
      const fov=360/Math.PI*Math.atan(height/(2*distance));
      const cam=aim(origin+x+.12,y,z+distance,origin+x,y,z,fov);
      const shift=wide?0:mobile?.22:innerHeight<690?.177:.111;
      cam.setViewOffset(innerWidth,innerHeight,wide?innerWidth*.271:0,innerHeight*shift,innerWidth,innerHeight);
      return cam;
    }
    if(kind==='office')return wallShot(-13.24,1.493,-2.447,mobile?6.43:4.65,4.39,4.59);
    if(kind==='lectern'&&event?.id==='ten'){
      const x=origin-14.321,side=episode.dataset.angle==='side';
      const a=side?.724:.132,d=mobile?1.23:1.45;
      const h=mobile?1.542:1.625;
      return aim(x+Math.sin(a)*d,side?1.566:1.606,-2.13+Math.cos(a)*d,x+(mobile?.011:side?-.034:-.088),h,-2.13,mobile?35:16.05);
    }
    if(kind==='hall'&&event)return wallShot(-13.55,1.737,-2.422,mobile?4.2:3.1,3.14,1.91);
    if(kind==='tutor'||kind==='room'){
      const x=origin+(kind==='tutor'?-.358:-6.05);
      return aim(x+.13,1.512,-3.245,x-.253,mobile?.677:.815,-5.74,mobile?53:42);
    }
    if(kind==='class'||kind==='exam'){
      const x=kind==='exam'?2900:3100;
      return aim(x+1.883,1.881,2.07,x+.372,mobile?.152:.752,-4.03,mobile?48:40);
    }
    if(kind==='drill'){
      const [,x,z]=year.training;hideAvatar();
      return aim(x+.62,1.74,z+3.38,x-.69,mobile?-.48:.65,z-4.12,mobile?55:45);
    }
    if(kind==='field'&&field?.visible){
      const p=field.position,a=field.rotation.y;hideAvatar();
      return aim(p.x+Math.sin(a)*2.25,1.55+p.y,p.z+Math.cos(a)*2.25,p.x,p.y+(mobile?1:1.14),p.z,mobile?50:39);
    }
    if(kind==='desk')return aim(2801.39,1.71,3.47,2799.63,mobile?.338:.723,-.01,mobile?52:42);
  }
  return {update,view};
}
