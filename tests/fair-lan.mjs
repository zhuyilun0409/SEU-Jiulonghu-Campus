import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {pair,matchLayout} from './party-pair.mjs';
import {choose} from '../src/fair/bot.js';
const touch=process.argv.includes('--touch');
const capture=process.env.SHOTS||'.tmp/fair-lan'+(touch?'-touch':'');
const {client,pages,both,errors,shot,close}=await pair(capture,{touch});
const click=(p,el)=>touch&&p!==pages[0]?p.tap(el):p.click(el);
const action=(p,k,i)=>click(p,'#fairDesk [data-f="'+k+'"]'+(i==null?'':'[data-i="'+i+'"]'));
const ready=(p,phase)=>p.waitForFunction(s=>qa.fair.phase===s,phase,{timeout:27000});
const state=p=>p.evaluate(()=>qa.fair.game);
function check(s,g){
 assert(g.p[s].hand.every(i=>Number.isInteger(i)&&i>=0));
 assert(g.p[1-s].hand.every(i=>i===-1));
 assert(g.p.every(p=>p.deck.every(i=>i===-1)&&!('rng'in p)));
}
try{
 const a=await client('子衿'),invite=await a.evaluate(()=>qa.online.room.invite);
 const b=await client('小宁',invite);
 await both(p=>p.waitForFunction(()=>qa.online.tracks.size===1));
 for(const p of pages)assert(await p.evaluate(()=>qa.online.room.fair&&!!qa.fair));
 await a.click('#roomButton');await matchLayout(a,['#roomFair']);await shot(a,'lobby');
 await a.click('#roomFair');await action(a,'club',1);await action(a,'begin');await ready(a,'wait');
 await b.waitForSelector('#fairInvite:visible');
 assert.equal(await b.evaluate(()=>qa.fair.table.g),undefined);
 await click(b,'#fairInvite');await action(b,'club',3);await action(b,'begin');
 await both(p=>ready(p,'swap'));
 const initial=await both(state);initial.forEach((g,i)=>check(i,g));
 assert.deepEqual(initial[0].p.map(x=>x.club),[1,3]);
 await both(p=>action(p,'suggest'));
 await both(p=>action(p,'ready'));await both(p=>ready(p,'live'));
 console.log('two seats dealt, private',touch);
 let n=0,lastRound=0;
 for(;n<480;n++){
   const snapshots=await both(state);
   snapshots.forEach((g,i)=>check(i,g));
   const {turn:s,rev,phase,round}=snapshots[0],g=snapshots[s];
   assert.equal(rev,snapshots[1].rev);
   assert.deepEqual(snapshots[0].board,snapshots[1].board);
   if(phase==='done')break;
   if(round!==lastRound&&[1,6,10].includes(round)){
     lastRound=round;await shot(a,'host'+round);await shot(b,'guest'+round);
   }
   const p=pages[s],m=choose(g,s,1);
   if(m.type==='end')await action(p,'end');
   else{
     if(m.type==='play')await action(p,'hand',m.i);
     else if(m.type==='skill')await action(p,'skill');
     else await action(p,'cell',m.from);
     await action(p,'cell',m.to);
   }
   await both(q=>q.waitForFunction(rev=>qa.fair.game?.rev>rev,rev,{timeout:7000}));
 }
 assert(n<480);
 const first=await state(a);
 assert.equal(first.phase,'done');assert.equal((await state(b)).winner,first.winner);
 await both(p=>p.waitForSelector('#fairDesk [data-f="again"]:visible'));await shot(b,'score');
 console.log('complete',n,first.round,first.winner);
 await action(a,'again');await both(p=>p.waitForFunction(()=>qa.fair.table.again[0]));
 assert.equal(await a.isEnabled('[data-f="again"]'),false);
 await action(b,'again');await both(p=>ready(p,'swap'));
 const second=await both(state);
 for(const [i,g] of second.entries()){check(i,g);assert.equal(g.first,1-first.first);assert.equal(g.rev,0)}
 await both(p=>action(p,'ready'));await both(p=>ready(p,'live'));
 await action(b,'concede');await action(b,'yes');await both(p=>ready(p,'done'));
 assert.equal((await state(a)).winner,0);await a.waitForSelector('#fairDesk .frMask');await a.click('#fairDesk .frMask [data-f=back]');
 await both(p=>p.waitForFunction(()=>!qa.fair.table&&!qa.fair.active&&qa.online.room.connected));
 assert.deepEqual(errors,[]);
 console.log('PASS private turns, rematch, alternating starter, concede, close');
}catch(e){
 for(let i=0;i<pages.length;i++)await shot(pages[i],'error'+i).catch(()=>{});
 throw e;
}finally{await close()}
