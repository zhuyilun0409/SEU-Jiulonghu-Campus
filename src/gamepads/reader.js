import {controls,seat} from './mapping.js';
const repeatable=new Set(['@up','@down','@left','@right']);
const id=p=>p.index+' '+p.id;
export function standard(p){return !!p&&p.connected!==false&&p.mapping==='standard'&&p.buttons?.length>=16}
export function deviceOrder(previous,devices){
 const seen=Array.from(devices).filter(standard);
 const kept=previous.map(p=>seen.find(v=>id(v)===id(p))).filter(Boolean);
 return [...kept,...seen.filter(p=>!kept.includes(p))].slice(0,2);
}
export function reader(router,config){
 const {send,action,map}=router;
 let place=null,keys=new Set(),held=[0,0],neutral=[0,0],nextRepeat=Infinity;
 const move={x:0,y:0,u:0,v:0};
 function zero(){move.x=move.y=move.u=move.v=0}
 function release(){
   for(const code of keys)if(!code.startsWith('@'))send(code,false);
   keys.clear();zero();place=null;held=[0,0];nextRepeat=Infinity;
 }
 function update(devices,mode,now){
   if(!config.enabled||!mode||!devices.length){
     if(place)release();
     return;
   }
   const switching=place?.token!==mode.token;
   if(switching){
     release();
     place=mode;
     neutral=[0,0];
   }
   const next=new Set();zero();
   for(const [slot,device] of devices.entries()){
     // Either player may launch or resume from the game's own panel.
     // In a solo match only the primary device drives the character.
     const s=mode.kind==='menu'?slot:seat(slot,devices.length,mode.pair,config);
     if(s<0)continue;
     const binding=map(mode,s);
     if(!binding)continue;
     const roam=mode.kind==='campus';
     const {bits,x,y,u,v}=controls(device,config,held[slot],!roam);
     held[slot]=bits;
     // The same button can be both "go" and a jump or a shot. Require
     // its release at a context boundary. A fresh direction still works.
     neutral[slot]=switching?bits:neutral[slot]&bits;
     if(roam){
       move.x=x;move.y=-y;
     }
     if(roam||mode.kind==='hide'){
       move.u=u*config.gain;move.v=v*config.gain*(config.invert?-1:1);
     }
     const active=bits&~neutral[slot];
     for(let j=0;j<16;j++)if((active&(1<<j))&&binding[j])next.add(binding[j]);
   }
   for(const code of keys)if(!next.has(code)&&!code.startsWith('@'))send(code,false);
   // Apply a direction before a feint, shot, jump or boost on the same poll.
   const fire=(code)=>{
     if(code.startsWith('@'))action(mode,code.slice(1));
     else send(code,true);
   };
   const directions=/^(?:Key[WASD]|Arrow.+)$/;
   const pressed=[...next].filter(k=>!keys.has(k));
   const pause=pressed.find(k=>k==='KeyP'||k==='Escape'||k==='@start'||k==='@back');
   if(pause)fire(pause);
   else{
     for(const k of pressed)if(directions.test(k))fire(k);
     for(const k of pressed)if(!directions.test(k))fire(k);
   }
   const arrow=[...next].find(k=>repeatable.has(k));
   if(!arrow)nextRepeat=Infinity;
   else if(pressed.includes(arrow))nextRepeat=now+390;
   else if(now>=nextRepeat){fire(arrow);nextRepeat=now+134}
   keys=next;
 }
 return {update,release,move,get place(){return place}};
}
