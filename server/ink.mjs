import {applyInk,newPaper,prompts,options,roundScore,chooseTime,drawTime,revealTime} from '../src/sketch/rules.js';
import {capacity} from '../src/online/protocol.js';

// The artist alone learns the pair and the selected prompt. Hands and answers
// are private. Other clients receive validated operations and public scores.
export function inkRoom(room,send,{now=()=>performance.now(),schedule=setTimeout,unschedule=clearTimeout,random=Math.random}={}){
 let t=null,seq=0,timer=null,due=0;
 const emit=(p,op,data={})=>send(p.ws,{t:'ink',op,id:t?.id??0,round:t?.round??0,...data});
 const fail=(p,why)=>emit(p,'error',{why});
 const present=()=>t.seats.filter(s=>s.here);
 const first=()=>present()[0].p;
 const artist=()=>t.seats[t.round-1];
 const seat=p=>t.seats.find(s=>s.p===p&&s.here);
 const seatFor=p=>({p,here:true,score:0,correct:0,won:0,guesses:[],finished:false});
 function stop(){unschedule(timer);timer=null}
 function lobby(p){
   if(!t||!p.ink)return;
   const me=seat(p),playing=t.state==='draw',show=t.state==='show';
   const packet={state:t.state,players:t.seats.map(s=>s.p.id),here:t.seats.map(s=>s.here),host:first().id};
   if(me)Object.assign(packet,{
     remaining:Math.max(0,Math.round(due-now())),scores:t.seats.map(s=>s.score),correct:t.seats.map(s=>s.correct),
     finished:t.seats.map(s=>s.finished),won:t.seats.map(s=>s.won),guesses:me.guesses.slice(),
     ...(t.state==='choose'&&artist()===me?{pair:t.pairs[t.round-1]}:{}),
     ...(playing&&artist()!==me?{choices:t.choices}:{}),
     ...(playing&&artist()===me||show?{answer:t.answer}:{})
   });
   emit(p,'room',packet);
 }
 function publish(all=false){for(const p of room.members)if(all||seat(p))lobby(p)}
 function phase(state,ms,next,all=false){
   stop();t.state=state;due=now()+ms;
   timer=schedule(next,ms);timer?.unref?.();publish(all);
 }
 function close(why,by){
   if(!t)return;
   stop();for(const p of room.members)if(p.ink)emit(p,'closed',{why:p===by?'left':why});
   t=null;
 }
 const expire=()=>close('timeout');
 function reset(){
   t.round=0;t.seats=present().map(s=>seatFor(s.p));
   t.sheet=null;t.pairs=null;phase('wait',150000,expire,true);
 }
 function next(){
   while(++t.round<=t.seats.length&&!artist().here){}
   if(t.round>t.seats.length){t.round--;phase('end',120000,expire,true);return}
   t.sheet=newPaper();t.answer=null;t.choices=[];t.revision=0;
   for(const s of t.seats){s.won=0;s.guesses=[];s.finished=false}
   phase('choose',chooseTime,()=>choose(0),true);
 }
 function choose(n){
   if(n!==0&&n!==1)return;
   t.answer=t.pairs[t.round-1][n];t.choices=options(t.answer,random);
   phase('draw',drawTime,reveal);
 }
 function reveal(){
   const others=present().filter(s=>s!==artist());
   const earned=others.filter(s=>s.won>0).length;
   if(artist().here&&earned){
     artist().won=Math.round(100*earned/others.length);
     artist().score+=artist().won;
   }
   phase('show',revealTime,next);
 }
 const done=()=>present().every(s=>s===artist()||s.finished);
 function leave(p){
   const me=t&&seat(p);if(!me)return;
   me.here=false;
   if(!present().length||t.state!=='wait'&&present().length<2){close('partner',p);return}
   if(t.state==='wait'){reset();return}
   if(me===artist()&&t.state==='choose'){next();return}
   if(t.state==='draw'&&(me===artist()||done()))reveal();
   publish(true);
 }
 function paint(p,m){
   if(!Array.isArray(m.parts)||!m.parts.length||m.parts.length>80||m.rev!==t.revision)return;
   // Packet length is capped by the transport. Bound actions per turn as well.
   if(t.revision>=1050||m.parts.some(part=>!applyInk(t.sheet,part))){close('invalid');return}
   t.revision++;
   for(const s of present())if(s.p!==p)emit(s.p,'paint',{parts:m.parts,rev:m.rev});
 }
 function guess(me,n){
   if(me.finished||!Number.isInteger(n)||n< -1||n>=6||me.guesses.includes(n))return;
   if(n<0)me.finished=true;
   else{
     if(t.choices[n]===t.answer){
       me.won=roundScore(1-(due-now())/drawTime,me.guesses.length);
       me.score+=me.won;me.correct++;me.finished=true;
     }
     me.guesses.push(n);
     if(me.guesses.length===2)me.finished=true;
   }
   if(done())reveal();
   else if(me.finished)publish();
   else lobby(me.p);
 }
 function receive(p,m){
   if(!p.ink)return;
   if(m.op==='create'){
     if(t||room.fair?.busy||room.table.busy||room.relay.busy||room.club.busy||room.dorm.busy)return fail(p,'busy');
     room.table.cancelRematch();
     t={id:++seq,seats:[seatFor(p)]};reset();return;
   }
   if(!t||m.id!==t.id){if(m.op==='join')fail(p,'expired');return}
   const me=seat(p);
   if(m.op==='join'){
     if(me){lobby(p);return}
     if(t.state!=='wait'||t.seats.length>=capacity||t.seats.some(s=>s.p===p))return fail(p,'full');
     t.seats.push(seatFor(p));reset();return;
   }
   if(!me)return;
   if(m.op==='leave'){leave(p);lobby(p);return}
   if(m.round!==t.round||now()>=due)return;
   if(t.state==='wait'&&m.op==='start'&&p===first()&&t.seats.length>=2){
     t.pairs=prompts(random);next();return;
   }
   if(t.state==='choose'&&me===artist()&&m.op==='choose'){choose(m.n);return}
   if(t.state==='draw'){
     if(me===artist()&&m.op==='paint')paint(p,m);
     if(me!==artist()&&m.op==='guess')guess(me,m.n);
   }
   if(t?.state==='show'&&p===first()&&m.op==='next')next();
   if(t?.state==='end'&&p===first()&&m.op==='again'){
     t.id=++seq;reset();
   }
 }
 return {receive,join:lobby,leave,get busy(){return !!t},dispose(){stop();t=null}};
}
