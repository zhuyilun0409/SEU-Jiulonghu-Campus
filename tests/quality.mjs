// Real desktop build. Use a disposable browser profile; never open a student file on disk.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {mkdirSync,copyFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const folder=resolve(process.env.SHOTS||'.tmp/quality');
mkdirSync(folder,{recursive:true});
const game=resolve(process.env.GAME||'output/九龙湖来信.html');
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const config='jiulonghu-letters-v1.settings.v1';
const errors=[];
async function fresh(path,suffix='#qa',proxy=false){
 const p=await browser.newPage({offline:true,viewport:{width:1440,height:900},reducedMotion:'reduce'});
 const reads=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,220))});
 p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load resource')){errors.push(m.text().slice(-280));console.error(errors.at(-1))}});
 p.on('request',r=>{
   if(/^https?:/.test(r.url()))errors.push('External request');
   if(r.url().includes('/packs/pbr/'))reads.push(r.url());
 });
 if(proxy)await p.addInitScript(()=>{
   const read=WebGL2RenderingContext.prototype.getExtension;
   WebGL2RenderingContext.prototype.getExtension=function(key){return key==='WEBGL_compressed_texture_astc'?null:read.call(this,key)};
 });
 await p.goto(pathToFileURL(path).href+suffix,{timeout:80000});
 return {p,reads};
}
const shot=async(p,n,scene=false)=>{
 await p.mouse.move(3,3);
 await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
 await p.screenshot({path:folder+'/'+n+'.jpg',quality:96,
  style:scene?'#notice{visibility:hidden!important}':''});
};
const wait=(p,fn,data)=>p.waitForFunction(fn,data,{timeout:75000});
const ready=p=>wait(p,()=>window.qa&&!document.getElementById('boot'));
const stats=p=>p.evaluate(()=>qa.hd.stats());
const set=(p,k,v)=>p.evaluate(([k,v])=>{
 const sel=document.getElementById(k);sel.value=v;sel.dispatchEvent(new Event('change'));
},[k,String(v)]);
const settled=(p,on)=>wait(p,on=>qa.hd.ready&&qa.hd.enabled===on&&qa.hd.active===on,on);
const pick=(p,k,v)=>p.click('[data-option="'+k+'"][data-value="'+v+'"]');
async function visit(p,i){
 await p.evaluate(i=>{qa.visit(i);qa.state.cycle=false;qa.state.hour=15.5},i);
 await p.waitForTimeout(410);
}
try{
 const {p,reads}=await fresh(game,'#title-qa');
 await p.waitForSelector('#create');await shot(p,'home');
 await p.click('#settings');await p.click('#displayTab');await pick(p,'textures',1);
 assert.equal(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).textures,config),1);
 await shot(p,'settings');await p.reload();await p.click('#settings');await p.click('#displayTab');
 assert(await p.isVisible('[data-option=textures][data-value="1"][aria-pressed=true]'));
 await p.click('#defaultSettings');assert(await p.isVisible('[data-option=textures][data-value="0"][aria-pressed=true]'));
 await p.keyboard.press('Escape');await p.click('#create');await p.fill('#studentName','知远');await p.click('#begin');
 await ready(p);await visit(p,2);
 assert.equal(reads.length,0);assert.equal((await stats(p)).mb,0);
 await p.evaluate(()=>{window.base=[qa.actor,qa.world,qa.scene,qa.renderer,qa.state.profile.id,qa.foot.clone()]});
 await shot(p,'library-standard',true);
 await p.click('#pause');await p.selectOption('#textures','1');
 await settled(p,true);
 await shot(p,'pause');
 await p.keyboard.press('Escape');await shot(p,'library-hd',true);
 const mid=await stats(p);
 assert(mid.mb>0&&reads.length>0&&!mid.errors.length);
 assert.equal(await p.evaluate(()=>qa.renderer.getContext().getError()),0);
 assert.equal(Math.max(...Object.values(mid.state)),mid.mode==='RGBA'?1:2);
 console.log('Balanced',mid.mode,mid.mb,'MiB');
 await p.click('#quickKeys');await p.click('#displayTab');await pick(p,'quality',2);
 await settled(p,true);await p.waitForTimeout(500);
 const high=await stats(p);assert.equal(Math.max(...Object.values(high.state)),high.mode==='RGBA'?1:3);
 await pick(p,'textures',0);await settled(p,false);await p.keyboard.press('Escape');
 await p.waitForTimeout(250);
 assert(await p.evaluate(()=>base[0]===qa.actor&&base[1]===qa.world&&base[2]===qa.scene&&base[3]===qa.renderer&&
    base[4]===qa.state.profile.id&&base[5].distanceTo(qa.foot)<.035&&!Object.hasOwn(JSON.parse(campusSave()),'textures')));
 for(let i=0;i<4;i++){
   await set(p,'textures',1);await p.waitForTimeout(75);await set(p,'textures',0);
 }
 await settled(p,false);
 const clean=await stats(p);assert(!clean.mb&&!clean.errors.length&&!clean.busy);
 const n=reads.length;
 await visit(p,0);await p.waitForTimeout(400);assert.equal(n,reads.length);
 await set(p,'quality',1);await set(p,'textures',1);await settled(p,true);
 await shot(p,'taoyuan',true);
 await visit(p,1);await settled(p,true);await shot(p,'dining',true);
 await visit(p,4);await p.evaluate(()=>{qa.state.hour=19.24});await settled(p,true);
 await shot(p,'fountain',true);
 await p.click('#pause');await p.click('#returnTitle');await p.click('#resume');await ready(p);await settled(p,true);
 assert.equal(await p.evaluate(()=>qa.state.profile.name),'知远');
 assert.equal(await p.evaluate(()=>qa.renderer.getContext().getError()),0);
 console.log('PASS',high.mb,'MiB ->',clean.mb,'MiB. No stray reads, switch while paused, live settings, same student, resume HD.');
 await p.context().close();
 const {p:proxy}=await fresh(game,'#qa',true);await ready(proxy);await visit(proxy,2);
 await set(proxy,'textures',1);await settled(proxy,true);
 const soft=await stats(proxy);assert.equal(soft.mode,'RGBA');assert(soft.mb&&Math.max(...Object.values(soft.state))===1);
 await set(proxy,'textures',0);await settled(proxy,false);assert.equal((await stats(proxy)).mb,0);
 await proxy.context().close();
 const bare=folder+'/without-pack.html';
 copyFileSync(game,bare);
 const {p:missing,reads:tried}=await fresh(bare);await ready(missing);await visit(missing,2);
 assert.equal(tried.length,0);await set(missing,'textures',1);
 await wait(missing,()=>!qa.hd.enabled&&qa.hd.ready&&qa.hd.stats().errors.length>0);
 const fail=await stats(missing);
 assert.equal(fail.mb,0);assert.equal(await missing.evaluate(k=>JSON.parse(localStorage.getItem(k)).textures,config),0);
 await missing.click('#quickKeys');await missing.click('#displayTab');
 assert.match(await missing.textContent('[data-help=textures]'),/已切回标准/);
 await shot(missing,'fallback');
 assert.equal(await missing.evaluate(()=>qa.renderer.getContext().getError()),0);
 console.log('PASS fallback, 512 px proxy, missing pack and retained control');
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
