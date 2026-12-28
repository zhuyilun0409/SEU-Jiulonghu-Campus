import './chrome-shutdown.mjs';
import {pair,matchLayout} from './party-pair.mjs';
import assert from 'node:assert/strict';
const touch=process.argv.includes('--touch');
const {client,pages,both,errors,shot,close}=await pair(touch?'.tmp/arena-lan-phone':'.tmp/arena-lan',{touch});
const press=(p,sel)=>touch&&p===pages[1]?p.tap(sel):p.click(sel);
const get=p=>p.evaluate(()=>qa.ascent.game);
const ready=p=>p.waitForFunction(()=>qa.ascent.ready&&qa.ascent.game?.brawl===1&&!booksDesk.open,null,{timeout:49000});
const shared=async phase=>{
 await both(p=>p.waitForFunction(phase=>qa.ascent.phase===phase&&booksDesk.open,phase,{timeout:39000}));
 const [a,b]=await both(get);
 assert.deepEqual(a,b,'mismatch at '+phase);
 return a;
};
const seat=(k,i)=>'[data-ba-choice="'+k+'"][data-value="'+i+'"]';
const ctrl=k=>'[data-ba-pad="0"][data-ba-key="'+k+'"]';
try{
 const a=await client('小明'),b=await client('小可',await a.evaluate(()=>qa.online.room.invite));
 assert.deepEqual(await both(p=>p.evaluate(()=>qa.online.room.bookfight)),[true,true]);
 async function invite(mode,stage,rule){
   await a.click('#roomButton');await a.click('#roomBooks');
   await a.click(seat('mode',mode));await a.click(seat('stage',stage));await a.click(seat('rule',rule));
   if(rule!==1)await a.click(seat('lives',3));
   await a.click('#baGo');
   await b.waitForSelector('#BooksInvite');await press(b,'#BooksInvite');
   assert(await b.isVisible('#baMenu'));assert(!await b.isVisible('#baClassic'));
   assert(await b.isDisabled(seat('stage',stage)));
   assert.equal(await b.getAttribute(seat('mode',mode),'aria-pressed'),'true');
   await shot(b,'join'+mode);await press(b,'#baGo');await both(ready);
   assert.deepEqual(await both(p=>p.evaluate(()=>qa.ascent.side)),[0,1]);
 }
 async function exit(p){
   await press(p,'#baExit');
   await both(p=>p.waitForFunction(()=>!qa.ascent.active&&!booksDesk.open&&!document.body.classList.contains('sbPlaying')));
   assert.deepEqual(await both(p=>p.evaluate(()=>[qa.online.room.connected,qa.actor.root.parent===qa.scene,qa.renderer.getContext().getError()])),[[true,true,0],[true,true,0]]);
 }
 await invite(0,1,2);
 await both(p=>matchLayout(p,['#baPause',ctrl(4),ctrl(16),ctrl(32),ctrl(64)]));
 await both(p=>p.evaluate(async()=>{
   for(let i=0;i<12;i++){
     await new Promise(resolve=>requestAnimationFrame(resolve));
     if(!baHands.clientHeight||!baFast.hidden)throw Error('Unexpected LAN spectator mode');
   }
 }));
 await press(b,ctrl(32));await a.keyboard.press('w');
 await a.waitForFunction(()=>qa.ascent.game.seats[1].tossed>0);
 await a.keyboard.press('f');await press(b,ctrl(16));
 await b.waitForFunction(()=>qa.ascent.game.seats[0].dashCd&&qa.ascent.game.seats[1].shots);
 await shot(b,'actions');await press(b,'#baPause');
 const g=await shared('pause');
 assert(!g.seats.some(p=>p.go||p.edge||p.buffer));
 await a.click('#baGo');await a.waitForTimeout(440);
 assert.equal((await get(a)).t,g.t);
 await press(b,'#baGo');await both(ready);
 // Finish through real room inputs only. Walking out also exercises
 // respawn protection and a final life without pushing a client-side score.
 await a.keyboard.down('a');
 const end=await shared('end');await a.keyboard.up('a');
 assert.equal(end.winner,1);
 assert.equal(end.seats[0].losses,3);
 await shot(a,'result');await shot(b,'result-b');
 await press(b,'#baWatch');await b.waitForFunction(()=>qa.ascent.phase==='review');
 await b.waitForTimeout(322);await shot(b,'review');await press(b,'#baReturn');
 await shared('end');
 await press(b,'#baGo');await b.waitForTimeout(370);assert.equal((await get(a)).t,end.t);
 await a.click('#baGo');await both(ready);
 await a.click('#baPause');const again=await shared('pause');
 assert.equal(again.rule,2);assert(again.seats.every(p=>p.lives===3&&p.kos===0));
 await exit(a);
 await invite(2,2,1);
 await a.keyboard.down('e');await press(b,ctrl(4));await press(b,ctrl(32));
 await a.waitForFunction(()=>qa.ascent.game.t>175);
 await shot(a,'coop');await shot(b,'coop-b');await a.keyboard.up('e');
 await a.click('#baPause');const duo=await shared('pause');
 assert.deepEqual(duo.seats.map(p=>p.team),[0,0,1,1]);
 assert(duo.seats[0].shots>0&&duo.seats.slice(2).some(p=>p.shots>0));
 await exit(b);
 await invite(1,0,0);await a.waitForFunction(()=>qa.ascent.game.t>50);
 await shot(a,'four');await press(b,'#baPause');
 const free=await shared('pause');assert.deepEqual(free.seats.map(p=>p.team),[0,1,2,3]);
 await exit(a);
 assert.deepEqual(await both(p=>p.evaluate(()=>[campusSave(),qa.state.ascent.arena.played,qa.state.ascent.arena.local])),[[null,0,0],[null,0,0]]);
 assert.deepEqual(errors,[]);
 console.log('PASS',touch?'touch guest':'two desktops','book battle 1v1, rematch, 2v2 and FFA, room pause, replay and return');
}catch(e){
 for(const [i,p] of pages.entries()){
   console.log('last',i,await p.evaluate(()=>{const g=qa.ascent?.game;return [g?.t,g?.seats.map(s=>[s.x,s.y,s.on,s.go,s.lives,s.tossed]),qa.ascent?.phase,baNote.innerText]}).catch(()=>{}));
   await shot(p,'error'+i).catch(()=>{});
 }
 console.error(errors);throw e;
}finally{await close()}
