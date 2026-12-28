import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {pair} from './party-pair.mjs';
import {centers} from '../src/nightwatch/zones.js';
const touch=process.argv.includes('--touch');
const {client,both,pages,shot,errors,close}=await pair(touch?'.tmp/night-phone':'.tmp/night-pair',{touch});
const tap=(p,id)=>touch&&p===pages[1]?p.tap(id):p.click(id);
const live=p=>p.waitForFunction(()=>qa.watch?.active&&!watchDoor.open&&!nwHint.disabled&&nwCountdown.hidden);
const recap=p=>p.waitForFunction(()=>qa.watch.active&&watchDoor.open&&!nwResult.hidden);
const status=p=>p.evaluate(()=>qa.watch?.game);
async function mark(p,x,y){
 const rect=await p.locator('#nwFilm').boundingBox();
 const coords=[rect.x+x*rect.width/1280,rect.y+y*rect.height/800];
 if(touch&&p===pages[1])await p.touchscreen.tap(...coords);else await p.mouse.click(...coords);
}
try{
 const a=await client('小满'),b=await client('小雨',await a.evaluate(()=>qa.online.room.invite));
 await a.click('#roomButton');await shot(a,'room');await a.click('#roomWatch');
 await a.click('#nwStart');await b.waitForSelector('#WatchInvite');await shot(b,'invited');await tap(b,'#WatchInvite');
 await shot(b,'invite');await tap(b,'#nwStart');await both(live);
 assert.deepEqual(await both(p=>p.evaluate(()=>qa.watch.side)),[0,1]);
 await tap(b,'#nwPause');await both(recap);
 const [x,y]=await both(status);assert.deepEqual(x,y);await shot(b,'pause');
 await a.click('#nwResume');await a.waitForTimeout(250);assert.equal((await status(a)).time,x.time);
 await tap(b,'#nwResume');await both(live);
 await tap(b,'#nwMark');await mark(b,219,390);
 await a.waitForFunction(()=>!nwOther.hidden);await shot(a,'pin');
 const pins=(await status(a)).pins;assert(Math.abs(pins[1].x-219)<7);assert(Math.abs(pins[1].y-390)<7);
 await tap(a,'#nwHint');await b.waitForFunction(()=>qa.watch.game.hint!==-1);await shot(b,'hint');
 for(let turn=0;turn<11;turn++){
   await both(p=>p.waitForFunction(()=>!qa.watch.game.wait&&!qa.watch.game.over));
   const g=await status(a),i=g.stage,left=g.masks[i]&~g.found;
   const p=pages[turn%2];
   if(turn===1){await shot(a,'desk');await shot(b,'phone')}
   if(left){
     const pos=centers[g.route[i]][Math.log2(left&-left)];
     if(turn===0)await both(p=>mark(p,...pos));else await mark(p,...pos);
   }else await tap(p,'#nwClean');
   await both(p=>p.waitForFunction(k=>qa.watch.game.reports.length===k,turn+1,{timeout:4000}));
 }
 await both(recap);
 const [ra,rb]=await both(status);assert.deepEqual(ra,rb);
 assert(ra.won);assert.equal(ra.errors,0);assert.equal(ra.tips,1);assert.equal(ra.pass,8);assert(ra.contrib.every(x=>x>=5));
 assert.deepEqual(await both(p=>p.evaluate(()=>qa.state.nightwatch.seen.length)),[0,0]);
 await shot(a,'end');await shot(b,'end-b');
 await a.click('#nwResume');await b.waitForFunction(()=>nwResultHint.innerText.includes('搭档已准备好'));await tap(b,'#nwResume');
 await both(live);assert.deepEqual(await both(p=>p.evaluate(()=>qa.watch.game.stage)),[0,0]);
 await tap(b,'#nwPause');await both(recap);await tap(b,'#nwQuit');
 await both(p=>p.waitForFunction(()=>!qa.watch.active&&!watchDoor.open));
 assert.deepEqual(await both(p=>p.evaluate(()=>qa.online.room.connected)),[true,true]);
 assert.deepEqual(errors,[]);console.log('PASS real duo all 8 views, pings, duplicate, pause, rematch, walk away',touch,ra.points,ra.contrib,ra.time);
}catch(e){
 console.log('failure',await Promise.all(pages.map(p=>status(p).catch(()=>''))));
 await Promise.all(pages.map((p,i)=>shot(p,'failed'+i).catch(()=>{})));throw e;
}finally{await close()}
