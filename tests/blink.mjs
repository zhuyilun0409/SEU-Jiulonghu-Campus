import {northEntry} from '../src/north-arrival.js';
import {plans} from '../src/term-plan.js';
import {launch} from './campus-tester.mjs';
import {interiors} from '../src/blink-list.js';
import assert from 'node:assert/strict';
const {p,mobile,run,button,jump,next,shot,click,status,reload}=await launch('blink');
const open=async()=>{await jump('x','blink');await p.waitForSelector('#blinkWindow[open]');await next()};
const find=async key=>{await click('.blinkItem[data-key="'+key+'"]');await next()};
const info=()=>p.evaluate(()=>{const {selected,landing}=qa.blink.read();return [selected,landing]});
const go=async()=>{
  assert(await p.isEnabled('#blinkGo'),await p.innerText('#blinkHint'));
  await click('#blinkGo');await next();await p.waitForSelector('#blinkWindow[open]',{state:'hidden',timeout:4500});
};
async function choosePoint(u,v){
  const [a,b]=await p.evaluate(([u,v])=>{
    const c=document.getElementById('blinkChart'),r=c.getBoundingClientRect(),[x,z]=c.dataset.center.split(',').map(Number);
    return [r.left+r.width/2+(u-x)*c.dataset.scale,r.top+r.height/2+(v-z)*c.dataset.scale];
  },[u,v]);
  if(mobile)await p.touchscreen.tap(a,b);else await p.mouse.click(a,b);
  await next();return info();
}
await run(async()=>{
  const start=(await status()).pos;
  assert(Math.hypot(start[0]-northEntry[1],start[2]-northEntry[2])<.15);
  await shot('01-入口');await open();await shot('02-自由选点');
  const known=await p.evaluate(()=>{
    const all=qa.blink.read().marks.filter(s=>!s.room&&!s.partner);
    return all.map(s=>{
      const b=document.querySelector('.blinkItem[data-key="'+s.key+'"]');b.click();
      const land=qa.blink.read().landing;
      const row=[s.label,land?.error||Math.round(land.offset*10)/10];
      document.getElementById('byAir').click();
      const sky=qa.blink.read().landing;row.push(sky?.error||Math.round(sky.y));
      document.getElementById('byLand').click();
      return row;
    })
  });
  console.log('checked',known.length,'named landings',known.filter(d=>d[1]>.8||typeof d[1]!=='number'||typeof d[2]!=='number'));
  assert(known.every(d=>typeof d[1]==='number'));
  await click('#zoomHome');await next();
  let [dest,plan]=await choosePoint(42,208);
  assert.equal(dest.group,'自选');assert(plan.offset<5);
  await click('#blinkFav');assert.equal(await p.getAttribute('#blinkFav','aria-pressed'),'true');
  await shot('03-收藏');await go();
  const echo=await status();
  assert(Math.hypot(plan.x-echo.pos[0],plan.z-echo.pos[2])<.27);
  await open();await find('back');await go();
  const prior=(await status()).pos;
  assert(Math.hypot(...prior.map((n,i)=>n-start[i]))<.28,'return to exact departure point');
  await open();await button('室内');await shot('04-室内');
  await find('in-home');assert(await p.isDisabled('#blinkGo'));
  await find('in-welcome');await go();assert.equal((await status()).action,'mentor');
  await open();await button('教学');await find('out-教学楼1');await go();assert.equal((await status()).action,'teaching');
  await open();await click('#zoomPlus');await next();
  assert(Number(await p.getAttribute('#blinkChart','data-scale'))>.15);
  await click('#zoomHome');await next();
  const lake=await p.evaluate(()=>{
    let best,offset=0;
    for(let z=-245;z<-5;z+=24)for(let x=-204;x<-34;x+=24){
      if(!qa.overWater(x,z))continue;
      const q=qa.resolveLanding(x,z);
      if(q&&q.offset>offset){best=[x,z];offset=q.offset}
    }
    return best;
  });
  assert(lake,'found an interior lake point');
  [dest,plan]=await choosePoint(...lake);
  assert(plan.offset>5,JSON.stringify(plan));await shot('05-水面');
  const shore=plan;
  await click('#byAir');await next();[dest,plan]=await info();
  assert(plan.air);assert(plan.offset===0);await shot('06-空中');
  await go();await p.waitForTimeout(740);
  const check=await p.evaluate(()=>({air:qa.flight.active,pos:qa.foot.toArray(),safe:JSON.parse(campusSave()).pos}));
  assert(check.air);assert(Math.abs(check.pos[1]-plan.y)<.2);
  assert(Math.hypot(check.safe[0]-shore.x,check.safe[1]-shore.z)<.3);
  await shot('07-悬停');
  await open();assert.equal(await p.getAttribute('#byAir','aria-pressed'),'true');
  await button('地标');await find('out-李文正图书馆');await go();await next();
  assert(await p.evaluate(()=>qa.flight.active));
  await open();await button('校门');await find('out-南门');await click('#byLand');await go();
  assert(!(await p.evaluate(()=>qa.flight.active)));
  await open();await button('生活');await find('out-桃园食堂');await shot('08-生活');await go();
  await reload();await open();await button('收藏');assert.equal(await p.locator('.blinkItem').count(),1);
  await p.locator('.blinkItem').click();await go();
  await open();await choosePoint(-881,-700);assert(await p.isDisabled('#blinkGo'));
  await click('#blinkWindow .close');
  await click('#radar');await click('#blinkInMap');assert(await p.isVisible('#blinkWindow'));
  await click('#blinkWindow .close');
  await p.evaluate(()=>{qa.state.term.stage=3;qa.state.term.year.phase='term'});
  for(const s of interiors){
    await open();await button('室内');await find(s.key);await go();
    const row=await status();
    console.log(s.key,row.room,row.pos,row.action);
    assert.equal(row.room,s.room==='academy'?'book':s.room);
    if(s.spawn)assert(Math.hypot(row.pos[0]-((s.room==='academy'?2400:plans[s.room].x)+s.spawn[0]),row.pos[2]-s.spawn[1])<.3,s.key);
  }
  await open();await p.fill('#blinkQuery','教三');assert(await p.locator('.blinkItem[data-key="out-教学楼3"]').count());
  await p.fill('#blinkQuery','');await find('peer');await go();
  await next();assert(await p.evaluate(()=>qa.social.near()));
  await open();await find('back');await go();assert.equal((await status()).room,'suite');
  const before=await p.evaluate(()=>qa.state.term.stage);
  assert.equal(before,3);assert.equal((await status()).chapter[0],'term');
  if(mobile){
    for(const [width,height] of [[320,568],[820,390]]){
      await p.setViewportSize({width,height});await open();await button('室内');await find('in-home');await shot('09-'+width);await go();
    }
  }
});
