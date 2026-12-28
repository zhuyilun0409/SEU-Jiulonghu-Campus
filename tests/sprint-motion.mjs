import assert from 'node:assert/strict';
import {sprintRace,sprintClient,queueRun,advanceRun,dropRunner} from '../src/party/sprint.js';
import {sprintMotion} from '../src/party/sprint-motion.js';
import {rushLength} from '../src/party/rush-route.js';
import {useGifts,followTrail} from './rush-drive.mjs';

for(const [n,rate,jitter] of [[2,60,0],[3,60,9],[4,30,14],[5,90,6],[6,120,13]]){
  const t={course:n%2?'late':'normal',index:0,seed:1349*n,underway:true,
    names:Array.from({length:n},(_,i)=>'校园同跑'+i),female:Array.from({length:n},(_,i)=>i%2===1)};
  const race=sprintRace(t),client=sprintClient(t),paint=sprintMotion(client.view);
  let samples=0,held=0,before=0,last=0,prior=0,maxGap=0,errors=0,plain=0,frames=0;
  let sampleAt=0,previous=null;
  while(!race.done){
    for(const [i,g] of race.runs.entries()){
      if(g.players[0].out)continue;
      const a=i%3===0?useGifts(g):i%3===1?followTrail(g):[];
      if(a.length)assert(queueRun(race,i,a));
    }
    if(n>=4&&race.tick>1620&&!race.players[2].out)dropRunner(race,2);
    const burst=jitter&&race.tick%582===320;
    const m=advanceRun(race,burst?9:2),at=m.to*1000/60+jitter*(.5+.5*Math.sin(m.to*.976));
    while(sampleAt<at){
      const rendered=paint.sample(sampleAt);
      if(rendered.phase==='live'){
        const p=rendered.players[0],d=client.view.players[0].d;
        assert.equal(p,rendered.sprint.team[0]);
        if(previous)assert.equal(rendered,previous);
        previous=rendered;
        assert.notEqual(rendered,client.view);
        assert(p.d>=last&&p.d<=rushLength);
        if(p.d===last)held++;
        if(d===prior)before++;
        if(samples){
          const speed=client.view.players[0].speed*(p.focus>0?.5:1);
          errors+=Math.abs((p.d-last)*rate-speed);
          plain+=Math.abs((d-prior)*rate-speed);
        }
        last=p.d;prior=d;samples++;
        for(const [i,q] of rendered.sprint.team.entries()){
          const player=client.view.sprint.team[i];
          const gap=Math.abs(q.d-player.d);maxGap=Math.max(gap,maxGap);
          assert(gap<=.185001&&Math.abs(q.lane-player.lane)<.045&&Math.abs(q.y-player.y)<.086);
          assert(q.lane>=-1&&q.lane<=1&&q.y>=0);
          assert.equal(q.hits,player.hits);assert.equal(q.badges,player.badges);
        }
      }else assert.equal(rendered,client.view);
      sampleAt+=1000/rate;frames++;
    }
    assert(client.receive(m));paint.sync(m.to,at);
    if(m.to%100===0)assert.deepEqual(race.players,client.view.sprint.team);
  }
  assert.deepEqual(client.view.sprint.scores,race.scores);
  assert.deepEqual(race.players,client.view.sprint.team);
  assert.equal(paint.sample(sampleAt),client.view);
  if(rate>30){assert(held<before*.21);assert(errors<plain*.38)}
  console.log(n,rate,'Hz • repeated positions',before,'to',held,'/',samples,'• mean speed error',
    (plain/samples).toFixed(3),'to',(errors/samples).toFixed(3),'• max offset',maxGap.toFixed(3),'m');
}
console.log('PASS presentation isolated from all collision, item and final ranking data');
