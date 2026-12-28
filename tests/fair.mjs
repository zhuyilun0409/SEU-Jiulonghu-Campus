import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';
const mobile=process.argv.includes('--mobile'),quick=process.argv.includes('--quick');
const folder=process.env.SHOTS||'.tmp/fair-'+(quick?'quick':mobile?'mobile':'desktop');
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const viewport=mobile?{width:390,height:844}:{width:1440,height:900};
const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,offline:quick||!mobile,reducedMotion:'reduce'});
p.setDefaultTimeout(12700);
const errors=[];
p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,350))});
const key=k=>p.keyboard.press(k),pause=m=>p.waitForTimeout(m);
const shot=async id=>{await pause(130);await p.screenshot({path:folder+'/'+id+'.jpg',quality:94,scale:'css'})};
const tap=sel=>mobile?p.tap(sel):p.click(sel);
const el=(key,i)=>'[data-f="'+key+'"]'+(i===undefined?'':'[data-i="'+i+'"]');
const go=(k,i)=>tap(el(k,i));
const game=()=>p.evaluate(()=>qa.fair.game);
const stat=()=>p.evaluate(()=>qa.fair.state.book);
const saved=()=>p.evaluate(()=>window.campusSave?JSON.parse(campusSave()).fair:JSON.parse(localStorage.getItem('jiulonghu.fair.offline.1')));
let address;
const boot=async()=>{
 const loc=quick||!mobile?pathToFileURL(resolve(process.env.GAME||'output/'+(quick?'百团大战':'九龙湖来信')+'.html')).href:address??=await testSite();
 if(p.url()===loc+'#qa')await p.reload({waitUntil:'domcontentloaded',timeout:76000});
 else await p.goto(loc+'#qa',{waitUntil:'domcontentloaded',timeout:76000});
 if(mobile&&!quick)await tap('#startGame');
 await p.waitForFunction(()=>window.qa?.fair&&!document.getElementById('boot'),null,{timeout:90000});
 if(quick)return;
 await pause(470);
 if(mobile){await tap('#pause');await tap('#openGallery')}else await key('Shift+o');
 await p.waitForSelector('#activityBook[open]');await p.fill('#gbQuery','百团');
 await tap('#gbList [data-game="fair"]');await shot('gallery');await tap('#gbLaunch');
 await p.waitForSelector('#fairDesk[open]');
};
const bounds=async(name,keys=[])=>{
 await pause(180);
 const issues=await p.evaluate(keys=>{
  const bad=[],root=document.getElementById('frRoot');
  for(const node of root.querySelectorAll('.frLane,.frPlate,.frNote,.frBtns,.frBoardBar,.frHeader,.frHall footer,.frLeader,.frFan,.frCard,.frActions,.frBoard,.frSignature,.frOpening,.frID,.frPopup>footer')){
   if(!node.clientHeight)continue;
   const r=node.getBoundingClientRect();
   if(r.top<-1||r.bottom>innerHeight+1||r.left<-1||r.right>innerWidth+1||node.scrollHeight>node.clientHeight+4||node.scrollWidth>node.clientWidth+4)
    bad.push([node.className,Math.round(r.top),Math.round(r.bottom),node.scrollHeight-node.clientHeight,node.scrollWidth-node.clientWidth]);
  }
  for(const key of keys){
    const b=root.querySelector('[data-f="'+key+'"]'),r=b?.getBoundingClientRect();
    if(!r||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push(key);
  }
  return bad;
 },keys);
 if(issues.length){await shot('fail-'+name);console.log(name,issues)}
 assert.deepEqual(issues,[],name);
};
async function sizeTest(name,keys){
 const layouts=mobile?[[375,667],[390,844],[844,390],[820,1180],[412,915]]:[[1440,900],[1280,720],[1024,768],[911,600],[800,600],[1366,768]];
 for(const [width,height] of layouts){
   await p.setViewportSize({width,height});await bounds(name+width,keys);
 }
 await p.setViewportSize(viewport);
}
const page=()=>p.evaluate(()=>qa.fair.state.page);
const waitGame=async fn=>p.waitForFunction(fn,null,{timeout:90000});
try{
 await boot();await sizeTest('menu',['deck','club','begin','drills']);await shot('hall');
 await go('club',2);await go('deck');await p.fill('#frQuery','快递');assert((await p.locator('.frEntry').count())>0);
 await p.fill('#frQuery','');await go('group',1);await shot('deck');
 await go('minus',18);assert(await p.isDisabled(el('store')));await go('group',2);await go('plus',36);
 await go('code');const code=await p.inputValue('#frCode');assert.equal(code.length,36);
 await p.fill('#frCode','BT1-0-invalid');await go('import');assert(await p.locator('#frCode').isVisible());
 await p.fill('#frCode',code);await go('import');await go('store');assert((await saved()).decks[2].includes(36));
 console.log('deck saved',code.length);
 await go('drills');await shot('drills');
 await go('puzzle',0);await go('hint');await go('clearSel');
 if(!mobile){
   const a=await p.locator(el('hand',0)).boundingBox(),b=await p.locator(el('cell',1)).boundingBox();
   await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();
   await p.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:10});await p.mouse.up();
   assert.equal((await game()).board[1].card,1);
 }else{await go('hand',0);await go('cell',1)}
 await go('undo');assert.equal((await game()).p[0].hand[0],1);
 for(let i=0;i<6;i++){
   if(i===5){await sizeTest('board',['undo','restart','hand','hint']);await shot('drill')}
   let steps=0;
   while((await game()).phase==='live'){
     assert(++steps<8);
     await go('hint');
     const advice=await p.evaluate(()=>qa.fair.state.advice);
     assert(advice&&advice.type!=='end');if(i===4&&steps===3)await shot('exchange');
     await go('cell',advice.to);
   }
   assert.equal((await game()).winner,0);
   await p.waitForSelector('.frMask');if(i===5)await shot('solved');
   await go(i===5?'home':'next');
 }
 assert.equal((await saved()).solved,63);
 console.log('six drills cleared');
 await go('mode',2);await p.selectOption('[data-select=other]','1');await go('begin');
 await shot('pass');assert.equal(await p.locator('.frFull').count(),0);
 await go('reveal');await go('ready');assert(await p.locator(el('reveal')).isVisible());
 await go('reveal');await go('ready');if(await p.isVisible(el('reveal')))await go('reveal');
 await go('end');assert.equal(await p.locator('.frCard').count(),0);assert.equal(await p.locator('#frFx > *').count(),0);
 await go('returnTable');await go('yes');
 await go('mode',1);await go('begin');await go('returnTable');assert((await saved()).held.cup);
 await go('records');await go('retire');await go('yes');assert.equal((await stat()).cup,null);
 await go('mode',0);await go('club',0);await p.selectOption('[data-select=level]','0');
 await go('begin');await go('suggest');await shot('swap');await go('ready');
 await waitGame(()=>qa.fair.phase==='live'&&qa.fair.game.turn===0);
 await go('hint');await shot('start');if(await p.isVisible(el('clearSel')))await go('clearSel');
 await go('returnTable');const held=(await saved()).held;assert(held);
 if(!quick){await go('close');await p.waitForFunction(()=>!qa.fair.active);assert(await p.evaluate(()=>qa.state.handset.recentGames.at(-1)==='fair'))}
 await boot();assert.deepEqual((await stat()).held,held);
 await go('resume');assert((await game()).rev===held.moves.length);await go('pace');await go('auto');
 await waitGame(()=>qa.fair.game.round>=4||qa.fair.phase==='done');
 await go('auto');await shot('mid');
 await go('logs');await shot('logs');await go('dismiss');await go('auto');
 await waitGame(()=>qa.fair.phase==='done');await p.waitForSelector('.frMask');
 const match=await game();await shot('score');console.log('finished',match.round,match.winner,match.rev);
 assert.equal((await saved()).held,null);
 await go('review');await go('step');await go('flip');await go('playback');await pause(1000);await go('playback');
 await p.evaluate(()=>{const el=document.getElementById('frProgress');el.value=el.max;el.dispatchEvent(new Event('change',{bubbles:true}))});
 assert.deepEqual(await game(),match);await shot('replay');
 await go('returnTable');await go('begin');await go('ready');await go('returnTable');if(!quick)await go('close');
 assert.deepEqual(errors,[]);console.log('PASS fair',quick?'standalone':mobile?'touch web':'offline',viewport);
}catch(e){await shot('error');console.log('page',await page().catch(()=>''),await p.locator('#frRoot').innerText().then(s=>s.slice(0,290)).catch(()=>''));throw e}
finally{await browser.close();if(server.listening)server.close()}
