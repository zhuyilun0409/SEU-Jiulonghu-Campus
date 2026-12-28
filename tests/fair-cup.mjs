import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {roster,starter} from '../src/fair/cards.js';
import {choose} from '../src/fair/bot.js';
import {deal,act} from '../src/fair/model.js';
import {difficulties,tournament} from '../src/fair/record.js';
// Find winnable deals using the actual auto-player for both seats. Reproduce
// the same random draws in a fresh, isolated browser using the game's buttons.
const bracketSeed=8017,team=roster(0),bracket=tournament(team,bracketSeed);
const results=bracket.order.map((c,i)=>{
 const rival=roster(c,starter(c,i>=2));
 for(let n=0;n<100;n++){
   const seed=83751*n+1237;
   const g=deal(team,rival,seed);
   for(const s of [1,0])act(g,s,choose(g,s,difficulties[i]));
   while(g.phase==='live')assert(act(g,g.turn,choose(g,g.turn,g.turn?difficulties[i]:1)));
   if(g.winner===0&&g.rev<115)return {seed,rev:g.rev,round:g.round};
 }
 throw Error('No deal');
});
const dir='.tmp/fair-cup';mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true});
const p=await browser.newPage({viewport:{width:1280,height:760},offline:true,reducedMotion:'reduce'});
const errors=[];p.on('pageerror',e=>errors.push(e.message));
const press=k=>p.click('[data-f="'+k+'"]');
const image=k=>p.screenshot({path:dir+'/'+k+'.jpg',quality:94});
const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('jiulonghu.fair.offline.1')));
try{
 await p.goto(pathToFileURL(resolve(process.env.GAME||'output/百团大战.html')).href+'#qa');
 await p.clock.install();
 const at=Date.now()+550;await p.clock.pauseAt(new Date(at));
 const pick=async(stage,key)=>p.evaluate(({stage,key,deal,bracket})=>{
   const rnd=Math.random;
   let n=0;
   try{
     Math.random=()=>((n++?bracket:deal)>>>0)/4294967296;
     document.querySelector('[data-f="'+key+'"]').click();
   }finally{Math.random=rnd}
   if(qa.fair.state.record.seed!==deal||qa.fair.state.book.cup.stage!==stage)throw Error('deal');
 },{stage,key,deal:results[stage].seed,bracket:bracketSeed});
 await p.click('[data-f=mode][data-i="1"]');
 for(let stage=0;stage<4;stage++){
   await pick(stage,stage?'again':'begin');
   await press('suggest');await press('ready');await press('auto');
   for(let j=0;j<125;j++){
     if(await p.evaluate(()=>qa.fair.game.phase==='done'))break;
     await p.clock.runFor(1310);
   }
   await p.clock.runFor(950);
   const s=await saved();
   assert.equal(s.last.moves.length,results[stage].rev);
   assert.equal(s.won[0],stage+1);
   if(stage!==3){assert.equal(s.cup.stage,stage+1);assert.equal(s.cup.lost,0)}
   assert(await p.isVisible('.frMask'));
   assert.equal(await p.locator('#frFx > *').count(),0,'No damage labels above the result');
   await image('round'+(stage+1));
 }
 const r=await saved();
 assert.deepEqual(r.cups,[1,0,0,0]);assert.equal(r.cup,null);
 await press('review');await press('first');await press('playback');
 await p.clock.runFor(3600);await press('playback');await press('returnTable');
 const after=await saved();assert.deepEqual(after,r);
 assert.deepEqual(errors,[]);
 console.log('PASS full tournament, champion and read-only replay',results);
}catch(e){await image('failure');console.error(errors);throw e}
finally{await browser.close()}
