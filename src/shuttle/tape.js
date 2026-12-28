import {press,tick} from './model.js';
import {velocity,limit} from './flight.js';

// Keep the state at service and the accepted inputs. The CPU's seeded
// decisions are replayed by the same simulation. There is no video buffer.
const clone=v=>JSON.parse(JSON.stringify(v));
function start(g){
 return {seed:clone({...g,history:[]}),marks:[],inputs:[],span:0,ended:false,from:0,serial:g.serial};
}
export function pointBook(g){
 const list=[];
 let part=start(g);
 function key(i,code){
   if(!press(g,i,code))return false;
   part.inputs.push([part.span,i,code]);
   return true;
 }
 function step(){
   tick(g);
   if(g.stage==='serve'&&!g.age){part=start(g);return}
   if(part.ended)return;
   part.span++;
   if(g.serial!==part.serial){
     for(const e of g.events){
       if(e.id<=part.serial||e.kind!=='hit')continue;
       if(!part.marks.length){
         part.from=Math.max(0,part.span-33);
         list.push(part);
       }
       const v=velocity(g.ball,0);
       part.marks.push({at:part.span,side:e.i,serve:e.serve,shot:e.shot,clean:e.clean,crossed:e.crossed,
         speed:Math.round(Math.hypot(v.x,v.y,v.z)*3.6)});
     }
     part.serial=g.serial;
   }
   if(g.stage==='point'){
     part.ended=true;part.winner=g.point;part.score=g.score.slice();
     part.total=g.total;part.span+=42;
   }
   // Bound even an exceptionally long rally or repeated lane changes.
   if(!part.ended&&(part.span>=10800||part.inputs.length>=4096)){
     if(part.marks.length)list.pop();
     part=start(g);
   }
 }
 return {list,key,step};
}

export function replay(part){
 // Seek from the nearest checkpoint, not necessarily the beginning of
 // a long exchange. Only the open point has a seek cache.
 const first=part.from,duration=part.span-first;
 let model=clone(part.seed),at=0,next=0;
 const cache=[{game:part.seed,next:0}];
 const block=180;
 function seek(pos){
   const stop=first+limit(Math.round(pos),0,duration);
   const k=Math.floor(stop/block);
   if(stop<at||k<cache.length&&Math.floor(at/block)<k){
     model=clone(cache[k].game);next=cache[k].next;at=k*block;
   }
   while(at<stop){
     while(next<part.inputs.length&&part.inputs[next][0]===at){
       const [,i,code]=part.inputs[next++];
       press(model,i,code);
     }
     tick(model);at++;
     if(at===cache.length*block)cache.push({game:clone(model),next});
   }
   return model;
 }
 return {duration,seek,marks:part.marks.map(m=>({...m,at:m.at-first}))};
}
