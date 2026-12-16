import {ink} from './calligraphy.js';
// Load before any of the offline canvas atlases are drawn.
import brushBytes from '../assets/campus-brush.ttf';
export const brush='CampusBrush, "Kaiti SC", STKaiti, "Songti SC", serif';
export async function campusType(){
  try{
    const face=await new FontFace('CampusBrush',brushBytes).load();
    document.fonts.add(face);
  }catch(e){console.warn('题字使用系统字体',e.message)}
}

// Track individual glyphs in physical aspect space. Long titles use a
// smaller point size instead of horizontally compressing the characters.
export function title(g,str,x,y,width,height,spacing=0,family=brush,weight=400){
  if(family===brush&&ink(g,str,x,y,width,height))return;
  const chars=[...str];
  g.save();g.font=weight+' '+height+'px '+family;
  const widths=chars.map(k=>g.measureText(k).width);
  const length=widths.reduce((a,b)=>a+b,0)+spacing*(chars.length-1);
  const scale=Math.min(1,width/length);
  g.translate(x,y);g.scale(scale,scale);
  g.textAlign='center';g.textBaseline='alphabetic';
  const box=g.measureText(str);
  const mid=(box.actualBoundingBoxAscent-box.actualBoundingBoxDescent)*.5;
  let left=-length*.5;
  chars.forEach((char,i)=>{g.fillText(char,left+widths[i]/2,mid);left+=widths[i]+spacing});
  g.restore();
}
export const roman='Georgia, "Times New Roman", serif';
export const sans='"Helvetica Neue", Arial, sans-serif';
export const translations={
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
  const unit=/^(桃园|梅园|兰园|橘园|教学楼|材料|文科)([0-9A-Z]+)舍?$/.exec(name);
  if(unit){
    const prefix=unit[1],n=unit[2],middle=w*.57;
    const area={桃园:'TAOYUAN',梅园:'MEIYUAN',兰园:'LANYUAN',橘园:'JUYUAN',教学楼:'TEACHING',材料:'MATERIALS',文科:'HUMANITIES'}[prefix];
    g.fillStyle='#fff5da';title(g,prefix,middle*.5+4,51,middle-36,76,9);
    g.fillStyle='#ebcd95';title(g,area,middle*.5+4,99,middle-33,17,3.6,sans,600);
    g.fillRect(middle,24,1.5,80);
    g.fillStyle='#ffe6ae';title(g,n,(middle+w)/2-3,62,w-middle-29,87,2,roman,600);
  }else{
    const line=translations[name]||sub||'JIULONGHU CAMPUS';
    const face=Math.min(84,(w-48)/name.length*.94);
    const tracking=Math.min(16,Math.max(2,(w-58-face*name.length)/(name.length-1)));
    const gap=(w-face*name.length-tracking*(name.length-1))/2;
    if(gap>79)for(const x of [gap*.55,w-gap*.55])fan(g,x,60,24,'#d1ac69');
    g.fillStyle='#201508';title(g,name,w/2+1,51,w-45,face,tracking);
    g.fillStyle='#fff5d7';title(g,name,w/2,49,w-45,face,tracking);
    g.fillStyle='#ffda96';title(g,line,w/2,102,w-56,17,2.67,roman,600);
  }
  g.restore();
}
