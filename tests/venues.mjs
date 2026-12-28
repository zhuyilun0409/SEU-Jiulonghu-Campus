import './chrome-shutdown.mjs';
// Run after npm run build: node tests/venues.mjs. Use --web after npm run build:web
// to exercise the packaged low-memory touch client on the local test server.
import {walkSpeed} from '../src/on-foot.js';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {server,testSite} from '../web/tests/server.mjs';
const web=process.argv.includes('--web');
const mobile=web||process.argv.includes('--mobile'),game=process.env.GAME||'output/九龙湖来信.html';
const base=process.env.SHOTS||'tests/venues/'+(mobile?'phone':process.env.HD==='1'?'hd':'desktop');
mkdirSync(base,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=metal']});
const p=await browser.newPage({offline:!web,isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:393,height:852}:{width:1536,height:864}});
const errors=[];
p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
p.on('console',e=>{if(e.type()==='error'){console.error(e.text().slice(0,440));errors.push(e.text())}});
const status=()=>p.evaluate(()=>[qa.state.interior,qa.foot.toArray(),qa.hall.action(qa.foot),academyLabel.textContent,restLabel.textContent,qa.world.colliders.len(),qa.seats.length,qa.renderer.info.memory]);
const click=id=>mobile?p.tap('#'+id):p.click('#'+id);
const key=(code,id)=>mobile?click(id):p.keyboard.press(code);
const wait=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
async function ready(){
  if(web){await click('startGame');await p.waitForFunction(()=>window.qa&&document.querySelector('#welcome').hidden,null,{timeout:85000})}
  await p.waitForFunction(()=>window.qa,null,{timeout:80000});
  await p.evaluate(()=>{qa.state.cycle=false;qa.state.hour=15.7});await wait();
}
async function room(id){
  await p.waitForFunction(id=>!qa.hall.busy&&(id?qa.state.interior?.id===id:!qa.hall.active),id,{timeout:12000});await wait();
}
async function shot(name){
  await p.waitForTimeout(260);
  const samples=await p.evaluate(async()=>{
    const c=document.createElement('canvas');c.width=96;c.height=64;
    const ctx=c.getContext('2d'),r=qa.renderer,render=r.render;
    await new Promise((res,rej)=>{
      const timeout=setTimeout(()=>{r.render=render;rej(Error('No rendered frame'))},6000);
      r.render=function(...args){render.apply(this,args);if(this.getRenderTarget())return;
        r.render=render;clearTimeout(timeout);ctx.drawImage(r.domElement,0,0,c.width,c.height);res()};
      dispatchEvent(new Event('resize'));
    });
    const data=ctx.getImageData(0,0,c.width,c.height).data;
    return new Set(data.filter((_,i)=>i%4===1)).size;
  });
  assert(samples>30,name+' blank');console.log(name,samples,JSON.stringify(await status()));
  await p.screenshot({path:base+'/'+name+'.jpg',quality:93,style:'#notice{visibility:hidden}'});
}
async function walk(yaw,meters){
  // A route may include water or a stepped aisle. Flat-ground running speed
  // underestimates the tick budget there. Still stop at the requested distance.
  const budget=Math.ceil((meters+1)*60/walkSpeed);
  await p.evaluate(([a,m,limit])=>{
    qa.state.yaw=a;qa.keys.add('KeyW');
    const x=qa.foot.x,z=qa.foot.z;
    for(let i=0;i<limit&&Math.hypot(qa.foot.x-x,qa.foot.z-z)<m-.17;i++)qa.tick();
    qa.keys.clear();for(let i=0;i<16;i++)qa.tick()},[yaw,meters,budget]);await wait();
}
async function use(action){
  await room((await status())[0]?.id);assert.equal((await status())[2],action);
  await p.waitForFunction(()=>!academyUse.hidden,null,{timeout:4000});await key('e','academyUse');
}
async function travel(search){
  await click('radar');await p.fill('#poiQuery',search);await p.locator('#places button:visible').first().click();await click('travel');await wait();
}
async function look(id,x,z,yaw,pitch=0,hour=15.7){
  await p.evaluate(([id,x,z,a,b,h])=>{qa.enterRoom(id,null,[x,z,a]);qa.state.pitch=b;qa.state.hour=h},[id,x,z,yaw,pitch,hour]);await wait();
}
async function library(){
  const count=(await status()).slice(5,7);
  await travel('图书馆南门');await shot('south');await use('library');await room('library');await shot('lobby');
  await walk(0,7.1);await walk(Math.PI/2,7.7);await use('libLoan');
  await p.getByRole('button',{name:'《窗前的九曲桥》',exact:true}).click();
  await p.getByRole('button',{name:'借阅本书'}).click();assert.equal(await p.evaluate(()=>qa.state.term.loan),0);
  await walk(-Math.PI/2,7.7);await walk(0,6.4);await use('libRise');await room('reading');await shot('centre');
  await walk(Math.PI/2,29.95);await shot('west');
  await key('e','rest');await p.waitForFunction(()=>qa.indoor.activity==='reading'&&qa.indoor.time>.9,null,{timeout:5000});
  await shot('book');await key('t','deskAlt');await p.waitForTimeout(640);await shot('pages');
  await key('e','rest');await p.waitForFunction(()=>!qa.indoor.activity);
  await p.evaluate(()=>document.querySelector('#save').click());await p.reload();await ready();await room('reading');
  assert.equal(await p.evaluate(()=>qa.state.term.loan),0);assert((await status())[1][0]<3487);
  await look('reading',-8.47,-7.22,0);await use('libShow');await shot('cinema');
  await look('reading',-13.92,1.7,1.23,-.09,17.74);await shot('sunset');
  await look('reading',-2.06,1.82,-2.32,-.1);await shot('desks');
  await look('reading',15.5,0,-Math.PI/2);await walk(-Math.PI/2,1.76);await use('libLower');await room('library');
  await walk(Math.PI,14.82);await use('libExit');await room(null);assert.deepEqual((await status()).slice(5,7),count);
}
async function pool(){
  const count=(await status()).slice(5,7);
  await travel('游泳馆正门');await shot('entrance');await use('pool');await room('pool');await shot('pool');
  const swimming=()=>p.evaluate(()=>qa.swim.active);
  await walk(0,6.5);assert(await swimming(),'entry');await shot('swim');
  await walk(Math.PI/2,.66);await walk(0,12.3);await shot('swimming');
  await walk(0,37.85);assert(!await swimming(),'north bank');assert((await status())[1][2]<-25);
  await look('pool',-15.42,11.7,-.94,.04,17.72);await shot('arches');
  await walk(-Math.PI/2,5.48);assert(await swimming(),'side entry');
  await walk(-Math.PI/2,24);assert(!await swimming(),'east bank');
  await look('pool',14.7,-9.2,2.08,.05,20.4);await shot('night');
  await walk(Math.PI/2,6.8);assert(await swimming(),'return entry');
  await p.evaluate(()=>document.querySelector('#save').click());await p.reload();await ready();await room('pool');
  assert(!await swimming());const [x,y,z]=(await status())[1];assert(Math.abs(x-3700)>12.5||Math.abs(z)>25);assert(y>0);
  await look('pool',0,29.25,Math.PI);await walk(Math.PI,2.1);await use('poolExit');await room(null);
  assert.deepEqual((await status()).slice(5,7),count);
}
async function nextScenes(){
  const count=(await status()).slice(5,7),half=Math.PI/2;
  const clear=async()=>{await room(null);assert.deepEqual((await status()).slice(5,7),count)};
  async function sit(activity,name){
    await p.waitForFunction(()=>!rest.hidden,null,{timeout:3500});await key('e','rest');
    await p.waitForFunction(a=>qa.indoor.activity===a&&qa.indoor.time>1.11,activity,{timeout:6000});
    await shot(name);await key('e','rest');await p.waitForFunction(()=>!qa.indoor.activity);
  }
  await travel('秉文书院');await shot('bw-door');await use('bingwen');await room('bingwen');await shot('bw-entry');
  await walk(0,4.01);await walk(half,5.21);await shot('bw-gallery');await walk(half,32.33);
  // Approach the north stools at z=4.984. Stopping at z≈3.46 straddles
  // the 1.55 m interaction boundary as the two builds settle after a turn.
  await walk(Math.PI,3.94);await shot('bw-tea');
  await sit('tea','bw-cup');await look('bingwen',10.38,.21,-.48,.034);await shot('bw-moon');
  await look('bingwen',-22.03,4.14,-2.01,-.073,16.65);await shot('bw-teahouse');
  await look('bingwen',15.5,4.33,Math.PI);await walk(Math.PI,2.16);await use('bingwenExit');await clear();
  await travel('桃园北食堂正门');await shot('food-door');await use('canteen');await room('canteen');await shot('food-entry');
  await walk(0,20.59);await shot('food-windows');await use('daily');
  await p.getByRole('button',{name:'番茄炒蛋',exact:true}).click();assert.equal(await p.evaluate(()=>qa.state.term.meal),'番茄炒蛋');
  await look('canteen',-9.64,3.43,-.26);await sit('meal','food-lunch');
  await look('canteen',-4.47,11.95,Math.PI);await use('returnTray');assert.equal(await p.evaluate(()=>qa.state.term.meal),null);
  await look('canteen',4.25,8.26,.39,-.078);await shot('food-table');
  await look('canteen',8,10.48,Math.PI);await walk(Math.PI,2.12);await use('upDining');await room('dining');await shot('food-upper');
  await look('dining',-13.26,7.46,1.25,.03,17.21);await shot('food-cafe');
  await look('dining',8,12.56,Math.PI);await use('downDining');await room('canteen');
  await look('canteen',-12,13.71,Math.PI);await use('diningExit');await clear();
  await travel('体育馆主馆南门');await shot('arena-door');await use('arena');await room('arena');await shot('arena-south');
  await walk(0,17.33);await shot('arena-court');await look('arena',-16.12,8.83,-.91,.14,18.46);await shot('arena-wide');
  await look('arena',-2.17,8.4,-.13,.187,16.24);await shot('arena-seu');
  await look('arena',-5.53,13.15,0);await key('e','rest');await p.waitForFunction(()=>rest.getAttribute('aria-pressed')==='true',null,{timeout:4100});await key('e','rest');
  await look('arena',0,17.6,Math.PI);await walk(Math.PI,2.59);await use('arenaExit');await clear();
}
async function fourthWalk(){
  const initial=(await status()).slice(5,7),half=Math.PI/2;
  async function arrive(name,id){
    await travel(name);await shot(id+'-porch');await use(id);await room(id);await shot(id+'-entry');
  }
  async function leave(action){await use(action);await room(null);assert.deepEqual((await status()).slice(5,7),initial)}
  async function sit(type,photo){
    await p.waitForFunction(()=>!rest.hidden,null,{timeout:3400});await key('e','rest');
    if(type)await p.waitForFunction(a=>qa.indoor.activity===a&&qa.indoor.time>1.2,type,{timeout:5300});
    else await p.waitForFunction(()=>rest.getAttribute('aria-pressed')==='true');
    await shot(photo);await key('e','rest');await p.waitForFunction(()=>!qa.indoor.activity);
  }
  const choose=s=>p.getByRole('button',{name:s,exact:true}).click();
  await arrive('焦廷标馆剧场入口','theatre');
  await walk(0,8.25);const a=(await status())[1];assert(a[1]>1.7&&a[1]<2.9);
  await p.evaluate(()=>document.querySelector('#save').click());await p.reload();await ready();await room('theatre');
  const b=(await status())[1];assert(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])<.16,'tier restore');
  await look('theatre',.643,5.77,0);await sit(null,'theatre-view');await look('theatre',0,5.7,0);await walk(0,17.42);await use('showCurtain');
  await p.waitForTimeout(1270);await look('theatre',0,-5.9,.099,.1);await shot('theatre-closed');
  await look('theatre',0,-11.52,0);await use('showCurtain');await walk(0,2.85);assert((await status())[1][1]>.74);
  await look('theatre',9,-11,0);await use('showLight');assert.equal(await p.evaluate(()=>qa.state.term.showMode),1);
  await look('theatre',-8.49,2.1,-.431,.12,18.3);await shot('theatre-gala');
  await look('theatre',0,-10.18,Math.PI);await walk(Math.PI,26.7);await leave('exitTheatre');
  await arrive('纪忠楼南门','lecture');await walk(0,3.13);await look('lecture',.566,4.04,0);await sit('study','class-study');
  await look('lecture',0,4.1,0);await walk(0,10.53);await walk(-half,2.37);await use('slide');
  assert.equal(await p.evaluate(()=>qa.state.term.slide),1);await look('lecture',-7.51,2.55,-.493,.111);await shot('class-board');
  await look('lecture',0,6.7,Math.PI);await walk(Math.PI,2.85);await leave('exitLectureHall');
  await arrive('湖滨餐厅入口','hubin');await walk(0,15.04);await use('lakeFlavour');await choose('牛肉面');
  await look('hubin',5.86,9,Math.PI);await use('returnTray');
  await look('hubin',-11.43,4.68,1.05,.02,17.78);await shot('hubin-lake');
  await look('hubin',-13.48,3.27,half,0,17.78);await sit('lakeCoffee','hubin-coffee');
  await look('hubin',0,11.04,Math.PI);await leave('exitHubin');
  await arrive('橘园超市入口','store');await walk(0,4.97);await walk(half,1.55);await use('shelf1');await choose('全麦吐司');
  await look('store',0,-6.33,0);await use('shelf4');await choose('鲜牛奶');
  await look('store',-4.65,2.12,.074);await shot('store-aisle');
  await p.evaluate(()=>document.querySelector('#save').click());await p.reload();await ready();await room('store');
  assert.deepEqual(await p.evaluate(()=>qa.state.term.basket),['全麦吐司','鲜牛奶']);
  await look('store',6.9,5,Math.PI);await use('checkout');await choose('确认结账');
  assert.equal(await p.evaluate(()=>qa.state.term.receipt.length),2);
  await look('store',0,7.95,Math.PI);await leave('exitStore');
}
try{
  const url=web?(await testSite())+'?mode=lite':pathToFileURL(resolve(game)).href;
  if(process.env.HD==='1')await p.addInitScript(()=>localStorage.setItem('jiulonghu-letters-v1.settings.v1','{"textures":1}'));
  await p.goto(url+'#qa');await ready();
  if(!process.argv.includes('--new')&&!process.argv.includes('--four')){
    if(!process.argv.includes('--pool'))await library();
    await pool();
  }
  if(!process.argv.includes('--pool')&&!process.argv.includes('--four'))await nextScenes();
  if(!process.argv.includes('--pool')&&!process.argv.includes('--new'))await fourthWalk();
  assert.deepEqual(errors,[]);console.log('PASS');
}catch(e){console.error(await status().catch(()=>''));await p.screenshot({path:base+'/error.jpg'}).catch(()=>{});throw e}
finally{if(web)server.close();await p.close();await browser.close()}
