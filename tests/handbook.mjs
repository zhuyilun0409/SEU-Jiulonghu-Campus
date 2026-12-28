import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const url=pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href+'#title-qa';
const out='.tmp/handbook';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--enable-gpu','--use-angle=metal']});
const p=await browser.newPage({viewport:{width:1440,height:900},offline:true,reducedMotion:'reduce'});
p.setDefaultTimeout(11200);
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
const shot=id=>p.screenshot({path:out+'/'+id+'.jpg',quality:94});
const select=key=>p.click('#guideShelf [data-part="'+key+'"]');
const current=()=>p.locator('#guidePages article:visible h3').allTextContents();
try{
  await p.goto(url);await p.click('#guide');
  await p.evaluate(()=>document.fonts.ready);
  const parts=await p.locator('#guideShelf button:visible').evaluateAll(bs=>bs.map(b=>b.dataset.part));
  assert(parts.length>=4);
  let checks=0;
  for(const [width,height] of [[1440,900],[1024,768],[844,390],[568,320],[390,844],[320,568]]){
    await p.setViewportSize({width,height});
    for(const k of parts){
      await select(k);
      assert((await current()).length);
      const bad=await p.locator('#guidePage').evaluate(g=>{
        const list=[],el=g.querySelector('#guidePages');
        for(const e of [g,el,...g.querySelectorAll('article:not([hidden]),button:not([hidden]),.entry')]){
          if(e.scrollWidth>e.clientWidth+1)list.push([e.id,e.scrollWidth-e.clientWidth]);
        }
        if(g.scrollHeight>g.clientHeight+1||el.offsetHeight<100||el.scrollTop)list.push(['height',el.offsetHeight,g.scrollHeight-g.clientHeight]);
        return list;
      });
      assert.deepEqual(bad,[],width+' '+k+' '+JSON.stringify(bad));
      if(width===1440||k==='cards'||k==='friends'&&width===844)await shot(k+width);
      checks++;
    }
  }
  await p.setViewportSize({width:1440,height:900});
  for(const [q,keyword] of [['百团杯','百团大战'],['捣蛋三项','机巧派对'],['文具枪战','云上书梯'],['三分球','篮球'],['路线码','定向'],['运动会','四项赛'],['射门','足球'],['猫咪','寻猫'],['书桌 摆放','宿舍'],['摇杆','手柄'],['你画我猜','画猜'],['8 番','麻将'],['MCR','麻将'],['  Shift + P  ','摄影'],['风筝工坊','风筝'],['残局','复盘'],['定格 拍照','摄影'],['没有这条',null],...parts.includes('friends')?[['手机扫码','手机'],['同跑','同跑']]:[]]){
    await p.fill('#guideFind',q);
    const results=await current();
    if(keyword)assert(results[0]?.includes(keyword),q+' => '+results);
    else assert.equal(results.length,0);
    if(q==='8 番')await shot('search');
  }
  await p.keyboard.press('Escape');
  assert.equal(await p.inputValue('#guideFind'),'');
  await select('out');await p.keyboard.press('ArrowRight');
  assert.equal(await p.locator('#guideShelf [aria-pressed=true]').getAttribute('data-part'),'match');
  await p.keyboard.press('Escape');await p.click('#guide');await p.click('#guideKeys');
  assert.deepEqual(errors,[]);
  console.log('PASS handbook',checks,'tab layouts, filter, arrow keys, clear, escape and settings');
}catch(e){await shot('error').catch(()=>{});throw e}
finally{await browser.close()}
