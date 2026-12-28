import assert from 'node:assert/strict';
import {
  basketCourt, basketShot, basketSolo, basketTick, canDunk, createBasketMatch,
  freshBasketInput, setBasketInput, snapshotBasket, stepBasket
} from '../src/party/basket.js';
import {duration, jumpHeight, jumper, layup, timing} from '../src/party/basket-moves.js';
import {basketSample,courtSounds} from '../src/party/basket-audio.js';

const student={id:1,name:'南枝'};
function live(two=false,seed=7){
  const g=two?createBasketMatch({players:[student,{id:2,name:'秋声'}],seed}):basketSolo({student,seed});
  for(let i=0;i<182;i++)stepBasket(g);
  return g;
}
const tick=(g,n=1)=>{for(let i=0;i<n;i++)stepBasket(g)};
const input=(g,data={},index=0)=>assert(setBasketInput(g,index,{...freshBasketInput(),...data}));
const close=(x,y,e=.001)=>assert(Math.abs(x-y)<e,x+' != '+y);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const {hoopZ,boardZ,ballRadius,rimHeight}=basketCourt;

// Acceleration, sprint cost and braking are measured across ticks. Crossing
// the fatigue threshold cannot produce alternating sprint/walk frames.
{
  const g=live(),p=g.players[0];
  input(g,{y:1,fast:true});tick(g);
  assert(p.speed>0&&p.speed<1);
  tick(g,12);assert(p.boost&&p.speed>3.5&&p.speed<5.96);
  tick(g,10);close(p.speed,5.96);assert(p.energy<100);
  input(g,{brake:true});tick(g,9);close(p.speed,0);
  tick(g,60);close(p.energy,100);
  p.energy=1;input(g,{x:1,y:1,fast:true});tick(g,24);
  assert(p.tired&&!p.boost);close(p.speed,3.44);
  input(g);tick(g,100);assert(!p.tired&&p.energy>=24);
}
for(const [x,y,kind] of [[-1,0,'cross'],[1,0,'cross'],[0,-1,'back'],[0,1,'spin']]){
  const g=live(),p=g.players[0],start={x:p.x,z:p.z};
  input(g,{x,y,act:3});input(g);tick(g);
  assert.equal(p.motion,kind);assert(p.energy<100);
  const snap=snapshotBasket(g);
  assert.equal(snap.players[0].motion,kind);
  assert(!('travelX' in snap.players[0]));
  tick(g,Math.ceil(duration[kind]*60));
  if(kind==='cross'){assert.equal(p.hand,x);assert((p.x-start.x)*x>1.45)}
  if(kind==='spin')assert(p.z<start.z-1.27);
  if(kind==='back')assert(p.z>start.z+1.21);
  input(g,{act:3,x,y});tick(g);assert(!p.motion,'dribble cooldown');
}
for(const sign of [-1,1]){
  const g=live(true),[p,def]=g.players;
  Object.assign(p,{x:sign*7.16,z:.60});Object.assign(def,{x:sign*6.46,z:0});
  input(g,{y:1,fast:true});
  for(let i=0;i<70;i++){
    tick(g);
    assert(Math.abs(p.x)<=7.16);
    assert(Math.hypot(p.x-def.x,p.z-def.z)>=.89-1e-8,'no sideline penetration');
  }
  input(g,{y:-1});tick(g,24);assert(p.z>1,'can still back away');
}
{
  const g=live(),p=g.players[0];
  input(g,{y:-1,act:3});tick(g,19);input(g,{act:1});tick(g,11);
  assert.equal(p.shots,1);assert.equal(g.ball.kind,'jump');assert.equal(g.ball.points,3);
  assert.equal(p.motion,'jump','buffer a jumper at the tail of the gather');
}
for(const side of [-1,1]){
  const g=live(),p=g.players[0];p.x=side*2.3;
  input(g,{y:1,fast:true});tick(g,50);
  assert.equal(basketShot(p),'layup');
  const start={...p};
  input(g,{act:1,aim:true});tick(g);input(g);
  assert.equal(g.ball.kind,'layup');assert.equal(p.side,side);assert.equal(g.ball.release,layup.release);
  const b=g.ball,frames=[];
  for(let i=0;i<98;i++){
    const last={...b},before={...p};
    tick(g);frames.push({...b});
    assert(Math.hypot(p.x-before.x,p.z-before.z)<.116,'no teleport through gather');
    if(b.t>.15&&b.t<layup.release+.28)assert(dist(b,last)<.18,'continuous carry + release');
    if(b.t<layup.release+b.flight)assert.equal(p.points,0);
    if(!b.scored){
      const net=snapshotBasket(g).ball;
      for(const k of ['roll','made','targetY','targetX','targetZ','bank'])assert(!(k in net));
    }
  }
  assert.equal(p.points,2);assert.equal(p.made,1);
  assert.equal(jumpHeight('layup',layup.plant),0);
  assert(jumpHeight('layup',layup.release)>.46);
  assert(b.startY>2.42&&b.startY<2.63&&side*b.startX>.45);
  assert(Math.hypot(start.x-p.x,start.z-p.z)>2.5);
  const closest=Math.min(...frames.map(q=>q.z));
  assert(closest>=boardZ+ballRadius-.0001);
  assert(closest<boardZ+ballRadius+.026);
  assert(frames.some(q=>q.y>rimHeight+.15&&q.z<hoopZ-.15));
  const score=frames.find(q=>q.scored);
  close(score.x,0);close(score.z,hoopZ);assert(score.y<=rimHeight);
  tick(g,15);assert(p.hasBall);
}
{
  const g=live(),p=g.players[0];
  input(g,{y:1,fast:true});tick(g,42);
  assert.equal(basketShot(p),'float');input(g,{act:1});tick(g);
  assert.equal(g.ball.kind,'float');tick(g,120);assert.equal(p.points,2);
}
{
  const g=live(),p=g.players[0];
  input(g,{act:2});tick(g,12);
  assert(p.hasBall&&p.motion==='fake'&&g.ball.y>1.68);
  tick(g,20);assert(p.hasBall&&!p.motion&&!p.shots);
  assert(!setBasketInput(g,0,{...freshBasketInput(),aim:'yes'}));
}
for(const [n,expected] of [[3,''],[17,'early'],[40,'green'],[57,'late'],[86,'late']]){
  const g=live(false,1234),p=g.players[0];
  input(g,{act:1,aim:true});tick(g,n);input(g);tick(g);
  assert.equal(p.shots,1);assert.equal(timing(n/60),expected);
  assert.equal(g.ball.grade,expected);
  assert.equal(snapshotBasket(g).ball.grade,expected);
  tick(g,120);assert.equal(p.points,expected==='green'?3:0);
}
for(const when of ['on','late','far']){
  const g=live(true),[p,def]=g.players;
  Object.assign(p,{x:0,z:-1.1});Object.assign(def,{x:0,z:when==='far'?-4:-2.08});
  tick(g,25);
  input(g,{act:1});tick(g,when==='late'?24:4);input(g,{act:1},1);tick(g,22);
  if(when==='on'){
    assert.equal(def.blocks,1);assert.equal(g.ball.mode,'loose');assert.equal(p.points,0);
    assert.equal(g.impact,'block');assert.equal(snapshotBasket(g).players[1].blocks,1);
  }else assert.equal(def.blocks,0);
}
{
  const g=live(true),[p,d]=g.players;
  input(g,{act:3,x:-1},1);tick(g,8);assert.equal(d.motion,'slide');
  tick(g,30);p.hasBall=false;
  g.ball={mode:'loose',owner:-1,x:d.x,y:2.58,z:d.z,vx:0,vy:-.1,vz:0,t:0};
  input(g,{act:1},1);tick(g,14);
  assert.equal(d.rebounds,1);assert(d.hasBall);
  assert.equal(g.ball.owner,1);assert(g.ball.mode==='held');
}
{
  const g=live(),p=g.players[0];input(g,{y:1,fast:true});tick(g,50);
  input(g,{act:1});tick(g);g.left=basketTick;tick(g,140);
  assert.equal(g.phase,'end');assert.equal(p.points,2);assert.equal(p.results.length,1);
}
{
  const g=live(),p=g.players[0];g.left=.3;input(g,{act:1,aim:true});tick(g,130);
  assert.equal(g.phase,'end');assert.equal(p.shots,0,'holding past the buzzer cannot create a shot');
}
for(const guard of ['none','box','block']){
  const g=live(guard!=='none'),[p,d]=g.players;
  if(d)Object.assign(d,{x:0,z:hoopZ+1.17});
  p.x=0;
  input(g,{y:1,fast:true});tick(g,51);
  assert(canDunk(p));assert(!canDunk({...p,energy:31}));assert(!canDunk({...p,speed:2}));
  input(g,{act:2});tick(g);input(g);assert.equal(p.motion,'dunk');
  const b=g.ball;assert(p.energy<62);
  tick(g,18);if(guard==='block')input(g,{act:1},1);
  tick(g,44);
  if(guard==='none'){
    assert.equal(b.kind,'dunk');assert(b.startY>rimHeight+ballRadius);
    close(b.startX,0);close(b.startZ,hoopZ);assert.equal(p.points,2);
    assert.equal(g.impact,'slam');
  }else{
    assert.equal(p.points,0);
    assert.equal(g.ball.mode,'loose');
    assert.equal(d.blocks,guard==='block'?1:0);
    assert(Math.hypot(p.x-d.x,p.z-d.z)>=.889);
  }
}
{
  const events=[],sounds=courtSounds({basket:(...args)=>events.push(args)});
  const g=live(),p=g.players[0];sounds(g,p,true);
  for(let n=0;n<90;n++){tick(g);sounds(g,p,false);sounds(g,p,false)}
  assert(p.beat>1);assert.equal(events.length,0,'dribbling is silent');
  for(const [x,y] of [[1,0],[0,1],[0,-1]]){
    input(g,{x,y,act:3});tick(g);input(g);
    for(let n=0;n<62;n++){sounds(g,p,false);tick(g)}
  }
  assert(events.length&&events.every(e=>e[0]==='squeak'),'cuts have only shoe friction');
  events.length=0;p.hasBall=false;
  g.ball={mode:'loose',owner:-1,x:-6,y:2.8,z:-5,t:0,vx:0,vy:-2,vz:0};
  for(let n=0;n<90;n++){tick(g);sounds(g,p,false)}
  assert(g.ball.y<1);assert.equal(events.length,0,'loose bounces are silent');
  for(const cue of ['bounce','rim','net']){
    g.impact=cue;g.impactAt=++g.elapsed;
    for(let n=0;n<4;n++)sounds(g,p,false);
  }
  assert.deepEqual(events.map(e=>e[0]),['rim','net'],'LAN repeats and old floor events stay silent');
  for(const cue of ['glass','rim','slam','block','steal','net','squeak']){
    const wave=basketSample(cue,48000);
    assert(wave.every(v=>Number.isFinite(v)&&Math.abs(v)<=1));assert(wave.some(v=>v>.09));
  }
}
for(const hand of [-1,1])for(const hold of [0,3,18,40,55]){
  const g=live(),p=g.players[0];p.hand=hand;p.beat=.96;tick(g);
  if(hold){input(g,{act:1,aim:true});tick(g,hold);input(g)}
  else input(g,{act:1});
  for(let n=0;n<20;n++){
    const before={...g.ball};
    tick(g);
    assert.equal(p.motion,'jump');
    assert(dist(g.ball,before)<.239,'no teleport in gather');
    assert(g.ball.y>=before.y-.00001,'ball does not dip again on release');
  }
  assert.equal(g.ball.release,jumper.release);
  assert(g.ball.startY>2.18&&g.ball.startY<2.32);
  assert(jumpHeight('jump',jumper.release)>.30);
  assert.equal(jumpHeight('jump',jumper.land),0);
  assert.equal(snapshotBasket(g).players[0].load,hold>=18?1:Math.round(p.load*1000)/1000);
}
console.log('PASS acceleration, brake, fatigue, combos, layups, bank, float, timed shot, block, rebound, dunk, buzzer and sound');
