import {duel,press,stepDuel} from './battle.js';
import {allSchools,hz} from './powers.js';
import {equip,relics} from './trials/relics.js';

// Only successful command edges are retained. Preserve their order, including
// a pause that clears an already buffered cast in the same display frame.
const maxTime=hz*330,maxSteps=1536;
const codes=new Set(relics.map(t=>t.id));
const known=id=>allSchools.some(s=>s.id===id);
const bounded=(n,m)=>Number.isSafeInteger(n)&&n>=0&&n<=m;
export function beginTape(g){
 if(!g.peer&&!g.drill)g.inputs=[];
}
function log(g,op,index=0){
 if(!g.inputs)return;
 if(g.inputs.length>=maxSteps||g.clock>maxTime){g.inputs=null;return}
 g.inputs.push(g.clock*(g.localPair?16:8)+index*8+op);
}
export function command(g,slot,side=0,index=0){
 if(index!==0&&(index!==1||!g.localPair))return false;
 const ok=press(g,slot,side,index);
 if(ok)log(g,slot===4&&side===1?5:slot,index);
 return ok;
}
export function clearBuffer(g){
 for(const p of g.fighters)if((p.n===0||g.localPair)&&p.queue){log(g,6,p.n);p.queue=null}
}
export function pack(g){
 if(!g.inputs||g.peer||g.drill||g.clock>maxTime||!(g.stage==='done'||g.trial&&g.stage==='break'))return null;
 const {hero,rival,seed,rank,winner,clock}=g;
 const clip={v:1,hero,rival,rank,seed,clock,winner,round:g.round,hp:g.fighters.map(f=>f.hp),keys:g.inputs.slice()};
 // Version 2 adds one seat bit to each command. v1 solo/trial clips retain
 // their original layout so a save can hold both formats independently.
 if(g.localPair)clip.v=2;
 if(g.trial)Object.assign(clip,{leg:g.trial.index,build:g.fighters.map(f=>f.traits.ids.slice())});
 return clip;
}
export function unpack(v,trial=false){
 const pair=v?.v===2&&!trial,bits=pair?4:3;
 if(!pair&&v?.v!==1||!known(v.hero)||!known(v.rival)||!bounded(v.rank,2)||!bounded(v.seed,4294967295)||
  !bounded(v.clock,maxTime)||!v.clock||!bounded(v.winner,1)||!bounded(v.round,3)||!v.round||
  !Array.isArray(v.hp)||v.hp.length!==2||!v.hp.every(n=>bounded(n,100))||
  !Array.isArray(v.keys)||v.keys.length>maxSteps||trial!==(v.leg!==undefined))return null;
 let prev=0;
 for(const edge of v.keys){
   if(!bounded(edge,(v.clock<<bits)-1)||edge%8>6||edge>>bits<prev)return null;
   prev=edge>>bits;
 }
 const {hero,rival,rank,seed,clock,winner,round}=v;
 const out={v:v.v,hero,rival,rank,seed,clock,winner,round,hp:v.hp.slice(),keys:v.keys.slice()};
 if(trial){
   const {leg,build}=v;
   if(!bounded(leg,3)||v.round!==1||!Array.isArray(build)||build.length!==2||
     !build.every((ids,i)=>Array.isArray(ids)&&ids.length===(i?[0,1,1,2][leg]:leg+1)&&
       new Set(ids).size===ids.length&&ids.every(id=>codes.has(id))))return null;
   out.leg=leg;out.build=build.map(ids=>ids.slice());
 }
 return out;
}
function initial(tape){
 const g=duel(tape,tape.seed);
 if(tape.v===2)g.localPair=true;
 if(tape.build){
   g.trial={index:tape.leg};
   g.fighters.forEach((f,i)=>equip(f,tape.build[i]));
 }
 return g;
}
const priority=e=>e.tag==='round'?6:e.tag==='impact'&&e.interrupted?5:e.follow?4:e.tag==='evade'||e.tag==='reflect'?3:e.tag==='relic'?2:1;
const caption=e=>e.tag==='round'?(e.n?'对手胜':'我方胜'):e.tag==='relic'?'强化':e.tag==='evade'?'闪避':e.tag==='reflect'?'反射':
 e.interrupted?'打断':e.follow?'追击':e.damage?'命中':'格挡';
// Replay data from old saves is never trusted for scoring. Build the seek
// index only when the user watches. Check the whole fight once, and decline
// a stale recording if today's simulation no longer produces the same KO.
export function playback(source){
 const tape=unpack(source,source?.leg!==undefined);
 if(!tape)return null;
 const checkpoints=[],marks=[],stride=hz*4;
 let g=initial(tape),at=0;
 const end=tape.clock+(tape.build?56:0);
 const bits=tape.v===2?4:3;
 function advance(){
   while(at<tape.keys.length&&(tape.keys[at]>>bits)===g.clock){
     const value=tape.keys[at++],op=value%8,seat=tape.v===2?(value>>3)&1:0;
     if(op===6)g.fighters[seat].queue=null;
     else if(!press(g,op===5?4:op,op===4?-1:op===5?1:0,seat))return false;
   }
   if(g.stage==='done')return false;
   stepDuel(g);return true;
 }
 function marker(e){
   if(!['impact','evade','reflect','round','relic'].includes(e.tag))return;
   const old=marks.at(-1),p=priority(e);
   if(old&&e.t-old.tick<25){
     if(old.weight>p)return;
     marks.pop();
   }
   const label=tape.v===2&&e.tag==='round'?(e.n+1)+'P 胜':caption(e);
   marks.push({tick:e.t,caption:label,weight:p,n:e.n});
 }
 for(let i=0;i<tape.clock;i++){
   if(!(i%stride))checkpoints.push({g:structuredClone(g),at});
   if(!advance())return null;
   for(const e of g.events)if(e.t===g.clock)marker(e);
 }
 if(at!==tape.keys.length||g.winner!==tape.winner||g.fighters.some((f,i)=>f.hp!==tape.hp[i])||
    g.round!==tape.round||(!tape.build&&g.stage!=='done')||(tape.build&&g.stage!=='break'))return null;
 // The last impact and its hit-stop are included before the end card.
 function seek(n){
   const tick=bounded(n,end)?n:Math.min(end,Math.max(0,Math.round(Number(n)||0)));
   if(tick<g.clock||tick-g.clock>stride){
     const point=checkpoints[Math.min(checkpoints.length-1,Math.floor(tick/stride))];
     g=structuredClone(point.g);at=point.at;
   }
   while(g.clock<tick&&advance()){}
   return g;
 }
 function jump(dir){
   if(dir<0){
     for(let i=marks.length-1;i>=0;i--)if(marks[i].tick<g.clock-6)return marks[i].tick;
     return 0;
   }
   return marks.find(m=>m.tick>g.clock+1)?.tick??end;
 }
 seek(0);
 return {end,marks,seek,jump,get state(){return g}};
}
