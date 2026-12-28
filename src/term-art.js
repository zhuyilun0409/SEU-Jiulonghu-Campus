import {welcomeTent} from './north-arrival.js';
import {counter} from './shuttle/pin.js';
import * as T from 'three';
import {title,nameLine,sans,roman} from './lettering.js';
import R from '@dimforge/rapier3d-compat';
import {kit,pi,V} from './academy-kit.js';
import {studyPartner} from './songfeng.js';
import {deskPose} from './indoor-pose.js';
import {destinations,plans,publicDoors,gymFront} from './term-plan.js';
import {campus,axis} from './taoyuan-plan.js';

export const wall=0xf2f0e9,metal=0x59636a,ink=0x26373d,oak=0xc59466,trim=0xd3d5d1,mint=0x27766d;
export const half=pi/2;
export function print(parent,x,y,z,w,h,a,paint,res=768){
  const c=document.createElement('canvas');c.width=res;c.height=Math.round(res*h/w);
  const ctx=c.getContext('2d');ctx.scale(c.width/1000,c.height/(1000*h/w));
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const face=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,toneMapped:false}));
  face.position.set(x,y,z);face.rotation.y=a;parent.add(face);
  const draw=fn=>{ctx.save();fn(ctx,1000*h/w);ctx.restore();tex.needsUpdate=true};
  draw(paint);return {face,draw};
}
export function text(c,s,x,y,size,color='#fff',font='system-ui',max=950){
  c.fillStyle=color;c.font=`600 ${size}px ${font}`;c.fillText(s,x,y,max);
}
export function plant(k,x,z,h,y=0){
  const {cylinder,part,pipe,rand}=k,d=h*.32;
  cylinder(0xe3d8c2,x,y+d*.46,z,d,d*.92);cylinder(0x574331,x,y+d*.93,z,d*.92,.013);
  cylinder(0xb3a695,x,y+.04*d,z,d*1.06,d*.08,'metal');
  for(let j=0;j<21;j++){
    const a=j*2.4,b=rand()*.89+.3,r=h*Math.sin(b)*.3;
    const tip=[x+Math.sin(a)*r,y+h*(.36+.48*Math.cos(b)),z+Math.cos(a)*r];
    pipe(0x507139,[x,y+d*.89,z],tip,.0042*h,'paint');
    part('leaf','paint',[0x3d7551,0x518449,0x729452][j%3],...tip,.124*h,.405*h,.039*h,new T.Quaternion().setFromEuler(new T.Euler(b,a,.09,'YXZ')));
  }
  if(y===0)k.solid(x,d/2,z,d,d,d);
}
export function books(k,x,y,z,count,side=false){
  const colors=[0x264b68,0xa95342,0xe2e1c9,0x547b77,0xe2b969,0xd5d5cc,0x5d5973];
  for(let i=0;i<count;i++){
    const h=.176+k.rand()*.121,n=i*.044;
    k.box(colors[Math.floor(k.rand()*7)],x+(side?0:n),y+h*.5,z+(side?n:0),side?.179:.041,h,side?.041:.179);
    k.box(0xf3efe5,x+(side?-.091:n),y+h*.68,z+(side?n:.091),side?.005:.034,.019,side?.034:.005);
  }
}
export function furnitureSeat(k,x,z,yaw,type,colour,occupied=false){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  function piece(kind,col,u,y,v,w,h,d,mat='paint'){
    k.part(kind,mat,col,x+u*c+v*s,y,z-u*s+v*c,w,h,d,yaw);
  }
  for(const t of [-1,1]){
    piece('box',metal,t*.215,.234,0,.031,.43,.034,'metal');
    piece('box',metal,t*.215,.033,0,.042,.039,.493,'metal');
    piece('box',metal,t*.196,.607,.194,.027,.352,.041,'metal');
    for(const v of [-.187,.187])piece('stem',ink,t*.215,.026,v,.07,.052,.07);
  }
  piece('soft',colour,0,.45,0,.49,.087,.45);
  piece('soft',colour,0,.795,.226,.504,.394,.065);
  piece('soft',0x404d51,0,.918,.226,.173,.032,.073);
  k.solid(x,.478,z,.469,.956,.465,yaw);
  if(!occupied)k.sit(x,z,yaw,yaw,type);
  k.pool(x,z,.57,.47);
}

// The window view is geometry, so parallax and sunlight survive camera movement.
export function studio(world,seats,id,view){
  let seed=plans[id].x;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const spec=plans[id],k=kit(world,seats,random,spec.x,!!view),{box,part,pipe,scene,group}=k;
  scene.name=spec.title;const height=id==='suite'?6:0;
  const fill=new T.HemisphereLight(0xfffefd,0xd4d6d6,1.8),sun=new T.DirectionalLight(0xffeac7,2.2);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  const width=view?.span??(id==='suite'?7:18);
  Object.assign(sun.shadow.camera,{left:-width,right:width,top:width,bottom:-width,near:.3,far:67});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.014;sun.shadow.bias=-.00032;
  sun.target.position.set(spec.x,0,0);scene.add(fill,sun,sun.target);
  const night=new T.Color(0x173052),daySky=new T.Color(0xaacff0);
  scene.background=new T.Color();scene.fog=new T.FogExp2(0xd7e4e8,.011);
  if(!view)box(0x839953,0,-height-.17,0,128,.25,115,'outside');
  for(const s of view?[]:[-1,1]){
    const z=s*27;
    box(0xdcc9ad,0,9.2-height,z,95,18.4,6,'outside');
    for(let j=0;j<6;j++){
      const y=1.7+j*3.04-height;
      box(0x405965,0,y,z-s*3.01,94,1.71,.11,'outside');
      box(0xe2e0d6,0,y-1,z-s*3.34,95,.2,.9,'outside');
      for(let q=-17;q<=17;q++){
        box(0xd8d3c6,q*2.7,y,z-s*3.09,.26,1.84,.18,'outside');
        box(0x82999d,q*2.7+1.35,y,z-s*3.08,.07,1.8,.16,'outside');
      }
    }
    for(let i=-6;i<=6;i++){
      const x=i*4.82+random(),v=(13.5+random()*4)*s,H=4.2+random()*2.3-height*.44;
      pipe(0x6c5741,[x,-height,v],[x,H,v],.18,'outside');
      for(let j=0;j<38;j++){
        const a=2.4*j,r=2.7*random();
        part('leaf','outside',[0x367159,0x759248,0x597938,0x93a64e][j%4],x+Math.sin(a)*r,H+2.3*random()-r*.34,v+Math.cos(a)*r,2.17,1.68+random(),2.22,a,false);
      }
    }
  }
  const anim=[];let elapsed=0;
  function person(x,z,yaw,shirt,hair,stand=false){
    const model=studyPartner(group,{standing:stand,shirt,hair}),pose=deskPose(model.root);
    model.root.position.set(x,0,z);model.root.rotation.y=yaw;
    const phase=6*random();
    anim.push(t=>{
      const a=t+phase;model.animate(a);
      if(!stand){
        pose.posture(1,-.13,-.16+.11*Math.sin(a*.96),.12*Math.cos(a*.72));
        pose.right(V(.16,.847,-.359),.29);pose.left(V(-.217,.819,-.38),.1);
      }else{
        pose.posture(1,-.05,.026*Math.sin(a),.28*Math.sin(a*.72),.07+.06*Math.cos(a*14));
        pose.right(V(.294,1.28+.15*Math.sin(a*2),-.301),.32);
      }
    });
    if(stand)k.solid(x,.84,z,.44,1.68,.44);
    return model;
  }
  function finish(){
    k.finish();
    return {scene,group,dispose(){
      k.release();sun.shadow.dispose();
      // The player and activity props are reparented by the shared controller.
      // Only release artwork owned by this room, not the guest avatars' shared rig.
      const owned=new Set();
      group.traverse(obj=>{
        if(obj.isSkinnedMesh){
          obj.skeleton?.dispose();
          if(['hair','sweater','trousers'].includes(obj.material.name))owned.add(obj.material);
          return;
        }
        if(obj.isInstancedMesh)owned.add(obj);
        if(obj.geometry)owned.add(obj.geometry);
        if(obj.material){owned.add(obj.material);if(obj.material.map)owned.add(obj.material.map)}
      });
      for(const asset of owned)asset.dispose();
    },update(dt,state,day){
      elapsed+=dt;k.day.value=day;
      scene.background.copy(night).lerp(daySky,day);scene.fog.color.copy(scene.background);
      sun.position.set(spec.x+Math.cos((state.hour-6)*pi/12)*10,9+4*day,-21);
      sun.intensity=(.11+day*2.04)*(state.weather?.33:1);
      fill.intensity=1.32+.66*day;fill.color.set(day<.28?0xffe7cd:0xfffef9);
      if(view)view.light(sun,fill,scene,spec.x,state,day);
      for(const fn of anim)fn(elapsed,state,day);
    }};
  }
  return Object.assign(k,{finishRoom:finish,anim,person});
}

export function outdoorSigns(scene,world,ground){
  const items=[];
  for(const {pin:[name,x,z,a],height,room} of publicDoors){
    const g=new T.Group();g.name=name+' · 入馆';g.position.set(x,height+.045,z);g.rotation.y=room==='dining'?a+half:a;
    const gold=new T.MeshBasicMaterial({color:0xffdc78,side:T.DoubleSide});
    for(const [r,w] of [[1,.047],[1.11,.015]]){
      const ring=new T.Mesh(new T.RingGeometry(r-w,r,64),gold);ring.rotation.x=-half;g.add(ring);
    }
    for(const s of [-1,1]){
      const bar=new T.Mesh(new T.BoxGeometry(.46,.014,.07),gold);bar.rotation.y=-s*.6;bar.position.set(.18*s,0,-.19);g.add(bar);
    }
    scene.add(g);items.push(g);
  }
  function display(x,z,yaw,build){
    const g=new T.Group();g.position.set(x,ground(x,z,2.1)??.16,z);g.rotation.y=yaw;scene.add(g);
    const box=(col,u,y,v,w,h,d)=>{
      const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:col}));
      m.position.set(u,y,v);m.castShadow=true;g.add(m);return m;
    };
    build(g,box);items.push(g);g.visible=false;return g;
  }
  let volunteer;
  for(const [x,z,name,en,col] of [[-224.35,-257.86,'湖滨餐厅','LAKESIDE DINING',0x1c554d],[-539.51,551.42,'橘园超市','CAMPUS MARKET',0x146e58]]){
    display(x,z,.063,(g,b)=>{
      if(name==='橘园超市')g.scale.x=.391;
      b(col,0,2.934,0,5.59,.73,.288);b(0xffdeae,0,2.55,.036,5.65,.045,.281);
      for(const d of [-1,1]){
        b(0x31494a,d*1.13,1.28,0,2.238,2.54,.137);b(0x557779,d*1.123,1.409,.075,2.131,2.061,.033);
        b(0xd6b57b,d*.189,1.344,.156,.047,.811,.081);b(col,d*1.125,1.027,.135,2.191,.108,.051);
      }
      print(g,0,2.94,.157,5.55,.709,0,(c,h)=>{
        c.fillStyle=name==='湖滨餐厅'?'#1c554d':'#146e58';c.fillRect(0,0,1000,h);c.fillStyle='#fff5df';
        if(name==='橘园超市'){
          c.scale(2.56,1);title(c,name,195,47,348,74,6);title(c,en,195,103,299,19,1,sans,550);
        }else{title(c,name,310,h*.5,430,97,6);title(c,en,746,h*.5,383,36,2,sans,550)}
      });
    });
  }
  display(gymFront.x,gymFront.z,gymFront.yaw,(g,b)=>{
    // The entrance projects out from the original facade. Close the sides
    // and stop the capsule at the handles, in front of the painted doors.
    g.name='体育馆主馆 · 南门';
    const {width,back,front}=gymFront;
    const centre=g.localToWorld(V(0,1.995,(front+back)/2));
    world.createCollider(R.ColliderDesc.cuboid(width/2,2.065,(front-back)/2)
      .setTranslation(centre.x,centre.y,centre.z).setRotation(g.quaternion));
    for(const s of [-1,1])b(0x1e3543,s*(width/2-.06),1.96,back/2,.12,4.06,-back);
    b(0x1e3543,0,1.96,0,width,4.06,.61);
    for(let n=-3;n<=3;n++){
      b(0x426277,n*1.47,1.6,.32,1.38,3.02,.074);
      b(0xabc4c4,n*1.47,1.01,.38,1.38,.079,.028);
      for(const s of [-1,1])b(0xd6b580,n*1.47+s*.167,1.25,.43,.039,.706,.095);
    }
    b(0xf8dca4,0,3.22,.32,10.35,.047,.18);
    print(g,0,3.674,.33,8.2,.774,0,(c,h)=>{
      c.fillStyle='#1e3543';c.fillRect(0,0,1000,h);c.fillStyle='#ffe4ae';
      title(c,'九龙湖体育馆',359,h/2,463,71,9);title(c,'主馆  /  SOUTH',744,h/2,292,33,1,sans,550);
    });
  });
  display(...counter,(g,b)=>{
    g.name='三号馆飞羽 · 约球处';
    const centre=g.localToWorld(V(0,.585,0));
    world.createCollider(R.ColliderDesc.cuboid(.83,.6,.345)
      .setTranslation(centre.x,centre.y,centre.z).setRotation(g.quaternion));
    b(0x164254,0,.48,0,1.6,.94,.61);
    b(0x15927d,0,.54,.315,1.53,.77,.04);
    b(0xd7ac6b,0,1,0,1.72,.105,.7);
    for(const d of [-1,1])b(0x22465b,d*.722,1.61,-.242,.073,1.27,.071);
    b(0x183a4a,0,2.08,-.197,1.74,.46,.1);
    print(g,0,2.08,-.139,1.725,.445,0,(c,h)=>{
      c.fillStyle='#123d50';c.fillRect(0,0,1000,h);
      c.fillStyle='#ffde96';c.font='800 129px system-ui';c.textBaseline='middle';c.textAlign='center';
      c.fillText('03',141,h*.5);
      c.fillStyle='#fff4ce';c.font='bold 76px system-ui';c.fillText('BADMINTON',613,h*.5);
    });
    for(const d of [-1,1]){
      const hoop=new T.Mesh(new T.TorusGeometry(.146,.013,6,26),new T.MeshStandardMaterial({color:d===1?0xffba5e:0x88fff2}));
      hoop.scale.y=1.24;hoop.position.set(d*.298,1.611,-.131);g.add(hoop);
      b(0xe7f0de,d*.298,1.226,-.132,.029,.423,.032);
    }
  });
  const tent=display(...welcomeTent,(g,b)=>{
    g.name='北门 · 迎新引导处';
    b(0xb9b6a9,0,-.085,.03,4.3,.17,3.05);
    for(const u of [-1.75,1.75])for(const z of [-1.15,1.15])b(0xe9e9e4,u,1.25,z,.042,2.5,.042);
    const top=new T.Mesh(new T.CylinderGeometry(.32,1,1,4).rotateY(pi/4),new T.MeshStandardMaterial({color:0xa52632}));
    top.scale.set(2.87,.63,2);top.position.y=2.85;g.add(top);
    b(0x982535,0,2.426,0,4.06,.34,2.84);
    print(g,0,2.427,1.427,4,.33,0,(c,h)=>{
      c.fillStyle='#972232';c.fillRect(0,0,1000,h);
      c.fillStyle='#ffe5b4';title(c,'吴健雄学院',308,h/2,323,52,8);
      c.fillRect(498,20,2,h-40);
      c.fillStyle='#fff5df';title(c,'迎新引导处',693,h/2,333,49,7,sans,600);
    });
    b(0x17645d,0,.407,.56,2.71,.805,.763);b(wall,0,.82,.56,2.76,.042,.81);
    print(g,0,.445,.95,2.69,.648,0,c=>{
      c.fillStyle='#12534e';c.fillRect(0,0,1000,260);
      c.fillStyle='#efd3a0';title(c,'2023    /    WELCOME',211,47,330,32,4,sans,600);
      c.fillRect(407,45,545,2);
      c.fillStyle='#fff7e5';title(c,'北门迎新',303,144,523,106,10,sans,600);
      c.fillStyle='#f4d69a';c.fillRect(605,91,3,106);
      c.fillStyle='#fff7e5';title(c,'咨询处',800,146,310,81,6,sans,600);
    });
    for(let i=0;i<3;i++)b([wall,0x983637,0xfff6d3][i],-.64,.85+i*.036,.62,.42,.032,.28);
    b(0xb03633,.73,1,.48,.34,.31,.074);
    // Paper campus maps and the counter's back rail ground the volunteer.
    for(const x of [-1.75,1.75])for(const z of [-1.15,1.15])b(0x414748,x,.051,z,.223,.103,.224);
    for(const side of [-1,1])b(0xedebe3,side*1.75,2.22,0,.043,.055,2.28);
    for(const x of [.14,.53]){
      b(0xede6ce,x,.854,.714,.358,.018,.233);
      b(0xb4c6b0,x,.864,.714,.27,.007,.164);
      b(0x688e97,x,.868,.714,.042,.004,.165);
    }
    print(g,.73,1,.52,.338,.29,0,(c,h)=>{c.fillStyle='#aa2a39';c.fillRect(0,0,1000,h);text(c,'志愿者',56,552,288)},256);
    volunteer=studyPartner(g,{standing:true,shirt:0xff6454,hair:0xf4cc90});
    volunteer.root.position.set(-.796,0,-.16);volunteer.root.rotation.y=pi+.21;
  });
  const desk=tent.localToWorld(V(0,.415,.56));
  world.createCollider(R.ColliderDesc.cuboid(1.355,.415,.383).setTranslation(desk.x,desk.y,desk.z).setRotation(tent.quaternion));
  for(const [p,a,label,sub,col] of [[destinations.dorm,axis,'桃园八舍','TAOYUAN    /    C    ·    3F    310','#205d5d'],[destinations.teaching,.0627,'教  一','J1      /      TEACHING   BUILDING    01','#7c3436']]){
    const dorm=p===destinations.dorm;
    const [x,z]=dorm?campus(16,-39.14):[345.3,71.78];
    const door=display(x,z,a,(g,b)=>{
      const marker=new T.Mesh(new T.RingGeometry(.92,.968,56),new T.MeshBasicMaterial({color:0xffda7f,side:T.DoubleSide}));
      marker.rotation.x=-half;marker.position.set(0,.055,2.38);g.add(marker);
      if(!dorm)return;
      b(0xd9d5c4,0,3.22,0,4.95,.24,1.82);b(0x303f43,0,2.843,.53,4.18,.656,.166);
      print(g,0,2.845,.62,4.14,.619,0,(c,h)=>{
        c.fillStyle=col;c.fillRect(0,0,1000,h);
        c.strokeStyle='#dbbe7f';c.lineWidth=2;c.strokeRect(7,7,986,h-14);
        c.fillStyle='#fff1d6';title(c,label,422,55,430,82,14);
        c.fillStyle='#f2d09d';c.fillRect(660,25,2,59);
        c.fillStyle='#ffebbf';title(c,'C',727,54,85,84,0,roman,600);
        c.fillStyle='#f4dcaa';title(c,sub,500,117,710,26,3,sans,500);
      });
      for(const s of [-1,1]){
        b(0xa39784,1.91*s,1.37,.28,.34,2.76,.69);
        b(0x354c53,.85*s,1.26,.195,1.69,2.52,.15);
        b(0x729098,.85*s,1.39,.283,1.56,2.08,.026);
        b(0x314145,.85*s,.92,.321,1.68,.1,.045);b(0xe4cc99,.168*s,1.25,.38,.042,.64,.05);
      }
    });
    if(dorm)world.createCollider(R.ColliderDesc.cuboid(2.04,1.48,.53).setTranslation(x,1.48,z).setRotation(door.quaternion));
  }
  return (p,t,inside)=>{
    for(const g of items)g.visible=!inside&&g.position.distanceToSquared(p)<92**2;
    if(tent.visible)volunteer.animate(t);
  };
}

export function reception(scene,world){
  const parent=new T.Group();scene.add(parent);parent.name='健雄书院 · JH01 报到席';
  parent.position.set(2400-13.934,0,-1.645);
  function block(x,y,z,w,h,d,color){
    const part=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}));
    part.position.set(x,y,z);part.castShadow=true;parent.add(part);return part;
  }
  block(0,.38,0,2.453,.76,.501,0x174a48);block(0,.785,0,2.51,.059,.566,0xd3ad7b);
  world.createCollider(R.ColliderDesc.cuboid(1.24,.398,.266).setTranslation(parent.position.x,.398,parent.position.z));
  const front=print(parent,0,.399,.255,2.448,.667,0,()=>{});
  const screen=print(parent,.814,1.794,-.802,3.88,1.828,0,()=>{},1280);
  const side=print(parent,-2.359,.695,-.177,.596,.727,-half,()=>{},512);
  const sign=print(parent,.843,.947,.106,.574,.22,0,()=>{},512);
  block(.843,.926,.061,.582,.229,.079,0x1d4d51);
  for(let i=0;i<3;i++)block(-.676,.829+.027*i,.012,.324,.027,.237,[0x7d332f,0xf6edde,0xe3c79d][i]);
  for(let i=0;i<5;i++)block(-.047,.819+i*.004,.063,.345,.004,.223,0xfaf6e9).rotation.y=.137*i;
  block(.238,.831,.086,.023,.022,.195,0x173450).rotation.y=.51;
  block(.423,.825,-.023,.093,.016,.119,0xb5362b);
  block(.423,.877,-.023,.058,.094,.064,0x9f322f);
  let registered;
  return done=>{
    if(registered===done)return;registered=done;
    front.draw((c,h)=>{
      c.fillStyle='#0d5650';c.fillRect(0,0,1000,h);
      c.fillStyle='#ebce93';nameLine(c,['东南大学','吴健雄学院'],47,56,632,59);
      c.fillRect(47,105,906,2);
      c.fillStyle='#fff7e5';title(c,done?'健雄书院':'新生报到',292,181,493,111,14);
      c.fillStyle='#ebce93';c.fillRect(582,147,3,66);
      c.fillStyle='#fff7e5';title(c,done?'课程咨询':'JH01 班',779,180,319,69,5,sans,600);
    });
    side.draw((c,h)=>{
      c.fillStyle='#893438';c.fillRect(0,0,1000,h);c.textAlign='center';
      c.strokeStyle='#e2bb81';c.lineWidth=6;c.strokeRect(30,30,940,h-60);
      c.fillStyle='#ffefd1';title(c,done?'健雄书院':'新生报到',500,336,810,191,12);
      c.fillStyle='#e2bb81';c.fillRect(373,517,254,5);
      c.fillStyle='#ffd9a2';title(c,done?'课程咨询':'JH01',500,719,780,183,6,done?sans:roman,600);
    });
    screen.draw((c,h)=>{
      c.fillStyle='#f6efdf';c.fillRect(0,0,1000,h);c.fillStyle='#80302f';c.fillRect(0,0,1000,82);
      c.fillStyle='#fff7dc';nameLine(c,['东南大学','健雄书院'],45,41,620,57);
      // At this desk the adviser stands in front of the left third.
      for(let j=0;j<8;j++){
        c.beginPath();c.arc(39,476,92+j*36,0,2*pi);c.lineWidth=3;c.strokeStyle='#d5b98680';c.stroke();
      }
      c.fillStyle='#18534d';title(c,done?'积健为雄':'欢迎新同学',650,222,531,101,8);
      c.fillStyle='#bf8743';c.fillRect(598,305,104,5);
      c.fillStyle='#793e30';title(c,done?'吴健雄学院  ·  学业交流':'2023 级   /   JH01 班新生报到',650,369,550,36,2,sans,600);
    });
    sign.draw((c,h)=>{c.fillStyle='#923c3c';c.fillRect(0,0,1000,h);text(c,done?'学业咨询':'JH01 班',92,273,192,'#fff9db')});
  };
}
