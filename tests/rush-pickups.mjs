import assert from 'node:assert/strict';
import {rushSolo,rushInput,stepRush,rushTick,coffeeTime,bikeTime,watchTime,creditTime,wingHeight,hazard} from '../src/party/rush.js';
import {rushBody,collectPose,touchesPickup} from '../src/party/rush-contact.js';
import {rushLength,rushPoint,fountainD,laneWidth} from '../src/party/rush-route.js';
import {useGifts} from './rush-drive.mjs';

function live(objects=[],d=0){
  const g=rushSolo({student:{},seed:12});
  g.phase='live';g.elapsed=1;g.objects=objects;g.lines=[];
  Object.assign(g.players[0],{d,speed:11});return g;
}
function ticks(g,n=1){
  for(let i=0;i<n;i++)stepRush(g);
}
const item=(kind,d,lane=0,y=.88)=>({kind,d,lane,y});
const badge=(d,lane=0,y=.88)=>item('badge',d,lane,y);
const close=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' != '+b);

// From the same approach, vary speed, bob phase and coin rotation. No
// extra tolerance for diagonal lines or for riding across the inner bend.
for(const d of [21,248,fountainD-9,fountainD,rushLength-12])for(const lane of [-1,0,1]){
  for(const bike of [false,true])for(const phase of [0,.37,.81,1.7]){
    const token=badge(d,lane),g=live([token],d-1.5),p=g.players[0];
    p.boost=bike?bikeTime:0;p.speed=bike?20:12;p.lane=p.target=lane;
    g.elapsed=phase;
    const pos=collectPose(token,phase,rushBody(p)),q=rushPoint(d,lane);
    close(pos.x,q.x);close(pos.z,q.z);close(pos.y,q.y+.014+.88+.075*Math.sin(1.87*phase+d*.107));
    while(p.d<d+1){
      stepRush(g);if(d-p.d>.65)assert(!p.badges,'remote collection');
    }
    assert.equal(p.badges,1,'tunnelled past token on curve '+d+' '+lane);
  }
}
for(let i=0;i<100;i++){
  for(const offset of [0,.33,.5,.72,1.11]){
    const g=live([badge(5)],2),p=g.players[0];g.elapsed=i*.117;
    p.boost=i%2?0:bikeTime;p.speed=p.boost?18:11;
    p.lane=p.target=(i%3?1:-1)*offset/laneWidth;
    ticks(g,36);
    assert.equal(p.badges,offset<.4?1:0,'wrong pickup at '+offset+' metres');
  }
}
{
  const g=live([badge(2,.5)]);ticks(g,25);
  assert(!g.players[0].badges,'fractional lane got extra reach');
  const token={x:0,z:0,y:.9,turn:0,yaw:0};
  const a={x:-.6,z:-.4,lo:.42,hi:1.31,yaw:0},b={...a,x:.6,z:.4};
  assert(!touchesPickup(a,a,token,token)&&!touchesPickup(b,b,token,token));
  assert(touchesPickup(a,b,token,token),'between-frame diagonal');
  assert(!touchesPickup({...a,lo:1.4,hi:2.1},{...b,lo:1.4,hi:2.1},token,token),'overflight');
}
{
  const g=live([badge(3.55),badge(3.56,0,2.25)]);rushInput(g,['jump']);ticks(g,30);
  assert(g.objects[0].missed&&!g.objects[1].missed&&g.players[0].badges===1,'separate aerial and ground paths');
  const h=live([badge(3,0,.53),badge(3.01,0,1.55)]);rushInput(h,['duck']);ticks(h,28);
  assert(h.objects[1].missed&&!h.objects[0].missed&&h.players[0].badges===1,'slide profile');
}
{
  const coin=badge(3,1),g=live([coin]),p=g.players[0];p.magnet=coffeeTime;
  while(!coin.pull&&p.d<3)stepRush(g);
  assert(coin.pull&&!p.badges&&!coin.done,'instant remote award');
  ticks(g,20);assert.equal(p.badges,1);assert.equal(p.magnetic,1);
  const far=live([badge(3,1),badge(3.1,-1,3.3)]),f=far.players[0];
  f.lane=f.target=-1;f.magnet=coffeeTime;ticks(far,36);
  assert.equal(f.badges,0,'coffee reached another floor or the far lane');
}
console.log('PASS precise pickups in three dimensions, turns, bike, diagonal sweep, slide, jump and coffee pull');
{
  const g=live([item('card',1),badge(3),badge(5),badge(97)]),p=g.players[0];
  ticks(g,44);
  assert(p.credit>0&&p.credit<creditTime);assert.equal(p.badges,2);assert.equal(p.extra,20);
  ticks(g,640);assert.equal(p.credit,0);assert.equal(p.badges,3);assert.equal(p.extra,20);
}
{
  const g=live([item('watch',1),item('wing',3)]),p=g.players[0];
  ticks(g,24);assert.equal(p.pocket,'watch');assert(g.objects[1].missed,'silently replaced item');
  const elapsed=g.elapsed;const copy=structuredClone(g);
  rushInput(g,['use','use']);ticks(g,watchTime/rushTick);
  for(let i=0;i<watchTime/rushTick;i++)stepRush(copy,rushTick/2);
  assert(!p.focus&&!p.pocket);assert.equal(p.watches,1);close(g.elapsed-elapsed,watchTime*.5);
  close(p.d,copy.players[0].d);rushInput(g,['use']);ticks(g);assert(!p.focus);
}
{
  const g=live([item('wing',1),item('banner',13),item('stack',25),badge(28)]),p=g.players[0];
  ticks(g,10);assert.equal(p.pocket,'wing');
  rushInput(g,['use']);ticks(g,45);
  close(p.y,wingHeight);assert(!p.pocket&&p.glide>0&&p.airBadges>0);
  assert.equal(g.objects.filter(o=>o.air).length,9);
  assert(g.objects.every((o,i,a)=>!i||a[i-1].d<=o.d));
  ticks(g,250);assert(!p.y&&!p.glide&&!p.hits&&p.clears===2);
  assert.equal(p.extra,10*p.airBadges);assert.equal(p.badges,p.airBadges);
  assert(g.objects.find(o=>o.d===28).missed,'collected from ground while gliding');
  const h=live([item('wing',1)]),v=h.players[0];
  ticks(h,10);rushInput(h,['use']);ticks(h,44);rushInput(h,['duck']);ticks(h,20);
  assert(!v.glide&&!v.y&&v.slide&&!v.jumps);
  assert(h.objects.every(o=>!o.air||o.done),'orphaned sky trail');
}
for(const side of [-1,1]){
  const g=live([item('watch',5,-1),item('wing',5,1)]);
  rushInput(g,[side===-1?'left':'right']);ticks(g,43);
  assert.equal(g.players[0].pocket,side===-1?'watch':'wing');
}
// Natural touchdown must not leave only a fraction of a second to
// jump. In particular, don't start descending inside a high crossbar.
for(const kind of ['banner','hurdle','stack']){
  const g=live([item(kind,41)]),p=g.players[0];
  g.lines=[{d:41,action:kind,lane:0}];p.pocket='wing';
  rushInput(g,['use']);ticks(g,320);
  assert(p.glideTotal>4.6&&p.glideTotal<=5.001&&!p.glide);
  assert.equal(p.hits+p.saves,0,'unsafe automatic landing over '+kind);
  assert.equal(p.clears,1);
}
console.log('PASS double points, protected pocket, slow clock, aerial line, dive, fork and safe return');
for(const course of ['normal','late']){
  let runs=0;
  for(const seed of [0,1,2,5,42,73,1001,52781])for(const step of [1,2,4,6]){
    const g=rushSolo({student:{},course,seed}),p=g.players[0];
    assert(g.objects.every(o=>Number.isInteger(o.lane)));
    assert(!g.objects.some(o=>hazard(o)&&o.d>846&&o.d<890));
    while(g.phase!=='end'&&g.elapsed<160){rushInput(g,useGifts(g));ticks(g,step)}
    const tag=course+' '+seed+' '+step;
    assert(g.onTime&&p.hits+p.saves===0&&p.bikes===4,tag);
    assert(p.cards===3&&p.flights===2&&p.watches===3&&p.airBadges>=15,tag);
    assert(p.extra>600&&p.badges>210,tag);runs++;
  }
  console.log('PASS',course,runs,'full races using the pocket at 10 to 60 Hz');
}
