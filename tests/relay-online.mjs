import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {pair} from './party-pair.mjs';

const full=process.argv.includes('--full'),touch=process.argv.includes('--touch');
const {client,both,shot,pages,errors,close}=await pair(touch?'.tmp/relay-guest':full?'.tmp/relay-full':'.tmp/relay-online',{touch});
let finger;
const guest=(p,s)=>touch?p.tap(s):p.click(s);
async function hold(p,key){
  if(!touch||p!==pages[1])return p.keyboard.down(key);
  const id=key==='Space'?'#lfThrow':'#lfSteer [data-dir="'+(key==='a'?'-1':'1')+'"]';
  const r=await p.locator(id).boundingBox();
  assert(r&&r.width>0&&r.height>0,id);
  return finger.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:0,x:r.x+r.width/2,y:r.y+r.height/2}]});
}
const release=(p,key)=>touch&&p===pages[1]?finger.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}):p.keyboard.up(key);
const peek=p=>p.evaluate(()=>{
  const g=qa.lawn?.game;
  return {on:qa.lawn?.active,dlg:document.querySelector('dialog[open]')?.id,room:qa.online?.room.connected,
    phase:g?.phase,elapsed:g?.elapsed,leg:g?.leg,x:g?.x,aim:g?.aim,clock:g?.playTime,score:g?.score,caught:g?.caught};
});
const pause=p=>p.waitForFunction(()=>document.querySelector('#lawnHub[open] #lfHome')&&!document.querySelector('#lfRecap').hidden);
const live=p=>p.waitForFunction(()=>qa.lawn.active&&!document.querySelector('dialog[open]'));
async function trace(p){
  return p.evaluate(()=>{
    const g=qa.lawn.game;
    const num=v=>Number.isFinite(v)?+v.toFixed(2):'';
    return {leg:g.leg,phase:g.phase,x:num(g.x),r:num(g.runner),target:num(g.targetX),aim:num(g.aim),
      hit:num(g.shot?.end.x),h:num(g.shot?.end.y),p:num(g.shot?.power),diff:num(g.shot?.end.x-g.runner),tag:g.last?.text};
  });
}
const idle=p=>p.waitForFunction(()=>!qa.lawn.active&&!document.querySelector('dialog[open]'));
const waitLeg=(p,n)=>p.waitForFunction(n=>qa.lawn?.game?.leg===n&&qa.lawn.game.phase==='ready',n);
async function serve(p){
  await hold(p,'Space');
  await p.waitForFunction(()=>qa.lawn.game.power>=qa.lawn.game.ideal-.025);
  await release(p,'Space');
}
try{
  const a=await client('南枝'),b=await client('秋声',await a.evaluate(()=>qa.online.room.invite));
  if(touch)finger=await b.context().newCDPSession(b);
  assert.deepEqual(await both(p=>p.evaluate(()=>qa.online.room.relay)),[true,true]);
  await a.click('#roomButton');await shot(a,'chat');await a.click('#roomRelay');
  await a.click('[data-skin="2"]');await a.click('#lfStart');
  await b.waitForSelector('#relayInvite');await shot(a,'waiting');await shot(b,'notice');
  await guest(b,'#relayInvite');await shot(b,'invitation');await guest(b,'#lfStart');
  await both(live);await waitLeg(a,0);
  await b.waitForFunction(()=>qa.lawn.game.mateReady);
  const [fa,fb]=await both(p=>p.evaluate(()=>qa.foot.toArray()));
  assert(Math.abs(Math.hypot(fa[0]-fb[0],fa[2]-fb[2])-14.6)<.01);
  await shot(a,'player-a');await shot(b,'player-b');
  await serve(a);
  await b.waitForFunction(()=>qa.lawn.game.phase==='back');
  await shot(b,'inbound');
  await waitLeg(b,1);
  await both(p=>p.waitForFunction(()=>qa.lawn.game?.caught===1));
  await a.keyboard.down('a');await hold(b,'d');
  await b.waitForFunction(()=>qa.lawn.game.aim>1.94);await release(b,'d');
  await a.waitForFunction(()=>qa.lawn.game.x< -1.62);await a.keyboard.up('a');
  await b.waitForTimeout(210);await serve(b);await waitLeg(a,2);
  console.log('reciprocal',await both(peek));
  await both(p=>p.waitForFunction(()=>qa.lawn.game?.caught===2));
  if(touch)await b.tap('#lfPause');else await b.keyboard.press('p');await both(pause);
  await a.click('#lfContinue');await b.waitForTimeout(320);await shot(b,'pause');
  const [sa,sb]=await both(peek);assert.equal(sa.score,sb.score);assert.equal(sa.clock,sb.clock);
  await guest(b,'#lfContinue');await both(live);await waitLeg(a,2);
  if(full){
    // Timed input releases, with target assistance only for the long soak.
    let leg=2;
    while(true){
      const sender=pages[leg%2],receiver=pages[1-leg%2];
      await sender.waitForFunction(n=>qa.lawn.game?.phase==='end'||qa.lawn.game?.leg===n&&qa.lawn.game.phase==='ready',leg);
      const state=await peek(sender);
      if(state.phase==='end'||state.clock>58.5)break;
      await receiver.waitForFunction(n=>qa.lawn.game?.leg===n,leg);
      await sender.evaluate(()=>{const g=qa.lawn.game;g.aim=g.targetX-g.bias});
      const dx=await receiver.evaluate(()=>qa.lawn.game.receiveX-qa.lawn.game.x);
      if(Math.abs(dx)>.32){
        const key=dx>0?'d':'a';
        await hold(receiver,key);
        await receiver.waitForFunction(sign=>(qa.lawn.game.receiveX-qa.lawn.game.x)*sign<=.3,Math.sign(dx));
        await release(receiver,key);
      }
      await serve(sender);
      await sender.waitForFunction(()=>['turn','miss','end'].includes(qa.lawn.game.phase));
      console.log('toss',JSON.stringify(await trace(sender)));leg++;
    }
    await both(pause);const [one,two]=await both(peek);
    assert.equal(one.phase,'end');assert.equal(two.phase,'end');
    assert.equal(one.score,two.score);assert.equal(one.caught,two.caught);
    assert(one.caught>=10);console.log('shared score',one);
    await shot(a,'results');await a.click('#lfContinue');
    await b.waitForFunction(()=>document.querySelector('#lfContinue').textContent==='接受再战');
    await shot(b,'rematch');await guest(b,'#lfContinue');
    await both(live);await waitLeg(b,0);assert.equal((await peek(a)).score,0);
    await serve(b);await waitLeg(a,1);assert((await peek(b)).score>0);
  }
  await a.click('#lfPause');await both(pause);await a.click('#lfHome');await both(idle);
  await both(p=>p.waitForFunction(()=>!qa.scene.getObjectByName('中央大草坪 · 飞盘接力')&&!document.querySelector('#relayInvite:not([hidden])')));
  await a.waitForSelector('#academyUse');await a.keyboard.press('e');await a.click('#lfStart');
  await guest(b,'#relayInvite');await guest(b,'#lfStart');await both(live);
  await b.evaluate(()=>qa.online.room.close());await idle(a);
  assert(await a.evaluate(()=>window.campusSave()===null&&!qa.scene.getObjectByName('中央大草坪 · 飞盘接力')));
  assert.deepEqual(errors,[]);
  console.log('PASS two players, mirror, alternating passes, shared pause, vote, leave, rejoin and disconnect',full?'with full timed round and rematch':'');
}catch(e){
  for(const [i,p] of pages.entries())if(!p.isClosed()){
    console.log(i,await peek(p).catch(()=>{}));
    await shot(p,'fail'+i).catch(()=>{});
  }
  throw e;
}finally{await close()}
