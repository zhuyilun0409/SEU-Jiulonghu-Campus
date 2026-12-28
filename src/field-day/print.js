import {tally,winner,nextLeg,names,colors} from './model.js';
const navy='#102f42',brass='#ffd782',ivory='#fffcf1';
// No external images or font dependencies. The entire sheet fits a 16:10 print.
export function postcard(card){
 const paper=document.createElement('canvas');paper.width=1600;paper.height=1000;
 const g=paper.getContext('2d');
 function fill(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function text(s,x,y,size,c=navy,align='left',width=1450,weight=720){
   g.font=weight+' '+size+'px "PingFang SC","Noto Sans SC",system-ui,sans-serif';
   g.fillStyle=c;g.textAlign=align;g.fillText(s,x,y,width);
 }
 const pts=tally(card),champ=winner(pts),done=nextLeg(card)===null;
 fill(ivory,0,0,1600,1000);fill(navy,0,0,1600,159);
 g.save();
 for(let i=0;i<5;i++){
   g.strokeStyle='#42626a';g.lineWidth=3;g.beginPath();
   g.arc(1230,-290,318+22*i,0,Math.PI);g.stroke();
 }
 g.restore();
 text('同屏四项赛',72,101,61,ivory);
 text('九 龙 湖 来 信    /    校 园 运 动 会',468,98,25,brass);
 text(done?'终场成绩单':'阶段成绩单',1527,94,32,ivory,'right');
 for(let i=0;i<2;i++){
   const x=i?810:66;
   fill(colors[i],x,202,724,204);
   text((i+1)+'P    /    '+(done?i===champ?'冠军':'亚军':'累计积分'),x+37,265,28,brass);
   text(card.players[i],x+35,352,62,ivory,'left',488);
   text(pts[i],x+678,349,115,ivory,'right');
 }
 const entries=card.order.concat(card.scores.length===5||nextLeg(card)===1&&card.scores.length===4?[1]:[]);
 for(const [i,id] of entries.entries()){
   const score=card.scores[i],y=446+i*89;
   fill(i%2?'#faf3e1':'#f1eddf',66,y,1468,84);
   text(i===4?'加赛':'0'+(i+1),108,y+55,31,'#50716f');
   text(names[id]+(id===2?(card.venue==='outdoor'?' · 室外':' · 主馆'):''),256,y+55,33);
   for(const p of [0,1])text(score?.[p]??'—',733+134*p,y+57,42,colors[p],'center');
   text('∶',800,y+54,31,'#537375','center');
   const w=score?winner(score):-1;
   text(!score?'未赛':w===-1?'平局  ·  各得 1 分':card.players[w]+'   +2',1492,y+55,31,colors[w]||navy,'right',457);
 }
 fill(navy,66,927,1468,2);
 text('东南大学  ·  九龙湖校区',68,972,23);
 text('胜一场积 2 分    /    平局各积 1 分    /    同分加赛羽毛球',1534,971,23,navy,'right');
 return paper;
}
export function print(card,native){
 const data=postcard(card).toDataURL('image/jpeg',.94);
 if(native)native.postMessage({type:'photo',data:data.split(',')[1]});
 else{
   const a=document.createElement('a');a.download='九龙湖四项赛-'+Date.now()+'.jpg';a.href=data;a.click();
 }
}
