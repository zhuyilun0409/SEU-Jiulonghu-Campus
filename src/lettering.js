import {phone} from './web-bridge.js';
import {jizhongPlaque} from './jizhong-trace.js';
import {ink,markRatio} from './calligraphy.js';
// Retained for the game's own UI. The campus signs use sourced marks or print.
import brushBytes from '../assets/campus-brush.ttf';
// Unverified venue labels use type, never an imitation of a campus inscription.
export const brush='"Songti SC", "STSong", "Noto Serif CJK SC", serif';
export async function campusType(){
  try{
    const loading=new FontFace('CampusBrush',brushBytes).load();
    const face=await (phone?phone.limit(loading,3700,'字体加载超时'):loading);
    document.fonts.add(face);
  }catch(e){console.warn('题字使用系统字体',e.message)}
}

// Track individual glyphs in physical aspect space. Long titles use a
// smaller point size instead of horizontally compressing the characters.
export function title(g,str,x,y,width,height,spacing=0,family=brush,weight=400){
  if(ink(g,str,x,y,width,height))return;
  const mixed=/^(东南大学|東南大學|纪忠楼|焦廷标馆|李文正图书馆|吴健雄学院|健雄书院|SOUTHEAST\s+UNIVERSITY)\s*([·/]|\s)\s*(.+)$/i.exec(str);
  if(mixed){
    const ratio=markRatio(mixed[1]),em=Math.min(height,width/(ratio+.65+mixed[3].length*.76));
    const span=ratio*em,left=x-(span+em*(.65+mixed[3].length*.76))/2;
    ink(g,mixed[1],left+span/2,y,span,em);
    const more=width/2+x-left-span;
    title(g,mixed[2]+' '+mixed[3],left+span+more/2,y,more,em*.72,spacing,sans,600);return;
  }
  const chars=[...str];
  if(!chars.length||width<=0||height<=0)return;
  g.save();g.font=weight+' '+height+'px '+family;
  // Explicit placement below takes care of tracking, including canvas
  // contexts previously used for letter-spaced captions.
  if('letterSpacing' in g)g.letterSpacing='0px';
  const widths=chars.map(k=>g.measureText(k).width);
  const length=widths.reduce((a,b)=>a+b,0)+spacing*(chars.length-1);
  const scale=Math.min(1,width/Math.max(1,length));
  g.translate(x,y);g.scale(scale,scale);
  g.textAlign='center';g.textBaseline='alphabetic';
  const box=g.measureText(str);
  const mid=Number.isFinite(box.actualBoundingBoxAscent)?(box.actualBoundingBoxAscent-box.actualBoundingBoxDescent)*.5:height*.32;
  let left=-length*.5;
  chars.forEach((char,i)=>{g.fillText(char,left+widths[i]/2,mid);left+=widths[i]+spacing});
  g.restore();
}
export const roman='Georgia, "Times New Roman", serif';
export const sans='"Helvetica Neue","PingFang SC","Microsoft YaHei",Arial,sans-serif';
// The school and the academy share a baseline with the accompanying
// department, room or course. Size each inscription from its actual bounds.
export function nameLine(g,labels,x,y,width,height,center=false){
  const sizes=labels.map(label=>markRatio(label)||[...label].length*.84);
  const total=sizes.reduce((a,b)=>a+b,labels.length-1);
  const em=Math.min(height,width/total);
  let at=center?x-em*total/2:x;
  for(const [i,name] of labels.entries()){
    if(i){
      g.fillRect(at+.48*em,y-.33*em,.04*em,.66*em);
      at+=em;
    }
    const span=sizes[i]*em;
    if(!ink(g,name,at+span/2,y,span,em)){
      title(g,name,at+span/2,y,span,em*.72,em*.1,sans,600);
    }
    at+=span;
  }
}

// Arrowheads and stems share the same stroke on every platform.
export function wayArrow(g,x,y,size,direction){
  g.save();g.translate(x,y);g.rotate(({'↑':0,'→':1,'↓':2,'←':3})[direction]*Math.PI/2);
  g.scale(size,size);g.lineWidth=.105;g.lineJoin='round';g.lineCap='round';
  g.strokeStyle=g.fillStyle;
  g.beginPath();g.moveTo(-.35,-.095);g.lineTo(0,-.45);g.lineTo(.35,-.095);
  g.moveTo(0,-.43);g.lineTo(0,.445);g.stroke();g.restore();
}

export function roomNumber(g,label,w,h){
  const code=/^教一[\s·-]*(\d{3}[A-Z]?)$/.exec(label);
  if(!code)return false;
  const mid=w*.437;
  title(g,'教一',mid*.52,h*.485,mid*.85,h*.56,4);
  g.fillRect(mid,h*.225,h*.012,h*.55);
  title(g,code[1],(mid+w)*.5,h*.49,(w-mid)*.86,h*.59,5,sans,650);
  return true;
}

export const translations={
  '人文社科科研楼':'HUMANITIES & SOCIAL SCIENCES','未来技术楼':'FUTURE TECHNOLOGY',
  '信息电子教学综合楼':'INFORMATION & ELECTRONICS','土木交通教学科研楼':'CIVIL & TRANSPORTATION ENGINEERING',
  '土木交通实验楼':'CIVIL ENGINEERING LAB','机械动力实验楼':'MECHANICAL & POWER ENGINEERING',
  '工科综合科研大楼':'ENGINEERING RESEARCH','能环科研综合楼':'ENERGY & ENVIRONMENT',
  '国家电网楼':'STATE GRID BUILDING','青教公寓':'FACULTY RESIDENCES','生医科研综合楼':'BIOMEDICAL RESEARCH',
  '工业发展与培训中心楼':'INDUSTRIAL TRAINING CENTER','兰园宿舍':'LANYUAN RESIDENCES',
  '特色餐厅':'CAMPUS RESTAURANT','东南大学东门快递服务中心':'EAST GATE PARCEL CENTER',
  '保卫处':'CAMPUS SECURITY','总务处':'GENERAL AFFAIRS','学生公寓':'STUDENT RESIDENCES',
  '中央大道西':'CENTRAL AVE · WEST','中央大道北':'CENTRAL AVE · NORTH','南门':'SOUTH GATE','北门站':'NORTH GATE',
  '东北门':'NORTHEAST GATE','东门转盘':'EAST GATE','东南路':'DONGNAN ROAD','两江南路':'LIANGJIANG SOUTH ROAD',
  '西门（纪忠楼）':'WEST GATE · JIZHONG HALL','文科大楼北':'HUMANITIES · NORTH','体育馆西':'GYMNASIUM · WEST',
  '图书馆北':'LIBRARY · NORTH','梅园':'MEIYUAN','橘园':'JUYUAN','教八站':'TEACHING BLOCK 8',
  '计算机楼':'COMPUTER SCIENCE','行政楼':'ADMINISTRATION','电工电子中心':'ELECTRICAL ENGINEERING',
  '行政办公楼':'ADMINISTRATION','田家炳楼西':'TIAN JIABING HALL · WEST','田家炳楼':'TIAN JIABING HALL',
  '电子电工实验楼':'ELECTRICAL ENGINEERING LAB','软件楼':'SOFTWARE ENGINEERING',
  '化学化工楼':'CHEMISTRY','经管楼':'ECONOMICS & MANAGEMENT','桃园北食堂':'TAOYUAN NORTH DINING HALL',
  '机械楼':'MECHANICAL ENGINEERING','九龙湖宾馆':'JIULONGHU HOTEL','金智楼':'JINZHI HALL','钟山书院':'ZHONGSHAN COLLEGE'
};

// A small inlaid motif traced from the radiating paths of the library lawn.
export function fan(g,x,y,r,color){
  g.save();g.translate(x,y);g.strokeStyle=color;g.lineWidth=r*.056;
  g.beginPath();
  for(const a of [1,.53,.25]){
    g.moveTo(-r*a,0);g.arc(0,0,r*a,Math.PI,2*Math.PI);
  }
  for(const rad of [.23,.428,.572,.77]){
    const a=rad*Math.PI,X=Math.cos(a)*r,Y=-Math.sin(a)*r;
    g.moveTo(X*.53,Y*.53);g.lineTo(X,Y);
  }
  g.moveTo(-1.08*r,0);g.lineTo(1.08*r,0);g.stroke();
  g.beginPath();g.moveTo(-.68*r,.16*r);g.lineTo(.68*r,.16*r);g.stroke();
  g.restore();
}

export function plaque(g,name,sub,color,ratio){
  const w=128*ratio;
  g.save();g.beginPath();g.rect(0,0,512,128);g.clip();g.scale(512/w,1);
  g.fillStyle=color;g.fillRect(0,0,w,128);
  const lacquer=g.createLinearGradient(0,0,0,128);
  lacquer.addColorStop(0,'#00000088');lacquer.addColorStop(.2,'#0e151647');
  lacquer.addColorStop(.74,'#00000057');lacquer.addColorStop(1,'#00000099');
  g.fillStyle=lacquer;g.fillRect(0,0,w,128);
  g.strokeStyle='#dfbd80';g.lineWidth=1.7;g.strokeRect(7,7,w-14,114);
  const unit=/^(桃园|梅园|兰园|橘园|教学楼|材料|文科)([0-9A-Z]+)[舍楼]?$/.exec(name);
  if(unit){
    const prefix=unit[1],n=unit[2],middle=w*(prefix.length===3 ? .636 : .56);
    const area={桃园:'TAOYUAN',梅园:'MEIYUAN',兰园:'LANYUAN',橘园:'JUYUAN',教学楼:'TEACHING',材料:'MATERIALS',文科:'HUMANITIES'}[prefix];
    const cx=middle*.5+3;
    g.fillStyle='#fff8e3';title(g,prefix,cx,48,middle-38,76,8);
    g.fillStyle='#edd59f';title(g,area,cx,100,middle-39,20,3.5,sans,600);
    g.fillRect(middle,22,2.25,84);
    g.fillStyle='#ffe8b6';title(g,n,(middle+w)/2-2,64,w-middle-32,91,2,roman,600);
  }else{
    const line=translations[name]||sub||'JIULONGHU CAMPUS';
    const face=Math.min(78,(w-48)/name.length*.94);
    const tracking=Math.min(16,Math.max(2,(w-58-face*name.length)/(name.length-1)));
    const gap=(w-face*name.length-tracking*(name.length-1))/2;
    if(gap>79)for(const x of [gap*.55,w-gap*.55])fan(g,x,60,24,'#d1ac69');
    if(name==='纪忠楼')jizhongPlaque(g,w);
    else{
      g.fillStyle='#201508';title(g,name,w/2+1,51,w-45,face,tracking);
      g.fillStyle='#fff5d7';title(g,name,w/2,49,w-45,face,tracking);
    }
    g.fillStyle='#ffe3ae';title(g,line,w/2,101,w-58,19,2.29,sans,600);
  }
  g.restore();
}

// Draw in units of physical height first. The final UV mapping undoes the
// scale, so a long lintel and a square tablet have the same stroke weight.
export function roomPanel(g,name,sub,aspect,theme,color){
  const W=256*aspect;
  g.save();g.scale(g.canvas.width/W,g.canvas.height/256);g.fillStyle=color;
  if(!sub&&roomNumber(g,name,W,256)){g.restore();return}
  const arrow=/^([↑←↓→])|([↑←↓→])$/.exec(name);
  if(name==='东南大学健雄书院'){
    nameLine(g,['东南大学','健雄书院'],W/2,128,W*.92,179,true);
  }else if(arrow){
    const size=Math.min(W*.14,sub?114:142),edge=size*.87;
    const label=name.replace(/[↑←↓→]/,'').trim();
    const y=sub?100:128;
    wayArrow(g,arrow[1]?edge:W-edge,y,size,arrow[0]);
    const code=/[A-Z]/.test(label);
    title(g,label,W/2+(arrow[1]?edge:-edge),y,W*.93-2*edge,sub?151:169,12,code?sans:brush,code?600:400);
  }else{
    const artistic=theme==='letter',label=artistic?name.replace(/\s+/g,''):name;
    title(g,label,W/2,sub?100:128,W*.94,sub?154:177,artistic?16:6,
      artistic?brush:sans,artistic?400:600);
  }
  if(sub){
    if(sub.replace(/\s+/g,'')==='东南大学·吴健雄学院'){
      nameLine(g,['东南大学','吴健雄学院'],W/2,219,W*.90,54,true);
    }else if(!ink(g,sub,W/2,219,W*.7,49)){
      title(g,sub.replace(/([\u3400-\u9fff])\s+(?=[\u3400-\u9fff])/g,'$1'),W/2,218,W*.90,36,7,sans,500);
    }
  }
  g.restore();
}

export function dormPlate(g,x,y,district,unit){
  g.save();g.translate(x,y);
  g.fillStyle='#194361';g.fillRect(0,0,256,88);
  g.strokeStyle='#dce9ec';g.lineWidth=2;g.strokeRect(5,5,246,78);
  g.fillStyle='#fff8e3';title(g,district+'园',56,44,88,43,2);
  g.fillStyle='#e3b979';g.fillRect(106,17,2.5,54);
  g.fillStyle='#fffcf4';title(g,unit,178,44,114,57,1,sans,600);
  g.restore();
}

export function northDiningPlaque(g){
  const base=g.createLinearGradient(0,0,0,384);
  base.addColorStop(0,'#463327');base.addColorStop(.58,'#2c2623');base.addColorStop(1,'#261e1c');
  g.fillStyle=base;g.fillRect(0,0,768,384);
  g.strokeStyle='#bd925b';g.lineWidth=3;g.strokeRect(16,16,736,352);
  g.fillStyle='#ebcc97';ink(g,'东南大学',338,74,187,49);
  g.fillRect(462,57,2,35);title(g,'九龙湖',538,75,116,26,5,sans,500);
  g.fillStyle='#ffe4ab';title(g,'桃园北食堂',384,194,660,108,18);
  g.fillStyle='#cba675';g.fillRect(91,278,586,2);
  g.fillStyle='#f5d49b';title(g,'TAOYUAN NORTH DINING HALL',384,320,630,29,3.4,roman,600);
}
