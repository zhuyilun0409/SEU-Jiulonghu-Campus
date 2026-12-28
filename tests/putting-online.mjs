import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {pair} from './party-pair.mjs';
import {entrance,drive} from './putting-controls.mjs';
const touch=process.argv.includes('--touch');
const {client,both,pages,shot,errors,close}=await pair(touch?'.tmp/putt-phone':'.tmp/putt-pair',{touch});
const tap=(p,id)=>touch&&p===pages[1]?p.tap(id):p.click(id);
const live=p=>p.waitForFunction(()=>qa.putting?.active&&!puttDoor.open&&!pgStrike.disabled);
const recap=p=>p.waitForFunction(()=>qa.putting.active&&puttDoor.open&&!pgReport.hidden);
const status=p=>p.evaluate(()=>{
 const f=qa.putting,g=f?.game;
 return [qa.online.room.connected,f?.active,document.querySelector('dialog[open]')?.id,
  g?.time,g?.index,g?.seats?.map(s=>[s.x,s.z,s.shots,s.phase]),g?.report,pgSummary?.textContent,pgResult?.textContent];
});
try{
 const a=await client('小满'),b=await client('小雨',await a.evaluate(()=>qa.online.room.invite));
 await a.click('#roomButton');await shot(a,'room');await a.click('#roomPutt');
 await a.click('[data-pg-course="0"]');await a.click('#pgEnter');
 await b.waitForSelector('#PuttInvite');await shot(b,'invited');await tap(b,'#PuttInvite');
 await shot(b,'invite');await tap(b,'#pgEnter');await both(live);
 assert.deepEqual(await both(p=>p.evaluate(()=>qa.putting.side)),[0,1]);
 await tap(b,'#pgPause');await both(recap);
 const [x,y]=await both(status);assert.deepEqual(x.slice(3,7),y.slice(3,7));await shot(b,'pause');
 await a.click('#pgContinue');await a.waitForTimeout(420);assert.equal((await status(a))[3],x[3]);
 await tap(b,'#pgContinue');await both(live);
 for(const [j,plans] of entrance.entries()){
   await both(p=>p.waitForFunction(j=>qa.putting.game.index===j,j,{timeout:17500}));
   for(const [k,[yaw,power]] of plans.entries()){
     await both(live);
     await Promise.all([drive(a,yaw,power,false),drive(b,yaw,power,touch)]);
     if(!k){await shot(a,'shot-'+j);await shot(b,'shot-b-'+j)}
   }
   await both(p=>p.waitForFunction(j=>qa.putting.game.report.every(list=>list[j]?.made),j,{timeout:10400}));
   console.log('cup',j,(await status(a))[6].map(v=>v[j]));
 }
 await both(recap);
 const [ra,rb]=await both(status);assert.deepEqual(ra.slice(3,7),rb.slice(3,7));
 assert(ra[6].every(v=>v.length===3&&v.reduce((n,e)=>n+e.shots,0)===4));
 assert.deepEqual(await both(p=>p.evaluate(()=>qa.state.putting.played)),[0,0]);
 await shot(a,'end');await shot(b,'end-b');console.log('score',ra.slice(-2),rb.slice(-2));
 await a.click('#pgContinue');await b.waitForFunction(()=>pgEndHint.innerText.includes('已确认'));await tap(b,'#pgContinue');
 await both(live);assert.deepEqual(await both(p=>p.evaluate(()=>qa.putting.game.index)),[0,0]);
 await tap(b,'#pgPause');await both(recap);await tap(b,'#pgHome');
 await both(p=>p.waitForFunction(()=>!qa.putting.active&&!puttDoor.open));
 assert.deepEqual(await both(p=>p.evaluate(()=>qa.online.room.connected)),[true,true]);
 assert.deepEqual(errors,[]);console.log('PASS 3 holes, authoritative time/strokes, pause, rematch, walk away',touch);
}catch(e){
 console.log('failure',await Promise.all(pages.map(p=>status(p).catch(()=>''))));
 await Promise.all(pages.map((p,i)=>shot(p,'failed'+i).catch(()=>{})));throw e;
}finally{await close()}
