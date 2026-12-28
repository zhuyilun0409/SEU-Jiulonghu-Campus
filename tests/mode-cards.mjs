import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import {testSite,server} from '../web/tests/server.mjs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';

const mobile=process.argv.includes('--mobile');
const dir='.tmp/mode-cards'+(mobile?'-touch':'-keyboard');
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},hasTouch:mobile,isMobile:mobile,
  deviceScaleFactor:mobile?2:1,serviceWorkers:'block',reducedMotion:'reduce'});
p.setDefaultTimeout(12000);
const errors=[];
p.on('pageerror',e=>errors.push(e.message.slice(0,148)));
const shot=k=>p.screenshot({path:dir+'/'+k+'.jpg',quality:95,scale:'css'});
const tap=s=>mobile?p.tap(s):p.click(s);
try{
  const page=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
  await p.goto(page+'#qa');
  if(mobile)await p.tap('#startGame');
  await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:90000});

  await tap('#pause');await tap('#partyMenu');
  const sizes=[[1440,900],[1024,768],[960,480],[844,390],[780,368],[740,328],[667,375],[568,320],[540,322],[540,320],[780,355],[844,320],[420,780],[390,844],[320,568],[768,1024]];
  const bugs=[];
  // Reserve space for a real score line, including a three-digit pair record.
  await p.evaluate(()=>{
    qa.state.together??={};
    qa.state.together['party:basket']={played:350,wins:[162,188],last:1};
  });
  for (const [width,height] of sizes) {
    await p.setViewportSize({width,height});
    for (const mode of ['hide','race','cup','duel','basket','rush']) {
      const selector='#cupSetup [data-mode='+mode+']';
      await tap(selector);
      const check=await p.evaluate(sel=>{
        const inView=e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height>0};
        const issue=[];
        const selected=document.querySelector(sel),box=document.getElementById('cupBoard');
        if(selected.getAttribute('aria-pressed')!=='true')issue.push('selection');
        if(box.scrollWidth>box.clientWidth+1)issue.push(['wide',box.scrollWidth,box.clientWidth]);
        for (const e of document.querySelectorAll('#cupSetup [data-mode],.cupPosters strong,.cupPosters small,.cupPair b,#cupSetup .cupChoice button,#cupGo')) {
          if (!inView(e))continue;
          if(e.scrollWidth>e.clientWidth+1)issue.push([e.nodeName,e.textContent.trim().slice(-9),e.scrollWidth-e.clientWidth]);
          if(e.matches('strong,b')){
            const r=document.createRange();r.selectNodeContents(e);
            if(r.getClientRects().length>1)issue.push(['wrap',e.textContent]);
          }
          const minHeight=e.closest('#cupBasketOptions')?36:33;
          if(e.tagName==='BUTTON'&&e.offsetHeight<minHeight)issue.push(['touch',e.textContent.slice(-8),e.offsetHeight]);
        }
        return {issue,overflow:box.scrollHeight-box.clientHeight};
      },selector);
      if(check.issue.length)bugs.push([width,height,mode,...check.issue]);
      if(mode==='basket'&&width>=540&&height<=380){
        await tap('[data-basket-type=pair]');
        const pair=await p.evaluate(()=>{
          const rect=s=>document.querySelector(s).getBoundingClientRect();
          const board=document.getElementById('cupBoard'),best=rect('#cupBest');
          return {
            note:document.getElementById('cupBest').innerText,
            overlap:best.left<rect('.cupHeading>div').right||best.right>rect('.cupHeading button').left,
            overflow:board.scrollHeight-board.clientHeight,
            footer:rect('#cupGo').bottom<=rect('#cupBoard').bottom
          };
        });
        if(!pair.note.includes('350')||pair.overlap||pair.overflow>1||!pair.footer)bugs.push([width,height,'pair',pair]);
        await p.locator('#cupGo').click({trial:true,timeout:2800});
        await tap('[data-basket-type=practice]');
      }
      if(mode==='rush'||mode==='basket') {
        await p.evaluate(()=>document.getElementById('cupBoard').scrollTop=0);
        await shot(mode+width);
      }
      if(check.overflow>6&&mode==='rush')console.log('scroll',width,height,check.overflow);
      if(mode==='rush')await p.locator('#cupGo').click({trial:true,timeout:2800});
    }
  }
  if(bugs.length)console.log('first at each width',JSON.stringify(bugs.filter((b,i)=>!i||bugs[i-1][0]!==b[0])));
  assert.equal(bugs.length,0);
  assert.deepEqual(errors,[]);
  console.log('PASS',sizes.length*6,'menu configurations checked');
}finally{await p.close();await browser.close();if(server.listening)server.close()}
