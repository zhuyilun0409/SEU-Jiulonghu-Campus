import './chrome-shutdown.mjs';
import {pair} from './party-pair.mjs';
import {pilot} from './post-pilot.mjs';
import assert from 'node:assert/strict';
const touch=process.argv.includes('--touch');
const {client,pages,both,errors,shot,close}=await pair(touch?'.tmp/post-connect':'.tmp/post-duo',{touch});
const tap=(p,id)=>touch&&p===pages[1]?p.tap(id):p.click(id);
const state=p=>p.evaluate(()=>qa.post?.game);
const ready=p=>p.waitForFunction(()=>qa.post.ready&&!postDesk.open,null,{timeout:36000});
const paused=p=>p.waitForFunction(()=>qa.post.active&&postDesk.open);
const side=p=>p.evaluate(()=>qa.post.side);
async function equal(){
 const [a,b]=await both(state);
 // Compare the whole simulation without logging its contents.
 assert.equal(JSON.stringify(a)===JSON.stringify(b),true,'room peers diverged');
 return a;
}

try{
 const a=await client('漪宁'),b=await client('星野',await a.evaluate(()=>qa.online.room.invite));
 await a.click('#roomButton');await shot(a,'lobby');await a.click('#roomPost');
 const team=touch?2:1;
 await a.click('[data-pm-leg="1"]');await a.click('[data-pm-mode="1"]');
 await a.click('[data-pm-team="'+team+'"]');await a.click('#pmGo');
 await b.waitForSelector('#PostInvite');await tap(b,'#PostInvite');await shot(b,'joining');await tap(b,'#pmGo');
 await both(ready);assert.deepEqual(await both(side),[0,1]);
 await tap(b,'#pmPause');await both(paused);
 const match=await equal();assert.equal(match.team,team);assert.equal(match.leg,1);
 await a.click('#pmGo');await b.waitForTimeout(410);assert.equal((await state(b)).t,match.t);
 await tap(b,'#pmGo');await both(ready);
 await pilot(a);await pilot(b,true);
 await a.waitForFunction(()=>qa.post.game.seats[0].hits>=2,null,{timeout:16000});
 await shot(b,'course');await shot(a,'peer');
 await both(p=>p.waitForFunction(()=>qa.post.phase==='end',null,{timeout:91000}));
 const g=await equal();await shot(a,'result');await shot(b,'result-b');
 const results=JSON.stringify({
   letters:g.mail.length,together:g.together,
   riders:g.seats.map(s=>({hits:s.hits,score:s.score,
     missed:s.results.flatMap((r,i)=>r.hit?[]:[[i,r.why,r.time-g.mail[i].time]])}))
 });
 assert(g.seats[0].hits>=g.mail.length-2&&g.seats[1].hits>10,results);
 assert(g.seats[0].score>g.seats[1].score&&g.together>=11,results);
 assert.deepEqual(await both(p=>p.evaluate(()=>[campusSave(),qa.state.post.played,qa.renderer.getContext().getError()])),[[null,0,0],[null,0,0]]);
 await tap(b,'#pmGo');await a.waitForTimeout(420);assert.equal((await state(a)).t,g.duration);
 await a.click('#pmGo');await both(ready);
 assert.deepEqual(await both(p=>p.evaluate(()=>qa.post.game.seats.map(s=>s.hits))),[[0,0],[0,0]]);
 await a.click('#pmPause');await both(paused);await a.click('#pmCampus');
 await both(p=>p.waitForFunction(()=>!qa.post.active&&!postDesk.open&&!document.body.classList.contains('pmPlaying')));
 assert.deepEqual(await both(p=>p.evaluate(()=>qa.online.room.connected&&qa.actor.root.parent===qa.scene)),[true,true]);
 assert.deepEqual(errors,[]);console.log('PASS',touch?'touch race':'two desktop cooperation',g.delivered,g.together,g.seats.map(s=>s.score),'pause, replay and restore');
}catch(e){
 for(const [i,p] of pages.entries())await shot(p,'error'+i).catch(()=>{});
 console.error(errors);throw e;
}finally{await close()}
