import {transact,mealPrices} from './handset/model.js';
import * as T from 'three';
import {studio,plant,print,half} from './term-art.js';
import {glow,teal,oak,walnut,brass,daylightRoom,plaque,southWindows} from './campus-rooms.js';
import {title,sans} from './lettering.js';

const pi=Math.PI,steel=0x95a3a6,paper=0xf8f5e9,iron=0x2e3435,red=0xad3933,leaf=0x84b446;
const downstairs=['面点','家常小炒','时蔬','基本大伙','卤味','套餐','汤粥','民族餐厅'];
const upstairs=['铁板饭','小馄饨','砂锅','风味面食','麻辣烫','石锅饭','盖浇饭','自选餐线'];
const dishes=['鸡排饭','番茄炒蛋','牛肉面','小馄饨','时蔬饭','红烧肉饭'];
const menus={daily:[1,4,5],halal:[2,4],flavour:[0,2,3],buffet:[0,1,4,5],lakeMeal:[1,4,5],lakeFlavour:[2,3,0]};
export const diningLabels={canteen:'进入桃园北食堂',dining:'进入桃北二楼',upDining:'上楼 · 风味餐厅',downDining:'下楼 · 基本大伙',diningExit:'离开桃园北食堂',
  daily:'基本大伙 · 选餐',halal:'民族餐厅 · 选餐',flavour:'风味窗口 · 选餐',buffet:'自选餐线 · 选餐',returnTray:'归还餐盘'};
export const mealName=value=>dishes.includes(value)?value:null;
export function diningAction(id,x,z){
  const top=id==='dining';
  if(z>11.74&&Math.abs(x-8)<2.05)return top?'downDining':'upDining';
  if(z>12.9&&Math.abs(x-(top?0:-12))<3.48)return 'diningExit';
  if(z>10.33&&z<13.64&&x> -6.5&&x< -2.43)return 'returnTray';
  if(z< -8.18&&z> -11.22&&x> -21.93&&x<22.08)return x>14?(top?'buffet':'halal'):(top?'flavour':'daily');
  return '';
}
export function orderFood(opt,{state,save,sounds,notify,openKitchen},journal,label=diningLabels[opt]){
  const term=state.term;
  if(opt==='returnTray'){
    if(!term.meal){notify('没有需要归还的餐盘');return}
    term.meal=null;sounds.porcelain();save();notify('餐盘已归还');return;
  }
  if(term.meal){notify('已取餐 · '+term.meal+'，请先归还餐盘');return}
  const where=state.interior?.id==='hubin'?'湖滨餐厅':'桃园北食堂';
  const prices=menus[opt].map(i=>dishes[i]+' ¥'+mealPrices[dishes[i]]).join('　');
  journal.say(label.split(' · ')[0],'今天吃点什么？\n'+prices+'\n校园卡余额  ¥'+state.handset.balance.toFixed(2),[
    ...menus[opt].map(i=>[dishes[i],()=>{
      journal.close();
      if(!transact(state,where+' · '+dishes[i],-mealPrices[dishes[i]])){notify('余额不足 · 打开手机里的校园卡免费充值');return}
      term.meal=dishes[i];sounds.porcelain();save();notify('已取餐 · '+term.meal+'　−¥'+mealPrices[dishes[i]]);
    }]),
    ...(openKitchen&&opt==='daily'&&where==='桃园北食堂'?[['来窗口帮厨',()=>{journal.close();openKitchen()}]]:[]),
    ['再看看',journal.close]],where+'　/　今日供应');
}
function windows(k,top){
  const {box,group,cylinder}=k;
  const names=top?upstairs:downstairs;
  for(let i=0;i<names.length;i++){
    const x=-19.25+i*5.5,c=top?[0xa23b27,0x315453,0x8d4a31,0x2f4554][i%4]:i===7?teal:red;
    box(steel,x,.48,-11.72,5.29,.96,1.32,'metal',true);
    box(paper,x,.968,-11.63,5.39,.092,1.5);
    box(c,x,.51,-11.041,5.21,.83,.042);
    for(let j=0;j<16;j++)box(0xe8d3b9,x-2.45+j*.321,.45,-11.011,.019,.684,.018);
    box(iron,x,3.81,-11.93,5.5,1.49,1.88);
    plaque(k,names[i],top?'FLAVOURS   /   0'+(i+1):'TAOYUAN   /   0'+(i+1),x,3.54,-10.95,5.32,.955,c);
    box(whiteLight,x,2.963,-11.08,5.23,.039,.19,'light');
    box(0xe4e6dd,x,1.62,-11.45,5.29,1.1,.03,'glass');
    for(const d of [-1,1]){
      box(steel,x+d*2.6,1.99,-11.48,.067,2.1,.082,'metal');
      box(iron,x+d*2.06,1.177,-11.04,.086,.334,.08,'metal');
      box(0x243237,x+d*2.06,1.452,-11.04,.284,.325,.098);
      box(0xa5edc8,x+d*2.06,1.482,-10.984,.214,.134,.015,'light');
    }
    print(group,x,2.534,-11.11,4.88,.739,0,(g,h)=>{
      g.fillStyle=top?'#322e2b':'#ffefd3';g.fillRect(0,0,1000,h);
      for(let j=0;j<3;j++){
        const u=159+j*337;
        g.fillStyle=top?'#eaba67':'#983628';title(g,'0'+(i+1)+' / 0'+(j+1),u,36,235,32,4,sans,500);
        g.fillStyle=top?'#fff9ee':'#273b33';title(g,dishes[menus[i===7?top?'buffet':'halal':top?'flavour':'daily'][j%(i===7&&!top?2:3)]],u,99,291,54,2,sans,600);
      }
    },768);
    for(let j=0;j<7;j++){
      const u=x+(j-3)*.59;
      box(steel,u,1.078,-11.56,.563,.115,.64,'metal');
      for(let l=0;l<12;l++)k.part('leaf','paint',[0xe69339,0x88a43e,0xbb5634,0xf2d783,0x8d4831][(j+i)%5],u+.403*(k.rand()-.5),1.148+k.rand()*.034,-11.57+(k.rand()-.5)*.47,.153,.079,.179,k.rand()*pi,false);
    }
    for(let n=0;n<7;n++)cylinder(paper,x+2.36,1.033+n*.039,-11.34,.31,.042);
    box(steel,x,1.27,-14.49,5.45,2.54,.7,'metal');
    if(i===1||i===5)k.person(x-.55,-12.78,pi,0xf0e7cf,0x3c302a,true);
  }
  box(iron,-4.55,.55,13.62,3.78,1.13,1.28,'metal',true);
  for(let i=0;i<3;i++){
    const x=-5.71+i*1.19;
    for(let n=0;n<=4+i;n++)box(steel,x,1.144+n*.031,13.6,.765,.033,.512,'metal');
  }
  plaque(k,'餐具回收','TRAY RETURN',-4.55,2.23,14.45,3.86,.82,teal,pi);
  for(const s of [-1,1])box(iron,-4.55+s*1.9,1.33,14.39,.067,2.64,.071);
}
const whiteLight=0xfff4d9;
function seat(k,x,z,yaw,c,occupied=false){
  const d=Math.cos(yaw);
  k.part('soft','paint',c,x,.445,z,.497,.083,.484);
  k.part('soft','paint',c,x,.714,z+.23*d,.491,.542,.071);
  for(const s of [-1,1]){
    k.pipe(steel,[x+.18*s,.426,z-.154],[x+.21*s,.04,z-.194],.021);
    k.pipe(steel,[x+.18*s,.426,z+.154],[x+.21*s,.04,z+.194],.021);
  }
  k.solid(x,.452,z,.47,.904,.48);k.pool(x,z,.446,.526);
  if(!occupied)k.sit(x,z,yaw,yaw,'meal');
}
function tables(k,top){
  const {box,pipe,part,cylinder}=k;
  for(let i=0;i<6;i++)for(let j=0;j<5;j++){
    const x=[-15.76,-8.52,-3.96,1.26,11.8,18.36][i],z=-5.7+j*3.79;
    if(!top&&i===3||top&&i===0||j===4&&i===2)continue;
    const colour=top?oak:paper;
    box(colour,x,.72,z,2.77,.076,1.018,top?'wood':'paint',true);
    for(const d of [-1,1]){
      box(top?walnut:steel,x+1.14*d,.355,z,.101,.71,.89,'metal');
      for(let n=-1;n<=1;n++){
        const u=x+n*.91,busy=(i===1&&j===2||i===4&&j===1)&&d>0&&n===0;
        seat(k,u,z+d*.925,d===1?0:pi,top?(j%2?0x624a39:0x3c5751):(i+j)%2?leaf:red,busy);
        if(busy){k.person(u,z+d*.925,0,j===2?0xaf754a:0x487270,0x34232a);box(steel,u,.77,z+.25,.498,.032,.343,'metal');cylinder(paper,u,.81,z+.25,.269,.075)}
      }
    }
    box(0xf9e7cc,x+.47,.879,z,.196,.238,.13);box(0xc23f36,x+.47,.881,z,.204,.049,.143);k.pool(x,z,1.8,1.45);
    if(top){
      pipe(iron,[x,4.48,z],[x,2.57,z],.013);cylinder(iron,x,2.514,z,.458,.164,'metal');cylinder(glow,x,2.428,z,.399,.038,'light');
      k.pool(x,z,2.19,1.64,true);
    }
  }
  if(!top){
    // One continuous serpentine tabletop, with alternating seats on the two edges.
    const curve=z=>1.23+1.278*Math.sin(.508*z);
    for(let n=0;n<112;n++){
      const z=-6.87+n*.156,x=curve(z),a=Math.atan((curve(z+.08)-curve(z-.08))/.16);
      box(paper,x,.733,z,1.265,.063,.255,'paint',false,a);
      if(n%4===0)k.solid(x,.38,z,1.22,.76,.67,a);
      if(n%9===0){cylinder(steel,x,.347,z,.125,.695,'metal');cylinder(steel,x,.038,z,.53,.062,'metal')}
      if(n%7===3)for(const d of [-1,1]){
        const u=x+d*1.116;
        part('soft','paint',d<0?red:leaf,u,.448,z,.48,.088,.5);part('soft','paint',d<0?red:leaf,u+d*.226,.693,z,.081,.474,.51);
        cylinder(steel,u,.22,z,.064,.439,'metal');cylinder(steel,u,.041,z,.42,.05,'metal');
        k.solid(u,.446,z,.45,.89,.48);k.sit(u,z,d*half,d*half,'meal');
      }
    }
  }
}

function lounge(k){
  const {box,group,pipe,cylinder}=k;
  box(walnut,-21.98,1,-1.7,2.26,2,12.11,'wood',true);
  box(0xb6a28b,-21.62,1.041,-1.7,2.1,.132,12.41);
  for(let j=0;j<12;j++){
    box(0x573324,-20.811,1.43,-7.14+j,.263,.614,.68,'wood');
    cylinder(ink,-19.71,.39,-7.14+j,.069,.78,'metal');cylinder(oak,-19.71,.78,-7.14+j,.416,.089,'wood');
  }
  plaque(k,'休闲餐饮吧','COFFEE   /   TEA',-21.61,2.825,-1.7,7.71,.807,walnut,half);
  print(group,-23.79,2.36,7.36,12.1,3.74,half,(g,h)=>{
    g.fillStyle='#e4d0ad';g.fillRect(0,0,1000,h);
    g.fillStyle='#bd4932';g.beginPath();g.arc(773,74,39,0,2*pi);g.fill();
    for(let i=0;i<4;i++){
      g.fillStyle=['#bda889','#b17d4d','#577976','#285357'][i];g.beginPath();g.moveTo(0,h);
      for(let x=0;x<=1000;x+=3)g.lineTo(x,135+i*49+23*Math.sin(x*.015+i)+12*Math.cos(x*.026-i));
      g.lineTo(1000,h);g.fill();
    }
    g.fillStyle='#3c352d';title(g,'桃园时光',259,74,389,71,13);
    for(let j=0;j<8;j++)g.fillRect(524-32*j,248+(j%3)*12,104,2);
  },1024);
  for(const z of [6,9.74]){
    box(oak,-18.76,.72,z,5.18,.071,1.26,'wood',true);
    for(const d of [-1,1]){
      box(iron,-18.76+2.12*d,.352,z,.111,.704,1,'metal');
      for(const u of [-1.71,-.57,.57,1.71])seat(k,-18.76+u,z+d*.987,d===1?0:pi,teal);
    }
    pipe(iron,[-18.76,4.51,z],[-18.76,2.64,z],.025);cylinder(glow,-18.76,2.51,z,.69,.26,'light');
  }
}
const ink=0x30393a;
function fitout(k,top){
  const {box,pipe,cylinder,solid,group}=k;
  const roof=top?0x303231:0xe1e0d6;
  box(top?0xc9b39c:0xe1ddcc,0,-.116,0,48,.232,30,'floor',true);
  box(roof,0,4.73,0,48,.28,30,'paint',false,0,false);
  box(paper,0,2.28,-15,48,4.56,.187,'paint',true);
  for(const s of [-1,1])box(paper,s*24,2.28,0,.191,4.56,30,'paint',true);
  southWindows(k,48,15,4.61,top?4.86:0);
  for(let i=0;i<51;i++)box(top?0x3d4041:0xb8bdb9,0,4.5,-14.75+i*.59,48,.128,.044,'metal');
  for(const x of [-20,-12,-4,4,12,20]){
    box(roof,x,4.36,0,.38,.396,30);
    if(top)pipe(0x883f30,[x+.46,4.341,-14.88],[x+.46,4.341,14.84],.078);
    for(const z of [-7.35,-1.03,5.04,11.37]){
      box(whiteLight,x,4.117,z,4.63,.078,.249,'light');k.pool(x,z,3.21,2.45,true);
    }
  }
  for(const x of [-17.98,-5.97,5.86,15])for(const z of [-6.76,2.98,9.65]){
    if(x===5.86&&z===9.65)continue;
    box(top?0x71513b:paper,x,2.26,z,.612,4.53,.612,top?'wood':'paint',true);
    box(top?brass:0xaab0ae,x,.22,z,.642,.44,.642,'metal');
    if(!top){
      for(let j=0;j<6;j++)box([red,leaf,0xd99025][j%3],x,3.664+j*.13,z,.68,.114,.679);
      box(0x65905e,x,1.18,z,.646,.11,.65);
    }
  }
  if(top)lounge(k);
  else{
    for(let i=0;i<4;i++){
      const z=-5.47+i*4.85;
      box([0xbf3634,0x206a53,0xe4ad49,0xc24034][i],-23.71,2.22,z,.53,4.41,4.69,'paint',true);
      box(ink,-23.43,1.59,z,.1,1.68,4.26);
      box(paper,-22.89,.95,z,1.26,.149,4.33,'paint',true);
      plaque(k,['西式简餐','茶饮','烘焙','冰淇淋'][i],'',-23.39,3.06,z,3.76,.82,ink,half);
    }
    for(const x of [-9,8.57])for(let n=0;n<17;n++){
      const z=-7.56+n*1.16;
      for(const s of [-1,1])box([red,leaf,0xe99832][(n+(s>0?1:0))%3],x+s*.54,3.752,z,1.086,.151,.083);
      if(n%3===0){cylinder(iron,x,3.53,z,.024,1.76);cylinder(glow,x,2.68,z,.364,.29,'light')}
    }
    for(const x of [-9.54,-8.46,8.03,9.11])box(leaf,x,3.752,1.73,.089,.15,18.65);
  }
  for(const z of [-5,2.2,9.03]){
    box(0x556055,14.4,.415,z,.49,.821,3.64,'wood',true);
    for(let n=-3;n<=3;n++)plant(k,14.4,z+n*.51,.73,.82);
  }
  plaque(k,top?'自选餐线':'民族餐厅',top?'SELF SERVICE':'HALAL',18.69,3.13,11.39,7.78,.839,teal);
  for(const x of [15.71,21.67])pipe(iron,[x,3.49,11.39],[x,4.54,11.39],.024);
  const exit=top?0:-12;
  for(const x of [8,exit]){
    box(ink,x,2,14.66,5.61,4,.23,'metal');
    for(const d of [-1,1]){
      box(0x52767b,x+d*1.26,1.51,14.51,2.446,2.91,.097);
      box(brass,x+d*.161,1.422,14.404,.056,.784,.079,'metal');
    }
    solid(x,1.49,14.59,5.53,2.981,.26);
    plaque(k,x===8?top?'下楼 · 一层':'上楼 · 二层':top?'东侧平台':'东门出口',x===8?'STAIRS':'EXIT',x,3.45,14.44,4.76,.923,teal,pi);
  }
  for(const d of [-1,1])box(steel,8+d*2.19,1.01,13.16,.076,1.01,2.62,'metal',true);
  for(let i=0;i<6;i++)box(ink,8,.009,14.17-i*.391,4.29,.012,.057);
  for(const x of [-19.1,-7.45,4.14,11.96])plant(k,x,13.56,1.91);
}
export function northDining(world,seats,id){
  const k=studio(world,seats,id,daylightRoom(31)),top=id==='dining';
  fitout(k,top);windows(k,top);tables(k,top);return k.finishRoom();
}
