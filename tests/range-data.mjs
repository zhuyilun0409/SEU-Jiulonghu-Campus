import assert from 'node:assert/strict';
import {aim,advance,begin,cancel,distances,equipment,events,faceAt,markKey,release,
  restoreBests,rings,roundSize,trajectory,trial,walk,stringTime} from '../src/range/match.js';
import {inRange,inBooth,rangePin,rangeOrigin} from '../src/range/plan.js';

const close=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' ~ '+b);
for(let i=0;i<=10;i++){
  assert.equal(rings(0,-i/10),Math.min(10,11-i));
  assert.equal(rings(.06*i,.08*i),Math.min(10,11-i));
  assert.equal(rings(i/10+.00001,0),10-i);
}
assert(inBooth(...rangePin.slice(1))&&inRange(...rangePin.slice(1)));
const [x,z,a]=rangeOrigin;
const court=(side,back)=>[x+side*Math.cos(a)+back*Math.sin(a),z-side*Math.sin(a)+back*Math.cos(a)];
assert(inRange(...court(1,-25))&&!inBooth(...court(1,-25)));
assert(!inRange(...court(11,-10))&&!inRange(...court(0,18)));
const bests={};
for(const tool in equipment)for(const mode in events)for(const distance of distances){
  const g=trial({tool,mode,distance});
  for(let i=0;i<roundSize;i++){
    assert(begin(g));assert(!begin(g));
    advance(g,1);
    const travel=tool==='bow'?.13+.009*distance:0;
    aim(g,faceAt(g,g.elapsed+travel),0);
    assert(release(g));assert(!release(g));assert(!begin(g));
    const f=g.flight;
    if(travel){
      advance(g,(travel+stringTime)/2);assert.equal(g.shots.length,i);
      const mid=trajectory(f);close(mid.t,.5);assert(mid.y>0);
      // Following another target while an arrow is airborne cannot steer it.
      aim(g,-6.1,-1.2);
    }
    advance(g,i%2?.7:.8);
    assert.equal(g.score,(i+1)*10,markKey(g));assert.equal(g.shots.length,i+1);
    assert.equal(g.done,i===roundSize-1);
  }
  assert(!begin(g));assert(!release(g));assert.equal(g.bestStreak,roundSize);
  bests[markKey(g)]=g.score;
}
assert.equal(Object.keys(bests).length,18);
assert.deepEqual(restoreBests({...bests,unknown:11}),bests);
assert.deepEqual(restoreBests({'bow-track-10':-4,'pistol-fixed-25':101,'bow-signal-18':'73','bow-fixed-10':0}),{'bow-fixed-10':0});
assert.deepEqual(restoreBests(null),{});

const weak=trial();
begin(weak);advance(weak,.5);cancel(weak);assert(!release(weak));
begin(weak);aim(weak,0,0);release(weak);advance(weak,.9);
assert.equal(weak.score,0);assert.equal(weak.shots.length,1);

const wrong=trial({tool:'pistol',mode:'signal'});
assert.equal(wrong.order[0],0);
for(let i=1;i<roundSize;i++)assert.notEqual(wrong.order[i],wrong.order[i-1]);
for(let i=1;i<roundSize;i+=3)assert.deepEqual(new Set(wrong.order.slice(i,i+3)),new Set([-4,0,4]));
advance(wrong,65);assert.equal(wrong.left,30);
begin(wrong);aim(wrong,4,0);release(wrong);advance(wrong,0);
assert(wrong.last.wrong);assert.equal(wrong.score,0);
advance(wrong,29.9);begin(wrong);advance(wrong,.2);
assert(wrong.done);assert(!release(wrong));assert.equal(wrong.shots.length,1);

const buzzer=trial({mode:'signal'});
begin(buzzer);advance(buzzer,.8);aim(buzzer,0,0);release(buzzer);
advance(buzzer,29);begin(buzzer);advance(buzzer,.98);aim(buzzer,faceAt(buzzer),0);release(buzzer);
advance(buzzer,.05);assert(!buzzer.done);assert.equal(buzzer.left,0);
advance(buzzer,1);assert(buzzer.done);assert.equal(buzzer.score,20);

const move=trial({mode:'track'});
const angle=g=>[(g.x-g.side)/(g.distance+g.back),g.y/(g.distance+g.back)];
const before=angle(move);assert(walk(move,1,-1)>.5);
angle(move).forEach((v,i)=>close(v,before[i]));
walk(move,60,-60);close(move.side,3.24);close(move.back,2.48);
walk(move,-100,100);close(move.side,-3.24);close(move.back,0);
const replay=dt=>{
  const g=trial({mode:'track',distance:10});
  walk(g,.4,-1.2);begin(g);advance(g,.9);aim(g,3.42,.1);
  release(g);const f=g.flight;
  close(trajectory(f).z,g.back-1.33);
  walk(g,-1.3,.23);while(!g.shots.length)advance(g,dt);
  return g.last;
};
for(const dt of [1/15,1/30,1/60,1/144,.7]){
  const hit=replay(dt),ref=replay(1);close(hit.face,ref.face);assert.equal(hit.points,ref.points);
}
console.log('PASS range • 18 rounds, ring boundaries, moving impact, cover, timer, cancellation, stride, records');
