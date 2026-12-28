import './chrome-shutdown.mjs';
import {pair,matchLayout} from './party-pair.mjs';
import assert from 'node:assert/strict';
const touch=process.argv.includes('--touch'),three=process.argv.includes('--three');
const {client,pages,both,errors,shot,close}=await pair(touch?'.tmp/ink-connect':'.tmp/ink-duo',{touch});
const tap=(p,id)=>touch&&p!==pages[0]?p.tap(id):p.click(id);
const action=(p,k)=>tap(p,'[data-ink="'+k+'"]:enabled');
const wait=(p,fn,arg)=>p.waitForFunction(fn,arg,{timeout:22000});
const state=p=>p.evaluate(()=>qa.sketch.table);
const phase=key=>both(p=>wait(p,key=>qa.sketch.table?.state===key&&qa.sketch.phase===key,key));
const drawing=p=>p.evaluate(()=>qa.sketch.paper);
try{
 const a=await client('清晏'),invite=await a.evaluate(()=>qa.online.room.invite);
 const b=await client('霁明',invite);
 if(three)await client('凌波',invite);
 const count=pages.length;
 for(const p of pages)assert(await p.evaluate(()=>qa.online.room.ink));
 await a.click('#roomButton');await shot(a,'lobby');await matchLayout(a,['#roomInk']);
 await a.click('#roomInk');await action(a,'create');
 for(const p of pages.slice(1)){
   await p.waitForSelector('#inkInvite');await tap(p,'#inkInvite');await action(p,'join');
 }
 await wait(a,n=>qa.sketch.table.players.length===n,count);
 await shot(a,'welcome');await action(a,'start');
 for(let j=0;j<count;j++){
   await phase('choose');
   const artist=pages[j],others=pages.filter(p=>p!==artist);
   assert((await state(artist)).pair?.length===2);
   for(const p of others)assert(!Object.hasOwn(await state(p),'pair'));
   await action(artist,'pick1');await phase('draw');
   const answer=(await state(artist)).answer;
   assert(Number.isInteger(answer));assert(!(await state(artist)).choices);
   await action(artist,'color3');
   const box=await artist.locator('#ikPaper').boundingBox();
   const at=(u,v)=>[box.x+u*box.width,box.y+v*box.height];
   if(touch&&j){
     const session=await artist.context().newCDPSession(artist);
     for(let k=0;k<=24;k++){
       const [x,y]=at(.2+k/45,.5+.25*Math.cos(k*.4));
       await session.send('Input.dispatchTouchEvent',{type:k?'touchMove':'touchStart',touchPoints:[{x,y,id:1}]});
     }
     await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();
   }else{
     await artist.mouse.move(...at(.2,.6));await artist.mouse.down();
     await artist.mouse.move(...at(.5,.24),{steps:15});
     await wait(others[0],()=>qa.sketch.paper.points>3);
     await artist.mouse.move(...at(.8,.6),{steps:15});await artist.mouse.up();
   }
   await action(artist,'size3');await artist.mouse.click(...at(.35,.62));await artist.mouse.click(...at(.65,.62));
   await action(artist,'undo');await both(p=>wait(p,()=>qa.sketch.paper.lines.length===2));
   const paper=await drawing(artist);assert(paper.points>10);
   await shot(artist,'draw'+j);await shot(others[0],'guess'+j);
   for(const p of others){
     const view=await state(p);assert(!Object.hasOwn(view,'answer'));assert(!view.pair);
     assert.deepEqual(await drawing(p),paper);
     const n=view.choices.indexOf(answer);
     await action(p,'guess'+((n+1)%6));
     await wait(p,()=>qa.sketch.table.guesses.length===1);
     await action(p,'guess'+n);
   }
   await phase('show');
   for(const m of await both(state)){
     assert.equal(m.answer,answer);assert.equal(m.won[j],100);assert(m.won.every(x=>x>0));
     assert.deepEqual(m.scores,(await state(a)).scores);
   }
   await shot(a,'reveal'+j);await action(a,'next');
 }
 await phase('end');await shot(b,'result');await action(a,'again');await phase('wait');
 await action(a,'start');await phase('choose');await tap(a,'#inkClose');await action(a,'accept');
 if(three){
   await wait(b,()=>qa.sketch.table.host===qa.online.room.self&&qa.sketch.table.round===2);
   await tap(b,'#inkClose');await action(b,'accept');
 }
 await both(p=>wait(p,()=>!inkDesk.open&&!qa.sketch.table));
 for(const p of pages)assert(await p.evaluate(()=>qa.online.room.connected&&campusSave()===null));
 assert.deepEqual(errors,[]);console.log('PASS',count,'real room clients',touch?'with touch guest':'desktop','hand-drawn deltas, privacy, score, replay, clean exit');
}catch(e){
 for(const p of pages){
   console.log('last',await p.evaluate(()=>[qa.sketch?.phase,qa.sketch?.table?.round,qa.sketch?.table?.state,ikSide.innerText.slice(0,80)]).catch(()=>{}));
   await shot(p,'error'+pages.indexOf(p)).catch(()=>{});
 }
 console.log(errors);throw e;
}finally{await close()}
