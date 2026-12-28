import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {replay} from './blink-replay.mjs';
import {walkSpeed,runSpeed,sprintSpeed} from '../src/on-foot.js';

// Exercise the actual input stack, including the Shift + O activity shortcut.
// No direct changes to walk mode, velocity, jump state or the held-key set.
await replay({width:900,height:560},async page=>{
  const {keyboard:key,mouse}=page;
  const advanceFrames=async count=>page.evaluate(async count=>{
    const rows=[];
    for(let i=0;i<count;i++){
      await advance(1000/60);
      rows.push({v:qa.velocity,y:qa.foot.y,step:qa.actor.landed,keys:[...qa.keys]});
    }
    return rows;
  },count);
  const atSpeed=async(expected,frames=28)=>{
    const last=(await advanceFrames(frames)).at(-1);
    assert.ok(Math.abs(last.v-expected)<.02,JSON.stringify({expected,...last}));
  };
  await page.evaluate(()=>{
    const control=document.getElementById('quality');
    control.value=0;control.dispatchEvent(new Event('change'));
    qa.state.term.stage=3;
    if(!qa.teleport(['图书馆前',4.33,117,.063]))throw Error('Could not reach the plaza');
    Object.assign(qa.state,{angle:.063,yaw:.063,hour:16.5});
  });
  await advanceFrames(15);
  assert.equal(await page.evaluate(()=>qa.stepGround()),'stone');
  await key.down('w');await atSpeed(runSpeed);await key.up('w');
  await key.press('ControlLeft');await key.down('w');await atSpeed(walkSpeed);await key.up('w');
  await key.press('ControlLeft+ArrowUp');await key.press('ControlRight');
  await key.down('w');await atSpeed(walkSpeed);await key.up('w');
  // An open book suspends the campus render loop until the dialog closes.
  await key.press('Shift+o');
  assert.ok(await page.isVisible('#activityBook'));
  await key.press('Escape');await page.waitForSelector('#activityBook',{state:'hidden'});
  await advanceFrames(4);
  assert.ok(!await page.isVisible('#activityBook'));
  await key.down('w');await atSpeed(walkSpeed);
  await mouse.move(464,267);await mouse.down({button:'right'});await atSpeed(sprintSpeed,36);
  assert.equal(await page.evaluate(()=>qa.gum.aiming),false);
  await mouse.up({button:'right'});await atSpeed(walkSpeed,39);
  await key.up('w');await key.press('ControlLeft');await key.down('w');await atSpeed(runSpeed);
  await key.down('ShiftLeft');await atSpeed(sprintSpeed,36);
  const y=await page.evaluate(()=>qa.foot.y);
  await key.press('Space');
  const jump=await advanceFrames(83);
  const peak=Math.max(...jump.map(r=>r.y))-y;
  assert.ok(peak>.72 && peak<2.2,'jump height '+peak);
  assert.ok(!jump.slice(9,32).some(r=>r.step),'footfall in mid-air');
  assert.ok(jump.slice(37).some(r=>r.step),'no footfall after landing');
  await key.up('ShiftLeft');await atSpeed(runSpeed,32);await key.up('w');await atSpeed(0,30);
  assert.deepEqual(await page.evaluate(()=>[...qa.keys]),[]);
  console.log('PASS Ctrl toggle and chords, Shift + O, right-button sprint, sprint jump, landing and release');
});
