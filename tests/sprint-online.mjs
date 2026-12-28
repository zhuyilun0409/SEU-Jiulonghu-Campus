import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {pair} from './party-pair.mjs';

const touch=process.argv.includes('--touch'),full=process.argv.includes('--full'),extra=process.argv.includes('--three');
const scoring=process.argv.includes('--score');
const dir=touch?'.tmp/sprint-guest':'.tmp/sprint-room';
const {client,both,shot,pages,errors,close}=await pair(dir,{touch});
const waitPhase=phase=>both(p=>p.waitForFunction(v=>qa.party.game?.kind==='rush'&&qa.party.game.phase===v,phase,{timeout:24000}));
try{
  const host=await client('南枝'),link=await host.evaluate(()=>qa.online.room.invite);
  const guest=await client('秋声',link),third=extra?await client('向阳',link):null;
  const tap=(p,s)=>touch&&p!==host?p.tap(s):p.click(s);
  assert((await both(p=>p.evaluate(()=>qa.online.room.sprint))).every(Boolean));
  await host.keyboard.press('o');await host.click('[data-mode="rush"]');
  await host.click('[data-course="late"]');if(scoring)await host.click('[data-order="score"]');await shot(host,'start');await host.click('#cupGo');
  for(const p of pages.slice(1)){
    await p.waitForSelector('#partyInvite');await tap(p,'#partyInvite');
    assert.match(await p.innerText('#cupRoomInfo'),/赶铃/);assert.match(await p.innerText('#cupRoomInfo'),scoring?/积分赛/:/竞速赛/);
    await shot(p,'invite');await tap(p,'#cupGo');
  }
  await both(p=>p.waitForFunction(n=>qa.party.table?.names.length===n,pages.length));
  assert(await guest.isDisabled('#cupGo'));await shot(host,'seats');
  await host.click('#cupGo');await waitPhase('ready');
  const info=await both(p=>p.evaluate(()=>[qa.party.game.course,qa.party.game.seed,qa.party.game.objects.length]));
  for(const t of info)assert.deepEqual(t,info[0]);
  assert.equal(info[0][0],'late');await waitPhase('live');
  const start=Date.now();
  await host.keyboard.press('a');
  if(touch)await tap(guest,'[data-rush="right"]');else await guest.keyboard.press('d');
  await both(p=>p.waitForFunction(()=>qa.party.game.sprint.team[0].target===-1&&qa.party.game.sprint.team[1].target===1,null,{timeout:3800}));
  console.log('lane changes',Date.now()-start,'ms',info[0]);
  await host.keyboard.press('Space');await host.keyboard.press('Space');
  await both(p=>p.waitForFunction(()=>qa.party.game.sprint.team[0].jumps===2,null,{timeout:2800}));
  await both(p=>shot(p,p===host?'jump':p===guest?'guest':'third'));
  await both(p=>p.waitForFunction(()=>qa.scene.getObjectByName('早八冲刺 · 好友')?.visible,null,{timeout:3500}));
  assert.equal(await guest.locator('.rush-racer').count(),pages.length);
  await tap(guest,'#cupPause');assert(!await guest.isVisible('#cupFreeze'));assert(!await guest.isVisible('#rushRetry'));
  const before=await guest.evaluate(()=>qa.party.game.elapsed);
  await guest.waitForTimeout(315);assert(await guest.evaluate(()=>qa.party.game.elapsed)>before);
  await tap(guest,'#cupGo');
  if(third){
    await tap(third,'#cupPause');await tap(third,'#cupBack');
    await host.waitForFunction(()=>qa.party.game.sprint.team[2].out);
    assert(!await third.evaluate(()=>qa.party.active));console.log('third withdrew, two remain');
  }
  await guest.waitForTimeout(680);await shot(guest,'live');await shot(host,'host');
  if(touch){
    for(const [width,height] of [[844,390],[568,320],[320,568],[390,844]]){
      await guest.setViewportSize({width,height});await guest.waitForTimeout(280);
      await shot(guest,'live'+width);
      const rects=await guest.evaluate(()=>[...document.querySelectorAll('#rushRunInfo,#rushClock,#rushRoute,#rushAction,#rushWallet,#cupPause')]
        .map(n=>{const b=n.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,id:n.id}}).filter(r=>r.w&&r.h));
      for(const a of rects){
        assert(a.x>=-1&&a.x+a.w<=width+2,a.id+' viewport '+width);
        for(const b of rects){
          if(a!==b&&Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>2&&Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>2)
            throw Error([width,a.id,b.id,'overlap']);
        }
      }
    }
  }
  if(full){
    for(const p of [host,guest])await p.evaluate(()=>{
      const keys={left:'KeyA',right:'KeyD',hurdle:'Space',stack:'Space',second:'Space',banner:'KeyS'};
      let at=0;
      const watch=setInterval(()=>{
        const g=qa.party.game;if(!g||g.phase!=='live'){clearInterval(watch);return}
        const part=document.getElementById('rushAction');
        if(part.hidden||!part.classList.contains('now')||g.elapsed-at<.36)return;
        const label=part.lastElementChild.textContent;
        const code=keys[/左|A/.test(label)?'left':/右|D/.test(label)?'right':/蹲|S/.test(label)?'banner':'stack'];
        at=g.elapsed;
        for(const type of ['keydown','keyup'])dispatchEvent(new KeyboardEvent(type,{code,cancelable:true}));
      },45);
    });
    await host.waitForFunction(()=>qa.party.game.players[0].d>445,null,{timeout:78000});
    await shot(guest,'half');await shot(host,'mid');
    await Promise.all([host,guest].map(p=>p.waitForSelector('#party[data-view="summary"] .sprint-row',{timeout:140000})));
    const results=await Promise.all([host,guest].map(p=>p.evaluate(()=>qa.party.game.sprint.scores)));
    assert.deepEqual(results[0],results[1]);assert.equal(results[0].filter(Boolean).length,2);
    for(const row of results[0].filter(Boolean))assert(row[0]>47000&&row[1]>0);
    await shot(host,'end');await shot(guest,'podium');
    if(process.argv.includes('--review')){
      const state=()=>guest.evaluate(()=>JSON.stringify([qa.party.game.sprint.scores,qa.actor.gender,qa.state.gender,window.campusSave()]));
      const previous=await state();
      await tap(guest,'#rrOpen');await guest.waitForSelector('#rrBar');
      assert.equal(await guest.locator('#rrSeat option').count(),2);
      await guest.selectOption('#rrSeat','0');
      await guest.waitForFunction(()=>qa.actor.gender==='male');
      await guest.locator('#rrRange').evaluate(el=>{el.value=625;el.dispatchEvent(new Event('input'))});
      await guest.waitForFunction(()=>rrPlay.dataset.mode==='hold');
      const frozen=await guest.evaluate(()=>[qa.actor.root.position.toArray(),rrRange.value,+qa.party.still]);
      assert.equal(frozen[2],1);
      await shot(guest,'perspective');await guest.waitForTimeout(310);
      assert.deepEqual(await guest.evaluate(()=>[qa.actor.root.position.toArray(),rrRange.value,+qa.party.still]),frozen);
      await tap(guest,'#rrView');await tap(guest,'#rrPlay');
      await guest.waitForFunction(()=>+rrRange.value>649);
      await shot(guest,'side');await tap(guest,'#rrSnap');
      await guest.waitForSelector('#rrPhoto:not([hidden])');
      await guest.locator('#rrImage').evaluate(img=>img.decode());
      assert(await guest.locator('#rrImage').evaluate(img=>img.naturalWidth>300&&img.src.length>22000));
      await shot(guest,'photo');await tap(guest,'#rrReturn');await tap(guest,'#rrClose');
      assert.equal(await state(),previous);
      console.log('PASS LAN replay at rest, switch perspective, restore and invite');
    }
    const first=await host.locator('.sprint-row strong').first().innerText();
    assert.equal(first,scoring?Math.max(...results[0].filter(Boolean).map(x=>x[1]))+' 分':(Math.min(...results[0].filter(Boolean).map(x=>x[0]))/1000).toFixed(3)+' 秒');
    await host.click('#cupGo');await host.waitForSelector('#cupTeam div');
    await guest.waitForFunction(()=>document.querySelector('#cupGo').textContent==='查看组队');
    await tap(guest,'#cupGo');await guest.waitForSelector('#cupTeam div');
    assert.match(await guest.innerText('#cupRoomInfo'),/原路再跑/);await tap(guest,'#cupGo');
    await host.waitForFunction(()=>qa.party.table.names.length===2);await host.click('#cupGo');
    for(const p of [guest,host]){
      await p.waitForFunction(()=>qa.party.game?.phase==='ready');
      assert.deepEqual(await p.evaluate(()=>[qa.party.game.seed,qa.party.game.sprint.order,qa.party.game.players[0].points]),[info[0][1],scoring?'score':'time',0]);
    }
    await tap(guest,'#cupPause');await tap(guest,'#cupBack');
    await host.waitForSelector('#cupSetup');await host.click('#cupBack');
    console.log('PASS synchronized results',results[0],Date.now()-start);
  }else{
    await tap(guest,'#cupPause');await tap(guest,'#cupBack');
    await host.waitForSelector('#cupSetup');await host.click('#cupBack');
  }
  await host.keyboard.press('o');await host.click('[data-mode="basket"]');await host.click('#cupGo');
  await guest.waitForSelector('#partyInvite');await host.click('#cupBack');
  for(const p of pages)assert(await p.evaluate(()=>qa.online.room.connected&&!qa.party.active&&window.campusSave()===null));
  assert.deepEqual(errors,[]);
  console.log('PASS LAN same route, independent pickups, two inputs, double jump, ghost, pause clock, room reuse');
}catch(e){
  console.error(e,errors);
  await Promise.allSettled(pages.map((p,i)=>p.screenshot({path:dir+'/fail-'+i+'.jpg',quality:92})));
  throw e;
}finally{await close()}
