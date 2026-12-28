import {locate,clearKey,hintKey,pingKey,validReport} from './zones.js';

// Checks are at most two per view. Exactly two clean views in a full
// shift, never the first. Every team member plays on the same clock.
export function watchRound(mode,seed,team=false,focus=0,missing=[]){
 let n=seed>>>0;
 const pick=max=>{
   n=(Math.imul(1664525,n)+1013904223)>>>0;
   return Math.floor(n*max/4294967296);
 };
 function shuffled(v){
  const a=v.slice();
  for(let i=a.length-1;i>0;i--){const j=pick(i+1);[a[i],a[j]]=[a[j],a[i]]}
  return a;
 }
 const route=mode===3?[focus]:shuffled([0,1,2,3,4,5,6,7]).slice(0,mode===0?4:8);
 if(mode===0&&route[0]>3&&!route.includes(1))route[0]=1;
 const counts=mode===0||mode===3?route.map(()=>1):[1,...shuffled([0,0,1,1,2,2,2])];
 const masks=route.map((site,i)=>{
   const choice=shuffled([0,1,2,3]);
   if(mode===3||mode===0)choice.sort((a,b)=>Number(missing.includes(site*4+b))-Number(missing.includes(site*4+a)));
   return choice.slice(0,counts[i]).reduce((v,key)=>v|(1<<key),0);
 });
 return {route,masks,mode,team,seed,focus,over:false,won:false,wait:0,time:mode===1||mode===2?7200:-1,
   reports:[],tick:0,stage:0,points:0,chain:0,best:0,errors:0,tips:0,contrib:[0,0],
   found:0,hint:-1,events:0,last:null,pins:[null,null],lock:[0,0],pass:0};
}
export const spot=g=>g.route[g.stage],todo=g=>g.masks[g.stage]&~g.found;
export const timeLeft=g=>g.time<0?null:Math.ceil(g.time/60);
export const samePlace=(g,stage)=>!g.over&&!g.wait&&g.time!==0&&g.stage===stage;
export function enquire(g,who,keys,index){
 if(!validReport(keys,index)||!samePlace(g,index)||who<0||who>+g.team)return;
 const now=g.tick,site=spot(g);
 if(keys>=pingKey){
   const p=keys-pingKey;
   if(g.team&&now-(g.pins[who]?.at??-999)>=33)g.pins[who]={x:p%1280,y:Math.floor(p/1280),at:now};
   return;
 }
 if(g.lock[who]>now)return;
 const event=(type,id,x,y)=>{
   g.last={type,id,who,at:now,stage:index,x,y};
   g.events++;
 };
 if(keys===hintKey){
   if(g.hint!==-1)return;
   const left=todo(g);
   g.hint=left?Math.log2(left&-left)+site*4:32;g.tips++;g.chain=0;
   event('hint',g.hint);
   if(g.time>0)g.time=Math.max(0,g.time-360);
   return;
 }
 const clean=keys===clearKey,x=clean?null:keys%1280,y=clean?null:Math.floor(keys/1280);
 const pos=clean?-1:locate(site,x,y),bit=pos<0?0:1<<pos;
 if(bit&g.found||clean&&g.found)return;
 if(clean?!!todo(g):!(todo(g)&bit)){
   // If partners report the same empty spot simultaneously it is a
   // single mistaken report. Never penalize a duplicate discovery.
   const a=g.last;
   if(a?.type==='miss'&&now-a.at<21&&(clean?a.x==null:a.x!=null&&Math.hypot(x-a.x,y-a.y)<83))return;
   g.lock[who]=now+33;g.errors++;g.chain=0;event('miss',-1,x,y);
   if(g.time>0)g.time=Math.max(0,g.time-240);
   return;
 }
 const id=clean?-1:site*4+pos;
 const helped=g.hint!==-1;
 if(!helped)g.chain++;
 g.best=Math.max(g.best,g.chain);
 g.points+=helped?75:150+25*Math.min(5,g.chain-1);
 g.found|=bit;g.contrib[who]++;
 g.reports.push({site,id,who,helped});
 if(id===g.hint||clean)g.hint=-1;
 event(clean?'clear':'spot',id,x,y);
 if(!todo(g)){
   g.pass++;
   g.wait=78;
 }
}
export function stepWatch(g){
 if(g.over)return;
 g.tick++;
 if(g.wait){
   if(--g.wait===0){
     if(g.pass===g.route.length){
       g.won=g.over=true;
       if(g.time>0)g.points+=timeLeft(g)*4;
     }else{
       g.stage++;g.hint=-1;g.found=0;g.last=null;g.pins=[null,null];
     }
   }
 }else if(g.time!==-1){
   if(g.time>0)g.time--;
   if(!g.time)g.over=true;
 }
}
