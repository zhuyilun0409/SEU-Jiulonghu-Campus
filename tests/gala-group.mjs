import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {pair,matchLayout} from './party-pair.mjs';
const touch=process.argv.includes('--touch');
const capture=(touch?'.tmp/gala-four-touch':'.tmp/gala-four')+(process.argv.includes('--cup')?'-cup':'');
const {client,pages,both,errors,shot,close}=await pair(capture,{touch});
const click=(p,sel)=>touch&&p!==pages[0]?p.tap(sel):p.click(sel);
const option=(k,n)=>'[data-ga-choice="'+k+'"][data-value="'+n+'"]';
const wait=(p,q)=>p.waitForFunction(q,null,{timeout:30000});
const ready=p=>wait(p,()=>qa.gala?.ready&&qa.gala.phase==='play'&&qa.gala.game?.phase==='run'&&!gaDesk.open);
const out=p=>wait(p,()=>!qa.gala.active&&!gaDesk.open&&!document.body.classList.contains('gaPlaying'));
const state=p=>p.evaluate(()=>qa.gala.game);
const synced=async (players,phase)=>{
 await Promise.all(players.map(p=>p.waitForFunction(v=>qa.gala.phase===v&&gaDesk.open,phase,{timeout:45000})));
 const data=await Promise.all(players.map(state));
 for(const d of data.slice(1))assert.deepEqual(d,data[0]);
 return data[0];
};
try{
 const a=await client('明远'),invite=await a.evaluate(()=>qa.online.room.invite);
 const b=await client('小宁',invite),c=await client('小可',invite),d=await client('小蓝',invite);
 await both(p=>wait(p,()=>qa.online.tracks.size===3));
 console.log('four clients joined',touch);
 const create=async(pick,n)=>{
   await a.click('#roomButton');await a.click('#roomGala');
   if(pick==='tricks')await a.click(option('rounds','tricks'));
   else await a.click('[data-ga-pick="'+pick+'"]');
   await a.click(option('humans',n));
   assert.equal(await a.isVisible('#gaLevel'),n!==4);
   await a.click('#gaGo');await wait(a,()=>gaStatus.innerText.includes('1 /'));
 };
 const join=async(p,n)=>{
   await click(p,'#GalaInvite');
   await matchLayout(p,['#gaClose','#gaGo',option('humans',n)]);
   assert(await p.isDisabled(option('rounds',1)));assert.equal(await p.getAttribute(option('humans',n),'aria-pressed'),'true');
   await click(p,'#gaGo');
 };
 // Optional long run. Include a real change of orientation during the middle leg.
 if(process.argv.includes('--cup')){
   await create('tricks',4);for(const p of [b,c,d])await join(p,4);
   await both(ready);
   const plan=await state(a);assert(plan.tricks&&plan.rounds===3&&plan.people===4);
   assert.equal(new Set(plan.order).size,3);
   console.log('Cup order',plan.order);
   // Vary the input cadence without touching the game clock, scores or match seed.
   await both(p=>p.evaluate(()=>{
     const f=qa.gala;
     let index=3*f.side,held=[];
     const moves=[['W','A'],['E','W'],['A','S','Q'],['S'],['D','E'],['W','D'],['A','Q'],['E','S'],['D','S'],['A','W','Q'],['W'],['E','D'],['S','Q'],['W'],['A','E']];
     window.cupInput=setInterval(()=>{
       if(f.phase!=='play'){held=[];return}
       if(f.game.phase!=='run')return;
       const move=moves[index++%moves.length];
       for(const k of held)if(!move.includes(k))f.keyup({code:'Key'+k});
       for(const k of move)if(!held.includes(k))f.keydown({code:'Key'+k});
       held=move;
     },241+f.side*26);
   }));
   for(let i=0;i<3;i++){
     await a.waitForFunction(i=>qa.gala.game.index===i&&qa.gala.game.at>=144&&qa.gala.game.phase==='run',i,{timeout:51000});
     const x=await state(a);assert(x.supply.index>=1);
     if(i===1){
       await b.setViewportSize({width:844,height:390});await d.setViewportSize({width:375,height:667});
       await click(c,'#gaPause');const paused=await synced(pages,'pause');console.log('In cup pause',paused.t,paused.id);
       await a.waitForTimeout(442);assert.deepEqual(await state(a),paused);
       await both(p=>click(p,'#gaGo'));await both(ready);
     }
     if(i===2)await b.setViewportSize({width:390,height:844});
     await a.waitForTimeout(453);
     await shot(a,'leg'+i);await shot(b,'handset'+i);
     const ids=await both(p=>p.evaluate(()=>[qa.gala.game.index,qa.gala.game.id,qa.gala.game.tricks,qa.renderer.getContext().getError()]));
     for(const id of ids)assert.deepEqual(id,[i,plan.order[i],true,0]);
     console.log('Leg',i+1,'at',x.t,ids[0]);
   }
   const done=await synced(pages,'end');await both(p=>p.evaluate(()=>clearInterval(window.cupInput)));
   assert.deepEqual(done.history.map(h=>h.id),plan.order);assert(done.winners.length);
   for(const s of done.seats)assert.equal(s.points,done.history.reduce((n,v)=>n+v.pts[s.id],0));
   await shot(a,'results');await shot(c,'mobile-results');console.log('Common results',done.t,done.winners,done.seats.map(s=>[s.points,s.parts]));
   await both(p=>click(p,'#gaGo'));await both(ready);
   const rematch=await state(d);assert(rematch.index===0&&rematch.tricks&&!rematch.history.length);
   await click(d,'#gaPause');await synced(pages,'pause');await click(b,'#gaExit');await both(out);
   const ok=await both(p=>p.evaluate(()=>[campusSave()===null,qa.online.room.connected,qa.renderer.getContext().getError()]));
   for(const item of ok)assert.deepEqual(item,[true,true,0]);
   assert.deepEqual(errors,[]);console.log('PASS complete 4-client trick cup on LAN, rotate, pause, award, unanimous restart, leave');
 }else{
   await create(5,4);await join(b,4);
   await wait(a,()=>gaStatus.innerText.includes('2 / 4')&&!gaGo.disabled);
   assert(await b.isDisabled('#gaGo'));await click(b,'#gaClose');
   await wait(a,()=>gaStatus.innerText.includes('1 / 4')&&gaGo.disabled);
   await join(b,4);await join(c,4);
   await wait(a,()=>gaStatus.innerText.includes('3 / 4'));
   await shot(a,'lobby');await shot(c,'waiting');await join(d,4);
   await both(ready);
   const seats=await both(p=>p.evaluate(()=>[qa.gala.side,qa.gala.game.id,qa.gala.game.people]));
   assert.deepEqual(seats,[[0,5,4],[1,5,4],[2,5,4],[3,5,4]]);
   assert.deepEqual((await a.locator('#gaBoard .gaChip:not(.gaYours) b').allTextContents()).sort(),['小宁','小可','小蓝'].sort());
   assert.deepEqual((await d.locator('#gaBoard .gaChip:not(.gaYours) b').allTextContents()).sort(),['明远','小宁','小可'].sort());
   await both(p=>matchLayout(p,['#gaPause','[data-ga-btn="16"]','[data-ga-btn="32"]']));
   console.log('seats',seats);
   await click(d,'[data-ga-btn="32"]');
   await wait(c,()=>qa.gala.game.seats[3].score>=4&&qa.gala.game.seats[3].tool>0);
   console.log('4P paint received on 3P');
   await both(p=>p.keyboard.down('e'));
   await wait(c,()=>qa.gala.game.seats.every(p=>p.cd>0));
   await both(p=>p.keyboard.up('e'));await shot(a,'battle');await shot(d,'battle-d');
   await click(d,'#gaPause');const pause=await synced(pages,'pause');
   assert.equal(pause.people,4);assert(pause.seats.every(p=>!p.bot&&!p.go));
   await Promise.all([b,c,d].map(p=>click(p,'#gaGo')));
   await a.waitForTimeout(390);assert.equal((await state(a)).t,pause.t);
   await a.click('#gaGo');await both(ready);
   await a.keyboard.down('w');
   await wait(b,()=>qa.gala.game.seats[0].go===4);
   await a.keyboard.up('w');
   const done=await synced(pages,'end');
   assert.equal(done.history[0].id,5);assert(done.seats.every(p=>p.score>0));
   await shot(b,'end');
   await both(p=>click(p,'#gaGo'));await both(ready);
   const fresh=await state(c);assert(!fresh.over&&fresh.history.length===0&&fresh.id===5);
   await a.click('#gaPause');await synced(pages,'pause');await click(c,'#gaExit');await both(out);
   console.log('four human actions, pause, final state, vote and replay OK');
   await create(4,4);await join(d,4);await join(b,4);
   await wait(a,()=>gaStatus.innerText.includes('3 / 4')&&!gaGo.disabled);
   await a.click('#gaGo');
   await Promise.all([a,d,b].map(ready));assert(!await c.isVisible('#GalaInvite'));
   await wait(a,()=>qa.gala.game.at>70);
   await click(d,'#gaPause');const race=await synced([a,d,b],'pause');
   assert.equal(race.people,3);assert.deepEqual(race.seats.map(p=>p.bot),[false,false,false,true]);
   assert(race.seats.every(s=>s.distance>0));
   await shot(a,'race');await a.click('#gaExit');await both(out);
   const clean=await both(p=>p.evaluate(()=>[qa.online.room.connected,qa.actor.root.parent===qa.scene,
    [...qa.online.tracks.values()].every(t=>t.root.parent===qa.scene),campusSave()===null,qa.renderer.getContext().getError()]));
   for(const entry of clean)assert.deepEqual(entry,[true,true,true,true,0]);
   await create('tricks',2);await join(c,2);
   await Promise.all([a,c].map(ready));
   await wait(c,()=>qa.gala.game.at>=124);await click(c,'#gaPause');
   const trick=await synced([a,c],'pause');assert(trick.tricks&&trick.supply.index>0);
   assert.deepEqual(trick.seats.map(p=>p.bot),[false,false,true,true]);
   await a.click('#gaGo');await click(c,'#gaGo');await Promise.all([a,c].map(ready));
   // A lost socket closes only the minigame and lets everyone else keep exploring.
   await c.close();await Promise.all([a,b,d].map(out));
   await wait(a,()=>qa.online.tracks.size===2);
   assert(await a.evaluate(()=>qa.online.room.connected&&!qa.gala.active));
   assert.deepEqual(errors,[]);
   console.log('PASS 4P LAN, 3P race + bot, host fill, player withdrawal, cleanup and saves',touch);
 }
}catch(e){
 for(const [i,p] of pages.entries()){
  console.log('last',i,await p.evaluate(()=>[qa.gala?.phase,qa.gala?.game?.t,gaHeading.innerText,gaStatus.innerText,qa.online?.tracks.size,qa.gala?.game?.seats.map(s=>[s.score,s.tool,s.cd,s.go])]).catch(()=>{}));
  await shot(p,'error'+i).catch(()=>{});
 }
 console.error(errors);throw e;
}finally{await close()}
