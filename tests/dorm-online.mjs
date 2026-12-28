import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {pair} from './party-pair.mjs';

const touch=process.argv.includes('--touch');
const {client,both,shot,pages,errors,close}=await pair(touch?'.tmp/dorm-guest':'.tmp/dorm-online',{touch});
const action=(p,n)=>{
  const q=p.locator('[data-dt="'+n+'"]:visible').first();
  return touch&&p===pages[1]?q.tap():q.click();
};
const call=(p,k)=>p.click('[data-dt="choose"][data-kind="'+k+'"]');
const read=p=>p.evaluate(()=>qa.dorm.view);
try{
  const a=await client('南枝'),b=await client('秋声',await a.evaluate(()=>qa.online.room.invite));
  assert.deepEqual(await both(p=>p.evaluate(()=>qa.online.room.dorm)),[true,true]);
  for(const k of ['landlord','mahjong']){
    await a.click('#pause');await a.click('#dormMenu');
    await call(a,k);
    await b.waitForSelector('#dormInvite');
    await shot(b,k+'-invited');
    if(touch)await b.tap('#dormInvite');else await b.click('#dormInvite');
    await action(b,'join');
    await a.waitForSelector('[data-dt="start"]:enabled');
    await shot(a,k+'-lobby');await action(a,'start');
    await both(p=>p.waitForSelector('#dtHand [data-piece]'));
    const check=await both(read);
    assert.equal(check[0].turn,0);
    for(const [j,g] of check.entries()){
      assert(g.players.every((x,i)=>x.hand.length===(i===j?x.count:0)));
      assert(!g.stock&&!g.queue&&!g.spent);
    }
    if(k==='landlord'){
      await a.click('[data-bid="3"]');
      await both(p=>p.waitForFunction(()=>qa.dorm.view.phase==='play'&&qa.dorm.view.landlord===0));
      assert.deepEqual((await read(a)).kitty,(await read(b)).kitty);
    }
    await action(a,'hint');await shot(a,k+'-hand');await action(a,'go');
    await both(p=>p.waitForFunction(n=>qa.dorm.view.seq>=n,k==='mahjong'?1:2));
    const first=await both(read);
    if(k==='mahjong')assert.deepEqual(first[0].players[0].river,first[1].players[0].river);
    else{
      assert.deepEqual(first[0].prior.cards,first[1].prior.cards);
      await action(b,'pass');
    }
    await both(p=>action(p,'auto'));
    await both(p=>p.waitForSelector('[data-dt="auto"][aria-pressed=true]'));
    await a.waitForTimeout(3200);await shot(b,k+'-play');
    if(touch){
      await b.setViewportSize({width:844,height:390});
      await b.waitForTimeout(180);
      await shot(b,k+'-wide');
      await b.setViewportSize({width:390,height:844});
      await b.waitForTimeout(180);
      assert.equal(await b.evaluate(()=>window.campusSave()),null);
    }
    if(k==='mahjong'){
      await action(b,'auto');
      await b.waitForSelector('[data-dt="auto"][aria-pressed=false]');
      await action(b,'auto');
    }
    await both(p=>p.waitForSelector('#dtShade[data-view="end"]',{timeout:k==='mahjong'?169000:105000}));
    const end=await both(read);
    assert.equal(end[0].winner,end[1].winner);
    assert.deepEqual(end[0].delta,end[1].delta);
    assert.deepEqual(end[0].scored,end[1].scored);
    await shot(a,k+'-end');
    if(k==='mahjong'){
      await both(p=>action(p,'scores'));
      const rows=await both(p=>p.evaluate(()=>[...document.querySelectorAll('.dt-register:not(.dt-cap) span')].map(x=>Number(x.textContent))));
      for(const r of rows)assert.deepEqual(r,end[0].delta);
      await shot(a,'mahjong-book');await both(p=>action(p,'dismiss'));
    }
    await action(b,'again');await b.waitForSelector('[data-dt="again"]:disabled');
    assert.equal((await read(a)).phase,'over');await action(a,'again');
    await both(p=>p.waitForFunction(()=>qa.dorm.view&&qa.dorm.view.phase!=='over'));
    const fresh=await both(read);
    if(k==='mahjong'){
      await both(p=>action(p,'log'));await both(p=>action(p,'scores'));
      for(const p of pages)assert.equal(await p.locator('.dt-register:not(.dt-cap)').count(),1);
      await both(p=>action(p,'dismiss'));
    }
    for(const [i,g] of fresh.entries()){
      assert.equal(g.turn,1);
      assert(g.players.every((x,j)=>x.hand.length===(i===j?x.count:0)));
      assert.equal(g.seq,0);
    }
    await action(b,'exit');await action(b,'back');
    await a.waitForFunction(()=>document.querySelector('#dormTable [data-seat="1"]')?.textContent.includes('托管'));
    await action(a,'exit');await action(a,'back');
    await both(p=>action(p,'exit'));
    await both(p=>p.waitForFunction(()=>!document.querySelector('dialog[open]')));
    console.log('PASS',k,end[0].reason,'synchronized',end[0].seq,'moves, agreed rematch, leadership rotation and bot takeover');
  }
  await a.keyboard.press('o');await a.click('[data-mode="basket"]');await a.click('#cupGo');
  await b.waitForSelector('#partyInvite');
  assert(!await b.isVisible('#dormInvite'));
  assert.deepEqual(errors,[]);
  console.log('PASS return to campus and start a new basketball room');
}catch(e){
  await Promise.allSettled(pages.map((p,i)=>shot(p,'error-'+i)));
  throw e;
}finally{await close()}
