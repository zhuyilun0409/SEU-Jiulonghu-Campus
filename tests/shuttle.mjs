import './chrome-shutdown.mjs';
import {shuttlePin} from '../src/shuttle/pin.js';
import {gymDoor} from '../src/term-plan.js';
import {localGames} from '../src/together.js';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile');
const folder='.tmp/shuttle-'+(mobile?'mobile':'desktop');
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
 args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const viewport=mobile?{width:412,height:892}:{width:1320,height:780};
const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,offline:!mobile});
p.setDefaultTimeout(11600);
const errors=[],key=k=>p.keyboard.press(k),pause=m=>p.waitForTimeout(m);
p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
const shot=async id=>{await pause(160);await p.screenshot({path:folder+'/'+id+'.jpg',quality:95,scale:'css'})};
const tap=selector=>mobile?p.tap(selector):p.click(selector);
const route=id=>tap('#handset [data-do="'+id+'"]');
const ready=async()=>{
 if(mobile)await tap('#startGame');
 await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:84000});
};


const cd=mobile?await p.context().newCDPSession(p):null;
const down=key=>p.keyboard.down(key),up=key=>p.keyboard.up(key);
async function open(id,find=false,solo=false){
 if(mobile){await tap('#pause');await tap('#openGallery')}else await key('Shift+o');
 await p.waitForSelector('#activityBook[open]');
 if(!solo){
   if(find)await p.fill('#gbQuery','同屏');
   else await tap('#gbTabs [data-filter="同屏"]');
   assert.equal(await p.locator('#gbList button').count(),Object.keys(localGames).length);
 }
 await tap('#gbList [data-game="'+id+'"]');
 if(!solo){
   await shot(id+'-gallery');
   assert.match(await p.locator('#gbLaunch').textContent(),/双人|同屏/);
 }
 await tap('#gbLaunch');await pause(100);
}
async function to(type,points){
 await cd.send('Input.dispatchTouchEvent',{type,touchPoints:points});
}
async function hit(...sels){
 const q=[];
 for(const s of sels){
   const b=await p.locator(s).boundingBox();assert(b,s);
   q.push({x:b.x+b.width/2,y:b.y+b.height/2,id:1+q.length});
 }
 return to('touchStart',q);
}

const save=()=>p.evaluate(()=>JSON.parse(campusSave()));
const view=m=>p.waitForFunction(m=>qa.shuttle.phase===m&&(m==='play'?qa.shuttle.ready&&!birdDesk.open:birdDesk.open),m);
const pad=(i,j)=>'[data-bf-unit="'+i+'"] [data-bf-key="'+j+'"]';
async function size(width,height){await p.setViewportSize({width,height});await pause(280)}
async function look(label,play=false){
 await shot(label);
 const o=await p.evaluate(play=>{
   const host=play?birdHud:birdDesk,menu=host.getBoundingClientRect();
   const bad=[];
   for(const n of [host,...host.querySelectorAll('button')]){
     if(!n.clientWidth)continue;
     if(n.scrollWidth>n.clientWidth+2)bad.push([n.id||n.innerText.slice(0,20),n.scrollWidth,n.clientWidth]);
     if(n.tagName==='BUTTON'){
       const {x,y,width:w,height:h}=n.getBoundingClientRect();
       if(w<24||h<26||x<-.5||x+w>innerWidth+1)bad.push([n.id,n.textContent.trim(),x,y,w,h]);
       if((play||n===bfGo)&&y>=0&&y+h<=innerHeight&&!n.contains(document.elementFromPoint(x+w/2,y+h*.5)))bad.push(['overlay',n.innerText]);
     }
   }
   if(play){
     const w=qa.shuttle.world;
     if(w.camera.aspect!==innerWidth/innerHeight||qa.renderer.getContext().getError())bad.push(['WebGL']);
   }
   return bad;
 },play);
 assert.deepEqual(o,[],label+JSON.stringify(o));
}


async function playToEnd(){
  // Advance the real 60 Hz game and controls. Thin rendering only in the
  // accelerated portion, preserving both the frame before contact and impact.
  const result=await p.evaluate(()=>{
    const f=qa.shuttle,g=f.game,w=f.world,paint=w.draw;
    const distances=[];
    let step=0,seen=0;
    w.draw=(state,dt)=>{
      if(g.stage==='play'&&g.age===0||step%17===0||g.over){
        paint(state,dt);
        if(g.stage==='play'&&g.age===0){
          distances.push(w.people[g.ball.hit].tip.distanceTo(g.shuttle));
        }
      }
    };
    const action=code=>f.keydown({code});
    try{
      for(;step<5400&&f.phase==='play';step++){
        const i=g.receiver,p=g.seats[i];
        if(!g.cpu||!i){
          const high=i?'KeyU':'KeyQ';
          if(g.stage==='serve'&&g.age>=5)action(high);
          if(g.stage==='play'&&!p.plan&&g.ball.age>3){
            if(!g.relay&&g.ball.shot===2&&!p.cool)action(i?'Enter':'Space');
            if(g.ball.contact-g.ball.age<=15){
              if(!g.relay&&g.ball.cy>2&&p.stamina>24){
                if(!p.cross)action(i?'KeyJ':'KeyA');
                action(i?'KeyO':'KeyE');
              }else action(high);
            }
          }
        }
        const n=g.stage==='play'?Math.max(1,Math.min(5,g.ball.contact-g.ball.age)):5;
        f.frame(n/60,false);seen+=n;
      }
    }finally{w.draw=paint}
    return {step,seen,hits:distances.length,winner:g.winner,score:g.score,total:g.total,
      phase:f.phase,error:qa.renderer.getContext().getError()};
  });
  assert.equal(result.error,0);assert.equal(result.phase,'end');return result;
}


try{
 const loc=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
 await p.goto(loc+'#qa',{waitUntil:'domcontentloaded',timeout:76000});await ready();await pause(260);
 const start=await save();
 await p.evaluate(pin=>qa.teleport(pin),shuttlePin);
 await p.waitForFunction(()=>!academyUse.hidden&&academyLabel.innerText.includes('三号馆'));
 await shot('stand');
 if(mobile)await tap('#academyUse');else await key('e');
 await view('menu');await look('arrival');
 await tap('#bfExit');
 if(!mobile){
    await p.evaluate(pin=>qa.teleport(pin),gymDoor);
    await p.waitForFunction(()=>!academyUse.hidden&&qa.hall.action(qa.foot)==='arena'&&!academyLabel.innerText.includes('飞羽'));
    await shot('other-door');await p.evaluate(pin=>qa.teleport(pin),shuttlePin);await pause(330);
 }
 await open('shuttle');await view('menu');await look('duo');
 if(mobile){
   await size(320,568);await look('compact');await size(568,320);await look('tiny');await size(844,390);await look('wide');
 }
 await tap('[data-bf-mode="2"]');await tap('#bfGo');await view('play');await look('ready',true);
 if(mobile)await tap(pad(0,1));else await key('q');
 await p.waitForFunction(()=>qa.shuttle.game.ball?.hit===0);
 if(mobile){
   await hit(pad(1,1),pad(1,4));await to('touchEnd',[]);
 }else {await key('u');await key('j')}
 await p.waitForFunction(()=>qa.shuttle.game.seats[1].plan?.kind===0&&qa.shuttle.game.seats[1].cross);
 await look('flight',true);
 await p.waitForFunction(()=>qa.shuttle.game.ball?.hit===1);
 if(mobile)await tap('#bfPause');else await key('p');
 await view('pause');await look('pause');
 const t=await p.evaluate(()=>qa.shuttle.game.t);
 await pause(240);assert.equal(t,await p.evaluate(()=>qa.shuttle.game.t));
 if(mobile)await tap('#bfView');else await key('v');
 await p.waitForFunction(()=>qa.shuttle.phase==='review'&&!bfCinema.hidden);
 await tap('#bfPrev');await look('zoom',true);
 const held=await p.evaluate(()=>qa.renderer.info.render.frame);
 await pause(280);
 assert.equal(held,await p.evaluate(()=>qa.renderer.info.render.frame));
 await tap('#bfAngle');await look('tactics',true);
 await tap('#bfSpeed');await tap('#bfRun');await pause(260);
 if(mobile)await tap('#bfCloseTape');else await key('Escape');
 await view('pause');assert.equal(t,await p.evaluate(()=>qa.shuttle.game.t));
 await tap('#bfGo');await view('play');const relay=await playToEnd();
 assert.equal(relay.winner,2);assert.equal(relay.total,18);await look('relay');
 assert.equal((await save()).shuttle.duo,1);
 assert.deepEqual((await save()).together.shuttle,start.together.shuttle);
 await tap('#bfChange');await view('menu');await tap('[data-bf-mode="0"]');
 await tap('#bfGo');await view('play');
 if(mobile){await size(390,844);await look('duoPortrait',true)}
 const duel=await playToEnd();assert(duel.winner===0||duel.winner===1);await look('pvp');
 const before=await p.evaluate(()=>JSON.stringify(qa.shuttle.game));
 await tap('#bfView');await tap('#bfPrev');await tap('#bfAngle');await look('side',true);
 await p.selectOption('#bfWhich','0');
 await p.locator('#bfSeek').evaluate(e=>{e.value=e.max;e.dispatchEvent(new Event('input',{bubbles:true}))});
 await look('match',true);
 if(mobile){await size(320,568);await look('review-small',true);await size(390,844)}
 await tap('#bfCloseTape');await view('end');
 assert.equal(before,await p.evaluate(()=>JSON.stringify(qa.shuttle.game)));
 assert.equal((await save()).together.shuttle.played,1);assert.equal((await save()).shuttle.played,0);
 await tap('#bfGo');await view('play');assert.equal(await p.evaluate(()=>qa.shuttle.game.serve),1);
 await tap('#bfPause');await tap('#bfExit');await pause(180);
 await open('shuttle',false,true);await view('menu');await look('solo');
 await tap('[data-bf-rank="0"]');await tap('#bfGo');await view('play');
 assert(await p.evaluate(()=>qa.shuttle.game.cpu));
 await look('playSolo',true);const solo=await playToEnd();await look('result');
 assert.equal((await save()).shuttle.played,1);
 await tap('#bfExit');await pause(320);
 assert(await p.evaluate(()=>!qa.shuttle.active&&qa.actor.root.parent===qa.scene&&qa.peer.root.parent===qa.scene&&!qa.keys.size));
 await p.reload({waitUntil:'domcontentloaded'});await ready();
 const loaded=await save();
 assert.equal(loaded.shuttle.played,1);assert.equal(loaded.shuttle.duo,1);
 assert.equal(loaded.together.shuttle.played,1);
 assert.deepEqual(errors,[]);
 console.log('PASS',mobile?'touch':'desktop','intact court door, arrival, dual control, relay, PvP, solo, rematch, return, save',relay,duel,solo);
}catch(e){console.log(errors);await shot('error').catch(()=>{});throw e}
finally{await browser.close();if(server.listening)server.close()}
