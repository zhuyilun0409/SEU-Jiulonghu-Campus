import assert from 'node:assert/strict';
import {tick,fixture,keys as k,reset,shoot,pitch,input} from '../src/football/model.js';
const {x:X,z:Z,goal:G,radius:R,bar:H}=pitch;
const run=(g,n,auto=false)=>{for(let i=0;i<n;i++)tick(g,auto);return g};
function sent(x,z,y,vx=18){
 const g=fixture({practice:true});g.free=0;
 Object.assign(g.ball,{x,y,z,vx,vy:0,vz:0,last:0,owner:-1,kind:'shot',loose:15});
 g.line[5].z=-G;g.line[5].block=60;
 return g;
}
const inside=sent(X-.175,0,R);
tick(inside);assert.equal(inside.score[0],0);tick(inside);assert.equal(inside.score[0],1);
assert.equal(inside.stage,'goal');run(inside,18);assert(inside.ball.x<=X+1.13);
for(const [y,z] of [[R,G],[.7,G+.025],[H,.9]]){
 const g=sent(X-.42,z,y);
 run(g,3);assert.equal(g.stats[0].posts,1);assert(g.ball.vx<0);assert.equal(g.score[0],0);
}
for(const [y,z] of [[R,G+.36],[H+.48,.9]]){
 const g=sent(X-.42,z,y);run(g,3);assert(g.ball.vx<0);assert.equal(g.score[0],0);
}
const team=fixture({mode:2,players:2});
input(team,0,k.pass);tick(team);input(team,0,0);assert.equal(team.ball.to,1);
assert.equal(team.control[0],0);assert.equal(team.control[1],1);
input(team,1,k.shoot);run(team,34);assert.equal(team.stats[0].complete,1);assert.equal(team.stats[0].shots,1);
const pass=fixture();input(pass,0,k.pass);tick(pass);assert.equal(pass.control[0],1);
reset(pass);assert.deepEqual(pass.held,[0,0]);
const shot=fixture({practice:true});input(shot,0,k.shoot|k.up);run(shot,28);input(shot,0,0);tick(shot);
assert.equal(shot.ball.kind,'shot');assert(shot.ball.vz<0);assert(shot.line[0].wind>0);
const chip=fixture();input(chip,0,k.pass|k.shoot);run(chip,9);input(chip,0,0);tick(chip);assert.equal(chip.ball.kind,'chip');assert(chip.ball.vy>4);
const overtime=fixture({players:2});overtime.live=overtime.limit-1;tick(overtime);assert(overtime.extra);run(overtime,79);assert.equal(overtime.ball.owner,3);
overtime.live+=45*60;tick(overtime);assert(overtime.over&&overtime.winner===-1);
const match=sent(X-.2,.7,.61);match.practice=false;match.score[0]=2;run(match,150);assert.equal(match.winner,0);
const duel=fixture({players:2});input(duel,0,k.cut);tick(duel);assert(duel.line[0].cut&&duel.line[0].cd);input(duel,0,0);
run(duel,16);input(duel,0,k.cut);tick(duel);assert(!duel.line[0].cut);
let goals=0,saves=0,passes=0,steals=0;
for(let i=0;i<42;i++){
 const g=fixture({players:2,seed:i*71465+2,level:i%3,first:i%2,mode:i%2});
 while(!g.over){
   tick(g,true);const {ball:b}=g;
   assert(g.t<24000);assert(Number.isFinite(b.x+b.y+b.z));
   assert(Math.abs(b.z)<=Z&&b.y>=R-.0001&&(g.stage!=='play'||Math.abs(b.x)<=X+R));
   if(g.t%79===0)assert(g.line.every(p=>Math.abs(p.x)<=X&&Math.abs(p.z)<=Z&&p.energy>=0&&p.energy<=100));
 }
 for(const s of g.stats){assert(s.complete<=s.passes);goals+=s.goals;steals+=s.steals;saves+=s.saves;passes+=s.complete}
}
assert(goals>25&&passes>25&&saves>25&&steals>25);
console.log('PASS small-sided physics, crossbar, post, goal line, give-and-go, volley, feint, chip & extra time',{goals,saves,passes,steals});


// Compare the reconstruction against the states actually played, including a
// pause in the approach, a fast second goal and trim at the last kickoff.
import {highlights,rebuild,replayPose} from '../src/football/tape.js';
import {newMatch,advanceMatch,applyFrame,inputOf,clearMatch} from '../src/clubs/match.js';
const snapshot=g=>[g.t,g.ball,g.score,g.line.map(p=>[p.x,p.z,p.boot,p.charge,p.stun,p.dive])];
let views=0;
for(let j=0;j<5;j++){
 const g=fixture({practice:true,seed:j+10,level:j%3}),tape=highlights(g);
 const history=new Map();let restart=0,prev=-1;
 const total=3528;
 for(let i=0;i<total;i++){
   if(i%931===71){tape.stop();reset(g);prev=0}
   const p=g.line[g.control[0]],b=g.ball;
   const key=g.stage!=='play'?0:b.owner===p.n?p.x<10.65?k.right|k.sprint:p.charge>26?0:k.shoot|(j%2?k.up:k.down):
     (p.x<b.x?k.right:k.left)|(p.z<b.z?k.down:k.up)|k.sprint;
   if(prev!==key){tape.key(0,key);prev=key}
   history.set(g.t,JSON.stringify(snapshot(g)));
   const play=g.stage==='play';tape.step();
   if(!play&&g.stage==='play'){restart=g.t;prev=-1}
   if(g.lastGoal?.t===g.t)assert(tape.clips.at(-1).start>=restart);
 }
 for(const clip of tape.clips){
   const frames=rebuild(clip);
   assert.equal(frames[0].stage,'play');assert.equal(frames.at(-1).stage,'goal');assert.deepEqual(frames.at(-1).score,clip.score);
   for(const f of frames)if(history.has(f.t))assert.equal(JSON.stringify(snapshot(f)),history.get(f.t));
   const mid=replayPose(frames,14.45);
   assert.equal(mid.replayTeam,clip.goal.team);assert(Number.isFinite(mid.ball.x+mid.line[0].stride));views++;
 }
}
assert(views>=6);
for(const invalid of [-1,256,Infinity,'4',{},2.3])assert(!inputOf('football',{keys:invalid}));
for(let j=0;j<15;j++){
 const a=newMatch('football',{mode:j%3,level:(j/3|0)%3},j*92359);
 const b=structuredClone(a),c=structuredClone(a);
 for(let n=0;n<2400&&!a.over;n++){
   const queues=[[[n*23%256]],[[n*17%256],[n*71%256]]];
   const packet=advanceMatch(a,queues,1+(n*11+j*3)%16);
   assert(applyFrame(b,packet));assert(applyFrame(c,packet));
   if(n%161===108){clearMatch(a);clearMatch(b);clearMatch(c);assert.deepEqual(a,b)}
 }
 assert(a.over);assert.deepEqual(a,b);assert.deepEqual(b,c);
}
console.log('PASS',views,'goal tapes incl paused approach, 15 full authoritative matches with 2 clients');
