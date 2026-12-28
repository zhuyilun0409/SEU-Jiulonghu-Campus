import './chrome-shutdown.mjs';
import {runSpeed} from '../src/on-foot.js';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const file=process.env.GAME||'output/九龙湖来信.html',mobile=process.argv.includes('--mobile'),direct=process.argv.includes('--direct');
const dir='tests/term/'+(mobile?'touch':file.includes('高清')?'hd':'desktop');
mkdirSync(dir,{recursive:true});
mkdirSync('.tmp',{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--enable-gpu','--use-angle=metal'],artifactsDir:resolve('.tmp')});
const p=await browser.newPage({viewport:mobile?{width:393,height:852}:{width:1536,height:864},offline:true,isMobile:mobile,hasTouch:mobile});
const errors=[];p.setDefaultTimeout(14500);
p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(-330));console.error(errors.at(-1))}});
const click=id=>mobile?p.tap(id):p.click(id);
const choice=text=>p.getByRole('button',{name:text,exact:true}).click();
const key=(code,id)=>mobile?click('#'+id):p.keyboard.press(code);
const next=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
const status=()=>p.evaluate(()=>[qa.foot.toArray().map(v=>+v.toFixed(2)),qa.state.interior?.id,qa.state.term,qa.hall.action(qa.foot),restLabel.innerText,deskLine.innerText]);
async function load(){
  await p.waitForFunction(()=>window.qa||document.querySelector('#boot')?.textContent.includes('失败'),null,{timeout:64000});
  await p.evaluate(()=>{if(!window.qa)throw Error(boot.textContent);qa.state.cycle=false;qa.state.hour=15.43});
  await next();assert.equal(await p.locator('#tr-launch').count(),0);
}
async function shot(name){
  await next();
  const pixels=await p.evaluate(async()=>{
    // A paused journal intentionally has no animation loop. Sample the next
    // presented frame inside render(), before WebGL clears its drawing buffer.
    const c=document.createElement('canvas');c.width=60;c.height=30;
    const ctx=c.getContext('2d'),r=qa.renderer,render=r.render;
    await new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>{r.render=render;reject(Error('no presented frame'))},7000);
      r.render=function(...args){
        render.apply(this,args);if(this.getRenderTarget())return;
        clearTimeout(timeout);r.render=render;
        ctx.drawImage(r.domElement,0,0,60,30);resolve();
      };
      dispatchEvent(new Event('resize'));
    });
    const d=ctx.getImageData(0,0,60,30).data;
    return new Set(d.filter((_,i)=>i%4===1)).size;
  });
  assert(pixels>18,`${name} blank ${pixels}`);
  await p.screenshot({path:`${dir}/${name}.jpg`,quality:94,style:'#notice{visibility:hidden}'});
  console.log(name,pixels);
}
async function room(id){
  await p.waitForFunction(id=>!qa.hall.busy&&(id==='academy'?qa.state.academy:!id?!qa.hall.active:qa.state.interior?.id===id),id);
  await next();
}
async function walk(a,m){
  await p.evaluate(([a,ticks])=>{
    qa.state.yaw=a;qa.keys.add('KeyW');for(let i=0;i<ticks;i++)qa.tick();
    qa.keys.clear();for(let i=0;i<15;i++)qa.tick();
  },[a,Math.round(m*60/runSpeed)]);await next();
}
async function use(act){
  await p.waitForFunction(()=>!qa.hall.busy&&!academyUse.hidden);assert.equal((await status())[3],act);
  await key('e','academyUse');
}
async function map(query){
  await click('#radar');await p.fill('#poiQuery',query);await p.locator('#places button:visible').first().click();await click('#travel');await next();
}
async function sit(type){
  await p.waitForFunction(()=>!rest.hidden);await key('e','rest');await p.waitForFunction(()=>qa.indoor.activity&&qa.indoor.time>.94);
  assert.equal(await p.evaluate(()=>qa.indoor.activity),type);
}
async function stand(){await key('e','rest');await p.waitForFunction(()=>!qa.indoor.activity);await next()}
const r=()=>key('r','deskAct'),t=()=>key('t','deskAlt');
async function course(i){
  await sit('lesson'+i);await shot('class-'+i);await r();await p.waitForFunction(()=>!deskAlt.hidden);
  if(i===0){await t();await p.waitForFunction(()=>deskVerb.textContent==='再答一次');await r();await next()}
  if(i===1)await t();else await r();
  await p.waitForFunction(()=>deskVerb.textContent==='发言中');await p.waitForTimeout(480);await shot('reply-'+i);
  await p.waitForFunction(()=>deskVerb.textContent==='记笔记');await p.waitForTimeout(1220);await shot('note-'+i);
  await p.waitForFunction(i=>qa.state.term.notes.includes(i),i);await stand();
}
try{
  await p.goto(pathToFileURL(resolve(file)).href+'#qa');await load();
  if(!direct){
    await key('j','quest');await shot('journal');await choice('前往迎新引导处');await next();await shot('welcome');
    await use('welcome');await choice('我是 JH01 班的松风');await choice('请带我过去');await next();
    assert.equal((await status())[2].stage,1);
  }else{
    await map('C310');await use('dorm');await room('corridor');await walk(-Math.PI/2,7.53);await use('locked');
    assert.equal((await status())[2].stage,0);await choice('前往健雄书院');await next();
  }
  await use('enter');await room('academy');await shot('academy');
  assert(await p.evaluate(()=>!!qa.hall.scene.getObjectByName('健雄书院 · JH01 报到席')));
  await walk(-Math.PI/2,3.51);await shot('desk');await use('mentor');await p.waitForSelector('#checkin');await shot('mentor');
  await click('#checkin');await shot('register');await choice('确认报到，领取钥匙');
  assert.equal((await status())[2].stage,2);assert(await p.evaluate(()=>!!qa.state.academy));
  await choice('前往桃八 C');await next();await shot('peach');await use('dorm');await room('corridor');await shot('corridor');
  await walk(-Math.PI/2,7.56);await p.evaluate(()=>{qa.state.yaw=0});await shot('door');await use('suite');await room('suite');await shot('suite');
  await use('unpack');await choice('把行李收进衣柜');await choice('先收拾一下书桌');await next();
  await click('#pause');await click('#save');await next();await p.reload();await load();await room('suite');
  assert.equal((await status())[2].stage,3);await walk(0,1.49);await sit('study');await shot('dorm-study');await stand();
  await walk(0,5.64);await shot('balcony');assert((await status())[0][2]<-3.5);
  await map('教一');await shot('building');await use('teaching');await room('teaching');await shot('hallway');
  await walk(0,2.73);await shot('lecture');await course(0);
  if(!direct){
    await walk(Math.PI,2.88);await walk(-Math.PI/2,4.49);await walk(0,2.61);await shot('seminar');await course(1);
    await walk(Math.PI,2.83);await walk(-Math.PI/2,3.26);await use('machine');await p.waitForFunction(()=>qa.indoor.time>1.97);await shot('coffee');await stand();
    await walk(Math.PI/2,11.51);await use('up');await room('exam');await walk(0,3.11);await shot('english');await course(2);
    await walk(Math.PI,4);await use('down');await room('teaching');
    await key('j','quest');await click('#notesTab');await shot('notes');await p.locator('#entry .course').first().click();await choice('带到书院复习');await next();
    await use('enter');await room('academy');await walk(-Math.PI/2,14.04);await walk(0,.69);await sit('study');
    await p.waitForFunction(()=>qa.state.term.reviewed.includes(0),null,{timeout:40000});await shot('review');await stand();
    await p.evaluate(()=>document.querySelector('#save').click());await p.reload();await load();await room('academy');
    assert.deepEqual((await status())[2].notes,[0,1,2]);assert.deepEqual((await status())[2].reviewed,[0]);
  }
  assert.deepEqual(errors,[]);console.log('PASS',dir,await status());
}catch(e){
  console.error('state',await status().catch(()=>null));await p.screenshot({path:dir+'/failure.jpg'});throw e;
}finally{await browser.close()}
