// Deterministic snapshots of real game frames. The simulation advances once
// per request, independent of disk / encoder or GPU readback speed.
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

export async function replay(viewport,fn){
  const app=process.env.GAME||'output/九龙湖来信.html';
  const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--enable-gpu','--use-angle=metal']});
  const p=await browser.newPage({viewport,offline:true,reducedMotion:'no-preference'});
  try{
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-1750))});
    await p.addInitScript(()=>{
      const native=requestAnimationFrame.bind(window);
      const queue=[];
      window.requestAnimationFrame=callback=>{
        if(window.gameAt){queue.push(callback);return -queue.length}
        return native(t=>{if(window.gameAt)queue.push(callback);else callback(t)})
      };
      window.advance=async(ms=1000/30)=>{
        for(let i=0;!queue.length;i++){
          if(i>3000)throw Error('No scheduled game frame');
          await new Promise(r=>setTimeout(r,5));
        }
        gameAt+=ms;
        for(const cb of queue.splice(0))cb(gameAt);
      }
      window.jumpTo=(key,air=false)=>{
        qa.blink.open();
        const item=document.querySelector('.blinkItem[data-key="'+key+'"]');
        if(!item)throw new Error('Unknown '+key);
        item.click();
        document.getElementById(air?'byAir':'byLand').click();
        if(document.getElementById('blinkGo').disabled)throw Error(document.getElementById('blinkHint').innerText);
        document.getElementById('blinkGo').click()
      }
    });
    if(process.env.HD==='1')await p.addInitScript(()=>localStorage.setItem('jiulonghu-letters-v1.settings.v1','{"textures":1}'));
    await p.goto(pathToFileURL(resolve(app)).href+'#qa',{timeout:85000});
    await p.waitForFunction(()=>window.qa,null,{timeout:85000});
    await p.evaluate(()=>{
      Object.assign(qa.state,{frameLimit:0,adaptiveScale:false,idleSaver:false,weather:0,cycle:false});
      dispatchEvent(new Event('resize'));
      window.gameAt=performance.now();
    });
    await fn(p);
    assert.deepEqual(errors,[]);
  }finally{
    await p.close();
    // On macOS the Chrome updater can outlive both the browser and its
    // test page and retain the pipe. All assertions run before teardown.
    await Promise.race([browser.close(),new Promise(done=>setTimeout(done,8000).unref())]);
  }
}
