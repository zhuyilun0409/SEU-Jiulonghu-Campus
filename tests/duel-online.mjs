// Two isolated browser clients, one real room service. Only control the game via its UI.
import assert from 'node:assert/strict';
import {pair,matchLayout} from './party-pair.mjs';

const touch=process.argv.includes('--touch');
const {client,shot,both,pages,errors,close}=await pair(process.env.SHOTS||(touch?'.tmp/duel-guest':'.tmp/duel-pair'),{touch});
const phone=p=>touch&&p===pages[1];
const press=(p,s)=>phone(p)?p.tap(s):p.click(s);
const cast=(p,key)=>phone(p)?
  p.tap(key==='a'?'[data-duel-key="4"][data-side="-1"]':'[data-duel-key="'+key+'"]'):p.keyboard.press(key);
const live=()=>both(p=>p.waitForFunction(()=>qa.duel?.active&&qa.duel.game.stage==='live'));
const back=()=>both(p=>p.waitForFunction(()=>!qa.duel.active&&!qa.party.active&&!qa.party.table));
async function challenge(a,b,first){
  if(first||phone(a)){
    await press(a,'#quickParty');await press(a,'button[data-mode="duel"]');
  }else await a.keyboard.press('z');
  await press(a,'[data-power-category="classic"]');
  await press(a,'[data-power="flare"]');
  if(first)await shot(a,'pvp-choose');
  await press(a,'#cupGo');await press(b,'#partyInvite');
  await press(b,'[data-power-category="classic"]');
  await press(b,'[data-power="volt"]');
  if(first)await shot(b,'pvp-join');
  if(touch&&first){
    await b.tap('#cupMoves summary');
    assert.equal(await b.locator('.cupMovePage>div').count(),3);
    assert.match(await b.innerText('.cupMovePage'),/基础伤害 8/);
    await shot(b,'moves');
    await b.tap('#cupMoves summary');
  }
  await press(b,'#cupGo');
  await both(p=>p.waitForFunction(()=>qa.party.table?.names.length===2));
  assert(await b.isDisabled('#cupGo'));
  if(first)await shot(a,'pvp-lobby');
  await press(a,'#cupGo');await live();
}
try{
  const a=await client('青梅'),b=await client('竹影',await a.evaluate(()=>qa.online.room.invite));
  const before=await both(p=>p.evaluate(()=>qa.foot.toArray()));
  assert.deepEqual(await both(p=>p.evaluate(()=>qa.online.room.duel)),[true,true]);
  await challenge(a,b,true);
  if(touch)await shot(b,'mobile-play');
  assert.deepEqual(await both(p=>p.locator('#duelCPU em').textContent()),['竹影','青梅']);
  assert.deepEqual(await both(p=>p.evaluate(()=>qa.duel.game.hero)),['flare','volt']);
  await a.keyboard.press('1');
  await a.waitForFunction(()=>qa.duel.game.fighters[1].lock>50);
  await a.keyboard.press('3');
  await a.waitForSelector('#duelCPU .duelLock:visible');
  await b.waitForSelector('#duelSelf .duelLock:visible');
  await Promise.all([shot(a,'pvp-hold'),shot(b,'pvp-bound')]);
  await both(p=>p.waitForFunction(()=>qa.duel.game.stats.some(s=>s.bonusDamage===8)));
  await shot(a,'pvp-nova');
  assert.deepEqual(await both(p=>p.evaluate(()=>qa.duel.game.fighters.map(f=>f.hp))),[[100,53],[53,100]]);
  console.log('PASS independent picks, mirrored names, timed control and bonus');
  await b.waitForFunction(()=>!qa.duel.game.fighters[0].lock);
  await cast(b,'1');
  await a.waitForFunction(()=>qa.duel.game.fighters[0].lock>0);
  await cast(b,'2');
  await both(p=>p.waitForFunction(()=>qa.duel.game.stats.every(s=>s.followUps)));
  await cast(b,'a');
  await both(p=>p.waitForFunction(()=>qa.duel.game.fighters.some(f=>f.cd[4])));
  await a.keyboard.press('Escape');await a.waitForSelector('#duelPaused');
  const tick=await a.evaluate(()=>qa.duel.game.clock);
  await a.waitForFunction(t=>qa.duel.game.clock>t+12,tick);
  await press(a,'#duelResume');
  console.log('PASS guest inputs, dodge and continuous clock');
  const until=Date.now()+62000;
  while(Date.now()<until){
    const key=await a.evaluate(()=>{
      const g=qa.duel.game,f=g.fighters[0];
      if(g.stage==='done')return 'done';
      if(g.stage!=='live'||f.action||f.recovery||f.lock)return;
      if(!f.cd[1])return '1';
      if(!f.cd[3])return '3';
      if(!f.cd[2])return '2';
      if(!f.cd[0]&&f.palms)return 'j';
    });
    if(key==='done')break;
    if(key)await a.keyboard.press(key);
    await a.waitForTimeout(85);
  }
  await both(p=>p.waitForSelector('#duelResult'));
  const results=await both(p=>p.evaluate(()=>({wins:qa.duel.game.wins,stats:qa.duel.game.stats})));
  assert.deepEqual(results[0].wins,[2,0]);assert.deepEqual(results[1].wins,[0,2]);
  assert.deepEqual(results[0].stats,results[1].stats.reverse());
  if(touch){
    for(const [width,height] of [[390,844],[320,568],[568,320],[844,390]]){
      await b.setViewportSize({width,height});
      await shot(b,'end-'+width);
      await matchLayout(b,['#againAccept','#againPower','#againNo','#duelReplay','#duelResult [data-duel-close]']);
    }
  }
  await shot(a,'pvp-result');await shot(b,'pvp-result-guest');
  if(process.argv.includes('--rematch')){
    await both(p=>p.waitForSelector('#againPower'));
    assert.equal(await a.inputValue('#againPower'),'flare');
    await b.selectOption('#againPower','electronics');await press(b,'#againAccept');
    await a.waitForFunction(()=>againAccept.textContent==='接受再战');
    assert(await b.isDisabled('#againPower'));assert(await b.isDisabled('#againAccept'));
    assert.equal(await a.evaluate(()=>qa.duel.game.stage),'done');
    await a.selectOption('#againPower','math');
    await shot(a,'duel-invited');await shot(b,'duel-wait');
    await press(a,'#againAccept');await live();
    assert.deepEqual(await both(p=>p.evaluate(()=>qa.duel.game.hero)),['math','electronics']);
    assert.deepEqual(await both(p=>p.evaluate(()=>qa.duel.game.wins)),[[0,0],[0,0]]);
    assert.equal(await a.locator('#playAgain').count(),0);
    await cast(b,'3');
    await both(p=>p.waitForFunction(()=>qa.duel.game.fighters.some(f=>f.cd[3]>0)));
    await shot(a,'duel-again');
    if(touch)await shot(b,'mobile-again');
    await a.keyboard.press('Escape');await press(a,'#duelPaused [data-duel-close]');await back();
    console.log('PASS mutual rematch, exchanged powers, fresh record, control and exit');
  }else{
    await press(a,'#duelReplay');await press(b,'#duelResult [data-duel-close]');
    await press(a,'#cupBack');await back();
  }
  console.log('PASS full match, mirrored wins and stats, return to lobby and campus');
  await challenge(b,a,false);
  if(touch){await b.tap('#duelPause');await shot(b,'guide')}else await b.keyboard.press('Escape');
  await press(b,'#duelPaused [data-duel-close]');await back();
  for(const [i,p] of pages.entries()){
    const pos=await p.evaluate(()=>qa.foot.toArray());
    assert(Math.hypot(pos[0]-before[i][0],pos[2]-before[i][2])<.05);
    assert(await p.evaluate(()=>qa.online.room.connected&&window.campusSave()===null));
  }
  if(touch)await b.tap('#roomButton');else await b.keyboard.press('Enter');
  await b.fill('#roomInput','再来一局');
  if(touch)await b.tap('#roomSend button[type=submit]');else await b.press('#roomInput','Enter');
  await a.waitForFunction(()=>document.getElementById('roomHistory').textContent.includes('再来一局'));
  assert.deepEqual(errors,[]);
  console.log('PASS reverse invitation, withdrawal, chat, positions and no solo saves');
}catch(e){
  for(const [i,p] of pages.entries()){
    console.error(await p.evaluate(()=>[qa.party?.table,qa.duel?.game?.stage,qa.duel?.game?.stats,
      document.getElementById('cupProblem')?.innerText]).catch(()=>null));
    await shot(p,'fail-'+i).catch(()=>{});
  }
  throw e;
}finally{await close()}
