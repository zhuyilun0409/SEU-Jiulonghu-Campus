import {text,print} from './term-art.js';
import {nameLine,roomNumber} from './lettering.js';
import {pageFor,schedule,venue,lessonOf} from './year-courses.js';

function panel(c,h,tag,title,bottom,red=false){
  c.fillStyle='#f7f6ed';c.fillRect(0,0,1000,h);
  c.fillStyle=red?'#803736':'#0e5951';c.fillRect(0,0,1000,102);
  if(Array.isArray(tag)){
    c.fillStyle='#fcf3e0';nameLine(c,tag,45,51,900,65);
  }else text(c,tag,45,69,42,'#fcf3e0','system-ui',900);
  text(c,title,48,246,86,'#173938','"Songti SC",serif',900);
  c.fillStyle='#ca9045';c.fillRect(51,311,84,8);
  text(c,bottom,49,421,43,'#315754','system-ui',892);
}
export function classroomBoards(k,course){
  // Cover the practice writing only while the in-story sitting is active.
  const screen=print(k.group,0,2,-7.333,4.49,2.38,0,()=>{},1280);
  const sides=[-1,1].map(d=>print(k.group,d*3.55,2,-7.473,2.612,2.176,0,()=>{}));
  const sign=print(k.group,0,3,4.572,1.53,.488,0,()=>{},512);
  const door=print(k.group,-1.848,1.72,4.601,.938,.601,0,()=>{},512);
  let cache;
  k.anim.push((_,state)=>{
    const y=state.term.year,lesson=course&&lessonOf(y),key=course?lesson?.id||'none':y.phase==='exam'?'exam':'';
    if(key===cache)return;cache=key;
    for(const mesh of [screen,sign,door,...sides])mesh.face.visible=!!key;
    if(!key)return;
    const name=lesson?.name||(course?'个人自修':'英语分级考试'),room=lesson?venue(lesson):course?'自习室':'教一-211';
    const topic=lesson?pageFor(lesson).title:course?'课后复习':'A 卷　 /　 18:30 — 20:30';
    screen.draw((c,h)=>panel(c,h,['东南大学',room],name,topic,!course));
    sides.forEach((s,i)=>s.draw((c,h)=>{
      c.fillStyle='#173c38';c.fillRect(0,0,1000,h);c.rotate(-.023);
      const lines=course?i?['随堂笔记',topic,'记下一件事','给同桌一个问题']:[room,'JH01 班',lesson?schedule(lesson):'自习',name]
        :i?['注意事项','证件放在左上角','请保持安静','听力统一播放']:['8 月 31 日','JH01 班','18:30 开考','20:30 交卷'];
      lines.forEach((s,j)=>text(c,s,53,158+168*j,j?73:94,j?'#f6f2df':'#ffda8b','"Kaiti SC",serif',870));
    }));
    sign.draw((c,h)=>{
      c.fillStyle='#26373d';c.fillRect(0,0,1000,h);
      c.fillStyle='#fff6df';c.textAlign='center';
      if(!roomNumber(c,room,1000,h))text(c,room,500,224,171,'#fff6df','system-ui',870);
    });
    door.draw((c,h)=>panel(c,h,room,name,topic,!course));
  });
}
