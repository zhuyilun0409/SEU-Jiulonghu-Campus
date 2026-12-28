import assert from 'node:assert/strict';
import {
  basketCourt,
  basketPoints,
  releaseTime,
  basketDuration,
  basketTick,
  basketSolo,
  createBasketMatch,
  freshBasketInput,
  setBasketInput,
  snapshotBasket,
  stepBasket
} from '../src/party/basket.js';

const student={id:'local',name:'南枝',female:false,outfit:'campus'};
const tick=(g,seconds)=>{
  for(let i=0;i<Math.ceil(seconds/basketTick);i++)stepBasket(g);
};
const input=(g,i,patch={})=>assert.equal(setBasketInput(g,i,{...freshBasketInput(),...patch}),true);

assert.throws(()=>createBasketMatch({players:[student]}));
assert.throws(()=>createBasketMatch({practice:true,players:[student,student]}));
assert.equal(setBasketInput(basketSolo({student}),0,{...freshBasketInput(),x:2}),false);

{
  const {width,depth,hoopZ,boardZ,baseline,freeZ,three,joinZ,cornerX}=basketCourt;
  const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' != '+b);
  assert.equal(width,15);assert.equal(depth,14);
  near(hoopZ-baseline,1.575);near(boardZ-baseline,1.2);near(freeZ-baseline,5.8);
  near(Math.hypot(cornerX,joinZ-hoopZ),6.75);near(cornerX,6.6);
  assert.equal(basketPoints(0,freeZ),2);
  assert.equal(basketPoints(0,hoopZ+three),2);
  assert.equal(basketPoints(0,hoopZ+three+.001),3);
  for(const side of [-1,1]){
    for(const z of [baseline+.34,hoopZ,joinZ]){
      assert.equal(basketPoints(side*6.6,z),2);
      assert.equal(basketPoints(side*6.61,z),3);
    }
    assert.equal(basketPoints(side*6.57,joinZ+.25),3);
    assert.equal(basketPoints(side*4,hoopZ+5),2);
  }
}

{
  const g=basketSolo({type:'practice',student,seed:7});
  assert.equal(g.phase,'ready');
  tick(g,3.01);
  assert.equal(g.phase,'live');
  assert.equal(g.duration,60);
  const start=[g.players[0].x,g.players[0].z];
  input(g,0,{y:1,fast:true});
  tick(g,.5);
  assert.notDeepEqual([g.players[0].x,g.players[0].z],start);
  input(g,0,{act:1});
  stepBasket(g);
  assert.equal(g.players[0].shots,1);
  assert.equal(g.ball.mode,'shot');
  tick(g,2);
  assert.equal(g.players[0].made,1);
  assert.equal(g.players[0].points,2);
  assert.equal(snapshotBasket(g,0).kind,'basket');
}

// Walk the simulation through the plane of the ring instead of trusting the
// message or a screenshot. A score must occur exactly once, on the way down.
for(const [court,x,z,value] of [
  ['gym',0,-1.2,2],['gym',0,1.325,2],['outdoor',0,1.34,3],
  ['outdoor',6.6,-6.1,2],['gym',-6.71,-5.45,3],['outdoor',6.87,-6.2,3]
]){
  const g=basketSolo({student,court,seed:7});
  tick(g,3.1);
  const p=g.players[0];
  Object.assign(p,{x,z});input(g,0,{act:1});stepBasket(g);
  const b=g.ball;
  assert.equal(b.points,value);
  assert(!('made' in snapshotBasket(g,0).ball));
  const arrival=releaseTime+b.flight;
  for(let i=0;i<150&&b.t<arrival;i++){
    const previous=b.y;stepBasket(g);
    if(b.t<arrival)assert.equal(p.points,0);
    else{
      assert(previous>=3.05&&b.y<=3.05);
      assert.equal(b.x,0);assert.equal(b.z,basketCourt.hoopZ);
      assert.equal(p.points,value);
    }
  }
  assert.equal(p.made,1);
  tick(g,.5);assert(p.hasBall);assert.equal(p.points,value);
}

{
  const g=basketSolo({student,seed:7});
  tick(g,3.1);
  Object.assign(g.players[0],{x:0,z:-6.65});
  input(g,0,{act:1});input(g,0);tick(g,.65);
  assert.equal(g.players[0].shots,1,'retain tap between simulation ticks');
  assert.equal(g.ball.mode,'loose','backboard must stop a shot from behind');
  assert.equal(g.players[0].points,0);
}

{
  const g=basketSolo({student,seed:1234});
  tick(g,3.1);
  input(g,0,{act:1});stepBasket(g);
  assert.equal(g.ball.made,false);
  tick(g,1.5);
  assert.equal(g.ball.mode,'loose');
  assert.equal(g.players[0].points,0);
  assert(g.ball.y>basketCourt.rimHeight);
  tick(g,3);
  assert(g.ball.y>=basketCourt.ballRadius&&g.ball.y<.3);
  g.players[0].x=g.ball.x;g.players[0].z=g.ball.z;stepBasket(g);
  assert(g.players[0].hasBall);
}

{
  const g=createBasketMatch({players:[student,{...student,id:'guest'}],seed:7});
  tick(g,3.1);g.players[0].points=9;
  input(g,0,{act:1});stepBasket(g);tick(g,.5);g.left=.02;
  tick(g,2);assert.equal(g.phase,'end');
  assert.equal(g.players[0].points,12);
  assert.equal(g.players[0].results.length,1);
}

{
  const g=basketSolo({type:'practice',student,seed:8,court:'gym'});
  assert.equal(g.court,'gym');
  assert.equal(snapshotBasket(g,0).court,'gym');
}

{
  const players=[student,{id:'bot',name:'场边同学',bot:true,outfit:'team'}];
  const g=createBasketMatch({players,seed:22,court:'gym'});
  assert.equal(g.court,'gym');
  tick(g,3.01);
  assert.equal(g.phase,'live');
  assert.equal(g.players.length,2);
  input(g,0,{act:2});
  stepBasket(g);
  assert.equal(g.players[0].cooldown,0,'持球者不能抢断自己');
  input(g,1,{act:2});
  g.players[1].bot=false;
  stepBasket(g);
  assert(g.players[1].cooldown>0,'防守方抢断必须有冷却');
  input(g,1,{act:2});
  stepBasket(g);
  assert.equal(g.players[1].steals,0,'冷却期间不能连续抢断');
  g.players[1].bot=true;
  tick(g,15);
  assert(g.players[1].shots>0,'人机应能走到篮下并自动投篮');
  tick(g,basketDuration+1);
  assert.equal(g.phase,'end');
  assert.equal(g.players[0].results.length,1);
  assert.equal(g.players[1].results.length,1);
}

console.log('PASS half court geometry, corners, scoring, net crossing, rebound, steals, bot and buzzer');
