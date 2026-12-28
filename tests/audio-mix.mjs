// Render solely into an offline buffer. No device capture, volume changes
// or test sounds sent to the physical speakers.
import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const engine=await build({entryPoints:[fileURLToPath(new URL('../src/sound.js',import.meta.url))],bundle:true,write:false,format:'iife',globalName:'GameAudio'});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true});
try{
  const page=await browser.newPage({offline:true});
  await page.addScriptTag({content:engine.outputFiles[0].text});
  const values=await page.evaluate(async()=>{
    const results={};
    for(const name of ['ambient','actions','cues','footsteps','master']){
      const output=results[name]=[];
      for(const level of [0,50,100]){
        let audio;
        window.AudioContext=class extends OfflineAudioContext{
          constructor(){super(2,32000,32000);audio=this}
          get state(){return 'running'}
        };
        const state={sound:true,hour:14.8,weather:0,season:1,yaw:0,cycle:false,
          ambienceLevel:0,actionLevel:0,cueLevel:0,stepVolume:0};
        if(name==='master')Object.assign(state,{actionLevel:85,cueLevel:72,stepVolume:65});
        state[{ambient:'ambienceLevel',actions:'actionLevel',cues:'cueLevel',footsteps:'stepVolume',master:'masterVolume'}[name]]=level;
        const foot={x:12,y:0,z:280};
        const s=GameAudio.campusAudio(state,foot);
        window.dispatchEvent(new Event('pointerdown'));
        s.frame(1/30,0,3.2,true,false,false,true);
        s.duel({tag:'shatter',id:'materials',slot:2});s.duel({tag:'reflect',id:'electronics',slot:3});
        s.confirm();s.kiteRing(4);s.table(true,'碰');s.table(false,'单张');s.disc('throw');s.disc('catch');
        const pcm=(await audio.startRendering()).getChannelData(0);
        let sum=0;for(const n of pcm)sum+=n*n;
        output.push(Math.sqrt(sum/pcm.length));
        state.sound=false;
      }
    }
    return results;
  });
  for(const [name,[off,half,full]] of Object.entries(values)){
    assert.equal(off,0);assert(full>1e-6,name);
    assert(Math.abs(.5-half/full)<.005,name+' '+half/full);
    console.log('PASS',name,'off',off,'50% RMS',half.toFixed(6),'100% RMS',full.toFixed(6));
  }
}finally{await browser.close()}
