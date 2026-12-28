import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {centers,zones} from '../src/nightwatch/zones.js';
const output='.tmp/watch-views';
mkdirSync(output,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--enable-gpu','--use-angle=metal']});
const p=await browser.newPage({viewport:{width:1440,height:858},offline:true,reducedMotion:'reduce'});
const errors=[];
p.on('pageerror',e=>{errors.push(e.message);console.log('error',e.message)});
p.setDefaultTimeout(12000);
const shot=id=>p.screenshot({path:output+'/'+id+'.jpg',quality:96});
const memory=()=>p.evaluate(()=>({...qa.renderer.info.memory,colliders:qa.world.colliders.len(),seats:qa.seats.length}));
try{
 await p.goto(pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href+'#qa',{waitUntil:'domcontentloaded',timeout:75000});
 await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:73000});
 await p.evaluate(()=>{qa.state.cycle=false;qa.state.hour=19;qa.enterRoom('library',null,[-8,-1.1,0])});
 await p.waitForFunction(()=>qa.hall.action(qa.foot)==='libLoan'&&!qa.hall.busy);
 await p.keyboard.press('e');await p.getByRole('button',{name:'图书馆夜巡 · 值班室'}).waitFor();
 await shot('library');await p.getByRole('button',{name:'图书馆夜巡 · 值班室'}).click();
 await p.waitForSelector('#watchDoor[open]');await p.waitForTimeout(228);
 await shot('desk');const home=await memory();
 await p.click('#nwModes button:nth-child(4)');
 const all=[],timing=[];
 for(let id=0;id<8;id++){
   await p.locator('#nwFiles button').nth(id).click();
   for(let check=0;check<4;check++){
     const diff=await p.evaluate(({id,check,zones})=>{
       const before=performance.now();(check?nwResume:nwStart).click();
       const duration=performance.now()-before,g=qa.watch.game;
       if(!g||g.route[0]!==id)throw Error('wrong selection');
       const n=Math.log2(g.masks[0]);
       const [l,t,r,b]=zones[id][n],w=nwNow.width,h=nwNow.height;
       const a=nwNow.getContext('2d').getImageData(0,0,w,h).data,d=nwThen.getContext('2d').getImageData(0,0,w,h).data;
       let changed=0,inBounds=0;
       for(let i=0;i<a.length;i+=4){
         if(Math.abs(a[i]-d[i])+Math.abs(a[i+1]-d[i+1])+Math.abs(a[i+2]-d[i+2])<51)continue;
         const x=(i/4%w)*1280/w,y=Math.floor(i/(4*w))*800/h;
         if(x>=l&&x<=r&&y>=t&&y<=b)inBounds++;
         changed++;
       }
       return {duration,changed:Math.floor(changed*1280*800/(w*h)),ratio:inBounds/changed,n,calls:qa.renderer.info.render.calls};
     },{id,check,zones});
     assert(diff.changed>1050&&diff.ratio>.895&&diff.calls<38,JSON.stringify([id,diff]));
     all.push(id*4+diff.n);timing.push(Math.round(diff.duration));
     if(!check){
       await p.keyboard.down('Space');await shot('normal-'+id);await p.keyboard.up('Space');
     }
     if(diff.n===3||id===4&&diff.n===1)await shot('case-'+id+'-'+diff.n);
     const [x,y]=centers[id][diff.n],r=await p.locator('#nwFilm').boundingBox();
     await p.mouse.click(r.x+r.width*x/1280,r.y+r.height*y/800);
     await p.evaluate(()=>{
       const f=qa.watch;
       if(f.game.reports.length!==1)throw new Error('not reported');
       for(let k=0;k<14&&!f.game.over;k++)f.frame(.1,false);
     });
     assert(await p.evaluate(()=>watchDoor.open&&!nwResult.hidden));
   }
   await p.click('#nwMore');
 }
 assert.equal(new Set(all).size,32);
 await shot('album');await p.click('#nwClose');await p.waitForTimeout(465);
 const after=await memory();console.log({home,after,timing,distinct:new Set(all).size});
 assert.equal(home.colliders,after.colliders);assert.equal(home.seats,after.seats);
 assert(after.geometries<=home.geometries+2&&after.textures<=home.textures+2);
 assert.equal(await p.evaluate(()=>qa.state.nightwatch.seen.length),32);
 await p.keyboard.press('e');
 await p.getByRole('button',{name:'《窗前的九曲桥》',exact:true}).click();
 await p.getByRole('button',{name:'借阅本书'}).click();
 assert.equal(await p.evaluate(()=>qa.state.term.loan),0);
 assert.deepEqual(errors,[]);console.log('PASS library desk, 32 unique images and reports, bounds, no growth');
}catch(e){await shot('fail');throw e}finally{await browser.close()}
