import {stampStats} from '../activity-stamps.js';
import {paintSeal,sealColor} from '../stamp-art.js';

// A single print-sized canvas exists only while the preview is open. No
// student information, room code, profile picture or other metadata.
export function paintCard(canvas,items,night=false){
  const c=canvas.getContext('2d',{alpha:false});
  const w=canvas.width,h=canvas.height;
  const ink=night?'#253856':'#18463f',paper=night?'#f3ead6':'#fbf2db';
  const accent=night?'#b75946':'#ad4429',gold=night?'#f6cd88':'#ffcc80';
  const tint=night?'#a8decf':'#ccf5db';
  const {collected,gold:total}=stampStats(items);
  const random=(i,f=6.1)=>.5+.5*Math.sin(i*71.171+f)*Math.cos(i*47.98-f);
  function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function path(d,fill,outline,width){
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(outline){c.strokeStyle=outline;c.lineWidth=width;c.stroke(p)}
  }
  function dot(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
  function text(s,x,y,px,color,style='normal',center=false){
    const font=style==='title'||style==='serif'?'"Songti SC","STSong","Noto Serif CJK SC",serif':
      '"Avenir Next","PingFang SC","Noto Sans CJK SC",sans-serif';
    c.font=(style==='normal'?460:700)+' '+px+'px '+font;
    c.fillStyle=color;c.textAlign=center?'center':'left';c.fillText(s,x,y);
  }
  box(0,0,w,h,paper);
  c.save();c.beginPath();c.roundRect(52,54,w-104,520,[28,28,0,0]);c.clip();
  const sky=c.createLinearGradient(0,54,150,537);
  sky.addColorStop(0,night?'#152543':'#14453e');sky.addColorStop(.64,night?'#304970':'#287766');
  sky.addColorStop(1,night?'#cb8d70':'#dbbc6a');box(0,0,w,590,sky);
  if(night)for(let i=0;i<61;i++)dot(715+(i*199)%700,70+i*153%227,.7+1.51*random(i),'#fff1bfa8');
  for(const r of [186,146,110]){
    dot(1140,286,r,night?'#fff3db09':'#fffba312');
  }
  dot(1140,286,95,night?'#fff0bf':'#ffdaa0');
  for(let i=1;i<4;i++){
    c.beginPath();c.moveTo(40,450);
    for(let x=40;x<1488;x+=12)c.lineTo(x,321+28*i+17*Math.cos(x/93+i)+14*Math.sin(x/45+i*.5)+8*random(x+i));
    c.lineTo(1488,543);c.lineTo(40,543);c.closePath();
    c.fillStyle=(night?['','#40536c','#35486a','#243959']:['','#60937b','#3c7366','#1f514d'])[i];c.fill();
  }
  // Columned reading hall, its upper storey and the arcaded wings.
  const shadow=night?'#1b2942':'#183d39',stone=night?'#cc9877':'#dfc583';
  const trim=night?'#ffda91':'#ffeaab',windowColor=night?'#e98856':'#376760';
  function block(x,y,a,t,n){
    const gap=(a-23)/n;
    box(x,y,a,t,stone);box(x+7,y+11,a-14,t-11,shadow);
    for(let j=0;j<n;j++){
      const q=x+11+j*gap;
      box(q+4,y+17,gap-8,t-27,windowColor);
      box(q+4,y+21,gap-8,6,trim);
      for(let k=0;k<2;k++)box(q+4,y+36+k*(t-47)*.43,gap-8,4,shadow);
      box(q,y+8,4,t-9,trim);box(q+gap*.5,y+21,2,t-25,shadow);
    }
    box(x-5,y-4,a+10,7,trim);box(x-10,y-9,a+20,5,shadow);box(x,y+t-3,a,3,gold);
  }
  block(753,373,210,88,7);block(1120,373,217,88,7);
  block(904,349,270,113,10);block(971,300,137,85,5);
  block(952,364,174,99,5);
  box(1014,409,51,55,shadow);box(1019,419,40,44,gold);box(1037,419,4,45,ink);
  for(let i=0;i<3;i++)box(935-i*12,462+4*i,208+i*24,4,stone);
  for(let i=0;i<86;i++){
    const x=42+(i*71)%1450;
    if(x>902&&x<1192)continue;
    const r=(x<720||x>1350?22:10)+random(i)*12;
    box(x-2,462-r*1.6,4,r*2,shadow);
    dot(x,464-r,r,shadow);dot(x+8,460-r*.82,r*.81,ink);
    if(i%4===0)dot(x-4,440,3.2,gold);
  }
  box(32,479,1450,101,ink);box(52,479,1396,4,stone);
  for(let i=0;i<120;i++){
    const x=(i*71+33)%1500,y=485+(i*19)%90;
    box(x,y,22+71*random(i),2.7,x>916&&x<1184?'#f7d39c87':'#e6f9c126');
  }
  path('M772 172Q801 129 765 105M772 172Q718 208 764 266T680 383M772 172Q717 227 734 276T656 366',null,gold,3);
  path('M768 100L817 131 772 182 724 142Z','#ec704a',gold,3);
  path('M768 100L772 137 724 142ZM772 137L817 131 772 182Z',trim);
  path('M881 219q15-4 27 5q4-12 24-13M937 173q12-3 22 5q5-9 17-12',null,tint,4);
  text('九 龙 湖 来 信',114,153,34,gold,'bold');box(398,138,180,2,gold);
  text('课余集章册',105,281,106,'#fff3cf','title');
  text('课 余 活 动     /     单 人 纪 录',118,353,27,tint,'bold');
  text('已收集  '+collected+' / '+items.length,116,543,37,'#fff2ce','bold');
  box(439,511,2,34,gold);text('金章  '+total,480,543,37,'#fff2ce','bold');
  c.restore();
  c.strokeStyle=ink+'57';c.lineWidth=2;c.setLineDash([8,10]);
  // Keep partial rows centered, with a perforation only between neighbors.
  const cols=items.length>=21?5:items.length>=13?4:3;
  const rows=Math.max(4,Math.ceil(items.length/cols)),pitch=1384/rows,colW=1392/cols;
  const ratio=Math.min(4/rows,colW/321);
  const span=row=>Math.min(cols,Math.max(0,items.length-row*cols));
  for(let r=0;r<rows;r++){
    const n=span(r);
    for(let j=1;j<n;j++){
      const x=750+(j-n*.5)*colW;
      c.beginPath();c.moveTo(x,599+r*pitch);c.lineTo(x,580+(r+1)*pitch);c.stroke();
    }
  }
  for(let j=1;j<rows;j++){
    const y=590+j*pitch;c.beginPath();c.moveTo(87,y);c.lineTo(1413,y);c.stroke();
  }
  c.setLineDash([]);
  for(const s of items){
    const k=s.index,line=Math.floor(k/cols),x=750+(k%cols+.5-span(line)*.5)*colW,y=590+(line+.5)*pitch-43*ratio;
    c.save();c.translate(x,y);c.scale(ratio,ratio);c.translate(-x,-y);
    const color=s.tier?sealColor(s.tier):'#b2ad98';
    if(s.tier===3){
      const foil=c.createLinearGradient(x-120,y-94,x+70,y+118);
      foil.addColorStop(0,'#f8dfa1');foil.addColorStop(.45,'#ffedbc');foil.addColorStop(1,'#efd48f');
      dot(x,y,112,foil);
    }
    c.save();c.translate(x,y);c.rotate(.114*Math.sin(k*541+.9));
    paintSeal(c,s.id,0,0,224,color);c.restore();
    if(s.tier)for(let j=0;j<3;j++){
      c.save();c.translate(x+139,y-20+21*j);c.rotate(Math.PI*.25);
      box(-5,-5,10,10,s.tier>j?color:'#d6cbb0');c.restore();
    }
    text(s.title,x,y+165,42,s.tier?ink:'#827d6f','serif',true);
    const label=s.tier?s.score:'待收集';
    c.save();c.font='700 28px system-ui';const scale=Math.min(1,(colW/ratio-20)/Math.max(1,c.measureText(label).width));
    text(label,x,y+206,28*scale,s.tier?color:'#978e7f','bold',true);c.restore();
    c.restore();
  }
  box(83,1982,1334,2,ink);box(83,1988,1334,1,ink);
  text('九 龙 湖   ·   校 园 纪 念',89,2049,29,ink,'serif');
  text('J I U L O N G H U     /     C A M P U S',971,2047,22,ink,'bold');
  c.save();c.translate(754,2035);c.rotate(.21);
  path('M-40 -7L0 -6 0 -23Q-15 -27-40 -7M39 -7L0 -6 0 -23Q16 -27 39 -7M0 -12Q3 7 14 23',accent,accent,4);
  c.restore();
  c.strokeStyle=ink;c.lineWidth=3;c.beginPath();c.roundRect(24,24,w-48,h-48,45);c.stroke();
}
export function savePostcard(data){
  const native=window.webkit?.messageHandlers?.campus;
  if(native){native.postMessage({type:'photo',data:data.split(',')[1]});return}
  const a=document.createElement('a');
  a.href=data;a.download='九龙湖来信-集章纪念卡.jpg';
  document.body.append(a);a.click();a.remove();
}
