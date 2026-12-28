import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
const url=pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href+'#title-qa';
const out=process.env.SHOTS||'.tmp/startup';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--enable-gpu','--use-angle=metal']});
const errors=[];
async function run(mode,w,h){
 const p=await browser.newPage({viewport:{width:w,height:h},offline:true,reducedMotion:'reduce'});
 try{
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|Shader Error/.test(m.text()))errors.push(m.text().slice(0,350))});
   p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,90))});
   await p.addInitScript(mode=>{
     if(mode==='baseline')Object.defineProperty(window,'Worker',{value:undefined});
     if(mode==='transfer')Object.defineProperty(Uint8Array,'fromBase64',{value:undefined});
   },mode);
   await p.goto(url,{timeout:70000,waitUntil:'domcontentloaded'});
   await p.click('#create');await p.fill('#studentName','小宁');
   await p.evaluate(()=>{
     const root=document.querySelector('#titleScreen').shadowRoot;
     window.route=[];
     new MutationObserver(()=>{
       const r=root.querySelector('#waiting').getBoundingClientRect();
       route.push([root.querySelector('#stepNumber').textContent,root.querySelector('#arrivalStep').textContent,
         r.x>=-.5&&r.y>=-.5&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5]);
     }).observe(root.querySelector('#stepNumber'),{childList:true});
   });
   await p.click('#begin');
   await p.waitForFunction(()=>window.route?.length>=2);
   await p.screenshot({path:out+'/'+mode+'.jpg',quality:93});
   await p.waitForFunction(()=>window.qa&&!document.querySelector('#titleScreen'),null,{timeout:74000});
   const result=await p.evaluate(async()=>{
    let tex;
    const {scene,renderer:r}=qa;
    scene.traverse(o=>{
      const t=o.material?.uniforms?.districtLayers?.value??(o.material&&r.properties.get(o.material)?.uniforms?.districtLayers?.value);
      if(t)tex=t;
    });
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',tex.image.data));
    return {route,bytes:tex.image.data.length,background:tex.userData.background,normal:scene.userData.normalSavings,
      digest:Array.from(digest).join(','),error:r.getContext().getError(),leaves:scene.userData.ginkgo.leaves};
   });
   assert.deepEqual(result.route.map(x=>x[0]),Array.from({length:7},(_,i)=>'0'+(i+1)+' / 07'));
   assert(result.route.every(x=>x[1]&&x[2]),JSON.stringify(result.route));
   assert.equal(result.background,mode!=='baseline');
   assert.equal(result.bytes,64*1024*1024);assert.equal(result.error,0);
   assert(result.normal>10*1024*1024);
   assert.deepEqual(errors,[]);
   console.log('PASS',mode,w,h,'seven steps, offline, scenery normal bytes saved',result.normal);
   return [result.digest,result.leaves];
 }finally{await p.close()}
}
try{
 const key=await run('worker',1440,900);
 assert.deepEqual(await run('transfer',844,390),key);
 assert.deepEqual(await run('baseline',390,844),key);
 console.log('PASS matching bytes for all four 2048px layers, with and without workers');
}finally{await browser.close()}
