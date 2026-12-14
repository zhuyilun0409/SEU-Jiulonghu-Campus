import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {strict as assert} from 'node:assert';
import {resolve} from 'node:path';
const url=pathToFileURL(resolve('output/九龙湖漫游.html')).href+'#qa';
const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true,args:['--enable-gpu','--use-angle=metal'],artifactsDir:resolve('.tmp')});
try{
 const mobile=process.argv.includes('mobile');
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1360,height:820},offline:true,hasTouch:mobile,isMobile:mobile});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message.slice(0,460)));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1100))});
 await p.goto(url);
 await p.waitForFunction(()=>window.qa||document.querySelector('#boot')?.textContent.includes('失败'),null,{timeout:20000});
 const get=()=>p.evaluate(()=>[qa.foot.toArray(),qa.state.bike,qa.renderer.info.render.triangles,document.querySelector('#fps').textContent]);
 const shot=async name=>p.screenshot({path:'tests/'+name+'.jpg',quality:92,timeout:12000});
 const samples=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>{
   const ctx=document.createElement('canvas').getContext('2d');ctx.canvas.width=100;ctx.canvas.height=60;ctx.drawImage(document.getElementById('game'),0,0,100,60);
   const a=new Uint32Array(ctx.getImageData(0,0,100,60).data.buffer);done([new Set(a).size,Array.from(a)]);
 })));
 await p.waitForTimeout(1200);
 console.log('loaded',await get());
 await shot(mobile?'mobile':'library');
 const [colors,frame]=await samples();
 assert.deepEqual(errors,[]);
 assert(colors>60,'canvas empty');
 if(process.argv.includes('quick'))process.exitCode=0;
 else {
 const start=await get();
 await p.click('#shoot');
 assert.deepEqual(await p.evaluate(()=>qa.state.album),['李文正图书馆']);
 await p.keyboard.down('w');await p.waitForTimeout(1400);await p.keyboard.up('w');
 const after=await get();console.log('walk',after);
 const [,moving]=await samples();
 console.log('pixels',colors,'changed',moving.filter((x,i)=>x!==frame[i]).length);
 assert(moving.filter((x,i)=>x!==frame[i]).length>200);
 assert(Math.abs(after[0][2]-start[0][2])>1);
 await p.click('#bike');await p.keyboard.down('w');await p.waitForTimeout(1950);await p.keyboard.up('w');
 console.log('ride',await get());await shot(mobile?'riding-mobile':'riding');
 await p.click('#radar');await shot(mobile?'atlas-mobile':'atlas');
 await p.getByText('至善亭',{exact:true}).click();await p.click('#travel');
 await p.waitForTimeout(380);console.log('pavilion',await get());await shot(mobile?'pagoda-mobile':'pagoda');
 await p.click('#pause');await p.click('#save');
 await p.reload();await p.waitForFunction(()=>window.qa);console.log('reload',await get());
 assert.equal((await get())[1],true);
 assert(Math.abs((await get())[0][2]+278)<2);
 assert.deepEqual(await p.evaluate(()=>qa.state.album),['李文正图书馆']);
 const locations=await p.evaluate(()=>qa.places.map(p=>[p[0],qa.teleport(p),+qa.foot.y.toFixed(2)]));
 assert(locations.every(([,ok])=>ok));
 await p.click('#pause');await p.click('#trial');await p.waitForTimeout(420);
 await shot(mobile?'trial-mobile':'trial');
 const record=await p.evaluate(()=>{
   qa.keys.add('KeyW');
   for(let j=0;j<1820;j++)qa.tick();
   qa.keys.clear();
   return qa.state.record;
 });
 assert(record>24&&record<30);
 console.log('race',record,'locations',locations.length);
 await p.click('#pause');await p.click('#warp');
 await p.click('#pause');await p.selectOption('#weather','2');
 await p.locator('#hour').evaluate(el=>{el.value='21';el.dispatchEvent(new Event('input'))});
 await p.click('#save');await p.waitForTimeout(340);await shot(mobile?'rain-mobile':'rain');
 await p.reload();await p.waitForFunction(()=>window.qa);
 assert.equal(await p.evaluate(()=>qa.state.record),record);
 assert.equal(await p.evaluate(()=>qa.state.weather),2);
 const invalid=await p.evaluate(()=>{
   const before=qa.foot.clone();
   const attempts=[[0,0],[707,89],[8000,10000]].map(([x,z])=>qa.teleport(['自定义标记',x,z,0]));
   return {attempts,moved:before.distanceTo(qa.foot)};
 });
 assert.deepEqual(invalid,{attempts:[false,false,false],moved:0});
 console.log('persistence: OK');
 await p.click('#pause');
 await p.selectOption('#weather','0');
 await p.locator('#hour').evaluate(el=>{el.value='14';el.dispatchEvent(new Event('input'))});
 await p.click('#bus');
 await p.waitForFunction(()=>qa.bus.riding);
 await p.waitForTimeout(430);await shot(mobile?'bus-mobile':'bus');
 const trip=await p.evaluate(()=>{
   const stops=new Set();
   for(let i=0;i<8500;i++){
     qa.tick();
     const text=document.querySelector('#rideLabel').textContent;
     if(text.startsWith('停靠'))stops.add(text);
     if(qa.ground(qa.foot.x,qa.foot.z,1.4)==null)throw Error('bus off ground');
   }
   return stops.size;
 });
 assert.equal(trip,7);
 await p.click('#alight');
 assert(!await p.evaluate(()=>qa.bus.riding));
 const walked=await p.evaluate(()=>{
   const origin=qa.foot.clone();qa.keys.add('KeyW');
   for(let i=0;i<32;i++)qa.tick();
   qa.keys.clear();return origin.distanceTo(qa.foot);
 });
 assert(walked>.8);
 await p.click('#pause');await p.click('#bus');await p.click('#radar');
 await p.locator('#places button').first().click();await p.click('#travel');
 assert(await p.evaluate(()=>!qa.bus.riding&&!document.querySelector('#stick').hidden&&Math.abs(qa.foot.z-119)<1));
 console.log('shuttle OK',trip,'stops, walked',walked);
 }
 assert.deepEqual(errors,[]);
} finally{await browser.close()}
