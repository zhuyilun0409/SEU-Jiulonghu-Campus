import assert from 'node:assert/strict';
import R from '@dimforge/rapier3d-compat';
import {tagFloor,tagTerrain,groundSound,roomSound} from '../src/step-ground.js';
import {walkSpeed,runSpeed,sprintSpeed,footTarget,stickGait} from '../src/on-foot.js';
import {stepSample,footsteps} from '../src/footsteps.js';

await R.init();
const world=new R.World({x:0,y:-9.81,z:0});
// Reverse the winding of one face, as in the imported terrain.
const vertices=new Float32Array([0,0,0, 2,0,0, 0,0,2, 2,0,2]);
const faces=new Uint32Array([0,2,1, 3,2,1]);
const terrain=world.createCollider(R.ColliderDesc.trimesh(vertices,faces));
tagTerrain(terrain,faces,new Uint8Array([3,1,1,8]));
const deck=world.createCollider(R.ColliderDesc.cuboid(.2,.05,.2).setTranslation(1,.1,1));
tagFloor(deck,'sand');
world.step();
const at=(x,z)=>groundSound(world.castRayAndGetNormal(new R.Ray({x,y:.3,z},{x:0,y:-1,z:0}),.65,true));
assert.equal(at(.4,.4),'grass');
assert.equal(at(1.6,1.6),'asphalt');
assert.equal(at(1,1),'sand');
assert.equal(at(5,5),'stone');
world.free();
assert.equal(roomSound('arena',0,0),'wood');
assert.equal(roomSound('arena',0,17),'stone');
assert.equal(roomSound('reading',-15,0),'wood');
assert.equal(roomSound('theatre',0,-13),'wood');
assert.equal(roomSound('library',0,0),'stone');

assert.equal(footTarget(0,false,true),0);
for(const walk of [false,true]){
  assert.equal(footTarget(1,walk,true),sprintSpeed);
  assert.equal(footTarget(1,walk,false),walk?walkSpeed:runSpeed);
}
assert(footTarget(.35,false,false,'walk')<walkSpeed);
let gait='walk';
for(const [radius,expected] of [[.4,'walk'],[.7,'run'],[.52,'run'],[.95,'sprint'],[.86,'sprint'],[.8,'run'],[.43,'walk']]){
  gait=stickGait(radius,gait);
  assert.equal(gait,expected);
  assert.equal(footTarget(radius,false,false,gait),{walk:walkSpeed*Math.min(1,radius/.42),run:runSpeed,sprint:sprintSpeed}[gait]);
}

const fingerprints=new Set();
// Include per-contact gain as well as the synthesized waveform.
function stepPower(kind,speed){
  let power=0,seed=1073;
  const ctx={
    createBuffer:()=>({copyToChannel(data){this.data=data}}),
    createGain:()=>({gain:{},connect(){}}),
    createBufferSource:()=>({
      playbackRate:{},connect(node){this.output=node;return node},
      start(){power+=this.buffer.data.reduce((sum,v)=>sum+v*v,0)*this.output.gain.value**2}
    })
  };
  const step=footsteps(ctx,null,()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296));
  for(let i=0;i<4;i++)step(kind,speed);
  return power;
}
for(const kind of ['stone','asphalt','grass','rubber','wood','sand','snow']){
  const walkPower=stepPower(kind,walkSpeed),runPower=stepPower(kind,runSpeed);
  assert(walkPower>0&&walkPower<.4*runPower&&runPower<stepPower(kind,sprintSpeed),kind+' step dynamics');
  let seed=1073;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const wave=stepSample(kind,random);
  seed=1073;
  const run=stepSample(kind,random,'run');
  seed=1073;
  const fast=stepSample(kind,random,'sprint');
  const energy=signal=>signal.reduce((sum,v)=>sum+v*v,0);
  assert(energy(fast)>energy(run)&&energy(run)>energy(wave),kind+' running impact');
  assert(Math.max(...fast.map(Math.abs))<.6,kind+' running peak');
  const peak=Math.max(...wave.map(Math.abs));
  assert(peak>.04&&peak<.6&&Math.abs(wave.at(-1))<.001,kind);
  fingerprints.add(Buffer.from(wave.buffer).toString('base64'));
}
assert.equal(fingerprints.size,7);
console.log('PASS ground faces, overlay, room floors and seven surfaces, walk/run/sprint inputs and impacts');
