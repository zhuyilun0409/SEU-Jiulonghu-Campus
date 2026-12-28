import * as T from 'three';
import {pieces,panelTexture,label} from './art.js';
import {basketCourt as court} from './basket.js';
import {courtSurface} from './basket-floor.js';

const {hoopZ,boardZ,boardWidth,boardHeight,boardBottom,boardDepth,rimHeight,rimRadius}=court;
const {PI,cos,sin}=Math;
const steel=0x213445,trim=0xb6ccce,white=0xfffdfa,orange=0xff5c19;

// Batch the static trusses, fence supports and stands. No extra light per bulb.
function beam(parts,a,b,r,tint){
  const start=new T.Vector3(...a),end=new T.Vector3(...b),v=end.clone().sub(start);
  const shape=new T.CylinderGeometry(r,r,v.length(),8);
  shape.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));
  parts.add(shape.translate(...start.lerp(end,.5).toArray()),tint);
}

function basketNet(holder){
  const cords=pieces();
  const knot=(i,row)=>{
    const a=(i+(row%2)*.5)*PI/6,r=[rimRadius,.216,.185,.151,.135,.13][row];
    return [r*cos(a),-row*.087,r*sin(a)];
  };
  for(let i=0;i<12;i++){
    for(let row=0;row<5;row++){
      const p=knot(i,row);
      beam(cords,p,knot(i,row+1),.005,white);
      beam(cords,p,knot(i+(row%2?1:-1),row+1),.005,white);
    }
    beam(cords,knot(i,5),knot(i+1,5),.004,white);
  }
  const mesh=cords.solid(holder,'街篮 · 篮网');
  mesh.position.set(0,rimHeight-.018,hoopZ);
  mesh.material.emissive.setHex(0x888888);mesh.castShadow=false;
  return mesh;
}

function basketStand(parent,indoor){
  const holder=new T.Group();holder.name='街篮 · 篮架';parent.add(holder);
  const frame=pieces(),{box}=frame;
  const pad=indoor?0x17416b:0x07505a;
  // The board face, not the support or the endline, is 375 mm behind the ring.
  const post=-8.09;
  box(0,.115,post-.10,1.1,.23,1.46,steel);
  box(0,.47,post-.13,.98,.56,1.25,pad);
  box(0,2.07,post,.25,2.82,.25,steel);
  box(0,1.36,post+.10,.55,1.72,.43,pad);
  box(0,2.17,post+.10,.56,.07,.44,indoor?0xe5b55c:0xf7bc85);
  box(0,3.38,(post+boardZ)/2-.08,.20,.19,boardZ-post,steel);
  for(const side of [-1,1]){
    beam(frame,[side*.11,2.32,post],[side*.08,3.38,boardZ-.46],.051,steel);
    beam(frame,[0,3.38,boardZ-.95],[side*.64,3.74,boardZ-.055],.036,steel);
    beam(frame,[0,3.37,boardZ-.95],[side*.64,3.07,boardZ-.055],.036,steel);
    box(side*.65,3.415,boardZ-.065,.055,.77,.045,steel);
    box(side*.882,3.425,boardZ-.035,.045,1.05,.061,steel);
    box(side*.86,3.425,boardZ+.004,.043,1.005,.012,white);
    box(side*.27,3.275,boardZ+.009,.05,.45,.012,white);
  }
  for(const y of [2.92,3.93])box(0,y,boardZ-.035,1.8,.04,.062,steel);
  for(const y of [2.96,3.89])box(0,y,boardZ+.004,1.75,.043,.012,white);
  for(const y of [3.075,3.475])box(0,y,boardZ+.009,.59,.05,.012,white);
  box(0,2.902,boardZ-.025,1.82,.065,.10,pad);
  box(0,3.01,boardZ+.018,.178,.14,.036,orange);
  box(0,3.026,(boardZ+hoopZ-rimRadius)/2,.144,.04,hoopZ-rimRadius-boardZ,orange);
  frame.solid(holder,'街篮 · 支架与瞄准框');
  const board=new T.Mesh(new T.BoxGeometry(boardWidth,boardHeight,boardDepth),new T.MeshStandardMaterial({
    color:0xadd6df,transparent:true,opacity:.48,depthWrite:false,roughness:.17,metalness:.09
  }));
  board.name='街篮 · 篮板';board.position.set(0,boardBottom+boardHeight/2,boardZ-boardDepth/2);holder.add(board);
  const tube=.012;
  const rim=new T.Mesh(new T.TorusGeometry(rimRadius+tube,tube,10,64),
    new T.MeshStandardMaterial({color:orange,emissive:0x982008,roughness:.42}));
  rim.name='街篮 · 篮圈';rim.rotation.x=PI/2;rim.position.set(0,rimHeight-tube,hoopZ);
  rim.castShadow=true;holder.add(rim);
  return {net:basketNet(holder),rim};
}

function mural(){
  return panelTexture(2048,240,(g,w,h)=>{
    g.fillStyle='#103644';g.fillRect(0,0,w,h);
    g.fillStyle='#f79054';g.beginPath();g.arc(1575,117,96,0,PI*2);g.fill();
    for(const [i,color] of ['#336e71','#24837c','#55aa96','#173e51'].entries()){
      g.fillStyle=color;g.beginPath();g.moveTo(0,h);
      for(let k=0;k<=48;k++){
        const x=k*w/48;
        g.lineTo(x,108+i*29+Math.sin(k*37.2+7*i)*11+24*sin(k*.59+i)+22*sin(k*.16-i));
      }
      g.lineTo(w,h);g.fill();
    }
    g.fillStyle='#113541';g.beginPath();g.moveTo(0,0);g.lineTo(710,0);g.lineTo(528,h);g.lineTo(0,h);g.fill();
    g.save();g.transform(1,0,-.74,1,0,0);
    for(const [i,c] of ['#f79c5a','#fbdca9','#83c7ae'].entries()){g.fillStyle=c;g.fillRect(676-i*38,0,20,h)}
    g.restore();
    g.fillStyle='#fff3d8';g.font='800 86px "PingFang SC",sans-serif';g.fillText('桃园球场',129,130);
    g.font='700 24px "Helvetica Neue",sans-serif';g.fillStyle='#95d2c4';g.fillText('T A O Y U A N   /   J I U L O N G H U',130,177,354);
    g.fillStyle='#fff3d8';g.font='italic 900 102px "Arial Black",sans-serif';g.fillText('SEU',1715,160);
  });
}

function fence(parent,backParts,wings){
  const mesh=panelTexture(128,128,(g,w,h)=>{
    g.strokeStyle='#315954';g.lineWidth=4;
    g.beginPath();g.moveTo(0,h/2);g.lineTo(w/2,0);g.lineTo(w,h/2);g.lineTo(w/2,h);g.closePath();g.stroke();
  });
  mesh.wrapS=mesh.wrapT=T.RepeatWrapping;mesh.repeat.set(83,15);
  const mat=new T.MeshBasicMaterial({map:mesh,transparent:true,opacity:.69,depthWrite:false,side:T.DoubleSide});
  for(const [x,z,yaw] of [[0,-9.5,0],[-10,0,PI/2],[10,0,-PI/2]]){
    const back=x===0,len=back?20:19;
    const wire=new T.Mesh(new T.PlaneGeometry(len,4.15),mat);
    wire.position.set(x,2.075,z);wire.rotation.y=yaw;
    const side=wings[+(x>0)];
    (back?parent:side.group).add(wire);
    const parts=back?backParts:side.rail;
    for(let i=0;i<=8;i++){
      const u=(i/8-.5)*len;
      parts.round(x+(back?u:0),2.1,z+(back?0:u),.038,.045,4.2,0x164d49,8);
    }
    for(const y of [.09,2.15,4.13])parts.box(x,y,z,back?20:.046,.052,back?.046:19,0x1c504b);
  }
}

// Keep the horizon grounded from both corners of the court.
function campusBackdrop(parent,wings){
  const p=pieces(),{box,round,add}=p;
  box(0,-.15,-12,110,.14,90,0x70956a);
  for(const [x,z,w,rows] of [[-17,-32,24,4],[10,-39,30,5],[35,-30,16,4],[-34,-27,11,6]]){
    const h=rows*3.1;
    box(x,h/2,z,w,h,9,0xbc835d);
    box(x,h+.15,z,w+.7,.37,9.72,0x705649);
    box(x,h-.25,z,w+.54,.44,9.54,0xf0d9b7);
    for(let j=0;j<rows;j++)for(let k=0;k<Math.floor(w/2.35)-1;k++){
      const a=x-w/2+2.1+k*2.35,b=j*3.1+1.48;
      box(a,b,z+4.57,1.64,1.83,.23,0xe9daba);
      box(a,b,z+4.71,1.48,1.65,.07,(j+k)%4?0x426473:0x8db4bf);
      box(a,b,z+4.77,.056,1.67,.05,0xe9decb);
    }
  }
  const colors=[0x34634c,0x48764a,0x598348,0x70944f,0x8ba857];
  for(let i=0;i<31;i++){
    const x=i<21?-26+i*2.61:i%2?-13:13;
    const z=i<21?-14-4*cos(i*17)**2:-9+(i-21)*2;
    const trees=i<21?p:wings[+(x>0)].trees;
    const h=4.1+2.55*(.5+.5*sin(i*78));
    trees.round(x,h*.39,z,.12,.21,h*.78,0x684733,9);
    for(let k=0;k<13;k++){
      const a=k*2.39996+i,s=(.64+.45*cos(k*47)**2)*h/4;
      const dx=cos(a)*h*.34,dz=sin(a)*h*.35,dy=h*(.82+.38*k/13);
      if(k%3===1)beam(trees,[x,h*.38,z],[x+dx,dy,z+dz],.075,0x66482d);
      trees.add(new T.IcosahedronGeometry(s,1).scale(1.16,.92,1).translate(x+dx*(1-k*.048),dy,z+dz*(1-k*.048)),colors[Math.min(4,Math.floor((k+i%4)*.31))]);
    }
  }
  for(let i=0;i<38;i++)add(new T.IcosahedronGeometry(1,1).scale(1.3,.98,1.25).translate(i-18.5,.3,-11.6),colors[i%3]);
  const scenery=p.solid(parent,'桃园 · 树荫与宿舍楼');
  scenery.castShadow=false;
}

function outdoor(parent){
  const p=pieces(),{box,round}=p;
  box(0,-.088,0,23,.15,22,0x66867c);
  // Keep each sideline separate. From the corner the camera can cross a
  // fence, especially in portrait. Cull only the foreground wing, before
  // it can cover the lens. The far-side trees stay in the shot.
  const wings=[-1,1].map(sign=>({sign,group:new T.Group(),rail:pieces(),trees:pieces()}));
  fence(parent,p,wings);
  const wall=label(parent,19.72,2.31,mural(),0,1.25,-9.39);
  wall.material.transparent=false;wall.material.depthWrite=true;
  box(0,1.25,-9.46,19.84,2.41,.12,0x1e4a4f);
  for(const s of [-1,1]){
    const x=s*9.55,z=-8.9;
    round(x,3.8,z,.068,.114,7.6,steel,10);
    box(x,7.48,z,1.5,.08,.13,steel);
    for(const u of [-.46,0,.46]){
      box(x+u,7.74,z,.425,.38,.12,steel,-.39);
      box(x+u,7.71,z+.07,.36,.32,.025,0xfff6cc,-.39);
    }
    for(const bz of [-3.6,2.3]){
      const bx=s*9.03;
      for(let i=0;i<4;i++){
        box(bx+(i-1.5)*.125,.45,bz,.11,.054,2.58,0xb77848);
        if(i<3)box(bx+.23*s,.58+.12*i,bz,.052,.10,2.58,0xbf804d);
      }
      for(const dz of [-.96,.96]){
        box(bx,.22,bz+dz,.49,.4,.085,steel);
        box(bx+.26*s,.63,bz+dz,.05,.52,.062,steel);
      }
    }
  }
  p.solid(parent,'桃园 · 场边长椅与围网');
  campusBackdrop(parent,wings);
  for(const {group,rail,trees} of wings){
    parent.add(group);
    rail.solid(group,'桃园 · 边线围网');
    trees.solid(group,'桃园 · 场边树荫').castShadow=false;
  }
  return x=>{
    for(const {sign,group} of wings)group.visible=x*sign<8.73;
  };
}

function scoreboard(parent){
  const map=panelTexture(864,264,()=>{});
  const face=label(parent,4.55,1.39,map,4.92,1.22,-10.61);
  face.material.transparent=false;face.material.depthWrite=true;
  const ctx=map.image.getContext('2d');
  let previous='';
  return g=>{
    const secs=Math.ceil(g.left),left=g.players[0],right=g.players[1];
    const a=left.points,b=right?.points??left.made,stamp=[secs,a,b,g.practice,g.phase].join('/');
    if(stamp===previous)return;
    previous=stamp;
    ctx.fillStyle='#081825';ctx.fillRect(0,0,864,264);
    ctx.strokeStyle='#48616d';ctx.lineWidth=3;ctx.strokeRect(9,9,846,246);
    ctx.textAlign='center';
    const text=(str,x,y,size,color)=>{
      ctx.font='bold '+size+'px "Helvetica Neue",sans-serif';
      ctx.fillStyle=color;ctx.fillText(str,x,y);
    };
    text(g.practice?'PTS':'HOME',142,75,40,'#9ae0ce');
    text(g.practice?'FGM':'AWAY',722,75,40,'#ffb37d');
    text('JIULONGHU',432,75,33,'#efe6d8');
    text(String(a).padStart(2,'0'),142,203,126,'#9ae0ce');
    text(String(b).padStart(2,'0'),722,203,126,'#ffb37d');
    text(Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0'),432,192,92,'#ffc962');
    map.needsUpdate=true;
  };
}

function indoor(parent){
  const p=pieces(),{box}=p;
  box(0,-.085,0,56,.15,74,0x18354f);
  box(0,19,-11.3,56,38,.27,0x304459);
  for(let i=0;i<23;i++)box((i-11)*1.23,1.06,-11,1.19,2.1,.36,0x1e4762);
  for(const y of [2.26,6.94,10.56])box(0,y,-11.02,28,.21,.36,trim);
  for(let i=0;i<=128;i++)box(-14+i*.22,4.6,-11.09,.191,4.55,.12,i%2?0xb47b4c:0xb98455);
  for(let i=-8;i<=8;i++){
    box(i*1.6,8.72,-11.04,1.44,3.15,.13,0xb9ddeb);
    box(i*1.6,8.72,-10.92,1.46,.07,.1,white);
  }
  box(4.92,1.22,-10.72,4.71,1.54,.2,steel);
  for(const s of [-1,1]){
    box(s*13.8,6.2,0,.25,12.4,25,0x22415c);
    box(s*13.62,3.35,0,.12,.24,24,trim);
    for(let i=0;i<11;i++)box(s*13.59,5.35,i*2.22-11,.13,10.7,.14,0x708792);
    for(const z of [-8,-4,0,4,8])box(s*13.65,7.32,z,.14,3.28,3.66,0xafc9d7);
    for(let row=0;row<5;row++){
      const x=s*(9.67+row*.81),y=.38*row;
      box(x,y+.095,0,.82,.21,18.82,0x657785);
      for(let i=-14;i<=14;i++){
        if(i%9===0)continue;
        const z=i*.634,seat=(i+row)%5?0x276590:0x3994ac;
        box(x,y+.26,z,.49,.13,.52,seat);
        box(x+s*.23,y+.46,z,.09,.45,.52,seat);
      }
      box(x-s*.39,y+.2,0,.045,.027,18.79,0xf5cc83);
    }
    // End-wall doors and padded corners.
    for(const x of [s*8.98,s*9.93]){
      box(x,1.32,-10.73,.925,2.64,.1,0x102f47);
      box(x,1.78,-10.664,.61,.82,.04,0x557e8a);
      box(x,1.08,-10.65,.78,.05,.052,trim);
    }
    const banner=panelTexture(384,576,(g,w,h)=>{
      g.fillStyle='#18364f';g.fillRect(0,0,w,h);
      g.strokeStyle='#e7b965';g.lineWidth=12;g.strokeRect(18,18,w-36,h-36);
      g.fillStyle='#ebbf7d';g.textAlign='center';
      g.font='italic 900 125px "Arial Black",sans-serif';g.fillText('SEU',w/2,251);
      g.font='bold 42px sans-serif';g.fillText('1 9 0 2',w/2,345);
      g.fillRect(125,404,134,7);
    });
    label(parent,2.25,3.375,banner,s*5.32,4.68,-10.79);
  }
  // The match camera is behind the near end, like a cutaway broadcast set.
  // No roof struts or rear wall can intervene between the camera and play.
  const stadium=p.solid(parent,'体育馆 · 看台与场馆');
  stadium.castShadow=false;
  return scoreboard(parent);
}

export function createVenue(parent,inside){
  parent.add(courtSurface(inside));
  const {net,rim}=basketStand(parent,inside);
  const view=inside?{updateScore:indoor(parent)}:{sidelines:outdoor(parent)};
  return {net,rim,...view};
}
