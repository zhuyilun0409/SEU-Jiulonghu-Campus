import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const detail=process.argv.includes('--detail');
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--use-angle=metal','--enable-gpu'],artifactsDir:resolve('.tmp')});
try{
  const page=await browser.newPage({offline:true,viewport:detail?{width:2560,height:1440}:{width:1280,height:760}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.goto(pathToFileURL(resolve('output/九龙湖漫游.html')).href+'#qa');
  await page.waitForFunction(()=>window.qa);
  if(detail){
    await page.evaluate(()=>{const el=document.querySelector('#quality');el.value='2';el.dispatchEvent(new Event('change'))});
  }
  const result=await page.evaluate(async({detail})=>{
    const collage=document.createElement('canvas');collage.width=1440;collage.height=5*225;
    const c=collage.getContext('2d'),cv=document.querySelector('#game');
    c.fillStyle='#12292a';c.fillRect(0,0,1440,1125);
    const report=[];
    const next=()=>new Promise(res=>requestAnimationFrame(()=>res(performance.now())));
    for(const [i,place] of qa.places.entries()){
      if(!qa.teleport(place))throw Error('No floor '+place[0]);
      await next();await next();await next();
      const origin=qa.foot.clone(),yaw=qa.state.yaw;
      const x=i%3*480,y=Math.floor(i/3)*225;
      const shot=()=>{
        c.drawImage(cv,x,y,480,225);
        c.fillStyle='#14352dbb';c.fillRect(x,y,210,29);c.fillStyle='#fff';c.font='16px system-ui';c.fillText(place[0],x+8,y+20);
      };
      shot();
      let then=await next();let stamps=[];
      qa.keys.add('KeyW');
      for(let j=0;j<(detail?125:24);j++){
        qa.state.yaw=yaw+Math.sin(j*.1)*.21;
        let t=await next();stamps.push(t-then);then=t;
      }
      qa.keys.clear();
      const fps=Math.round(stamps.length*1000/stamps.reduce((s,v)=>s+v,0));
      stamps.sort((a,b)=>a-b);
      report.push({place:place[0],floor:+origin.y.toFixed(2),moved:+origin.distanceTo(qa.foot).toFixed(1),fps,p95:+stamps[Math.floor(stamps.length*.95)].toFixed(1),triangles:qa.renderer.info.render.triangles});
    }
    return {size:[cv.width,cv.height],report,jpeg:collage.toDataURL('image/jpeg',.89).split(',')[1]};
  },{detail});
  assert.deepEqual(errors,[]);
  const image=Buffer.from(result.jpeg,'base64');delete result.jpeg;
  const name='tests/tour'+(detail?'-1440':'');
  writeFileSync(name+'.jpg',image);writeFileSync(name+'.json',JSON.stringify(result,null,2));
  console.log(result.size,result.report.map(v=>[v.place,v.moved,v.fps,v.p95]));
} finally{await browser.close()}
