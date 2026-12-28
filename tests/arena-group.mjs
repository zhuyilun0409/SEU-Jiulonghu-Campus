import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {pair,matchLayout} from './party-pair.mjs';
const touch=process.argv.includes('--touch');
const {client,pages,both,errors,shot,close}=await pair(touch?'.tmp/book-four-touch':'.tmp/book-four',{touch});
const click=(p,sel)=>touch&&p!==pages[0]?p.tap(sel):p.click(sel);
const option=(k,n)=>'[data-ba-choice="'+k+'"][data-value="'+n+'"]';
const wait=(p,q)=>p.waitForFunction(q,null,{timeout:30000});
const ready=p=>wait(p,()=>qa.ascent?.ready&&qa.ascent.phase==='play'&&!booksDesk.open);
const out=p=>wait(p,()=>!qa.ascent.active&&!booksDesk.open&&!document.body.classList.contains('sbPlaying'));
const state=p=>p.evaluate(()=>qa.ascent.game);
const synced=async (players,phase)=>{
 await Promise.all(players.map(p=>p.waitForFunction(v=>qa.ascent.phase===v&&booksDesk.open,phase,{timeout:45000})));
 const data=await Promise.all(players.map(state));
 for(const d of data.slice(1))assert.deepEqual(d,data[0]);
 return data[0];
};
try{
 const a=await client('明远'),invite=await a.evaluate(()=>qa.online.room.invite);
 const b=await client('小宁',invite),c=await client('小可',invite),d=await client('小蓝',invite);
 await both(p=>wait(p,()=>qa.online.tracks.size===3));
 console.log('four clients joined',touch);
 const create=async(mode,n)=>{
   await a.click('#roomButton');await a.click('#roomBooks');
   await a.click(option('mode',mode));await a.click(option('humans',n));
   await a.click(option('stage',mode===1?0:2));await a.click(option('lives',3));
   assert.equal(await a.isVisible('#baCPU'),n!==4);await a.click('#baGo');
   await wait(a,()=>baHeading.innerText.includes('1 /'));
 };
 const join=async(p,n)=>{
   await click(p,'#BooksInvite');
   await matchLayout(p,['#baClose','#baGo',option('humans',n)]);
   assert(await p.isDisabled(option('mode',1)));assert.equal(await p.getAttribute(option('humans',n),'aria-pressed'),'true');
   await click(p,'#baGo');
 };
 await create(1,4);await join(b,4);
 await wait(a,()=>baHeading.innerText.includes('2 / 4')&&!baGo.disabled);
 assert(await b.isDisabled('#baGo'));await click(b,'#baClose');
 await wait(a,()=>baHeading.innerText.includes('1 / 4')&&baGo.disabled);
 await join(b,4);await join(c,4);
 await wait(a,()=>baHeading.innerText.includes('3 / 4'));
 await shot(a,'lobby');await shot(c,'waiting');await join(d,4);
 await both(ready);
 const seats=await both(p=>p.evaluate(()=>{
   const s=qa.ascent,peers=[...qa.online.tracks.values()].map(t=>t.actor.root);
   return [s.side,s.world.models[s.side].root===qa.actor.root,s.world.models.filter(m=>peers.includes(m.root)).length];
 }));
 assert.deepEqual(seats,[[0,true,3],[1,true,3],[2,true,3],[3,true,3]]);
 assert.deepEqual((await a.locator('#baScores .baPeer small').allTextContents()).sort(),['小宁','小可','小蓝'].sort());
 assert.deepEqual((await d.locator('#baScores .baPeer small').allTextContents()).sort(),['明远','小宁','小可'].sort());
 await both(p=>p.evaluate(async()=>{
   const q=document.querySelector('[data-ba-pad="0"][data-ba-key="32"]');
   for(let i=0;i<16;i++){
     await new Promise(resolve=>requestAnimationFrame(resolve));
     const r=q.getBoundingClientRect();
     if(r.width<24||!q.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))throw Error('LAN controls disappeared');
   }
 }));
 console.log('seats',seats);
 // First verify 4P's touchscreen with a free action. Sustained suppressing
 // fire can stun or even ring out a stationary player before a tap lands.
 await click(d,'[data-ba-pad="0"][data-ba-key="32"]');
 console.log('tap',await d.evaluate(()=>[qa.ascent.game.t,qa.ascent.side,qa.ascent.ready]));
 await wait(c,()=>qa.ascent.game.seats[3].tossed>0);
 console.log('soda received by third player');
 await both(p=>p.keyboard.down('e'));
 await wait(c,()=>qa.ascent.game.seats.every(p=>p.shots>0));
 await both(p=>p.keyboard.up('e'));await shot(a,'battle');await shot(d,'battle-d');
 await click(d,'#baPause');const pause=await synced(pages,'pause');
 assert.equal(pause.people,4);assert(pause.seats.every(p=>!p.bot&&!p.go));
 await Promise.all([b,c,d].map(p=>click(p,'#baGo')));
 await a.waitForTimeout(390);assert.equal((await state(a)).t,pause.t);
 await a.click('#baGo');await both(ready);
 await Promise.all([b,c,d].map(p=>p.keyboard.down('a')));
 const done=await synced(pages,'end');
 assert.equal(done.winner,0);assert.equal(done.seats.filter(p=>p.out).length,3);
 await both(p=>p.keyboard.up('a'));await shot(b,'end');
 await both(p=>click(p,'#baGo'));await both(ready);
 assert((await state(c)).seats.every(p=>p.lives===3));
 await a.click('#baPause');await synced(pages,'pause');await click(c,'#baExit');await both(out);
 console.log('four human actions, pause, final state, vote and replay OK');
 await create(2,4);await join(d,4);await join(b,4);
 await wait(a,()=>baHeading.innerText.includes('3 / 4')&&!baGo.disabled);
 await a.click('#baGo');
 await Promise.all([a,d,b].map(ready));assert(!await c.isVisible('#BooksInvite'));
 await wait(a,()=>qa.ascent.game.t>80);
 await click(d,'#baPause');const team=await synced([a,d,b],'pause');
 assert.equal(team.people,3);assert.deepEqual(team.seats.map(p=>p.bot),[false,false,false,true]);
 assert.deepEqual(team.seats.map(p=>p.team),[0,0,1,1]);
 await shot(a,'team');await a.click('#baExit');await both(out);
 const clean=await both(p=>p.evaluate(()=>[qa.online.room.connected,qa.actor.root.parent===qa.scene,
  [...qa.online.tracks.values()].every(t=>t.root.parent===qa.scene),campusSave()===null,qa.renderer.getContext().getError()]));
 for(const entry of clean)assert.deepEqual(entry,[true,true,true,true,0]);
 assert.deepEqual(errors,[]);
 console.log('PASS 4P LAN and 3P team + bot, host fill, player withdrawal, avatar cleanup and saves',touch);
}catch(e){
 for(const [i,p] of pages.entries()){
  console.log('last',i,await p.evaluate(()=>[qa.ascent?.phase,qa.ascent?.game?.t,baHeading.innerText,baNote.innerText,qa.online?.tracks.size,qa.ascent?.game?.seats.map(s=>[s.shots,s.tossed,s.lives,s.go])]).catch(()=>{}));
  await shot(p,'error'+i).catch(()=>{});
 }
 console.error(errors);throw e;
}finally{await close()}
