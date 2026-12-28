import './chrome-shutdown.mjs';
import {pair} from './party-pair.mjs';
import {pilot} from './lantern-play.mjs';
import assert from 'node:assert/strict';
const touch=process.argv.includes('--touch');
const {client,pages,both,errors,shot,close}=await pair(touch?'.tmp/lantern-connect':'.tmp/lantern-duo',{touch});
const tap=(p,id)=>touch&&p===pages[1]?p.tap(id):p.click(id);
const state=p=>p.evaluate(()=>qa.lantern?.game);
const ready=p=>p.waitForFunction(()=>qa.lantern.ready&&!lanternDoor.open,null,{timeout:36000});
const paused=p=>p.waitForFunction(()=>qa.lantern.active&&lanternDoor.open);
const side=p=>p.evaluate(()=>qa.lantern.side);
async function equal(){
 const [a,b]=await both(state);
 // Compare the whole simulation without logging its contents.
 assert.equal(JSON.stringify(a)===JSON.stringify(b),true,'room peers diverged');
 return a;
}
try{
 const a=await client('漪宁'),b=await client('星野',await a.evaluate(()=>qa.online.room.invite));
 await a.click('#roomButton');await shot(a,'lobby');await a.click('#roomLantern');
 await a.click('[data-ll-role="1"]');await a.click('#llGo');
 await b.waitForSelector('#LanternInvite');await tap(b,'#LanternInvite');
 await tap(b,'[data-ll-role="2"]');await shot(b,'joining');await tap(b,'#llGo');
 await both(ready);
 assert.deepEqual(await both(side),[0,1]);
 await tap(b,'#llPause');await both(paused);
 const who=await equal();assert.deepEqual(who.seats.map(s=>s.major),[1,2]);
 await a.click('#llGo');await b.waitForTimeout(356);
 assert.equal((await state(a)).t,who.t);await tap(b,'#llGo');await both(ready);
 await both(p=>pilot(p));
 await b.waitForTimeout(3926);await shot(b,'play');await shot(a,'field');
 await both(p=>p.waitForFunction(()=>qa.lantern.game.wave>0||qa.lantern.game.over,null,{timeout:72000}));
 await both(p=>p.waitForFunction(()=>qa.lantern.game.phase==='boss'||qa.lantern.game.over,null,{timeout:92000}));
 await a.waitForTimeout(2888);await shot(a,'boss');
 await both(p=>p.waitForFunction(()=>qa.lantern.phase==='end',null,{timeout:85000}));
 const end=await equal();await shot(a,'result');await shot(b,'result-b');
 assert.equal(end.reason,'clear');
 assert(end.seats.every(s=>s.sent&&s.kills&&s.c.filter(Boolean).length===2));
 assert.deepEqual(await both(p=>p.evaluate(()=>[campusSave(),qa.state.lantern.wins,qa.renderer.getContext().getError()])),[[null,0,0],[null,0,0]]);
 await tap(b,'#llGo');await a.waitForFunction(()=>llStatus.innerText.includes('搭档已准备好'));
 await a.click('#llGo');await both(ready);
 const next=await state(a);assert.equal(next.wave,0);assert(!next.seats.some(s=>s.c.some(Boolean)));
 assert.deepEqual(next.seats.map(s=>s.major),[1,2]);assert.notEqual(next.seed,end.seed);
 await a.click('#llPause');await both(paused);await tap(b,'#llReturn');
 await both(p=>p.waitForFunction(()=>!qa.lantern.active&&!lanternDoor.open&&!document.body.classList.contains('llPlaying')));
 assert.deepEqual(await both(p=>p.evaluate(()=>qa.online.room.connected&&qa.actor.root.parent===qa.scene)),[true,true]);
 assert.deepEqual(errors,[]);console.log('PASS invite, different majors, shared lamps, boss, resume, rematch, isolation, both back',touch,end.t,end.score,end.seats.map(s=>[s.sent,s.kills,s.casts]));
}catch(e){
 console.log(await both(p=>p.evaluate(()=>{const f=window.qa?.lantern,g=f?.game;return [f?.phase,g?.phase,g?.light,g?.t,g?.wave,g?.reason,g?.seats?.map(s=>[s.hp,s.x,s.z,s.picked]),document.getElementById('llStatus')?.textContent]}).catch(()=>{})));
 await Promise.all(pages.map((p,i)=>shot(p,'failed'+i).catch(()=>{})));throw e;
}finally{await close()}
