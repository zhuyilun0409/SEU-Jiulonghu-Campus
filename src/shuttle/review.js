import {replay} from './tape.js';
import {shots,pointNames} from './model.js';
import {limit} from './flight.js';
import {alias} from './menu.js';
const eyes=['全景','追球','战术'];
const rates=[.25,.5,1,1.5];
const write=(el,t)=>{if(el.textContent!==t)el.textContent=t};
export function pointReview({$,redraw,resetInput,sounds},back){
 const host=$('birdHud'),film=$('bfCinema'),which=$('bfWhich');
 const seek=$('bfSeek'),line=$('bfTimeline').firstElementChild;
 let view=1,speed=1,playing=false,pos=0,clip=null,list,world,index,light=-1;
 const name=i=>alias(i,list[index].seed.localPair,false,0);
 function pause(on){
   playing=!on;
   host.dataset.still=String(on);
   write($('bfRun'),playing?'暂停':pos>=clip.duration?'重播':'播放');
   redraw();
 }
 function layout(){
   const top=$('bfTapeHead').getBoundingClientRect().bottom;
   const bottom=innerHeight-$('bfTapePad').getBoundingClientRect().top;
   world.rig.resize(top+5,bottom+4);redraw();
 }
 function advance(v,play=false){
   pos=limit(v,0,clip.duration);
   light=-1;pause(!play);
 }
 function jump(sign){
   const m=sign>0?clip.marks.find(k=>k.at>pos+.5):clip.marks.findLast(k=>k.at<pos-.5);
   advance(m?.at??(sign>0?clip.duration:0));
 }
 function angle(v){
   view=v%3;
   write($('bfAngle'),eyes[view]);layout();
 }
 function tempo(){
   speed=(speed+1)%rates.length;
   write($('bfSpeed'),rates[speed]+'×');
 }
 function run(){
   if(!playing&&pos>=clip.duration)pos=0;
   pause(playing);
 }
 function select(i,focus=false){
   index=i;which.value=String(i);
   clip=replay(list[i]);
   seek.max=clip.duration;
   const tags=clip.marks.map(m=>{
     const tag=document.createElement('u');
     tag.style.left=m.at/clip.duration*100+'%';
     tag.className=m.side?'bfFar':'';
     return tag;
   });
   line.replaceChildren(...tags);
   const highlight=clip.marks.findLast(m=>m.shot===2&&m.clean)||clip.marks.at(-1);
   advance(focus?highlight.at-37:0,true);
 }
 function open(book,scene){
   if(!book?.list.length)return;
   list=book.list;world=scene;
   resetInput();
   film.hidden=false;host.classList.add('bfScreen');
   which.replaceChildren(...list.map((r,i)=>{
     const o=document.createElement('option');
     o.value=i;o.textContent='第 '+(i+1)+' 回合 · '+r.marks.length+' 拍';
     if(r.ended&&!r.seed.relay)o.textContent+=' · '+r.score.join('–');
     return o;
   }));
   let best=0,value=-1;
   for(const [i,entry] of list.entries()){
     const score=entry.marks.reduce((s,m)=>s+1+(m.shot===2?2:0)+(m.shot===4?3:0),0);
     if(score>=value){best=i;value=score}
   }
   select(best,true);angle(view);
 }
 function reset(){
   if(!clip)return;
   film.hidden=true;host.classList.remove('bfScreen');delete host.dataset.still;
   world=clip=list=null;playing=false;line.replaceChildren();which.replaceChildren();
 }
 function exit(){reset();back()}
 function frame(dt){
   if(!clip)return;
   let step=playing?dt*rates[speed]:0;
   pos=limit(pos+step*60,0,clip.duration);
   const g=clip.seek(pos);
   if(!step)step=1/10;
   world.draw(g,step,view);
   const hit=clip.marks.findLastIndex(m=>m.at<=Math.round(pos));
   if(light!==hit){
     const m=clip.marks[hit];
     if(m&&playing&&Math.abs(m.at-pos)<6){
       const e=g.events.findLast(v=>v.kind==='hit');
       if(e)sounds.shuttle(e);
     }
     light=hit;
     write($('bfHit'),m?name(m.side)+'　'+(m.serve?'发球 · ':m.crossed?'斜线 · ':'')+shots[m.shot]:'准备发球');
     write($('bfFlight'),m?'第 '+(hit+1)+' 拍　'+m.speed+' km/h':'');
   }
   if(g.stage==='point'){
     write($('bfFlight'),g.relay?pointNames[g.reason]:name(g.point)+' 得分 · '+pointNames[g.reason]);
   }
   seek.value=Math.round(pos);
   write($('bfTime'),(pos/60).toFixed(1)+' s');
   if(pos>=clip.duration&&playing)pause(true);
 }
 function key(e){
   if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing||e.code==='Tab')return false;
   if(e.code==='Escape'&&!e.repeat){exit();return true}
   if(e.target===which&&/^(Enter|Space|Arrow)/.test(e.code)||e.code==='Enter')return false;
   if(e.repeat)return true;
   switch(e.code){
     case 'Space':case 'KeyP':run();break;
     case 'ArrowLeft':jump(-1);break;
     case 'ArrowRight':jump(1);break;
     case 'KeyV':angle(view+1);break;
     case 'KeyS':tempo();break;
     case 'KeyA':select((index+list.length-1)%list.length);break;
     case 'KeyD':select((index+1)%list.length);break;
     case 'Digit1':case 'Digit2':case 'Digit3':angle(Number(e.code.slice(-1))-1);break;
     default:return false;
   }
   return true;
 }
 which.onchange=()=>select(+which.value);
 seek.oninput=()=>advance(+seek.value);
 $('bfSpeed').onclick=tempo;
 $('bfAngle').onclick=()=>angle(view+1);
 $('bfPrev').onclick=()=>jump(-1);$('bfNext').onclick=()=>jump(1);
 $('bfRun').onclick=run;$('bfCloseTape').onclick=exit;
 return {open,layout,frame,key,exit,reset,hold(){if(playing)pause(true)}};
}
