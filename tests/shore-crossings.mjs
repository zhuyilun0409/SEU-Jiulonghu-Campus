// Test the rendered game and its Rapier colliders together, not an analytic
// copy of the shore. Use --web for the lite build, or HD=1 for local high resolution textures.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {shoreAt,coveLength,inletWater,swimSites} from '../src/cove-line.js';
import {courtPin} from '../src/library-plan.js';
import {bridgeWalk} from '../src/lake-bridge.js';
import {testSite,server} from '../web/tests/server.mjs';

const web=process.argv.includes('--web');
const full=Array.from({length:Math.floor(coveLength/2)-1},(_,i)=>shoreAt(i*2+2));
const gaps=swimSites.map(shoreAt);
assert.equal(gaps.length,5);
assert.equal(bridgeWalk.length,8);
for(const {x,z,nx,nz,d} of full){
  if(d<6||d>coveLength-6)continue;
  assert(inletWater(x-.3*nx,z-.3*nz),'bank '+d);
  assert(!inletWater(x+1.62*nx,z+1.62*nz),'dry ground '+d);
}
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--enable-gpu','--use-angle=metal']});
const page=await browser.newPage({viewport:{width:906,height:492},offline:!web,isMobile:web,hasTouch:web});
const errors=[];
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-500))});
page.on('pageerror',e=>errors.push(e.message));
const url=web?(await testSite())+'?mode=lite':pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
try{
  if(process.env.HD==='1')await page.addInitScript(()=>localStorage.setItem('jiulonghu-letters-v1.settings.v1','{"textures":1}'));
  await page.goto(url+'#qa',{waitUntil:'domcontentloaded'});
  if(web)await page.tap('#startGame');
  await page.waitForFunction(w=>window.qa&&(!w||document.getElementById('welcome').hidden),web,{timeout:95000});
  await page.keyboard.press('ControlLeft');
  const result=await page.evaluate(({gaps,full,line,promenade})=>{
    const {ground,overWater,teleport,tick,foot,swim,keys,scene,renderer}=qa;
    const step=n=>{for(let i=0;i<n;i++)tick()};
    const failures=[];
    const deck=scene.getObjectByName('九曲桥 · 石英与红色嵌带');
    const {position,acrossDeck}=deck.geometry.attributes;
    deck.updateWorldMatrix(true,false);
    let last;
    for(let j=0;j<line.length;j++){
      const [x,z]=line[j],k=(j+3)*2;
      const centre=foot.clone().fromBufferAttribute(position,k);
      centre.lerp(foot.clone().fromBufferAttribute(position,k+1),.5).applyMatrix4(deck.matrixWorld);
      if(Math.hypot(x-centre.x,z-centre.z)>.001||acrossDeck.getX(k)>=0||
         acrossDeck.getX(k)+acrossDeck.getX(k+1)!==0)failures.push(['inlay',j]);
      if(j===0)continue;
      const [a,b]=line[j-1],dx=x-a,dz=z-b;
      if(last&&Math.abs(dx*last[0]+dz*last[1])>.0001)failures.push(['angle',j]);
      last=[dx,dz];
      for(let i=0;i<=20;i++){
        const y=ground(a+dx*i/20,b+dz*i/20,1.96);
        if(y==null||Math.abs(y-.34)>.09)failures.push(['deck',j,i,y]);
      }
    }
    for(const {x,z,nx,nz,d} of full){
      const ahead=a=>[x+nx*a,z+nz*a];
      const w=overWater(...ahead(-.51)),l=overWater(...ahead(1.19)),g=ground(...ahead(1.21),1.1);
      if(!w||l||g==null)failures.push(['bank',d,w,l,g]);
    }
    // Traverse the five openings using only the normal forward and back
    // actions. No reset, teleport or forced y position during a crossing.
    for(const {x,z,nx,nz,d} of gaps){
      keys.clear();
      const ok=teleport(['石滩',x+nx*3,z+nz*3,Math.atan2(nx,nz)]);
      step(6);
      if(!ok||Math.hypot(foot.x-x-nx*3,foot.z-z-nz*3)>.18)failures.push(['spawn',d]);
      keys.add('KeyW');
      for(let i=0;i<235&&(!swim.active||foot.y> -1.4);i++)tick();
      keys.clear();
      if(!swim.active||foot.y> -1.4||!overWater(foot.x,foot.z))failures.push(['swim',d,foot.toArray()]);
      keys.add('KeyS');step(126);keys.clear();
      if(swim.active||foot.y<-.06||overWater(foot.x,foot.z))failures.push(['climb',d,foot.toArray()]);
    }
    // Walk along the inset paving, from one end of the two new rows to the other.
    if(!teleport(promenade))failures.push(['walkway spawn']);
    const origin=foot.clone();
    keys.add('ShiftLeft');keys.add('KeyW');
    for(let i=0;i<1400&&foot.distanceTo(origin)<115;i++){
      tick();
      if(swim.active||foot.y<-.04||foot.y>.39){failures.push(['walkway height',i,foot.toArray()]);break}
    }
    keys.clear();
    if(foot.distanceTo(origin)<115)failures.push(['walkway blocked',foot.toArray()]);
    const gl=renderer.getContext(),report=scene.userData.details;
    for(const key of ['wash','caisson','inscribedBase','bench','nozzle','lantern','sedge','rock1']){
      if(!report.groups[key]?.count)failures.push(['missing',key]);
    }
    return {failures,gl:gl.getError(),lost:gl.isContextLost(),templates:report.templates,items:report.items,trees:report.willows.length};
  },{gaps,full,line:bridgeWalk,promenade:courtPin('西林荫道',-218.5,132.16,-Math.PI/2)});
  assert.deepEqual(result.failures,[]);
  assert(!result.gl&&!result.lost);
  assert.deepEqual(errors,[]);
  console.log('PASS',full.length,'shore sections, 5 entries and exits, 7 runs, 6 right angles',result);
}finally{
  server.close();await page.close();await browser.close();
}
