import * as T from 'three';
import {studio,plant,print,books,half} from './term-art.js';
import {pi,V} from './academy-kit.js';
import {tiers,tierHeight} from './term-plan.js';
import {daylightRoom,plaque,teal,glow,walnut,brass,oak} from './campus-rooms.js';
import {title,sans} from './lettering.js';

const iron=0x263039,ivory=0xf1e8ce,velvet=0x8b2131;
export const hallLabels={theatre:'进入焦廷标馆剧场',lecture:'进入纪忠楼阶梯教室',showCurtain:'开合舞台幕布',showLight:'切换舞台灯光',slide:'切换投影',
  exitTheatre:'离开焦廷标馆',exitLectureHall:'离开纪忠楼'};
export function auditoriumAction(id,x,z){
  if(id==='lecture'){
    if(z>8.91&&Math.abs(x)<2.88)return 'exitLectureHall';
    if(z< -5.94&&Math.abs(x-2.6)<2.11)return 'slide';
  }else{
    if(z>15.6&&Math.abs(x)<3.42)return 'exitTheatre';
    if(z< -10.49&&z> -14.65&&Math.abs(x)<3.2)return 'showCurtain';
    if(z< -10.3&&x>8.06&&x<12.84)return 'showLight';
  }
  return '';
}
export function auditoriumUse(opt,{state,sounds,notify,save}){
  const t=state.term;
  if(opt==='showCurtain'){t.closed=!t.closed;notify(t.closed?'闭幕':'开幕 · 九龙湖来信')}
  if(opt==='showLight'){t.showMode=(t.showMode+1)%3;notify(['金色序曲','湖蓝夜色','暖白排练'][t.showMode])}
  if(opt==='slide'){t.slide=(t.slide+1)%3;notify(['微积分 · 极限','线性代数 · 向量','课间休息'][t.slide])}
  sounds.confirm();save();
}
function tieredShell(k,id){
  const {box,solid,sit}=k,{rows,start,pitch,rise}=tiers[id],theatre=id==='theatre';
  const w=theatre?34:18,d=theatre?36:21,top=rise*rows,back=start+rows*pitch;
  const mat=theatre?0x6a3433:0xd9d6c4;
  box(mat,0,-.097,0,w,.194,d,theatre?'paint':'floor',true);
  box(mat,0,top/2,(back+d/2)/2,w,top,d/2-back+.003,'paint',true);
  for(let j=0;j<rows;j++){
    const z=start+(j+.5)*pitch,y=tierHeight(id,z);
    box(mat,0,y/2,z,w,y,pitch+.002,'paint',true,0,false);
    for(const s of [-1,1]){
      for(const u of theatre?[.94,8.27,14.68]:[.87,7.18]){
        box(brass,u*s,y+.006,z,.046,.01,pitch,'metal');
        box(0xffc477,u*s,y-.073,z-pitch/2-.009,.173,.047,.016,'light',false,0,false);
      }
      const ranges=theatre?[[1.2,10,.665],[9.45,7,.665]]:[[1.08,7,.818]];
      for(const [edge,n,gap] of ranges){
        const mid=s*(edge+n*gap/2),length=n*gap-.084;
        // Keep the cross aisle and both vertical passages clear of chair colliders.
        solid(mid,y+.47,z+.093,length,.94,.504);
        if(!theatre){
          box(0xd6a567,mid,y+.737,z-.322,length,.064,.425,'wood');
          box(0xc18f57,mid,y+.549,z-.501,length,.329,.053,'wood');
          solid(mid,y+.49,z-.338,length,.55,.405);
        }
        for(let i=0;i<n;i++){
          const x=s*(edge+(i+.5)*gap),col=theatre?[0xb53a42,0x9b2635,0xac2f36][(j*3+i)%3]:0xd4a667;
          box(iron,x,y+.225,z+.111,.077,.45,.28,'metal',false,0,false);
          box(col,x,y+.445,z+.11,gap-.088,.106,.446,theatre?'paint':'wood',false,0,false);
          box(col,x,y+.783,z+.331,gap-.061,theatre?.671:.371,.105,theatre?'paint':'wood',false,0,false);
          if(theatre){
            box(0x641e26,x,y+.525,z+.391,gap-.073,.45,.042,'paint',false,0,false);
            box(0xd8b474,x,y+.939,z+.393,.106,.046,.011,'metal',false,0,false);
            box(walnut,x+gap*.47,y+.66,z+.082,.077,.072,.51,'wood',false,0,false);
          }else{
            box(iron,x+gap*.41,y+.368,z-.29,.039,.74,.071,'metal',false,0,false);
            if((i+3*j)%13===1&&i>0)books(k,x-.088,y+.775,z-.341,5);
          }
          if(i===0||i===n-1)sit(x,z+.111,0,0,theatre?undefined:'study',y);
        }
      }
    }
  }
  const boundary=d/2-.14;
  box(theatre?walnut:ivory,0,top+2.4,boundary,w,6.9,.251,'paint',true);
  for(const s of [-1,1]){
    box(theatre?0x64292d:oak,s*.86,top+1.35,boundary-.184,1.68,2.7,.146,'wood');
    box(brass,s*.185,top+1.2,boundary-.3,.045,.543,.094,'metal');
  }
  plaque(k,'安全出口','EXIT',0,top+3.015,boundary-.186,2.14,.544,teal,pi);
}
function stageArt(g,h){
  const sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#08283f');sky.addColorStop(.69,'#227580');sky.addColorStop(1,'#113545');g.fillStyle=sky;g.fillRect(0,0,1000,h);
  for(let j=0;j<33;j++){
    g.beginPath();g.strokeStyle=j%7?'#98cfcb88':'#ffda9d';g.lineWidth=j%7?1:1.8;
    for(let x=0;x<=1000;x+=5)g.lineTo(x,h*.79+j*3.3+Math.cos(x*.009+j*.064)*42+Math.cos(x*.017-j*.094)*24);g.stroke();
  }
  g.fillStyle='#efc789';title(g,'东南大学',500,h*.164,237,43);
  g.fillStyle='#ffecbc';title(g,'九龙湖来信',500,h*.411,754,118,21);
  g.fillStyle='#d7eae3';title(g,'LETTERS FROM JIULONGHU',500,h*.621,674,24,7,sans,500);
}
function theatre(k){
  const {box,pipe,group,sign,solid,part}=k;
  box(0x261e23,0,7.94,0,34,.36,36,'paint',false,0,false);
  box(iron,0,4.2,-17.96,34,10.8,.18,'paint',true);
  for(let i=0;i<4;i++){
    const front=-12.2-i*.39,len=18+front;
    box(0xb37c4c,0,.1*(i+1),front-len*.5,34,.2*(i+1),len,'wood',true);
    box(0xffca76,0,.2*i+.138,front+.006,18.29,.021,.029,'light');
  }
  for(const s of [-1,1]){
    box(0x6b4532,16.92*s,4,0,.16,8.23,36,'wood',true);
    for(let j=0;j<16;j++){
      const z=-12.25+j*1.91;
      box(j%2?0x986544:0x835238,16.7*s,4.08,z,.38,7.94,1.88,'wood',false,s*.101);
      box(glow,16.44*s,4.74,z-.853,.076,3.93,.039,'light');
    }
    for(let i=0;i<2;i++){
      box(0x49292a,s*15,5.47,-4.5+i*14,3.89,.918,12.75,'wood');
      box(brass,s*13.01,5.69,-4.5+i*14,.081,.062,12.73,'metal');
      box(glow,s*13,5.104,-4.5+i*14,.08,.037,12.72,'light');
    }
    for(let j=0;j<27;j++)box(j%3===0?0x6e1622:velvet,s*(9.86+j*.248),4.23,-14.431+.084*Math.sin(j*2.7),.289,7.05,.59,'paint');
    box(0x391c23,12.42*s,3.76,-14.07,.99,5.57,.7,'paint',true);
    for(let j=0;j<10;j++)box(iron,12.42*s,1.69+j*.45,-13.665,1.13,.406,.24,'metal');
    for(let j=0;j<8;j++){
      const x=s*(1.16+j*1.34);box(0x201f24,x,7.53,-11.6,.58,.49,.7,'metal');
      box(glow,x,7.46,-11.23,.385,.237,.082,'light');
    }
    plaque(k,'焦廷标馆','JIAOTINGBIAO HALL',s*16.3,4.34,-5.92,4.55,.996,0x643c2d,-s*half);
  }
  for(let j=0;j<12;j++){
    const z=-10+j*2.26;
    box(0x573d34,0,7.466,z,28,.268,2.067,'wood');box(0xf8b860,0,7.341,z+1.06,27.98,.043,.088,'light');
    for(const x of [-10,-5,0,5,10])k.cylinder(glow,x,7.307,z,.124,.041,'light');
  }
  box(iron,0,3.86,-17.49,16.03,5.94,.272);
  print(group,0,3.87,-17.32,15.69,5.728,0,stageArt,1536);
  box(0x6f1427,0,7.084,-14.13,24.98,1.14,.86);sign('东南大学','',0,7.095,-13.689,4.13,.907);
  for(const x of [-9,-6,6,9]){
    box(0x27272a,x,1.05,-13.96,1.16,.491,.7,'metal');box(0x16191d,x,1.09,-13.598,1.01,.368,.03);
    pipe(iron,[x,.83,-14.44],[x,2.28,-14.44],.022);pipe(iron,[x,2.14,-14.44],[x,2.32,-14.69],.043);
  }
  box(walnut,10.16,1.066,-12.07,2.07,1.28,1.02,'wood',true);box(iron,10.16,1.726,-12.07,2.14,.083,1.08);
  for(let i=0;i<10;i++)box([0xff805d,0x87ebed,glow][i%3],9.38+i*.17,1.78,-11.87,.074,.048,.261,'light');
  const halves=[];
  for(const d of [-1,1]){
    const geo=new T.PlaneGeometry(10.33,5.96,204,10),p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const w=p.getX(i)+5.165,h=p.getY(i);
      p.setXYZ(i,d*w,h,.132*Math.cos(12*w+.063*h)+.028*Math.sin(24*w));
    }
    geo.computeVertexNormals();const panel=new T.Mesh(geo,new T.MeshStandardMaterial({color:0x981b33,side:T.DoubleSide,roughness:.8}));
    panel.position.set(0,3.832,-15.48);group.add(panel);halves.push([d,panel]);
  }
  solid(0,3.922,-15.71,21.14,6.74,.21);
  const washes=[];
  for(const d of [-1,1]){
    const spot=new T.SpotLight(0xffc381,105,19,.46,.82,1.34);
    spot.position.set(d*6,7.2,-10.3);spot.target.position.set(d*4,.86,-15.11);group.add(spot,spot.target);washes.push([d,spot]);
    for(let j=0;j<5;j++)part('box','light',glow,d*(1.7+2.14*j),.858,-13.86,.35,.05,.19);
  }
  let open;
  k.anim.push((t,state)=>{
    const target=state.term.closed?0:1;
    open=T.MathUtils.damp(open??target,target,3.47,Math.min(.1,t-(k.lastStageTime??t)));k.lastStageTime=t;
    for(const [d,o] of halves){o.position.x=d*open*8.395;o.scale.x=1-.798*open}
    for(const [d,o] of washes){o.color.set([0xffbf7b,0x79cfff,0xfff4d9][state.term.showMode]);o.target.position.x=d*(4+1.52*Math.sin(t*.729))}
  });
}

function lecture(k){
  const {box,pipe,group,cylinder,solid}=k;
  box(0xecece4,0,6.4,0,18,.19,21,'paint',false,0,false);
  box(0xf5f1de,0,3.32,-10.46,18,6.66,.22,'paint',true);
  box(0xe9e7d8,8.96,3.29,0,.21,6.58,21,'paint',true);
  for(const z of [-6.46,7.34]){
    box(oak,8.79,1.46+(z>0?1.26:0),z,.18,2.81,2.08,'wood');
    box(0x5c7379,8.68,1.91+(z>0?1.26:0),z,.06,.78,1.1);
  }
  solid(-8.98,3.2,0,.18,6.4,21);
  box(ivory,-8.97,1.021,0,.164,2.04,21);
  box(0xc1dcea,-8.99,3.71,0,.031,3.51,21,'glass');
  box(ivory,-8.97,5.95,0,.211,.997,21);
  for(let i=-7;i<=7;i++){
    const z=1.49*i;box(iron,-8.872,3.751,z,.102,3.51,.078,'metal');
    if(i%3===0)for(let n=0;n<7;n++)box(n%2?0x8eb0ba:0x799aa4,-8.61+.063*Math.sin(3*n),3.79,z+.089*n,.12,3.138,.109);
    const h=2.05+1.09*k.rand();box(walnut,-15,0,z,.18,4,.161,'outside');
    for(let n=0;n<9;n++)k.part('leaf','outside',n%3?0x559053:0x98ab44,-15+k.rand()*3,h+k.rand()*2,z+k.rand()*2,2.5,2.6,2.29,n,false);
  }
  for(const y of [2,4.603,5.49])box(0x395160,-8.87,y,0,.088,.084,21,'metal');
  box(0x779361,-24,-2.16,0,34,.11,68,'outside');
  for(const z of [-7,-3.2,1.2,5.4])for(const x of [-6,0,6]){
    for(const d of [-1,1])pipe(iron,[x+d*.91,5.92,z],[x+d*.91,6.34,z],.013);
    box(0x8f9895,x,5.831,z,2.42,.122,.38);box(0xfffdeb,x,5.76,z,2.27,.041,.28,'light');k.pool(x,z,2.34,2.7,true);
  }
  const fans=[];
  for(const x of [-3.39,3.39])for(const z of [-4.8,.16,5.61]){
    cylinder(iron,x,5.771,z,.055,1.201,'metal');cylinder(ivory,x,5.197,z,.343,.235);
    const fan=new T.Group();fan.position.set(x,5.109,z);fans.push(fan);group.add(fan);
    const geo=new T.BoxGeometry(.947,.026,.154),mat=new T.MeshStandardMaterial({color:0xd4dace});
    for(let j=0;j<3;j++){
      const blade=new T.Mesh(geo,mat),a=j*2*pi/3;blade.position.set(.559*Math.cos(a),0,-.559*Math.sin(a));blade.rotation.y=a;fan.add(blade);
    }
  }
  box(iron,2.78,2.446,-10.29,9.76,3.24,.146);
  for(let j=0;j<3;j++){
    const x=-.45+3.22*j;
    box(0x20483e,x,2.443,-10.19,3.166,3.108,.076);
    print(group,x,2.457,-10.139,3.131,3,0,(g,h)=>{
      g.fillStyle='#20473f';g.fillRect(0,0,1000,h);
      for(let q=0;q<7700;q++){
        g.fillStyle=q%2?'#dae3c20b':'#061f190f';g.fillRect(k.rand()*1000,k.rand()*h,k.rand()*11,2);
      }
      const lines=[['一、极限','x → 0','sin x / x  →  1','1 − cos x  ≈  x² / 2'],['二、导数','f (x) = sin x','f ′(x) = cos x','f ′′(x) = −sin x'],['三、定积分','F (x) = ∫ f (t) dt','F ′(x) = f (x)','∫₀¹  x² dx  =  1 / 3']][j];
      lines.forEach((line,n)=>{g.fillStyle=n?'#e4eada':'#f2df99';g.font=n?'italic 85px Georgia':'65px serif';g.fillText(line,72,134+n*158,858)});
      g.lineWidth=5;g.strokeStyle='#dde8ce';g.beginPath();g.moveTo(72,811);g.lineTo(901,811);g.moveTo(480,686);g.lineTo(480,921);g.stroke();
      g.strokeStyle='#ffcba3';g.beginPath();for(let i=0;i<=800;i++)g.lineTo(i+80,811-94*Math.sin(i*.009+j));g.stroke();
    },640);
  }
  box(0xd4d9d0,2.73,.863,-10.081,9.87,.076,.253,'metal');
  for(let i=0;i<11;i++)box(i%3?ivory:0xe7aa88,-.6+i*.43,.922,-10.043,.119,.032,.042);
  box(iron,-5.44,2.64,-9.96,5.79,3.64,.176);
  const projection=print(group,-5.44,2.64,-9.854,5.64,3.47,0,()=>{},1024);
  let previous=-1;k.anim.push((t,state)=>{
    for(const [j,fan] of fans.entries())fan.rotation.y=t*(state.season===4?0:4.684)+j;
    const n=state.term.slide;if(previous===n)return;previous=n;
    projection.draw((g,h)=>{
      g.fillStyle='#f8f7ee';g.fillRect(0,0,1000,h);g.fillStyle='#105150';g.fillRect(0,0,1000,103);
      g.fillStyle='#fff6da';title(g,'东南大学',165,51,222,57);title(g,'纪忠楼   /   九龙湖校区',747,52,405,34,2,sans,500);
      g.fillStyle='#1f4b4d';title(g,['微积分 · 极限','线性代数 · 向量','课间休息'][n],500,236,853,73,5,sans,600);
      title(g,['lim   sin x / x  =  1','u · v  =  |u| |v| cos θ','下一节课见'][n],500,395,825,61,2,'Georgia, serif',500);
      if(!n)title(g,'x → 0',277,453,138,27);g.fillStyle='#b58437';g.fillRect(95,516,810,5);
    });
  });
  box(walnut,2.59,.56,-7.733,3.56,1.12,1.07,'wood',true);box(oak,2.59,1.148,-7.733,3.78,.086,1.181,'wood');
  box(iron,2.4,1.407,-7.76,.82,.481,.102);box(0xdce5d9,2.4,1.41,-7.699,.769,.413,.012,'light');
  pipe(iron,[3.64,1.18,-7.61],[3.53,1.639,-7.683],.018);k.part('globe','paint',iron,3.53,1.637,-7.683,.09,.088,.097);
  plaque(k,'东南大学','SOUTHEAST UNIVERSITY',2.59,.665,-7.164,2.32,.57,teal);
  plant(k,-7.298,-8.8,1.564);plant(k,7.79,-8.85,1.721);
}

export function auditorium(world,seats,id){
  const stage=id==='theatre',view=daylightRoom(stage?29:16),day=view.light;
  view.light=(sun,fill,scene,x,state,value)=>{
    day(sun,fill,scene,x,state,value);
    if(stage){sun.intensity=.58;sun.position.set(x-3,5,-6);fill.intensity=.98;fill.color.set(0xffe2ca);scene.fog.density=.005}
    else sun.position.set(x-20,10,4);
  };
  const k=studio(world,seats,id,view);tieredShell(k,id);
  if(stage)theatre(k);else lecture(k);
  return k.finishRoom();
}
