import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {pair} from './party-pair.mjs';
const full=process.argv.includes('--full'),touch=process.argv.includes('--touch');
const {client,both,pages,shot,errors,close}=await pair(touch?'.tmp/chef-phone':'.tmp/chef-pair',{touch});
const tap=(p,id)=>touch&&p===pages[1]?p.tap(id):p.click(id);
const live=p=>p.waitForFunction(()=>qa.kitchen?.active&&!kitchenDoor.open&&ktCountdown.hidden&&!qa.kitchen.game.over);
const recap=p=>p.waitForFunction(()=>qa.kitchen.active&&kitchenDoor.open&&!ktRecap.hidden);
const status=p=>p.evaluate(()=>{
 const g=qa.kitchen.game;
 return [qa.online.room.connected,qa.kitchen.active,document.querySelector('dialog[open]')?.id,g?.tick,g?.score,
   g?.served,g?.hands,g?.perfect,g?.tool,g?.last,g?.orders.map(o=>o.id),ktComment.textContent];
});
const contribute=async (p,index)=>p.evaluate(j=>{
 const pan=document.querySelector('.kt-pot[data-pan="'+j+'"]');
 let lock=0;
 const act=()=>{
   const g=qa.kitchen.game;
   if(!g||g.over||kitchenDoor.open)return;
   const wok=g.pans[j];
   if(g.tick>lock){
     if(qa.kitchen.focus!==j){document.querySelector('[data-gauge="'+j+'"]').click()}
     if(wok.phase==='prep'){
       const food=document.querySelector('.kt-ing[data-want=true]');
       if(food){food.click();lock=g.tick+13}
     }else if(wok.heat>.763&&wok.phase==='cook'||wok.heat>.32&&!wok.flipped&&wok.phase==='cook'){
       pan.click();lock=g.tick+16;
     }
     if(j&&g.energy===4&&!g.rush)ktRush.click();
   }
   requestAnimationFrame(act);
 };
 act();
},index);
try{
 const a=await client('小满'),b=await client('小雨',await a.evaluate(()=>qa.online.room.invite));
 await a.click('#roomButton');await shot(a,'room');await a.click('#roomKitchen');
 await a.click('[data-kitchen-tool="2"]');await a.click('#ktStart');
 await b.waitForSelector('#KitchenInvite');await shot(b,'invited');
 await tap(b,'#KitchenInvite');await shot(b,'invite');await tap(b,'#ktStart');
 await both(live);
 assert.deepEqual(await both(p=>p.evaluate(()=>qa.kitchen.game.tool)),[2,2]);
 assert.deepEqual(await both(p=>p.evaluate(()=>qa.kitchen.focus)),[0,1]);
 await a.keyboard.press('1');await b.waitForFunction(()=>qa.kitchen.game.pans[0].food.length===1);
 await tap(b,'.kt-pot[data-pan="0"]');await tap(b,'[data-food="1"]');
 await a.waitForFunction(()=>qa.kitchen.game.pans[0].phase==='cook');await shot(b,'together');
 await tap(b,'#ktPause');await both(recap);const [ta,tb]=await both(status);assert.equal(ta[3],tb[3]);
 await a.click('#ktReturn');await a.waitForTimeout(460);await shot(b,'pause');assert.equal((await status(b))[3],ta[3]);
 await tap(b,'#ktReturn');await both(live);
 await Promise.all([contribute(a,0),contribute(b,1)]);
 await both(p=>p.waitForFunction(()=>qa.kitchen.game.hands.every(v=>v>0),null,{timeout:19300}));
 await shot(a,'both');await shot(b,'playing');
 console.log('co-op',await both(status));
 if(full){
   await both(p=>p.waitForFunction(()=>qa.kitchen?.game?.over&&kitchenDoor.open,null,{timeout:121000}));
   const [ra,rb]=await both(status);console.log('scores',ra,rb);
   assert.deepEqual(ra.slice(3,-1),rb.slice(3,-1));assert(ra[5]>12&&ra[7]>=5);
   assert.equal(ra[6][0]+ra[6][1],ra[5]);
   await shot(a,'end');await shot(b,'end-b');
   await a.click('#ktReturn');await b.waitForFunction(()=>ktReturn.innerText.includes('接受'));await tap(b,'#ktReturn');
   await both(live);assert.deepEqual(await both(p=>p.evaluate(()=>qa.kitchen.game.score)),[0,0]);
 }
 await tap(b,'#ktPause');await both(recap);await tap(b,'#ktQuit');
 await both(p=>p.waitForFunction(()=>!qa.kitchen.active&&!kitchenDoor.open));
 assert.deepEqual(await both(p=>p.evaluate(()=>campusSave()===null&&qa.online.room.connected&&kitchenHud.hidden)),[true,true]);
 await a.click('#roomButton');await a.click('#roomKitchen');await a.click('#ktStart');
 await b.waitForSelector('#KitchenInvite');await a.click('#ktClose');await b.waitForSelector('#KitchenInvite',{state:'hidden'});
 assert.deepEqual(errors,[]);console.log('PASS kitchen collaboration, one pan, pause, scores, replay, quit',full,touch);
}catch(e){
 console.log('failure',await Promise.all(pages.map(p=>status(p).catch(()=>''))));
 await Promise.all(pages.map((p,i)=>shot(p,'failed'+i).catch(()=>{})));throw e;
}finally{await close()}
