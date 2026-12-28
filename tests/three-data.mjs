import assert from 'node:assert/strict';
import {basketSolo,stepBasket,basketCourt,basketPoints} from '../src/party/basket.js';
import {angleFor,balls,recapContest,ceiling,position,rackPosition,spotIndex,spotTempo,goldBall} from '../src/party/three-point.js';

const shooter={id:'local',name:'东小南',outfit:'club'};
const go=(court,seed=5)=>basketSolo({type:'three',court,seed,student:shooter});
for(let j=0;j<5;j++){
  const {x,z,yaw}=position(j,basketCourt.hoopZ);
  assert.equal(yaw,angleFor(j));assert.equal(basketPoints(x,z),3);
  assert(Math.abs(x)<7.18&&Math.hypot(x,z-basketCourt.hoopZ)>6.9);
  const rack=rackPosition(j*3+1,basketCourt.hoopZ);
  assert(Math.hypot(rack.x-x,rack.z-z)>1);
  assert(spotTempo(j*3+2)>spotTempo(j*3));
}
function play(g,times){
  const p=g.players[0],keys=g.inputs[0];
  let previous=null,priorX=p.x,priorZ=p.z;
  for(let i=0;i<4450&&g.phase!=='end';i++){
    const n=g.contest.index;
    assert(n>=0&&n<balls);
    keys.x=1;keys.y=-1;keys.fast=true;
    keys.act=p.hasBall&&!p.motion?1:2;
    keys.aim=p.mt<times[n];
    stepBasket(g);
    assert(!p.tired&&!p.stun);
    assert.equal(p.steals+p.rebounds+p.blocks,0);
    assert(Math.hypot(p.x-priorX,p.z-priorZ)<.105,'jump in player position');
    priorX=p.x;priorZ=p.z;
    if(p.hasBall){
      const spot=position(spotIndex(n),basketCourt.hoopZ);
      assert(Math.hypot(p.x-spot.x,p.z-spot.z)<1e-5);
      if(previous?.mode==='rack')assert(Math.hypot(previous.x-g.ball.x,previous.y-g.ball.y,previous.z-g.ball.z)<.17);
    }
    assert([g.ball.x,g.ball.y,g.ball.z,p.x,p.z,p.yaw,p.speed].every(Number.isFinite));
    previous={...g.ball};
  }
  assert.equal(g.phase,'end');
  assert.equal(p.shots,balls);
  assert(g.elapsed<60);
  assert.equal(g.attempts.length,balls);
  assert(g.attempts.every(v=>v.points===3&&v.kind==='jump'));
  const values=times.map((t,i)=>t===.66?goldBall(i)?2:1:0);
  assert.deepEqual(g.contest.values,values);
  assert.equal(p.points,values.reduce((a,x)=>a+x,0));
  assert.equal(p.made,values.filter(Boolean).length);
  assert.equal(p.results[0].pts,p.points);
  const report=recapContest(g);
  assert.equal(report.hitGold,values.filter(v=>v===2).length);
  assert.equal(report.results.reduce((a,r)=>a+r.score,0),p.points);
  const end=JSON.stringify(g);stepBasket(g);assert.equal(JSON.stringify(g),end);
  return report;
}
for(const court of ['gym','outdoor']){
  for(const t of [0,.25,.66,.84,3]){
    const g=go(court),r=play(g,Array(balls).fill(t));
    assert.equal(r.streak,t===.66?15:0);
    assert.equal(g.players[0].points,t===.66?ceiling:0);
  }
  for(let i=0;i<48;i++)play(go(court,i),Array.from({length:balls},(_,j)=>[.66,.66,.89,.66,.38,.66,.66,.66,.66][(j*(i+1)+i)%9]));
}
const missed=go('gym');
for(let i=0;i<3950;i++)stepBasket(missed);
assert.equal(missed.phase,'end');
assert(!missed.players[0].shots&&!missed.contest.values.length);
const late=go('outdoor');late.phase='live';late.left=.75;
late.inputs[0].act=1;
while(late.phase==='live'){
  late.inputs[0].aim=late.players[0].mt<.65;stepBasket(late);
}
assert.equal(late.players[0].points,1);assert(late.elapsed>2);
console.log('PASS 106 five-station contests, 1590 shots, continuous runs, no randomness, buzzer and idle timeout');
