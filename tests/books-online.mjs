import './chrome-shutdown.mjs';
import {pair} from './party-pair.mjs';
import {pilot} from './books-pilot.mjs';
import assert from 'node:assert/strict';
const touch=process.argv.includes('--touch');
const {client,pages,both,errors,shot,close}=await pair(touch?'.tmp/books-connect':'.tmp/books-duo',{touch});
const tap=(p,id)=>touch&&p===pages[1]?p.tap(id):p.click(id);
const state=p=>p.evaluate(()=>qa.ascent.game);
const ready=p=>p.waitForFunction(()=>qa.ascent.ready&&!booksDesk.open,null,{timeout:36000});
const paused=p=>p.waitForFunction(()=>qa.ascent.active&&booksDesk.open,null,{timeout:13000});
async function equal(){
 const [a,b]=await both(state);
 assert.equal(JSON.stringify(a)===JSON.stringify(b),true,'peers diverged');
 return a;
}
try{
 const a=await client('尚羽'),b=await client('子琪',await a.evaluate(()=>qa.online.room.invite));
 await a.click('#roomButton');await shot(a,'lobby');await a.click('#roomBooks');await a.click('#baClassic');
 await a.click('[data-sb-mode="0"]');await a.click('#sbGo');
 await b.waitForSelector('#BooksInvite');await tap(b,'#BooksInvite');await shot(b,'joining');await tap(b,'#sbGo');
 await both(ready);assert.deepEqual(await both(p=>p.evaluate(()=>qa.ascent.side)),[0,1]);
 await tap(b,'#sbPause');await both(paused);
 const match=await equal();assert.equal(match.team,true);assert.equal(match.mode,0);
 await a.click('#sbGo');await a.waitForTimeout(390);assert.equal((await state(a)).t,match.t);
 await tap(b,'#sbGo');await both(ready);
 await pilot(a,0,24);
 await a.waitForFunction(()=>qa.ascent.game.seats[0].on===4,null,{timeout:42000});
 await tap(b,'[data-sb-pad="0"][data-sb-key="8"]');
 await a.waitForFunction(()=>qa.ascent.game.seats[1].link>0,null,{timeout:5500});
 await a.keyboard.press('e');
 await b.waitForFunction(()=>qa.ascent.game.seats[1].haul>0,null,{timeout:5500});
 await shot(b,'rescue');await a.waitForFunction(()=>qa.ascent.game.camp===4);
 await pilot(b,1,22);await shot(a,'peer');
 await both(p=>p.waitForFunction(()=>qa.ascent.phase==='end',null,{timeout:94000}));
 const g=await equal();await shot(a,'result');await shot(b,'result-b');
 assert.equal(g.seats[0].saved,1);assert.equal(g.camp,g.last);
 assert.deepEqual(await both(p=>p.evaluate(()=>[campusSave(),qa.state.ascent.played,qa.renderer.getContext().getError()])),[[null,0,0],[null,0,0]]);
 await tap(b,'#sbGo');await a.waitForTimeout(430);assert.equal((await state(a)).t,g.t);
 await a.click('#sbGo');await both(ready);
 assert.deepEqual(await both(p=>p.evaluate(()=>qa.ascent.game.seats.map(s=>s.high))),[[0,0],[0,0]]);
 await a.click('#sbPause');await both(paused);await a.click('#sbExit');
 await both(p=>p.waitForFunction(()=>!qa.ascent.active&&!booksDesk.open&&!document.body.classList.contains('sbPlaying')));
 assert.deepEqual(await both(p=>p.evaluate(()=>qa.online.room.connected&&qa.actor.root.parent===qa.scene)),[true,true]);
 assert.deepEqual(errors,[]);console.log('PASS',touch?'touch':'two desktops','cooperation',g.t,g.stamps,g.seats.map(s=>s.falls),'pause, rescue, replay and return');
}catch(e){
 for(const [i,p] of pages.entries()){
   console.log('last',i,await p.evaluate(()=>{const g=qa.ascent?.game;return [g?.t,g?.seats.map(s=>[s.x,s.y,s.on,s.go,s.high,s.falls]),qa.ascent?.phase]}).catch(()=>{}));
   await shot(p,'error'+i).catch(()=>{});
 }
 console.error(errors);throw e;
}finally{await close()}
