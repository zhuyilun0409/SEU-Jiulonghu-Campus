import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {pair,matchLayout} from './party-pair.mjs';

const touch=process.argv.includes('--touch');
const dir=touch?'.tmp/basket-guest':'.tmp/basket-online';
const {client,both,shot,pages,errors,close}=await pair(dir,{touch});
const waitPhase=phase=>both(p=>p.waitForFunction(v=>qa.party.game?.kind==='basket'&&qa.party.game.phase===v,phase,{timeout:20000}));
try{
  const host=await client('南枝');
  const guest=await client('秋声',await host.evaluate(()=>qa.online.room.invite));
  const tap=s=>touch?guest.tap(s):guest.click(s);
  const ctx=touch?await guest.context().newCDPSession(guest):null;
  async function center(s,id){
    const r=await guest.locator(s).boundingBox();
    assert(r&&r.height>0&&r.width>0,s);
    return {id,x:r.x+r.width/2,y:r.y+r.height/2};
  }
  const contacts=(type,touchPoints=[])=>ctx.send('Input.dispatchTouchEvent',{type,touchPoints});
  async function drive(){
    if(!touch){await guest.keyboard.down('w');return}
    const stick=await center('#cupStick',0);stick.y-=37;
    await contacts('touchStart',[stick]);return stick;
  }
  const stop=()=>touch?contacts('touchEnd'):guest.keyboard.up('w');
  await host.keyboard.press('o');
  await host.click('[data-mode="basket"]');
  assert.match(await host.innerText('#cupCategory'),/好友房/);
  await host.click('[data-basket-venue="gym"]');
  await host.click('#cupGo');
  await guest.waitForSelector('#partyInvite');
  if(touch)await shot(guest,'invite');
  await tap('#partyInvite');
  await tap('#cupGo');
  await both(p=>p.waitForFunction(()=>qa.party.table?.mode==='basket'&&qa.party.table.names.length===2));
  assert(await guest.isDisabled('#cupGo'));
  await host.click('#cupGo');
  await waitPhase('ready');
  assert.deepEqual(await both(p=>p.evaluate(()=>qa.party.game.court)),['gym','gym']);
  await host.waitForTimeout(4200);
  await waitPhase('live');
  if(touch)await shot(guest,'defense');
  await host.keyboard.down('a');await host.keyboard.press('f');await host.keyboard.up('a');
  await both(p=>p.waitForFunction(()=>qa.party.game.players[0].motion==='cross'));
  await both(p=>p.waitForFunction(()=>qa.party.game.players[0].hand===-1&&!qa.party.game.players[0].motion));
  await host.keyboard.down('e');
  await both(p=>p.waitForFunction(()=>qa.party.game.players[0].motion==='set'));
  await host.waitForFunction(()=>qa.party.game.players[0].mt>=.59);
  await host.keyboard.up('e');
  await both(p=>p.waitForFunction(()=>qa.party.game.players[0].shots===1&&qa.party.game.ball.y>2.5,null,{timeout:5000}));
  const synced=await both(p=>p.evaluate(()=>({shots:qa.party.game.players[0].shots,ball:qa.party.game.ball.mode,phase:qa.party.game.phase,
    grade:qa.party.game.ball.grade,privateRoll:'roll' in qa.party.game.ball||'made' in qa.party.game.ball})));
  assert.deepEqual(synced[0],synced[1]);
  assert.equal(synced[0].shots,1);
  assert.equal(synced[0].privateRoll,false);assert(synced[0].grade);
  const startZ=await guest.evaluate(()=>qa.party.game.players[1].z);
  await drive();
  try{
    // Verify displacement on BOTH peers, independent of the check-ball spot,
    // network sampling interval and renderer frame rate.
    await both(p=>p.waitForFunction(z=>qa.party.game.players[1].z<z-.7,startZ,{timeout:4500}));
  }finally{await stop()}
  await both(p=>p.waitForFunction(()=>qa.party.game.ball.mode!=='shot',null,{timeout:5000}));
  const result=await both(p=>p.evaluate(()=>({
    points:qa.party.game.players[0].points,made:qa.party.game.players[0].made,mode:qa.party.game.ball.mode,
    owner:qa.party.game.ball.owner
  })));
  assert.deepEqual(result[0],result[1]);
  // With the opening shot outside the arc, both peers must see either
  // three points and the change of possession, or the same live rebound.
  assert.deepEqual(result[0],result[0].made?
    {points:3,made:1,mode:'held',owner:1}:{points:0,made:0,mode:'loose',owner:-1});
  await shot(host,'basket-online');
  if(result[0].made){
    if(!touch)await guest.keyboard.down('Shift');
    const stick=await drive();
    await guest.waitForFunction(()=>qa.party.game.players[1].z< -1.8);
    if(touch)await contacts('touchStart',[stick,await center('#cupActions [data-act="1"]',1)]);
    else {await guest.keyboard.press('e');await guest.keyboard.up('Shift')}
    await stop();
    await both(p=>p.waitForFunction(()=>qa.party.game.players[1].motion==='layup'));
    assert.deepEqual(await both(p=>p.evaluate(()=>[qa.party.game.ball.kind,qa.party.game.players[1].side])),
      [['layup',1],['layup',1]]);
    await both(p=>p.waitForFunction(()=>qa.party.game.ball.y>2.63));
    await shot(guest,'basket-guest-layup');
    console.log('PASS guest drive and right-hand layup synchronized');
  }
  if(process.argv.includes('--rematch')){
    await both(p=>p.waitForSelector('#againAccept',{timeout:104000}));
    assert.match(await guest.textContent('#againStatus'),/换你先发球/);
    if(touch){
      for(const [width,height] of [[390,844],[320,568],[568,320],[844,390]]){
        await guest.setViewportSize({width,height});
        await shot(guest,'result-'+width);
        await matchLayout(guest,['#againAccept','#againNo','#cupBack','#cupGo']);
      }
    }
    await host.click('#againAccept');
    await guest.waitForFunction(()=>againAccept.textContent==='接受再战');
    await shot(guest,'basket-again');
    assert.equal(await guest.evaluate(()=>qa.party.game.phase),'end');
    assert(await host.isDisabled('#againAccept'));
    await tap('#againAccept');await waitPhase('ready');
    const seat=p=>p.evaluate(()=>[qa.party.index,qa.party.game.ball.owner,qa.party.game.players[0].name,qa.party.game.court]);
    assert.deepEqual(await both(seat),[[1,0,'秋声','gym'],[0,0,'秋声','gym']]);
    await waitPhase('live');
    if(touch){
      await contacts('touchStart',[await center('#cupActions [data-act="1"]',0)]);
      await both(p=>p.waitForFunction(()=>qa.party.game.players[0].motion==='set'));
      await guest.waitForFunction(()=>qa.party.game.players[0].mt>.46);
      await shot(guest,'release');await stop();
    }else await guest.keyboard.press('e');
    await both(p=>p.waitForFunction(()=>qa.party.game.players[0].shots===1));
    await shot(guest,'basket-second');
    if(touch)await guest.tap('#cupPause');else await guest.keyboard.press('Escape');
    await tap('#cupBack');
    await host.waitForFunction(()=>qa.party.game?.phase==='end'&&!qa.party.table);
    assert(await host.isHidden('#againAccept'));
    await host.click('#cupBack');
    for(const p of pages)assert(await p.evaluate(()=>qa.online.room.connected&&!qa.party.active&&window.campusSave()===null));
    console.log('PASS basketball full clock, two consents, venue, rotated opening possession and withdrawal');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS basketball room, two seats, crossover, timed shot, sync and movement',synced[0].grade);
}catch(error){
  console.error(error);
  await Promise.allSettled(pages.map((p,i)=>p.screenshot({path:dir+'/fail-'+i+'.jpg',quality:92})));
  throw error;
}finally{await close()}
