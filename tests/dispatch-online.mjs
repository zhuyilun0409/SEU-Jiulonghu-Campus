import './chrome-shutdown.mjs';
import {pair} from './party-pair.mjs';
import assert from 'node:assert/strict';
const touch=process.argv.includes('--touch');
const {client,pages,both,errors,shot,close}=await pair(touch?'.tmp/depot-connect':'.tmp/depot-duo',{touch});
const tap=(p,id)=>touch&&p===pages[1]?p.tap(id):p.click(id);
const wait=(p,fn,arg)=>p.waitForFunction(fn,arg,{timeout:23000});
const state=p=>p.evaluate(()=>qa.depot.game);
const ready=p=>wait(p,()=>qa.depot.ready&&qa.depot.phase==='work'&&!dbWork.inert);
const phase=key=>both(p=>wait(p,key=>qa.depot.phase===key,key));
const land=p=>wait(p,()=>!qa.depot.active&&!dbDesk.open);
async function equal(){
 const pair=await both(state);
 assert.deepEqual(pair[0],pair[1]);return pair[0];
}
const action=(p,k)=>tap(p,'button[data-db-key="'+k+'"]:enabled');
try{
 const a=await client('清晏'),b=await client('霁明',await a.evaluate(()=>qa.online.room.invite));
 assert.deepEqual(await both(p=>p.evaluate(()=>qa.online.room.dispatch)),[true,true]);
 await a.click('#roomButton');await a.click('#roomDepot');
 await a.click('[data-db-mode="0"]');await a.click('#dbGo');
 await b.waitForSelector('#DepotInvite');await tap(b,'#DepotInvite');
 assert.equal(await b.getAttribute('#dbJobs [aria-pressed=true]','data-db-mode'),'0');
 await shot(b,'invited');await tap(b,'#dbGo');await both(ready);
 assert.deepEqual(await both(p=>p.evaluate(()=>qa.depot.side)),[0,1]);
 // Both ask for exactly the same group. A seat can be assigned only once.
 await both(p=>p.evaluate(()=>qa.depot.keydown({code:'Digit1'})));
 await both(p=>wait(p,()=>qa.depot.game.buses.some(b=>b.picks.includes(0))));
 await b.waitForTimeout(230);
 const first=await equal();assert.equal(first.buses.flatMap(x=>x.picks).length,1);
 const owner=first.buses.findIndex(v=>v.picks.includes(0));
 await action(pages[owner],10);
 await both(p=>wait(p,()=>qa.depot.game.buses.every(b=>!b.picks.length)));
 await action(a,1);await action(a,2);await action(a,3);
 await action(b,5);await action(b,6);await action(b,7);
 await both(p=>wait(p,()=>qa.depot.game.buses.every(b=>b.picks.length===3)));
 await shot(a,'plan');await shot(b,'second');
 await action(a,9);
 await wait(b,()=>qa.depot.game.buses[0].ready);
 await tap(b,'#dbClose');await phase('pause');
 const paused=await equal();assert(paused.buses[0].ready&&!paused.buses[1].ready);
 await a.click('#dbStart');await b.waitForTimeout(230);assert.equal(await b.evaluate(()=>qa.depot.phase),'pause');
 await tap(b,'#dbStart');await both(ready);await action(b,9);
 await both(p=>wait(p,()=>qa.depot.game.stage==='ride'));
 await a.waitForTimeout(340);await a.click('#dbClose');await phase('pause');
 const stopped=await equal();assert.equal(stopped.stage,'ride');
 await both(p=>tap(p,'#dbStart'));await both(ready);
 for(let i=1;i<5;i++){
   await both(p=>wait(p,i=>qa.depot.game.turn===i&&qa.depot.game.stage==='plan',i));
   const g=await equal();if(i===1)assert.equal(g.people,16);
   await Promise.all([action(a,1),action(b,2)]);
   await both(p=>wait(p,()=>qa.depot.game.buses.every(b=>b.picks.length===1)));
   await both(p=>action(p,9));
 }
 await phase('end');const result=await equal();
 assert.equal(result.turn,5);assert(result.over);
 await shot(b,'done');
 assert.deepEqual(await both(p=>p.evaluate(()=>[campusSave(),qa.state.dispatch.completed,qa.renderer.getContext().getError()])),[[null,0,0],[null,0,0]]);
 await tap(b,'#dbStart');await b.waitForTimeout(300);
 assert.equal(await a.evaluate(()=>qa.depot.phase),'end');
 await a.click('#dbStart');await both(ready);const fresh=await equal();
 assert.equal(fresh.people,0);assert.equal(fresh.turn,0);
 await b.close();await land(a);assert(await a.evaluate(()=>qa.online.room.connected));
 assert.deepEqual(errors,[]);
 console.log('PASS',touch?'phone guest':'desktops',result.people,'seat conflict, two pauses, score, replay, disconnect');
}catch(e){
 for(let i=0;i<pages.length;i++){
   if(pages[i].isClosed())continue;
   console.log('last',i,await pages[i].evaluate(()=>[qa.depot?.phase,qa.depot?.ready,qa.depot?.game?.turn,dbBrief.innerText,dbHint.innerText]).catch(()=>{}));
   await shot(pages[i],'error'+i).catch(()=>{});
 }
 console.error(errors);throw e;
}finally{await close()}
