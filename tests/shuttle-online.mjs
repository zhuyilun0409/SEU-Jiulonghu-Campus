import './chrome-shutdown.mjs';
import {pair} from './party-pair.mjs';
import assert from 'node:assert/strict';

const touch=process.argv.includes('--touch');
const {client,pages,both,errors,shot,close}=await pair(touch?'.tmp/flight-connect':'.tmp/flight-duo',{touch});
const tap=(p,id)=>touch&&p===pages[1]?p.tap(id):p.click(id);
const state=p=>p.evaluate(()=>qa.shuttle.game);
const ready=p=>p.waitForFunction(()=>qa.shuttle.active&&qa.shuttle.ready&&!birdDesk.open,null,{timeout:34000});
const paused=p=>p.waitForFunction(()=>qa.shuttle.active&&birdDesk.open,null,{timeout:13000});
const land=p=>p.waitForFunction(()=>!qa.shuttle.active&&!birdDesk.open&&qa.actor.root.parent===qa.scene,null,{timeout:9000});
async function equal(){
 const pair=await both(state);
 assert.equal(JSON.stringify(pair[0])===JSON.stringify(pair[1]),true,'peers diverged');
 return pair[0];
}
async function play(p,mode,other){
 await p.click('#roomButton');await p.click('#roomFlight');
 await p.click('[data-bf-mode="'+mode+'"]');await p.click('#bfGo');
 await other.waitForSelector('#FlightInvite');await tap(other,'#FlightInvite');
 assert.equal(await other.getAttribute('#bfModes [aria-pressed=true]','data-bf-mode'),String(mode));
 await shot(other,'invited'+mode);await tap(other,'#bfGo');await both(ready);
}
async function exchange(i,k=1){
 const p=pages[i];
 await p.waitForFunction(i=>{
   const g=qa.shuttle.game;
   return g?.receiver===i&&(g.stage==='serve'||g.stage==='play'&&g.ball.age>6);
 },i,{timeout:5500});
 const button='[data-bf-unit="0"] button[data-bf-key="'+k+'"]';
 if(i===1&&touch)await tap(p,button);
 else await p.keyboard.press(['','q','w','e'][k]);
 await both(p=>p.waitForFunction(i=>{
    const g=qa.shuttle.game;
    return g?.receiver!==i&&g.ball?.hit===i;
 },i,{timeout:5000}));
}
try{
 const a=await client('清晏'),b=await client('霁明',await a.evaluate(()=>qa.online.room.invite));
 assert.deepEqual(await both(p=>p.evaluate(()=>qa.online.room.shuttle)),[true,true]);
 await play(a,2,b);assert.deepEqual(await both(p=>p.evaluate(()=>qa.shuttle.side)),[0,1]);
 const first=(await state(a)).serve;
 await exchange(first);await exchange(1-first);
 await tap(b,'#bfPause');await both(paused);
 const m=await equal();assert.equal(m.total,1);assert.equal(m.mode,2);
 await a.click('#bfGo');await a.waitForTimeout(330);assert.equal((await state(b)).t,m.t);
 await tap(b,'#bfGo');await both(ready);
 await shot(b,'live');
 await both(p=>p.evaluate(()=>{
   const f=qa.shuttle;let sent=-1;
   window.bfTimer=setInterval(()=>{
     const g=f.game;if(!g||!f.ready||f.phase!=='play'||g.receiver!==f.side)return;
     if(g.stage==='serve'&&g.age>22||g.stage==='play'&&g.ball.age>7&&g.t-sent>12&&!g.seats[f.side].plan){
       f.keydown({code:'KeyQ'});sent=g.t;
     }
   },31);
 }));
 await both(p=>p.waitForFunction(()=>qa.shuttle.phase==='end',null,{timeout:90000}));
 await both(p=>p.evaluate(()=>clearInterval(window.bfTimer)));
 const g=await equal();await shot(a,'end');
 assert.equal(g.winner,2);assert.equal(g.total,18);assert(!g.cpu&&!g.localPair);
 assert.deepEqual(await both(p=>p.evaluate(()=>[campusSave(),qa.state.shuttle.played,qa.renderer.getContext().getError()])),[[null,0,0],[null,0,0]]);
 await tap(b,'#bfGo');await a.waitForTimeout(330);assert.equal((await state(a)).t,g.t);
 await a.click('#bfGo');await both(ready);
 assert.deepEqual(await both(p=>p.evaluate(()=>qa.shuttle.game.total)),[0,0]);
 await tap(b,'#bfPause');await both(paused);await tap(b,'#bfExit');await both(land);
 assert.deepEqual(await both(p=>p.evaluate(()=>qa.online.room.connected)),[true,true]);
 await play(a,0,b);
 const open=(await state(b)).serve;
 await exchange(open);await exchange(1-open,2);
 await a.waitForFunction(()=>qa.shuttle.game.points===1);
 await a.click('#bfPause');await both(paused);
 const one=await equal();assert.equal(one.score[1-open],1);
 await b.close();
 await land(a);
 assert(await a.evaluate(()=>qa.online.room.connected));
 assert.deepEqual(errors,[]);
 console.log('PASS',touch?'phone guest':'desktops',g.total,'relay returns, pause, rematch, second singles invite, scored, disconnect',one.score);
}catch(e){
 for(let i=0;i<pages.length;i++){
   if(pages[i].isClosed())continue;
   console.log('last',i,await pages[i].evaluate(()=>{const g=qa.shuttle?.game;return [qa.shuttle?.phase,g?.stage,g?.t,g?.total,g?.receiver,g?.score,bfNote.innerText]}).catch(()=>{}));
   await shot(pages[i],'error'+i).catch(()=>{});
 }
 console.error(errors);throw e;
}finally{await close()}
