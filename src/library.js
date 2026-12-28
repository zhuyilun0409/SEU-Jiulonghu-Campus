import * as T from 'three';
import {studio,plant,print,furnitureSeat,books,half} from './term-art.js';
import {pi,V} from './academy-kit.js';
import {title,sans} from './lettering.js';
import {bridgeWalk} from './lake-bridge.js';

export const stock=[['窗前的九曲桥','建筑与园林','从三楼朝西看，桥上那条朱红色的带子，也跟着桥身拐了六次弯。'],
  ['桃园的晚风','校园随笔','晚课散场，车铃在树影间响了一路。到桃园的时候，食堂二楼还亮着一排灯。'],
  ['水面来信','摄影与光学','拍水面时，试着让镜头再低一点。湖岸会缩成一条线，倒影却能铺满画面。']];
export const libraryLabels={library:'进入李文正图书馆',libExit:'走出图书馆',libRise:'上三楼 · B303',libLower:'回二楼中厅',
  libLoan:'借阅与归还',libFind:'馆藏检索',libShow:'追光剧场 · 放映',libBook:'翻阅馆藏'};
export const restoreLoan=n=>Number.isInteger(n)&&stock[n]?n:null;
export function libraryActions(id,x,z){
  if(id==='library'){
    if(z>8&&Math.abs(x)<3.5)return 'libExit';
    if(z< -6.1&&Math.abs(x)<3.2)return 'libRise';
    if(x< -3.7&&x> -11.9&&z> -2.5&&z<.27)return 'libLoan';
    if(x>4.4&&x<11.15&&z> -1.92&&z<.69)return 'libFind';
  }else{
    if(x>16.45&&Math.abs(z)<2.6)return 'libLower';
    if(z< -6.56&&x> -11.9&&x< -5.4)return 'libShow';
    if(x>8&&x<16.6&&z>2.56)return 'libBook';
  }
  return '';
}
export function libraryUse(key,{enter,leave,state,save,notify,sounds,openWatch},journal){
  if(key==='library')return enter('library');
  if(key==='libExit')return leave();
  if(key==='libRise')return enter('reading');
  if(key==='libLower')return enter('library',[0,-5.66,pi]);
  if(key==='libShow'){
    state.projecting=!state.projecting;sounds.confirm();notify(state.projecting?'放映中 · 桥上四时':'放映结束');return;
  }
  const {say,close}=journal,loan=state.term.loan;
  const borrow=n=>{state.term.loan=n;save();sounds.paper();close();notify(n===null?'图书已归还':'已借阅《'+stock[n][0]+'》')};
  function show(n){
    const [name,cat,line]=stock[n];
    say('《'+name+'》',line,[[loan===n?'归还本书':loan==null?'借阅本书':'归还上一本并借阅',()=>borrow(loan===n?null:n)],['返回书目',list],['合上书',close]],'B303　 /　 '+cat);
  }
  function list(){
    say('九龙湖小辑',loan==null?'架位 B303 · 东侧书架':'借阅中：《'+stock[loan][0]+'》',[
      ...(key==='libLoan'&&openWatch?[['图书馆夜巡 · 值班室',()=>{close();openWatch()}]]:[]),
      ...stock.map(([name],i)=>['《'+name+'》'+(i===loan?' · 在借':''),()=>show(i)]),['离开',close]],'李文正图书馆　 /　 '+libraryLabels[key]);
  }
  list();
}

const pine=0x185257,ink=0x25424a,brass=0xb0864e,wood=0xb37b4c,stone=0xe6decd,white=0xfff6e5;
const readingLight={span:24,light(sun,fill,scene,x,state,day){
  const dusk=Math.max(0,1-Math.abs(state.hour-17.86)/1.67);
  scene.fog.density=.0044;scene.background.set(0x172e55).lerp(new T.Color(0xb3ddff),day).lerp(new T.Color(0xffbe87),dusk*.85);
  scene.fog.color.copy(scene.background);fill.intensity=1.44+.48*day;fill.groundColor.set(0xd9c3b1);
  sun.position.set(x-28,8+11*day,10*Math.sin(state.hour*.31));sun.color.set(dusk>.25?0xffbb77:0xffefd5);
  sun.intensity=(state.weather?.63:1)*(.19+2.45*day+1.65*dusk);
}};
function panel(k,name,sub,x,y,z,w,h,a=0,col=pine){
  k.box(col,x,y,z,w,h,.08,'paint',false,a);
  k.sign(name,sub,x+Math.sin(a)*.047,y,z+Math.cos(a)*.047,w*.92,h*.82,a,'modern','#ffefcd');
}
function elevator(k,x,z,a,up){
  const {box}=k;
  const piece=(u,y,v,w,h,d,c,mat='metal')=>box(c,x+u*Math.cos(a)+v*Math.sin(a),y,z-u*Math.sin(a)+v*Math.cos(a),w,h,d,mat,false,a);
  piece(0,1.66,0,4.55,3.32,.36,ink);
  for(const s of [-1,1]){
    piece(s*.637,1.34,.21,1.25,2.68,.045,0x90a0a1);
    piece(1.34*s,1.37,.24,.075,2.73,.07,brass);
    piece(s*1.86,1.48,.19,.042,2.81,.015,0xffe4af,'light');
  }
  piece(1.57,1.24,.24,.15,.49,.028,0x273036);piece(1.57,1.21,.26,.07,.07,.018,0xf7c661,'light');
  panel(k,up?'3F　未来学习中心':'2F　南门大厅',up?'B303    /    FUTURE LEARNING':'MAIN LOBBY',x+Math.sin(a)*.22,3,z+Math.cos(a)*.22,3.46,.57,a);
  k.solid(x,1.67,z,4.54,3.34,.43,a);
}
function stacks(k,x,z,count){
  const {box}=k;
  k.solid(x,1.1,z,count*1.28+.13,2.2,.51);
  for(let i=0;i<=count;i++){
    const u=x+(i-count*.5)*1.28;
    box(wood,u,1.108,z,.075,2.216,.54,'wood');if(i===count)break;
    box(ink,u+.64,1.103,z,1.215,2.14,.045);
    for(let j=0;j<7;j++){
      const h=.085+j*.352;
      box(0xd5ae78,u+.64,h,z,1.26,.052,.555,'wood');
      if(j<6){books(k,u+.088,h+.027,z+.134,20+Math.floor(k.rand()*7));books(k,u+.089,h+.027,z-.134,24)}
    }
  }
}
function lobby(k){
  const {box,part,pipe,solid,group,pool,sign}=k;
  box(0xe1d8c9,0,-.11,0,32,.22,20,'floor',true);
  box(stone,0,4,-10,32,8,.28,'paint',true);
  for(const d of [-1,1]){
    box(stone,d*16,4,0,.24,8,20,'paint',true);
    box(0xcdbea6,d*11.45,4.74,0,9.1,.48,20);
    box(white,d*11.45,4.46,0,9.1,.074,20,'light');
    box(ink,d*6.88,5.55,0,.085,.076,20,'metal');
    box(0x90bbbd,d*6.92,5.22,0,.035,.71,20,'glass');
    for(let z=-9;z<10;z+=1.5)box(brass,d*6.87,5.15,z,.055,.92,.055,'metal');
    for(const z of [-7.5,-.9,6.7]){
      const x=d*(z===-.9?11.85:6.26);
      k.cylinder(0xe5dcc9,x,3.91,z,.92,7.82);solid(x,3.91,z,.87,7.82,.87);
      for(const y of [.18,4.3,4.46,7.22])k.cylinder(brass,x,y,z,.983,.085,'metal');
      pool(x,z,1.51,1.51);
    }
    for(const x of [2.69,3.05,11.87,12.15])box(x%1<.1?brass:ink,d*x,.003,0,.065,.005,20,'metal');
    stacks(k,12.6*d,-7.4,4);stacks(k,12.6*d,5.19,4);
    for(const z of [2.7,-5.7])plant(k,d*14.87,z,2.38);
    for(let i=0;i<31;i++)box(wood,d*(2.42+i*.415),2.29,-9.76,.195,4.58,.21,'wood');
    for(const x of [1.24,3.86]){
      box(ink,d*x,.5,3.59,.28,1,1.44,'metal',true);
      box(0xb3c1c2,d*x,.94,3.59,.287,.132,1.47,'metal');
      box(0x7bffbb,d*x,1.02,4.05,.16,.026,.24,'light');
      box(0x59b0ba,d*x,.564,4.31,.24,.39,.019);
    }
  }
  // Skylight, suspended brass hoops and individually folded paper leaves.
  box(0xe6ebec,0,8,0,32,.23,20,'paint',false,0,false);
  box(0xe5f6ff,0,7.86,0,12.52,.057,18.2,'light');
  for(let i=-6;i<=6;i++)box(ink,0,7.78,i*1.46,12.56,.14,.056,'metal');
  for(let i=-4;i<=4;i++)box(ink,i*1.55,7.76,0,.074,.2,18.37,'metal');
  for(let i=0;i<3;i++){
    const r=1.72+i*.96,y=4.12+.87*i;
    part('hoop','metal',brass,0,y,-1,r,r,4,new T.Quaternion().setFromAxisAngle(V(1,0,0),half));
    for(let n=0;n<18;n++){
      const a=n*pi/9+i*.53,x=r*Math.sin(a),z=r*Math.cos(a)-1;
      if(n%3===0)pipe(brass,[x,y,z],[x,7.76,z],.012);
      for(const d of [-1,1])part('box','light',d===1?0xffdaa0:white,x+Math.cos(a)*d*.115,y,z-Math.sin(a)*d*.115,.269,.024,.324,new T.Quaternion().setFromEuler(new T.Euler(0,a,d*.39,'YXZ')));
    }
  }
  box(0x164044,0,4.47,-9.53,13.54,1.96,.35);
  sign('李文正图书馆','SOUTHEAST UNIVERSITY LIBRARY',0,4.48,-9.34,9.4,1.63);
  elevator(k,0,-9.54,0,true);
  for(const d of [-1,1])plant(k,d*3.6,-8.55,2.49);
  box(0x225c56,-8,.49,-3.12,7.86,.98,1.12,'paint',true);
  box(white,-8,1.015,-3.12,8.04,.081,1.25);
  for(let i=0;i<67;i++)box(wood,-11.8+i*.115,.48,-2.55,.077,.78,.074,'wood');
  panel(k,'总服务台','INFORMATION',-8,.58,-2.48,3.79,.68);
  for(const x of [-10,-8,-5]){
    box(ink,x,1.217,-3.17,.089,.36,.083,'metal');box(ink,x,1.49,-3.16,.69,.43,.045);
    box(white,x+.61,1.12,-2.98,.33,.115,.37);pool(x,-2.2,2.25,1.51,true);
  }
  k.person(-8.98,-4.1,pi,0x406372,0x443c39,true);
  panel(k,'馆藏检索','CATALOGUE',8,2.74,-2.52,4.01,.8);
  for(const x of [5.51,7.16,8.81,10.46]){
    box(ink,x,.5,-2.38,.66,1,.49,'metal',true);box(white,x,1.46,-2.34,.893,.89,.153);
    box(0xeae7da,x,1,-2.147,.956,.068,.47);
    print(group,x,1.462,-2.25,.826,.795,0,(c,h)=>{
      c.fillStyle='#ecf0e4';c.fillRect(0,0,1000,h);c.fillStyle='#185257';c.fillRect(0,0,1000,254);c.fillStyle='#ffe2a4';title(c,'李文正图书馆',500,125,754,143);
      for(const [i,[s]] of stock.entries()){c.fillStyle='#32545d';title(c,s,500,392+191*i,700,84,4,sans);c.fillRect(106,473+191*i,789,4)}
    },256);
  }
  solid(0,3,10,32,6,.22);
  box(0xc8e9f7,0,3.9,10,32,7.8,.07,'glass');box(0xbbd0be,0,-.3,33,99,.42,55,'outside');
  for(let x=-16;x<=16;x+=2){box(ink,x,4,9.82,.12,8,.156,'metal');if(Math.abs(x)>3)plant(k,x*1.76,16+k.rand()*4,4+k.rand()*2,-.2)}
  for(const y of [.1,2.86,4.5,6.21])box(ink,0,y,9.82,32,.121,.155,'metal');
  panel(k,'南门出口','EXIT',0,2.91,9.62,3.93,.657,pi);
}

// Reuse the surveyed bends. Compress distances to fit this room's short view frustum.
function westLake(k){
  const {box,part,anim,rand}=k;
  const walk=bridgeWalk.map(([x,z])=>[-19+(x+63)*.35,(z+6)*.35]);
  for(let i=1;i<walk.length;i++){
    const [x,z]=walk[i-1],[u,v]=walk[i],length=Math.hypot(u-x,v-z),a=Math.atan2(u-x,v-z);
    const bar=(c,y,w,l,dx=0,dz=0,mat='outside')=>box(c,(u+x)/2+Math.cos(a)*dx+Math.sin(a)*dz,y,(v+z)/2-Math.sin(a)*dx+Math.cos(a)*dz,w,.105,l,mat,false,a,false);
    bar(0xd6c7ab,-6.23,2.74,length+2.72);bar(0xa33123,-6.114,.49,length+.49);
    for(const d of [-1,1]){
      bar(0xe6e2cb,-5.79,.127,length+1.15,d*1.22);
      for(let t=0;t<length;t+=.95){
        const x0=x+Math.cos(a)*1.22*d+Math.sin(a)*t,z0=z-Math.sin(a)*1.22*d+Math.cos(a)*t;
        box(0xe1d4b7,x0,-5.99,z0,.135,.56,.135,'outside');
        if(t===0)box(0xffce76,x0,-5.66,z0,.161,.104,.161,'light');
      }
    }
    box(0xa2a39d,x,-6.9,z,2.43,1.22,2.41,'outside');
  }
  box(0x56897a,-100,-7.63,0,179,1,340,'outside');
  const water=new T.Mesh(new T.PlaneGeometry(160,290),new T.ShaderMaterial({
    uniforms:{t:{value:0},day:k.day,sky:{value:k.scene.background}},
    vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform float t,day;uniform vec3 sky;
    void main(){float phase=p.y*.52+sin(p.x*.59+t*.22)*1.7;
    float w=sin(phase+sin(p.y*1.8+t*.43)+p.x*4.+t)*sin(p.x*2.2-p.y*.21+t*.56);
    float s=smoothstep(.63,.95,w)*exp(-abs(.065*p.y));
    float reflection=1.-smoothstep(-17.,-9.,p.x+1.6*w+sin(phase)*1.8);
    gl_FragColor=vec4(mix(vec3(.008,.039,.052),vec3(.027,.156,.168),day)+sky*(.25+.093*w+.35*s-.15*reflection),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`}));
  water.rotation.x=-half;water.position.set(-98,-6.86,0);k.group.add(water);
  anim.push(t=>{water.material.uniforms.t.value=t});
  for(let j=0;j<3;j++){
    const z=17+36*j,x=-126-j*3;
    box(stone,x,.15,z,11,13.7,35,'outside');
    for(let f=0;f<5;f++){
      box(0x365062,x+5.63,f*2.52-4.94,z,.2,1.65,34,'outside');
      for(let i=-8;i<=8;i++)box(0xcabda7,x+5.87,f*2.52-4.94,z+i*2,.39,2.39,.24,'outside');
    }
    box(ink,x,7.15,z,13,.53,36,'outside');
  }
  for(let j=0;j<127;j++){
    const z=(rand()-.5)*196,x=-97-rand()*12+11*Math.sin(z*.064),h=4+rand()*6;
    box(0x708354,x-37,-7,z,77,2,8,'outside');
    box(0x564c3e,x,-4,z,.41,6,.41,'outside');
    for(let i=0;i<6;i++)part('leaf','outside',[0x536a40,0x2d604e,0xab893a,0x719347,0xd59b4e][j%5],x+rand()*3,h-10+rand()*3,z+rand()*4,5,4.4,4.92,rand()*pi,false);
  }
  for(const s of [-1,1])for(let n=0;n<24;n++){
    const x=-56-n*1.87,z=s*(23+n*1.28+Math.sin(n*.29)*4.2+rand()*1.7),h=2+rand()*3;
    part('globe','outside',0x57734d,x,-7.72,z+s*6,11,3.93,18,0,false);
    for(let i=0;i<11;i++){
      const p=i*2.4,r=2.6*rand(),c=[0x526e3e,0x819743,0xc39045,0x346755,0x466844][n%5];
      part('leaf','outside',c,x+r*Math.cos(p),-6.4+h-r*.62+rand()*.86,z+r*Math.sin(p),2.33,2.22+rand(),2.75,p,false);
    }
  }
}

function theatre(k){
  const {box,group,anim}=k;
  for(let i=0;i<38;i++)box(i%2?0x673932:0x83463c,-12.4+i*.211,2.09,-9.69,.193,4.18,.187,'wood');
  box(0x182837,-8.5,2.18,-9.5,6.21,3.35,.19);
  const screen=print(group,-8.5,2.18,-9.39,5.98,3.15,0,()=>{},768);
  let last=-2;
  anim.push((t,state)=>{
    const frame=state.projecting?Math.floor(t*12):-1;
    if(frame===last)return;last=frame;
    screen.draw((c,h)=>{
      const light=frame<0?.58:.5+.5*Math.sin(t*.44),u=frame<0?0:t;
      const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,`hsl(${218-33*light} 47% ${12+44*light}%)`);g.addColorStop(.58,'#f4b77e');g.addColorStop(1,'#194858');
      c.fillStyle=g;c.fillRect(0,0,1000,h);c.fillStyle='#ffe4ac';c.beginPath();c.arc(750,268-124*light,44,0,pi*2);c.fill();
      for(let i=0;i<3;i++){
        c.fillStyle=['#75666c','#46495c','#24414c'][i];c.beginPath();c.moveTo(0,310);
        for(let x=0;x<=1020;x+=5)c.lineTo(x,242+i*26+Math.sin(x*.016+u*.18+i*2)*19+Math.cos(x*.024-i)*9);
        c.lineTo(1020,310);c.fill();
      }
      c.fillStyle='#ffdb9877';for(let j=0;j<46;j++)c.fillRect(708+47*Math.sin(j*4.25+u*.84),313+j*4,25+j%17,2);
      c.lineJoin='miter';c.strokeStyle='#ffe4c7';c.lineWidth=23;c.beginPath();
      bridgeWalk.forEach(([x,z])=>c.lineTo(968-9.8*(z+52),348-(x+181)*3.34));c.stroke();c.lineWidth=5;c.strokeStyle='#bf5348';c.stroke();
      c.fillStyle='#fff5dc';title(c,frame<0?'追光剧场':'桥上四时',294,131,453,91,17);
    });
  });
  for(let j=0;j<2;j++)for(let i=0;i<9;i++){
    const x=-11.74+i*.808,z=-5.45+j*1.42;
    if(i===4)continue;
    furnitureSeat(k,x,z,0,undefined,j?0xa94e39:0xb86242);
  }
}

function readingRoom(k){
  const {box,pipe,pool,solid,sign,part}=k;
  box(0xe2d6bf,0,-.099,0,38,.198,20,'floor',true);
  box(0xcba471,-15.78,.003,0,6.22,.006,19.97,'wood');
  box(white,0,4.88,0,38,.18,20,'paint',false,0,false);
  for(const d of [-1,1])box(stone,0,2.4,d*10,38,4.8,.21,'paint',true);
  box(stone,19,2.42,0,.22,4.84,20,'paint',true);
  solid(-19,2.42,0,.18,4.84,20);box(0xaecfde,-19,2.4,0,.035,4.8,20,'glass');
  for(let n=-5;n<=5;n++)box(ink,-18.89,2.4,n*2,.15,4.8,.089,'metal');
  for(const y of [.1,3.61,4.68])box(ink,-18.89,y,0,.16,.11,20,'metal');
  box(0xac7742,-18.75,.21,0,.4,.38,20,'wood');
  for(let i=0;i<38;i++){
    const x=i-18.5;
    box(i%2?wood:0xcc9657,x,4.63,0,.18,.24,20,'wood');
    if(i%3===0)box(white,x+.5,4.69,0,.096,.059,18,'light');
  }
  elevator(k,18.51,0,-half,false);
  westLake(k);theatre(k);
  for(let i=0;i<3;i++)stacks(k,12.15,3.39+2.63*i,6);
  for(const x of [-12.53,7.52])for(const z of [-2.97,8.08]){
    box(0xb99972,x,2.41,z,.63,4.82,.63,'wood',true);
    box(brass,x,.3,z,.68,.6,.68,'metal');pool(x,z,.9,.9);
  }
  panel(k,'B303　未来学习中心','FUTURE LEARNING CENTER',9.65,3.01,-3.06,6.15,1.07);
  panel(k,'← 临湖阅览区','LAKESIDE READING',-2.69,3.01,-3.06,4.42,.89);
  for(const x of [7.05,12.25,-4.77,-.61])pipe(ink,[x,3.45,-3.06],[x,4.79,-3.06],.014);
  // Two glass consultation bays, with doors on the right of each frontage.
  for(const x of [-.8,7.73]){
    for(const [u,z,w,d] of [[x+2.92,-3.58,5.84,.059],[x,-6.74,.06,6.37],[x+8.23,-6.74,.06,6.37]]){
      box(0xbcd6db,u,1.91,z,w,3.82,d,'glass',true);
      for(const h of [.12,1.12,3.71])box(h===1.12?brass:ink,u,h,z,w+.046,.09,d+.046,'metal');
    }
    for(let j=0;j<=3;j++)box(ink,x+1.94*j,1.91,-3.58,.069,3.82,.093,'metal');
    box(wood,x+4.04,.76,-6.54,4.68,.092,1.25,'wood',true);
    for(const u of [2.28,5.86])box(ink,x+u,.368,-6.54,.092,.735,1.083,'metal');
    for(const u of [2.52,3.84,5.22])furnitureSeat(k,x+u,-5.46,0,'study',pine);
    box(ink,x+4,1.97,-9.83,4.57,1.99,.067);box(0xedf3e9,x+4,1.97,-9.78,4.48,1.89,.03);
    sign('研讨室 '+(x<0?'01':'02'),'SEMINAR',x+1,1.63,-3.53,1.63,.46,0,'modern','#193e42');
  }
  for(const x of [-7.94,1.75]){
    box(wood,x,.76,5.81,6.54,.09,1.43,'wood',true);
    for(const s of [-1,1]){
      box(ink,x+s*2.95,.353,5.81,.13,.706,1.28,'metal');
      pipe(ink,[x+s*2.6,1.96,5.81],[x+s*2.6,4.66,5.81],.013);
      for(const u of [-2.23,-.76,.76,2.23]){
        const occupied=s===1&&u===-.76;
        furnitureSeat(k,x+u,5.81+s*1.08,s===1?0:pi,'study',s===1?pine:0xb36a4a,occupied);
        if(occupied){
          k.person(x+u,6.89,0,x<0?0xab6771:0x327789,0x332733);
          box(white,x+u,.818,6.276,.37,.017,.284);
          const a=x+u+.411;
          box(0x3a474c,a,.818,6.26,.349,.019,.238,'metal');
          box(0x27353b,a,.944,6.136,.352,.222,.014,'metal');
          box(0x79b3ba,a,.942,6.146,.333,.205,.006,'light');
          for(let l=0;l<5;l++)box(0x285062,a-.042,.994-.019*l,6.151,.208-.021*(l%3),.006,.006);
          for(let l=0;l<6;l++)box(0x77908b,a,.83,6.176+l*.019,.31,.002,.013);
          k.cylinder(0x447069,a+.299,.946,6.24,.084,.284,'metal');k.cylinder(white,a+.299,1.097,6.24,.076,.035);
          for(let n=0;n<3;n++)box([0xffcf88,0xeda597,0x9ed4bc][n],a+.226,.956,5.848+n*.004,.063,.06,.005,'paint',false,n*.13);
        }
      }
    }
    box(ink,x,2.19,5.81,6.48,.206,.31,'metal');box(white,x,2.082,5.81,6.32,.031,.286,'light');
    box(0x668083,x,.966,5.81,6.49,.32,.046);pool(x,5.81,4.35,2.86,true);
    for(const u of [-1.52,0,1.52])plant(k,x+u,5.81,.44,.808);
  }
  for(const z of [-7.53,-4.2,0,4.2,7.53]){
    const color=z===0?0xbb5e38:pine;
    const x=-16.28;
    part('soft','paint',color,x,.327,z,1.13,.506,1.09);
    part('soft','paint',color,x+.439,.757,z,.31,.87,1.14);
    for(const d of [-1,1])part('soft','paint',color,x,.545,z+d*.502,1.09,.441,.189);
    solid(x,.53,z,1.14,1.056,1.08);k.sit(x,z,half,half,'reading');pool(x,z,1.01,.98);
    k.cylinder(wood,x-.53,.588,z-.98,.622,.066,'wood');k.cylinder(brass,x-.53,.28,z-.98,.082,.56,'metal');
    k.cylinder(brass,x-.53,.044,z-.98,.402,.082,'metal');solid(x-.53,.309,z-.98,.493,.62,.49);
    for(let j=0;j<3;j++)box(j===1?0xd9b99a:pine,x-.53,.634+j*.033,z-.98,.235,.03,.162,'paint',false,j*.32);
    const lampZ=z+1.21;
    k.cylinder(ink,x+.16,.038,lampZ,.358,.053,'metal');k.cylinder(brass,x+.16,.885,lampZ,.032,1.711,'metal');
    k.cylinder(white,x+.16,1.66,lampZ,.414,.374,'light');pool(x+.16,lampZ,1.4,1.36,true);
  }
  for(const z of [-8.21,7.94])plant(k,-13.36,z,2.21);
  for(const [i,label] of ['人文与艺术','科学与工程','文学与历史'].entries()){
    const z=3.39+i*2.63;
    panel(k,label,'B303  /  0'+(i+1),12.04,2.58,z,3.1,.602,pi);
    for(const s of [-1,1])pipe(brass,[12.04+s,2.866,z],[12.04+s,4.62,z],.014);
  }
}

export function library(world,seats,id){
  const k=studio(world,seats,id,readingLight);
  if(!world)k.person=()=>{}; // Closed library, inspection cameras only.
  if(id==='library')lobby(k);else readingRoom(k);
  return k.finishRoom();
}
