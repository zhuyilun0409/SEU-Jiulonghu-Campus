import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';

export async function launch(prefix){
  const game=process.env.GAME||'output/九龙湖来信.html',mobile=process.argv.includes('--mobile');
  const dir='tests/'+prefix+'/'+(game.includes('高清')?'hd':'roam')+(mobile?'-mobile':'');
  mkdirSync(dir,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--enable-gpu','--use-angle=metal']});
  const p=await browser.newPage({isMobile:mobile,hasTouch:mobile,offline:true,viewport:mobile?{width:390,height:844}:{width:1536,height:900}});
  const errors=[];p.setDefaultTimeout(12000);
  p.on('pageerror',e=>{errors.push(String(e));console.error(e.stack?.slice(0,620))});
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(-640));console.error(errors.at(-1))}});
  const ready=async()=>{
    await p.waitForFunction(()=>window.qa||document.querySelector('#boot')?.innerText.includes('失败'),null,{timeout:68000});
    await p.evaluate(()=>{if(!window.qa)throw Error(boot.textContent);qa.state.cycle=false});
    await next();
  };
  const next=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const status=()=>p.evaluate(()=>{
    const {foot,state,hall,social}=qa,y=state.term.year;
    return {gender:state.gender,stage:state.term.stage,chapter:[y.phase,y.index],room:state.interior?.id||state.academy&&'book',pos:foot.toArray().map(v=>+v.toFixed(3)),action:hall.action(foot),peer:social.current(),options:[...document.querySelectorAll('dialog[open] button')].slice(0,17).map(b=>b.innerText),speech:document.querySelector('#episode[open] p')?.textContent};
  });
  const jump=async(key,id)=>{if(mobile)await p.tap('#'+id);else await p.keyboard.press(key);await next()};
  const j=()=>jump('j','quest');
  async function use(value){
    await p.waitForFunction(()=>!qa.hall.busy&&!academyUse.hidden,null,{timeout:4500});
    const a=(await status()).action;
    if(value)assert.equal(a,value);
    await jump('e','academyUse');
  }
  const click=async s=>{if(mobile)await p.tap(s);else await p.click(s)};
  const button=async text=>{
    const b=p.getByRole('button',{name:text,exact:typeof text==='string'}).first();
    if(mobile)await b.tap();else await b.click()
  };
  const pick=(i=0)=>click('#episode[open] #message>.choices button:nth-child('+(i+1)+')');
  const goal=()=>click('#journal[open] #entry>.choices button:first-child');
  const shot=async id=>{
    await next();
    const issues=await p.evaluate(()=>[...document.querySelectorAll('dialog[open],dialog[open] #entry,dialog[open] #message')].filter(d=>d.scrollWidth-d.clientWidth>3).map(d=>[d.id,d.scrollWidth,d.clientWidth]));
    if(issues.length)throw Error(id+' overflow '+JSON.stringify(issues));
    await p.screenshot({path:dir+'/'+id+'.jpg',quality:94,style:'#notice{visibility:hidden}'});
    console.log('shot',id);
  };
  const reload=async()=>{await p.reload();await ready()};
  const run=async(fn)=>{
    try{
      await p.goto(pathToFileURL(resolve(game)).href+'#qa',{timeout:65000});await ready();
      await fn();
      assert.deepEqual(errors,[]);console.log('PASS '+dir);
    }catch(e){
      console.error('Failed',await status().catch(()=>null));
      await p.screenshot({path:dir+'/failure.jpg',quality:91}).catch(()=>{});throw e;
    }finally{await browser.close()}
  };
  return {p,run,mobile,button,pick,goal,j,jump,click,shot,use,next,status,ready,reload,dir};
}
