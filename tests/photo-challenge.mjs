import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {rounds} from '../src/photo-challenge/model.js';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const mobile=process.argv.includes('--mobile');
const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1200,height:800},isMobile:mobile,hasTouch:mobile,offline:true});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const click=selector=>mobile?page.tap(selector):page.click(selector);
const screen=async(width,height,name)=>{
  await page.setViewportSize({width,height});
  await page.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[width,height]);
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  const [extraW,extraH]=await page.evaluate(()=>{
    const dialog=document.querySelector('#photoChallenge');
    return [dialog.scrollWidth-dialog.clientWidth,dialog.scrollHeight-dialog.clientHeight];
  });
  console.log(name,'overflow',extraW,extraH);
  assert.equal(extraW,0);
  await take(name);
};
const score=mobile?380:500;
const take=key=>page.screenshot({path:'.tmp/photo-'+(mobile?'touch':'desktop')+'-'+key+'.jpg',quality:92});
try{
  await page.goto(pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href+'#qa',{timeout:90000});await page.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:90000});
  await click('#pause');await click('#photoQuest');await click('#photoStart');
  const seen=new Set();
  let missed;
  for(let i=0;i<5;i++){
    const title=await page.textContent('#photoCaption');
    assert(!seen.has(title));seen.add(title);
    const {answer,clue,options}=rounds.find(r=>r.title===title);
    await page.waitForFunction(()=>document.getElementById('photoImage').naturalWidth>0);
    if(mobile&&i===0){
      await click('#photoClue');assert(await page.isDisabled('#photoClue'));
      assert((await page.textContent('#photoClue')).includes(clue));
      await page.screenshot({path:'.tmp/photo-clue.jpg',quality:90});
    }else assert(await page.isEnabled('#photoClue'));
    if(i===0)await take('question');
    if(i===0&&mobile){
      await screen(568,320,'question-thin');
      await screen(844,390,'question-wide');
      await screen(320,568,'question-small');
      await screen(390,844,'question-portrait');
    }
    const expected=mobile&&i===1?options.find(s=>s!==answer):answer;
    if(expected!==answer)missed={expected,answer,clue};
    const choice=page.getByRole('button',{name:expected,exact:true});
    if(mobile)await choice.tap();else await choice.click();
    if(i<4)await page.waitForFunction(n=>document.getElementById('photoRound').textContent===`${n} / 5`,i+2);
  }
  await page.waitForSelector('#photoResult:not([hidden])');
  const result=await page.textContent('#photoResultText');
  assert(result.includes('获得 '+score+' 分'));
  assert(result.includes('使用 '+Number(mobile)+' 次线索'));
  assert.equal(await page.locator('#photoRoll button').count(),5);
  if(mobile){
    assert.equal(await page.textContent('#photoReviewTitle'),missed.answer);
    assert.equal(await page.textContent('#photoReviewTip'),missed.clue);
    assert((await page.textContent('#photoReviewChoice')).includes(missed.expected));
  }
  await take('result');
  if(mobile)await click('#photoRoll button:last-child');else await page.keyboard.press('5');
  assert.equal(await page.getAttribute('#photoRoll button:last-child','aria-pressed'),'true');
  if(mobile){
    await screen(844,390,'landscape');await screen(568,320,'thin');await screen(320,568,'320');
  }
  await click('#photoAgain');
  assert(!seen.has(await page.textContent('#photoCaption')));
  assert.equal(await page.textContent('#photoScore'),'0 分');
  if(mobile)await click('#photoClose');else await page.keyboard.press('Escape');
  await page.reload({timeout:90000});
  await page.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:90000});
  assert.equal(await page.evaluate(()=>qa.state.photoBest),score);assert.deepEqual(errors,[]);
  console.log('PASS photo quiz, clue, shuffle, replay and best score',score);
}finally{await page.close().catch(()=>{});await browser.close()}
