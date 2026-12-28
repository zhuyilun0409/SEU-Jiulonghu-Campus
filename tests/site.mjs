import './chrome-shutdown.mjs';
// End-to-end test of the two deployment artifacts in disposable game profiles.
import {strict as assert} from 'node:assert';
import {once} from 'node:events';
import {mkdirSync} from 'node:fs';
import {createServer} from 'node:http';
import {chromium} from 'playwright-core';
import {roomService} from '../server/room.mjs';
import {staticFiles,sameSite} from '../server/static.mjs';
import {flags} from '../src/online/protocol.js';

const out=process.env.SHOTS||'.tmp/site-tests';
mkdirSync(out,{recursive:true});
const errors=[],args=['--enable-gpu','--disable-renderer-backgrounding','--disable-background-timer-throttling'];
if(process.platform==='darwin')args.push('--use-angle=metal');
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args});
const pages=new Set(),urls=new Map();
const snap=(p,name)=>p.screenshot({path:out+'/'+name+'.jpg',quality:88,scale:'css',timeout:12000});
const sitename=process.env.CAMPUS_SITE;
const mode=process.argv[2]||(sitename?'single':'both');
async function create(base,mobile=false,hash='#title-qa'){
  const p=await browser.newPage(mobile?{viewport:{width:844,height:390},isMobile:true,hasTouch:true,
    userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 MicroMessenger/8.0'}:
    {viewport:{width:1250,height:768},reducedMotion:'reduce'});
  pages.add(p);p.on('close',()=>pages.delete(p));urls.set(p,[]);
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,430))});
  p.on('request',r=>{
    const url=new URL(r.url());
    if(!['http:','https:'].includes(url.protocol))return;
    // The edge may inject a metrics beacon on hosted HTML. All actual
    // campus assets must remain on the game origin, including on preview.
    if(sitename&&url.origin==='https://static.cloudflareinsights.com'&&
      r.resourceType()==='script'&&url.pathname.startsWith('/beacon.min.js'))return;
    if(url.origin!==new URL(base).origin){
      errors.push('Unexpected origin '+url.origin+' '+url.pathname.slice(0,56));return;
    }
    urls.get(p).push(url.pathname);
  });
  p.on('console',x=>{if(x.type()==='error')console.log('game:',x.text().slice(0,330))});
  p.on('websocket',s=>assert.equal(s.url(),new URL('/rooms',base).href.replace(/^http/,'ws')));
  p.setDefaultTimeout(35000);
  await p.goto(base+hash,{waitUntil:'domcontentloaded',timeout:80000});
  if(!mobile){
    await p.waitForSelector(hash==='#title-qa'?'#create':'#nickname');
    await p.waitForFunction(()=>{
      const menu=document.getElementById('titleScreen')?.shadowRoot?.getElementById('scenery');
      return menu?.complete&&menu.naturalWidth>0;
    });
    await p.evaluate(()=>document.fonts.ready);
    assert(!urls.get(p).some(x=>x.endsWith('.bin')),'title should load before the world');
  }
  return p;
}
async function ready(p){
  await p.waitForFunction(()=>!!window.qa&&!document.getElementById('titleScreen')||
    document.getElementById('boot')?.innerText.includes('失败')||
    document.getElementById('titleScreen')?.shadowRoot?.getElementById('roomProblem')?.innerText,
    null,{timeout:150000});
  const status=await p.evaluate(()=>window.qa?{position:qa.foot.z,online:!!qa.online,gl:qa.renderer.getContext().getError()}:
    document.getElementById('boot')?.innerText+' / '+document.getElementById('titleScreen')?.shadowRoot?.getElementById('roomProblem')?.innerText);
  assert.equal(status.gl,0,JSON.stringify(status));
  assert(status.position<-625);
  return status;
}
// The game is imported from a blob. The desktop title can work even when
// images referenced by the in-game gallery cannot resolve from that URL.
async function checkArtwork(p,touch){
  const tap=selector=>touch?p.tap(selector):p.click(selector);
  if(touch){await tap('#pause');await tap('#openGallery')}
  else await p.keyboard.press('Shift+o');
  await p.waitForSelector('#activityBook[open]');
  const cards=await p.locator('#gbList img').evaluateAll(async images=>{
    for(const img of images)img.loading='eager';
    await Promise.all(images.map(img=>img.decode()));
    return images.every(img=>img.naturalWidth>0)&&images.length;
  });
  assert(cards>=28,'missing activity covers: '+cards);
  await p.fill('#gbQuery','百团');
  await tap('#gbList [data-game="fair"]');await tap('#gbLaunch');
  await p.waitForSelector('#fairDesk[open]');
  const ok=await p.locator('#fairDesk').evaluate(async root=>{
    const style=getComputedStyle(root);
    const atlases=Array.from({length:8},(_,i)=>{
      const img=new Image();
      const value=style.getPropertyValue('--sheet'+i).trim();
      if(!value.startsWith('url("'))throw Error('missing atlas '+i);
      img.src=value.slice(5,-2);
      return img;
    });
    await Promise.all(atlases.map(img=>img.decode()));
    return atlases.every(img=>img.naturalWidth>0);
  });
  assert(ok);
  await snap(p,touch?'mobile-fair':'desktop-fair');
  console.log('PASS',touch?'mobile':'desktop',cards,'activity covers and 8 card atlases');
}
async function solo(base,hasRooms){
  const p=await create(base);
  assert.equal(await p.isVisible('#online'),hasRooms);
  await snap(p,'title');
  await p.click('#create');await p.fill('#studentName','北门来客');await p.click('#begin');
  assert.equal((await ready(p)).online,false);
  await snap(p,'north');
  await checkArtwork(p,false);
  assert(!urls.get(p).some(x=>x.includes('/packs/')));
  await p.reload();await p.waitForSelector('#resume');
  await p.close();
  console.log('PASS desktop title, new solo game, render at north gate, local resume');
  const phone=await create(base,true,'#qa');
  await phone.waitForSelector('#startGame');
  assert.equal(new URL(phone.url()).pathname,'/mobile/');
  assert(!urls.get(phone).some(x=>x.startsWith('/data/')));
  await phone.tap('#startGame');
  await phone.waitForFunction(()=>document.querySelector('#oops')?.open||
    (window.qa&&document.getElementById('welcome').hidden),null,{timeout:120000});
  assert(await phone.evaluate(()=>!!window.qa&&qa.renderer.getContext().getError()===0));
  await snap(phone,'mobile');await checkArtwork(phone,true);await phone.close();
  console.log('PASS mobile redirect, WebView touch controls, WebGL render');
}
async function pair(base){
  const a=await create(base);
  await a.click('#online');assert(!await a.isVisible('#roomAddress'));
  await a.fill('#nickname','江南');await a.click('#roomGo');
  assert((await ready(a)).online);
  const invite=await a.evaluate(()=>qa.online.room.invite);
  assert(invite.startsWith(new URL(base).origin+'/#'));
  const b=await create(base,false,new URL(invite).hash);
  assert.equal(await b.inputValue('#invitation'),new URL(invite).hash.slice(1).replace('-',''));
  assert.equal(new URL(b.url()).hash,'');
  await b.evaluate(()=>history.replaceState(null,'','#title-qa'));
  await b.fill('#nickname','今雨');await b.click('#roomGo');
  assert((await ready(b)).online);
  const both=[a,b];
  for(const p of both)await p.waitForFunction(()=>[...qa.online.tracks.values()][0]?.root.visible);
  console.log('PASS invitation and 2 rendered players');
  await snap(a,'pair');
  await b.keyboard.press('Enter');await b.fill('#roomInput','九曲桥见！');await b.press('#roomInput','Enter');
  await a.waitForFunction(()=>document.getElementById('roomHistory').textContent.includes('九曲桥见！'));
  await b.keyboard.press('Escape');await b.keyboard.press('k');
  await a.waitForFunction(flag=>[...qa.online.room.players.values()][0]?.p[5]&flag,flags.skate);
  const z=await b.evaluate(()=>qa.foot.z);
  await b.keyboard.down('w');
  try{await a.waitForFunction(old=>Math.abs([...qa.online.room.players.values()][0]?.p[2]-old)>.6,z)}
  finally{await b.keyboard.up('w')}
  for(const p of both)assert(await p.evaluate(()=>window.campusSave()===null));
  await b.close();await a.waitForFunction(()=>qa.online.tracks.size===0&&!qa.online.room.players.size);
  await a.close();console.log('PASS chat, skating, motion, save isolation and exit');
}

let hub,http;
try{
  if(mode==='single'||mode==='both'){
    let base=sitename;
    if(!base){
      http=createServer(staticFiles('output/site'));http.listen(0,'127.0.0.1');await once(http,'listening');
      base='http://127.0.0.1:'+http.address().port+'/';
    }
    await solo(base,false);
  }
  if(mode==='rooms'||mode==='both'){
    let base=sitename;
    if(!base){
      hub=roomService({serve:staticFiles('output/site-rooms/public'),acceptUpgrade:sameSite});
      base='http://127.0.0.1:'+(await hub.listen()).port+'/';
    }
    if(mode==='rooms')await solo(base,true);
    await pair(base);
  }
  assert.deepEqual(errors,[]);
}catch(e){
  for(const [i,p] of [...pages].entries()){
    console.log('state',await p.evaluate(()=>[document.getElementById('boot')?.innerText?.slice(0,160),
      document.getElementById('titleScreen')?.shadowRoot?.getElementById('waiting')?.innerText?.slice(0,120),
      document.querySelector('#oops')?.innerText?.slice(0,160),window.qa?.foot.toArray()]).catch(()=>[]));
    await snap(p,'failed-'+i).catch(()=>{});
  }
  throw e;
}finally{await browser.close();http?.close();await hub?.close()}
