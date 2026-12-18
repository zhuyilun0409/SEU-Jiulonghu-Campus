// Re-render the game's own audio bus offline at the registered camera coordinates.
import fs from 'node:fs';
import {chromium} from 'playwright-core';
import {build} from 'esbuild';
import {resolve} from 'node:path';
import {campusPoint,inlay} from '../src/library-plan.js';
const d=resolve(process.env.OUT||'.tmp/shore-reel');
const timeline=JSON.parse(fs.readFileSync(d+'/timeline.json'));
const frames=[];
for(const {name,n,player} of timeline){
  const seq=JSON.parse(fs.readFileSync(d+'/'+name+'.json'));
  if(seq.length!==n)throw Error('Missing frames in '+name);
  for(const [i,s] of seq.entries()){
    const prev=seq[i-1]||s;
    const speed=player?30*Math.hypot(s.foot[0]-prev.foot[0],s.foot[2]-prev.foot[2]):0;
    frames.push({...s,speed,hit:!prev.swim&&s.swim,landed:player&&!s.swim&&speed>.7&&i%11===0});
  }
}
const src=await build({entryPoints:['src/sound.js'],format:'iife',globalName:'game',bundle:true,write:false});
const b=await chromium.launch({channel:'chrome'});try{
 const p=await b.newPage({offline:true});
 await p.addScriptTag({content:src.outputFiles[0].text});
 const o=await p.evaluate(async({frames,point})=>{
  const rate=48000,n=frames.length*rate/30;
  const render=new OfflineAudioContext(2,n,rate);
  let now=0;
  // Schedule the game's master bus on an offline clock at the camera positions.
  const clock=new Proxy(render,{get(o,k){
   if(k==='currentTime')return now;
   if(k==='state')return 'running';
   const v=o[k];return typeof v==='function'?v.bind(o):v;
  }});
  window.AudioContext=function(){return clock};
  const state={weather:0,sound:true,season:0,cycle:false,hour:18.76,yaw:0,interior:null};
  const foot={x:0,y:0,z:0},[x,,z]=point,space={getObjectByName:()=>({position:{x,z}}),userData:{}};
  const sound=game.campusAudio(state,foot,space);
  dispatchEvent(new Event('pointerdown'));
  for(let i=0;i<160&&sound.ambience?.decoded!==3;i++)await new Promise(r=>setTimeout(r,20));
  const decoded=sound.ambience?.decoded;
  let maxFountain=0,maxDist=0;
  for(let i=0;i<frames.length;i++){
    const {x,y,z,yaw,hour}=frames[i];
    now=i/30;Object.assign(foot,{x,y,z});Object.assign(state,{yaw,hour});
    const {speed,swim,hit,landed}=frames[i];
    if(hit)sound.splash(.67);
    sound.frame(1/30,now,speed,!swim,false,swim,landed);
    maxFountain=Math.max(maxFountain,sound.ambience.fountain);
    if(Math.hypot(foot.x-space.getObjectByName().position.x,foot.z-space.getObjectByName().position.z)>80&&i%3===1)maxDist=Math.max(maxDist,sound.ambience.fountain);
  }
  const buffer=await render.startRendering();
  const f=new Float32Array(n*2);
  let max=0,sum=0;
  for(let i=0;i<2;i++){
   const channel=buffer.getChannelData(i);
   for(let j=0;j<n;j++){
     const v=channel[j]*Math.min(1,j/(rate*.26),(n-j)/(rate*.76));
     max=Math.max(Math.abs(v),max);sum+=v*v;f[j*2+i]=v;
   }
  }
  // Soft compression keeps the short water impact from drowning the beds.
  const wav=new Int16Array(n*2),gain=2.8/max;
  for(let j=0;j<f.length;j++)wav[j]=Math.round(Math.tanh(f[j]*gain)*30200);
  const raw=new Uint8Array(wav.buffer);
  let data='';for(let j=0;j<raw.length;j+=8190)data+=btoa(String.fromCharCode(...raw.subarray(j,j+8190)));
  return {data,max,rms:Math.sqrt(sum/(2*n)),birds:sound.ambience.birds,seconds:n/rate,decoded,maxFountain,maxDist};
 },{frames,point:campusPoint(0,0,inlay.v)});
 const bytes=Buffer.from(o.data,'base64');delete o.data;console.log(o,bytes.length);
 if(o.decoded!==3||o.maxFountain<.9||!o.max||bytes.length!==frames.length*6400)throw Error('audio error');
 fs.writeFileSync(d+'/mix.raw',bytes);
}finally{await b.close()}
