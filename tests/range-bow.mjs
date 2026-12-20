// Check the actual Three.js hierarchy at varied framerates and aspect ratios.
// No GPU or screenshots are needed to catch a mismatched nock, sight or string.
import assert from 'node:assert/strict';
import {Box3,Vector3} from 'three';
import {equipmentView} from '../src/range/gear.js';
import {trial,advance,begin,cancel,release,trajectory,nockTime,stringTime,arrowLength} from '../src/range/match.js';

const render=equipmentView(),v=(x=0,y=0,z=0)=>new Vector3(x,y,z);
let scene,camera;
const renderer={autoClear:true,shadowMap:{enabled:true},clearDepth(){},
  render(s,c){
    scene=s;camera=c;
    s.updateMatrixWorld();c.updateMatrixWorld();
    assert(!this.autoClear&&!this.shadowMap.enabled);
  }};
function frame(g,aspect=1.6){
  render(renderer,false,g.elapsed,g,g.draw,1,aspect,.6,.9);
  assert(renderer.autoClear&&renderer.shadowMap.enabled);
}
frame(trial());
const part=name=>scene.getObjectByName(name);
const riser=part('bow-riser'),arrow=part('nocked-arrow'),palm=part('drawing-hand');
const strings=[part('upper-string'),part('lower-string')],lengths=strings.map(o=>o.scale.y);
const wrist=part('bow-forearm');
function onString(){
  const tail=arrow.getWorldPosition(v());
  for(const [index,strand] of strings.entries()){
    assert(Math.abs(strand.scale.y-lengths[index])<.00005,'bowstring length changed');
    assert(strand.localToWorld(v(0,-.5)).distanceTo(tail)<1e-6,'string missed nock');
  }
  assert(palm.position.distanceTo(arrow.position)<1e-6);
  return riser.worldToLocal(tail);
}
for(const aspect of [390/844,1,16/9,2.35]){
  const g=trial();begin(g);
  let last=0,y;
  for(let i=0;i<=100;i++){
    if(i)advance(g,.0078);
    frame(g,aspect);
    const nock=onString(),tip=riser.worldToLocal(arrow.localToWorld(v(0,0,-arrowLength)));
    y??=nock.y;
    assert(Math.hypot(tip.x,nock.x,tip.y-y,nock.y-y)<1e-6,'sideways drift');
    assert(nock.z>=last-1e-6&&tip.z<-.08);last=nock.z;
    assert(arrow.visible&&palm.visible);
    assert(wrist.position.distanceTo(riser.position)<.08);
  }
  const sight=riser.localToWorld(riser.userData.sight.clone()).project(camera);
  assert(Math.hypot(sight.x,sight.y)<1e-6,'sight missed centre');
  assert(new Box3().setFromObject(palm).min.z>-camera.near,'fingers block view');
  const grip=riser.position.clone(),hand=palm.position.clone();
  assert(release(g));advance(g,stringTime/2);frame(g,aspect);
  assert(arrow.visible&&arrow.position.z<hand.z-.19&&palm.position.z>=hand.z-.01);
  advance(g,stringTime);frame(g,aspect);
  assert(!arrow.visible&&riser.position.distanceTo(grip)<.025,'lost follow-through');
  const f=trajectory(g.flight);
  assert(f.z+arrowLength<0&&Number.isFinite(f.yaw+f.pitch));
  advance(g,.45);frame(g,aspect);assert(arrow.visible);
  advance(g,.2);frame(g,aspect);onString();
}
for(const dt of [1/15,1/30,1/60,1/144]){
  const g=trial({distance:25});
  begin(g);advance(g,.5);cancel(g,true);assert(g.lowering>0&&!g.held);
  assert(!release(g));assert(begin(g,true));assert(g.queued);
  for(let i=0;i<2/dt;i++)advance(g,dt);
  assert(g.held&&g.draw===1&&!g.queued&&!g.shots.length);
  assert(release(g));assert(begin(g,true));assert(!release(g));assert(!g.queued);
  advance(g,nockTime+.01);
  assert(!g.held&&g.shots.length===1);
  begin(g);advance(g,.04);release(g);assert(begin(g,true));
  advance(g,nockTime+.12);
  assert(g.held&&Math.abs(g.draw-.12/.78)<1e-6);
  cancel(g);assert(!release(g));
}
// At the back of the longest lane a weak shot can be airborne a few
// frames longer than the reload. Do not display a spurious eleventh arrow.
const final=trial({distance:25});final.back=2.48;
for(let i=0;i<10;i++){
  assert(begin(final));if(i<9)advance(final,1);release(final);
  if(i===9){
    assert(!begin(final,true));
    advance(final,nockTime);frame(final);
    assert(final.flight&&!palm.visible&&!arrow.visible);
  }
  advance(final,1);
}
frame(final);assert(!palm.visible&&!arrow.visible);
console.log('PASS recurve • 404 draw poses, sight, string length, follow-through, reload, buffered pull, let-down');
