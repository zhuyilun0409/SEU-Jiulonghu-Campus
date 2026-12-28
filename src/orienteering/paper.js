import {base,focus,dot} from './map.js';
import {sector} from './course.js';
export const title=g=>g.daily?'每日路线 '+String(g.seed).slice(4,6)+' / '+String(g.seed).slice(6):'路线 '+g.seed;
export function report(sheet,g){
 const c=document.createElement('canvas');c.width=1680;c.height=1080;
 const p=c.getContext('2d'),ink='#102e3a',cream='#fff7df',teal='#075c59',rust='#b4472f';
 const fill=(s,x,y,w,h)=>{p.fillStyle=s;p.fillRect(x,y,w,h)};
 function say(text,x,y,n,s=ink,align='left',width=1500){
   p.font='700 '+n+'px "PingFang SC",system-ui,sans-serif';p.fillStyle=s;p.textAlign=align;p.fillText(text,x,y,width);
 }
 fill(cream,0,0,1680,1080);fill(ink,0,0,1680,166);
 say('校园定向',68,109,67,cream);say('九 龙 湖 来 信   /   '+title(g),430,102,30,'#ffce76');
 say(g.total+'   /   5000',1604,109,56,cream,'right');
 p.save();p.translate(60,222);const layout=focus(968,780);base(p,sheet,layout);
 for(const [i,r] of g.turns.entries()){
   const start=layout.pixel(g.route[i].start),guess=layout.pixel(r.pin);
   p.beginPath();p.moveTo(...guess);p.lineTo(...start);p.strokeStyle=rust;p.lineWidth=3;p.setLineDash([6,6]);p.stroke();p.setLineDash([]);
   dot(p,guess,rust,11);dot(p,start,teal,20,String(i+1));
 }
 p.restore();
 say('●  实际站位',60,1051,26,teal);say('●  你的落针',290,1051,26,rust);
 say('游戏地图   /   上北下南',1028,1051,24,ink,'right');
 for(const [i,r] of g.turns.entries()){
   const t=g.route[i],y=222+159*i;
   fill(i%2?'#efe7ce':'#f6efd8',1060,y,560,143);
   say('0'+(i+1)+'   '+t.start.name,1084,y+46,32,ink,'left',376);
   say('+'+r.total,1597,y+46,33,teal,'right');
   say('前往 '+t.goal.name+'    /    '+sector(r.answer)+' '+Math.round(r.answer)%360+'°',1084,y+85,24,teal,'left',510);
   say('位置相差 '+r.dist+' 米    ·    方向相差 '+r.miss+'°',1084,y+122,24,ink);
 }
 return c;
}
