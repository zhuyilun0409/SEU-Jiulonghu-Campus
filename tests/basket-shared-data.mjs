import assert from 'node:assert/strict';
import {basketSolo,setBasketInput,stepBasket,validBasketInput,snapshotBasket} from '../src/party/basket.js';
import {hoopInput} from '../src/party/basket-seat.js';

for(const seat of [0,1]){
 const input=hoopInput(seat),press=k=>input.key(k,true),lift=k=>input.key(k,false);
 const [shot,left,cut]=seat?['KeyK','ArrowLeft','KeyL']:['KeyE','KeyA','KeyF'];
 press(seat?'KeyE':'KeyK');assert.equal(input.read().act,0);
 press(left);press(cut);lift(left);lift(cut);
 const cmd=input.read();assert.equal(cmd.act,3);assert.equal(cmd.x,-1);assert.equal(input.read().x,0);
 press(shot);input.hold(99,1);assert.equal(input.read().act,1);lift(shot);
 assert(input.read().aim);assert.equal(input.read().act,0);input.release(99);assert(!input.read().aim);
 input.steer(0,.95);assert(input.read().fast);
 input.reset();assert.deepEqual(input.read(),{x:0,y:0,yaw:0,act:0,aim:false,fast:false,brake:false});
}
const student={id:'student',female:true,name:'abc'};
let attempts=0,scored=0,done=0;
for(const court of ['gym','outdoor'])for(const first of [0,1])for(let seed=0;seed<32;seed++){
 const game=basketSolo({type:'pair',court,seed,first,student});
 assert(!game.players.some(p=>p.bot));
 const input=[hoopInput(0),hoopInput(1)];
 function step(){
   for(const [i,hands] of input.entries()){
     const cmd=hands.read();assert(validBasketInput(cmd));
     assert(setBasketInput(game,i,cmd));
   }
   stepBasket(game);
 }
 while(game.phase==='ready')step();
 assert.equal(game.ball.owner,first);
 for(let n=0;n<75;n++)step();
 assert(!game.players.some(p=>p.speed||p.motion));
 for(let k=0;k<8&&game.phase==='live';k++){
   const owner=game.ball.owner;
   assert.equal(owner,(first+k)%2);
   const before=game.players[owner].points;
   input[owner].hold('tap',1);
   for(let t=0;t<40;t++)step();
   assert.equal(game.players[owner].motion,'set');
   input[owner].release('tap');step();
   const s=game.charts[owner].at(-1);assert.equal(s.grade,'green');
   attempts++;
   while(game.phase==='live'&&game.ball.mode==='shot')step();
   const delta=game.players[owner].points-before;
   assert.equal(delta,s.made?s.points:0);
   if(!delta)break;
   scored++;if(game.phase!=='live')break;
   for(let t=0;t<85;t++)step();
 }
 for(const p of game.players){
   const chart=game.charts[p.index];
   assert.equal(chart.length,p.shots);assert.equal(chart.filter(s=>s.made).length,p.made);
   assert.equal(p.points,chart.reduce((sum,s)=>sum+(s.made?s.points:0),0));
 }
 if(game.phase==='end')done++;
 assert(!snapshotBasket(game).charts);
}
assert(scored>70&&done>2);
console.log('PASS paired basketball 128 game starts, timed jumpers',attempts,'baskets',scored,'full games',done);
