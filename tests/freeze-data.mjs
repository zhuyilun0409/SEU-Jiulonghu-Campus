import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import {lensRig,frameRatio,freshLens,printArea,printSize} from '../src/freeze/rig.js';
import {trackFrame,chooseFrame} from '../src/freeze/frame.js';

const presets={wide:16/9,square:1,portrait:4/5,story:9/16,native:1.6};
for(const [id,aspect] of Object.entries(presets)){
  assert.equal(frameRatio(id,1.6),aspect);
  for(const [cap,long] of [[340000,1110],[490000,1110],[1180000,1730],[1080000,1320],[2100000,1872],[4320000,2880]]){
    const {w,h}=printSize(aspect,cap,long);
    assert(w*h<=cap&&Math.max(w,h)<=long);
    assert.equal(w/h,aspect);
    for(const border of ['paper','film','clean']){
      const a=printArea(w,h,border);
      assert(a.width>0&&a.height>0&&a.x>=0&&a.y>=0&&a.x*2+a.width===w&&a.y+a.height<=h);
    }
  }
}
const origin=new PerspectiveCamera(47,1.6,.13,2000);
origin.position.set(-17,6,12);origin.lookAt(1,2,0);origin.rotateZ(.058);origin.updateMatrixWorld(true);
const range=origin.position.distanceTo(new Vector3(1,2,0));
const state=freshLens(),matrix=origin.matrixWorld.clone(),rig=lensRig(origin,range);
const cam=rig.resolve(state,1.6);
const near=(a,b)=>Math.abs(a-b)<1e-8;
assert(!Object.is(origin,cam));
assert(matrix.elements.every((n,i)=>near(n,cam.matrixWorld.elements[i])));
assert(cam.projectionMatrix.equals(origin.projectionMatrix));
for(let k=0;k<150;k++){
  rig.drag(state,.067*Math.cos(k*.179),.016*Math.cos(k*.222),false);
  const c=rig.resolve(state,k%2?16/9:4/5),pt=new Vector3(1,2,0);
  assert(near(c.position.distanceTo(pt),range));
  pt.project(c);
  assert(near(pt.x,0)&&near(pt.y,0));
}
rig.drag(state,.35,-.1,true);
const angle=rig.resolve({...state,zoom:2,roll:18},.8);
assert(!origin.projectionMatrix.equals(angle.projectionMatrix));
assert(origin.matrixWorld.equals(matrix));
const log=[],tracked=trackFrame((...args)=>log.push(args)),scene={};
tracked.render(scene,origin,2,.7,true);tracked.expose(cam);
assert.equal(log.length,2);
assert(log[1][0]===scene&&log[1][1]===cam&&log[0][1]===origin);
assert.deepEqual(log[1].slice(2),[2,.7,true]);
let paused=0,resumed=0;
const args={$:()=>({click(){paused?resumed++:paused++}}),party:{active:true,game:{kind:'hide',phase:'live'},
  dialog:{dataset:{view:'play'}},subject:new Vector3()},track:tracked};
assert.equal(chooseFrame(args),undefined);
assert.equal(paused,0);
args.party.game.kind='race';
const shot=chooseFrame(args);assert.equal(paused,1);shot.resume();assert.equal(resumed,1);
console.log('Freeze camera PASS · 30 print sizes, 90 mattes, 150 moves, exact perspective and no hide reveal');
