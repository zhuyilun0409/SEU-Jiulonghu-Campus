import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync,writeFileSync} from 'node:fs';
import {testSite,server} from '../web/tests/server.mjs';
import {total} from '../src/duel/trials/course.js';

const mobile=process.argv.includes('--mobile'),mode=mobile?'touch':'desktop';
const folder=process.env.SHOTS||'.tmp/trial-ui';
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
  args:process.platform==='darwin'?['--use-angle=metal','--enable-gpu']:['--enable-gpu']});
const ctx=await browser.newContext({offline:!mobile,serviceWorkers:'block',acceptDownloads:false,
  viewport:mobile?{width:390,height:844}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile});
const p=await ctx.newPage(),errors=[],cdp=mobile?await ctx.newCDPSession(p):null;
p.on('pageerror',e=>errors.push(e.message));
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))});
p.setDefaultTimeout(15000);
const tap=s=>mobile?p.tap(s):p.click(s);
const key=code=>p.keyboard.press(code);
const wait=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))));
const view=v=>p.waitForFunction(v=>duelSession.open&&duelSession.dataset.view===v,v);
const shot=async id=>{
  await wait();
  await p.screenshot({path:folder+'/'+mode+'-'+id+'.jpg',quality:95,style:'#notice{visibility:hidden}',scale:'css'});
};

const full=process.argv.includes('--full'),concede=process.argv.includes('--concede');
const stored=()=>p.evaluate(()=>JSON.parse(campusSave()).trials);
const draft=()=>view('trial');
const ready=()=>p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:81000});
const start=async()=>{
 if(mobile)await tap('#quickDuel');else await key('z');
 await view('setup');await p.waitForSelector('#trialMenu:enabled');
};
const phone=async()=>{
 if(mobile)await tap('#handsetToggle');else await key('n');
 await tap('[data-do="leisure:all"]');await tap('[data-do="trial"]');await draft();
};
const layout=async ()=>{
 await wait();
 const issues=await p.evaluate(()=>{
   const out=[];
   if(trialScreen.scrollWidth>trialScreen.clientWidth+1)out.push('screen scroll width');
   for(const b of trialScreen.querySelectorAll('button, input, #trId,#trTips,.tr-chip,.tr-copy')){
     if(!b.offsetWidth)continue;
     const r=b.getBoundingClientRect();
     if(r.left<-.5||r.right>innerWidth+.5)out.push([b.id,r.x,r.right,innerWidth]);
     if(b.scrollWidth>b.clientWidth+2)out.push([b.id||b.className,b.innerText.slice(0,26),b.scrollWidth,b.clientWidth]);
   }
   return out;
 });
 assert.deepEqual(issues,[]);
};
const leg=async n=>{
 const start=Date.now();let flip=false,snapped=false,calls=0;
 while(Date.now()-start<84000){
   const q=await p.evaluate(()=>{
     const g=qa.duel.game,[a,b]=g.fighters;
     if(duelSession.dataset.view!=='play')return 'ended';
     const echo=g.bolts.some(s=>s.echo);
     let cmd=-1;
     if(g.stage==='live'&&!g.freeze&&!a.action&&!a.step&&!a.recovery){
       if(a.lock){
         if(a.traits.ids.includes('shed')&&!a.traits.escape&&!a.cd[4])cmd=4;
       }else{
         const threat=g.bolts.find(q=>q.from===1&&q.due-g.tick<17&&q.slot);
         if(threat&&!a.cd[4]&&!a.anchor)cmd=4;
         else if(!a.cd[1]&&!b.lock&&!b.resist&&!b.phase&&!b.reflect)cmd=1;
         else if(!a.cd[2]&&!b.phase&&!b.reflect)cmd=2;
         else if(!a.cd[3]&&!a.jam)cmd=3;
         else if(!a.cd[0]&&a.palms&&(b.action?.slot||a.cd[1]>55&&a.cd[2]>55))cmd=0;
       }
     }
     return [cmd,echo,g.tick];
   });
   calls++;
   if(q==='ended')break;
   const [i,echo]=q;
   if(i!==-1&&!concede){
     // Hold the first bind for the physics rival's opening dash. On a retry
     // change the timing instead of walking into the same counter twice.
     if(!mobile&&n>=4&&q[2]<(n===4?7:17)){await p.waitForTimeout(42);continue}
     if(i===4)flip=!flip;
     if(mobile)await tap('[data-duel-key="'+i+'"]'+(i===4?'[data-side="'+(flip?1:-1)+'"]':''));
     else await key(i===4?flip?'d':'a':i===0?'j':String(i));
   }
   if(!snapped&&echo){await shot('field-'+n);snapped=true}
   await p.waitForTimeout(59);
 }
 await draft();await layout();await shot('result-'+n);
 const data=await stored(),r=data.pending||data.last;
 assert.equal(r.history.length,n);assert.equal(r.code,'000003');
 const report=r.history.at(-1);
 console.log('fight',n,calls,report.film?.clock,report.hp,report.enemy,report.film?.keys.length,r.picks);
};
const film=async(selector,more=false)=>{
 const before=await stored();
 const at=()=>p.evaluate(()=>qa.duel.game.clock);
 await tap(selector);await view('film');await tap('#dfGo');
 await wait();
 const stopped=await at();await p.waitForTimeout(155);assert.equal(await at(),stopped);
 const max=await p.evaluate(()=>+dfBar.max);
 const seek=t=>p.evaluate(t=>{dfBar.value=t;dfBar.dispatchEvent(new Event('input'))},t);
 await seek(Math.round(max*.42));await wait();const a=await at();
 assert.equal(a,Math.round(max*.42));await tap('#dfNext');assert(await at()>a);
 await tap('#dfPrev');await wait();await tap('#dfSpeed');
 assert.equal(await p.innerText('#dfSpeed'),'1.5×');
 if(more){
   await shot('film');
   await tap('#dfLens');await wait();await shot('side');
   const base=p.viewportSize();
   for(const [width,height] of mobile?[[320,568],[568,320],[844,390]]:[[1120,790],[900,650]]){
     await p.setViewportSize({width,height});await wait();
     const issues=await p.evaluate(()=>[...duelViewer.querySelectorAll('button, input, .df-info')].filter(b=>{
       const r=b.getBoundingClientRect();
       return r.x<-.5||r.right>innerWidth+.5||r.y<-.5||r.bottom>innerHeight+.5||b.scrollWidth>b.clientWidth+2;
     }).map(b=>[b.id,b.scrollWidth,b.clientWidth]));
     assert.deepEqual(issues,[]);
     if(height===320)await shot('short');
   }
   await p.setViewportSize(base);await wait();
   const frame=await at();
   await tap('#dfFreeze');await p.waitForSelector('#freezeCam[open] #fcPrint:visible');
   await shot('freeze');await tap('#fcClose');await view('film');await wait();
   assert.equal(await at(),frame);
   await tap('#dfLens');await wait();await shot('reverse');
   await tap('#dfClean');await wait();await shot('clean');
   await tap('#duelViewer');await p.waitForSelector('#dfGo:visible');
   if(!mobile){await key('.');assert.equal(await at(),frame+1);await key(',');assert.equal(await at(),frame)}
 }
 await seek(max-3);await tap('#dfGo');
 await p.waitForFunction(()=>dfGo.textContent==='重播');assert.equal(await at(),max);
 await tap('#dfGo');await wait();assert(await at()<max);
 if(mobile)await tap('#dfExit');else await key('Escape');
 await draft();await wait();assert.deepEqual(await stored(),before);
};
try{
 const url=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
 await p.goto(url+'#qa',{waitUntil:'domcontentloaded',timeout:85000});
 if(mobile)await tap('#startGame');
 await ready();
 const ordinary=await p.evaluate(()=>qa.state.duel.record);
 await start();await tap('[data-duel-category=campus]');await tap('[data-duel-power=math]');
 await tap('#trialMenu');await draft();await layout();
 await p.fill('#trNumber','12X');await tap('#trUse');assert(await p.isVisible('#trNote'));
 await p.fill('#trNumber','000003');
 if(mobile)await tap('#trUse');else await key('Enter');
 await shot('start');assert(await p.isVisible('[data-tr-card="echo"]'));
 const initial=p.viewportSize();
 for(const [width,height] of mobile?[[320,568],[568,320],[844,390],[390,844]]:[[900,650],[1366,768],[1280,720],[1440,900]]){
    await p.setViewportSize({width,height});await layout();
 }
 await p.setViewportSize(initial);await tap('#trSwap');
 assert(await p.isDisabled('#trSwap'));assert.equal((await stored()).pending.redraw,0);
 await tap('#trAbandon');await tap('#trKeep');assert((await stored()).pending);
 await tap('#trAbandon');await tap('#trDiscard');assert.equal((await stored()).pending,null);
 await p.fill('#trNumber','000003');await tap('#trUse');
 if(mobile){await tap('[data-tr-card="echo"]');await tap('#trBegin')}else{await key('1');await key('Enter')}
 await view('play');await tap('#duelPause');await view('pause');await shot('pause');
 assert.match(await p.innerText('#trPaused'),/回声/);
 await tap('#duelPaused [data-duel-close]');await p.waitForFunction(()=>!qa.duel.active);await wait();
 const snapshot=await stored();assert.deepEqual(snapshot.pending.picks,['echo']);
 await p.reload({waitUntil:'domcontentloaded',timeout:69900});
 if(mobile)await tap('#startGame');
 await ready();await phone();await shot('resume');await layout();
 assert.deepEqual(await stored(),snapshot);assert(await p.isHidden('#trCards'));
 await tap('#trBegin');await view('play');await leg(1);
 const first=(await stored()).pending;
 assert.equal(first.history[0].won,!concede);
 if(!concede)assert(first.history[0].triggers>=1);
 await film('#trWatch',true);
 if(concede){
   assert(await p.isHidden('#trCards'));
   await tap('#trBegin');await view('play');await leg(2);
   await p.waitForSelector('#trResult:visible');
   const lost=await stored();
   assert.equal(lost.pending,null);assert.equal(lost.clears,0);assert.equal(lost.runs,1);
   assert.deepEqual(lost.last.history.map(h=>h.won),[false,false]);
   await film('[data-tr-watch="1"]');await film('[data-tr-watch="0"]');
   assert.deepEqual(await stored(),lost);
   await tap('#trReplay');assert(await p.isVisible('[data-tr-card=echo]'));
 }
 if(full){
   for(let attempt=2;attempt<=5;attempt++){
     const {pending}=await stored();if(!pending)break;
     if(await p.isVisible('#trCards')){
       const n=pending.picks.length;
       if(n===3)await tap('#trSwap');
       await tap('[data-tr-card="'+['echo','weave','bud','return'][n]+'"]');
     }
     await tap('#trBegin');await view('play');await leg(attempt);
   }
   await p.waitForSelector('#trResult:visible');
   const book=await stored();assert.equal(book.runs,1);
   assert.equal(book.best[0],total(book.last));assert.equal(book.depth,4);
   assert(book.heroes.includes('math'));assert.equal(book.clears,1);
   if(process.env.EXPORT_DUEL)writeFileSync(folder+'/'+mode+'-duel.json',JSON.stringify(book));
   await film('[data-tr-watch="3"]');
   await tap('#trReplay');assert.equal(await p.inputValue('#trNumber'),'000003');
   assert(await p.isVisible('[data-tr-card=echo]'));
   await tap('#trLast');await p.waitForSelector('#trResult:visible');await film('[data-tr-watch="0"]');
   await tap('#trReplay');
 }
 await tap('#trSetup');await view('setup');await tap('#duelStart');await view('play');
 assert(await p.isHidden('#trRack'));assert(!await p.evaluate(()=>qa.duel.game.trial));
 await tap('#duelPause');await tap('#duelPaused [data-duel-close]');
 assert.deepEqual(await p.evaluate(()=>qa.state.duel.record),ordinary);
 assert.deepEqual(errors,[]);
 console.log('PASS',mode,'challenge codes, saved choices, return, live combat, summary, unaffected normal duels',full);
}catch(e){await shot('error').catch(()=>{});console.log('page errors',errors);throw e}
finally{await browser.close();if(server.listening)server.close()}
