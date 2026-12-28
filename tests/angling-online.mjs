import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {pair} from './party-pair.mjs';
const full=process.argv.includes('--full'),touch=process.argv.includes('--touch');
const {client,both,pages,shot,errors,close}=await pair(touch?'.tmp/angler-phone':'.tmp/angler-room',{touch});
const tap=(p,id)=>touch&&p===pages[1]?p.tap(id):p.click(id);
const live=p=>p.waitForFunction(()=>qa.fishing?.active&&!fishClub.open&&qa.fishing.game.live&&!qa.fishing.game.over);
const wait=p=>p.waitForFunction(()=>fishClub.open&&!afRecap.hidden);
const pause=p=>p.waitForFunction(()=>qa.fishing.active&&fishClub.open&&!afRecap.hidden);
const status=p=>p.evaluate(()=>[qa.online.room.connected,qa.fishing.active,document.querySelector('dialog[open]')?.id,
  qa.fishing.game?.phase,qa.fishing.game?.remaining,qa.fishing.game?.score,qa.fishing.opponent?.score,afLine.textContent,afContinue.textContent]);
const play=async p=>p.evaluate(()=>{
 let down=false,side=0;
 const signal=(code,b)=>dispatchEvent(new KeyboardEvent(b?'keydown':'keyup',{code,bubbles:true}));
 const frame=()=>{
   const g=qa.fishing.game;if(!g||g.over||fishClub.open)return;
   let k=false,axis=0;
   switch(g.phase){
    case 'ready':afNear.click();k=!g.button;break;
    case 'load':k=g.distance<g.shoals[0].r-.63;break;
    case 'bite':k=g.age>.21;break;
    case 'fight':k=g.tension<.38||g.button&&g.tension<.663;axis=-g.direct;break;
    case 'catch':k=g.age>.58;break;
   }
   if(k!==down)signal('Space',down=k);
   if(axis!==side){
     if(side)signal(side===1?'KeyD':'KeyA',false);
     if(axis)signal(axis===1?'KeyD':'KeyA',true);
     side=axis;
   }
   requestAnimationFrame(frame);
 };
 frame();
});
try{
 const a=await client('聆风'),b=await client('望江',await a.evaluate(()=>qa.online.room.invite));
 assert.deepEqual(await both(p=>p.evaluate(()=>qa.online.room.club)),[true,true]);
 await a.click('#roomButton');await shot(a,'room');await a.click('#roomAngling');
 await a.click('[data-fish-select=bank2]');await a.click('[data-fish-select=slot2]');await a.click('#afLaunch');
 await b.waitForSelector('#AnglingInvite');await shot(b,'invited');
 await tap(b,'#AnglingInvite');await shot(b,'invite');await tap(b,'#afLaunch');
 await both(live);const [pa,pb]=await both(p=>p.evaluate(()=>qa.foot.toArray()));
 console.log('shores',pa,pb);assert(Math.abs(Math.hypot(pa[0]-pb[0],pa[2]-pb[2])-1.83)<.05);
 await shot(a,'ready-a');await shot(b,'ready-b');
 const markers=await both(p=>p.evaluate(()=>qa.fishing.game.shoals));
 assert.deepEqual(markers[0],markers[1]);
 await tap(b,'#afFar');
 await a.waitForFunction(()=>Math.abs(qa.fishing.opponent.aim)>.21);
 await a.keyboard.down('Space');await a.waitForFunction(()=>qa.fishing.game.distance>11.35);
 await a.keyboard.up('Space');await b.waitForFunction(()=>qa.fishing.opponent.phase==='wait');
 await tap(b,'#afPause');await both(pause);
 const [ta,tb]=await both(status);assert.equal(ta[4],tb[4]);
 await a.click('#afContinue');await b.waitForTimeout(430);await shot(b,'pause');
 assert.equal((await status(b))[4],ta[4]);
 await tap(b,'#afContinue');await both(live);
 await both(play);
 await both(p=>p.waitForFunction(()=>qa.fishing.game.score>0&&qa.fishing.opponent.score>0,null,{timeout:29000}));
 await shot(b,'playing');console.log('live',await both(status));
 if(full){
   await both(p=>p.waitForFunction(()=>qa.fishing.game?.over&&fishClub.open,null,{timeout:116000}));
   const [ra,rb]=await both(status);console.log('scores',ra,rb);assert.equal(ra[5],rb[6]);assert.equal(ra[6],rb[5]);
   await shot(a,'end');await shot(b,'end-b');
   await a.click('#afContinue');await tap(b,'#afContinue');await both(live);
   assert(await a.evaluate(()=>qa.fishing.game.score===0&&qa.fishing.opponent.score===0));
 }
 await tap(b,'#afPause');await both(wait);await tap(b,'#afQuit');
 await both(p=>p.waitForFunction(()=>!qa.fishing.active&&!fishClub.open));
 assert.deepEqual(await both(p=>p.evaluate(()=>campusSave()===null&&qa.online.room.connected&&!qa.scene.children.some(x=>x.name.startsWith('湖畔垂钓')))),[true,true]);
 await a.click('#roomButton');await a.click('#roomAngling');await a.click('#afLaunch');
 await b.waitForSelector('#AnglingInvite');await a.click('#afClose');await b.waitForSelector('#AnglingInvite',{state:'hidden'});
 assert.deepEqual(errors,[]);console.log('PASS shared seed, host scoring, real local clients, pause, leave, repeat',full,touch);
}catch(e){
 console.log('fail',await Promise.all(pages.map(p=>status(p).catch(()=>''))));
 await Promise.all(pages.map((p,i)=>shot(p,'failed'+i).catch(()=>{})));throw e;
}finally{await close()}
