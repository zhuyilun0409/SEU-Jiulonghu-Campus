import assert from 'node:assert/strict';
import {course,newRun,offers,replace,completed,finished,losses,accept,startLeg,finishLeg,restoreTrials,total,rollCode,todayCode} from '../src/duel/trials/course.js';
import {allSchools,kit,restorePrefs,stepTicks} from '../src/duel/powers.js';
import {relics,equip,canShed,gauge} from '../src/duel/trials/relics.js';
import {duel,press,recordWin,skipIntro,stepDuel} from '../src/duel/battle.js';

function advance(g,n,opp={}){
 for(let i=0;i<n;i++){
   while(g.stage==='live'&&g.freeze)stepDuel(g,opp);
   stepDuel(g,opp);
 }
}
function match(ids=[],theirs=[],hero='volt',rival='math'){
 const g=duel({hero,rival});
 g.trial={index:0};equip(g.fighters[0],ids);equip(g.fighters[1],theirs);
 skipIntro(g);return g;
}
function play(g,slot,impact=true){
 assert(press(g,slot));
 advance(g,1);
 const move=g.fighters[0].action;
 assert(move);advance(g,(impact?move.due:move.at)-g.tick);
 return move;
}
function incoming(g,due=1,damage=7,slot=2){
 const [a,b]=g.fighters;
 g.bolts.push({serial:++g.serial,from:1,id:b.id,slot,move:b.kit[slot],damage,start:0,at:0,due:g.tick+due,
   x:0,z:b.z,toX:0,toZ:a.z,dx:0,dz:1});
}
assert.equal(relics.length,15);
assert.equal(new Set(relics.map(t=>t.id)).size,15);
assert.equal(todayCode(new Date(2026,1,9)), '260209');
assert.match(rollCode(),/^\d{6}$/);
assert.equal(newRun({hero:'ice',rank:0}),null);
assert.equal(newRun({hero:'math',rank:0},'1234567'),null);
assert.equal(newRun({hero:'math',rank:9},'123456'),null);
for(let j=0;j<2048;j++){
 const code=String(j).padStart(6,'0'),c=course(code);
 assert.deepEqual(c,course(code));
 assert.equal(new Set(c.opponents.map(o=>o.id)).size,4);
 assert.equal(new Set(c.deals.flat()).size,15);
 assert.deepEqual(c.opponents.map(o=>o.loadout.length),[0,1,1,2]);
 for(const deal of c.deals)assert.deepEqual(deal.map(id=>relics.find(t=>t.id===id).path),[0,1,2]);
}
{
 const g=match(['echo'],['echo']);
 play(g,2);assert.equal(g.bolts[0].echo,'echo');assert.equal(g.bolts.length,1);
 g.fighters[1].reflect=80;advance(g,42);assert.equal(g.bolts.length,0);
 assert.equal(g.fighters[0].hp,94);assert.equal(g.fighters[1].hp,83);
}
{
 const g=match(['echo','harvest']);const [a,b]=g.fighters;
 a.hp=50;play(g,2);assert.equal(a.hp,56);assert.equal(b.hp,83);advance(g,42);
 assert.equal(b.hp,75);assert.equal(a.hp,56);assert.equal(a.traits.extra,8);assert.equal(a.traits.hits,1);
}
{
 const g=match(['weave','third','bud']);const [a,b]=g.fighters;a.hp=42;
 play(g,1);play(g,2);assert.equal(a.hp,52);assert.equal(a.traits.triggered.weave,1);
 assert.equal(g.stats[0].followUps,1);
 advance(g,15);play(g,0);
 assert.equal(a.traits.triggered.weave,2);assert.equal(a.traits.triggered.third,1);
 assert.equal(b.hp,100-8-17-1-4-5-5-2-5-11);
}
{
 const g=match(['edge','relay','focus'],[],'math'),[a,b]=g.fighters;
 a.cd[1]=280;a.cd[2]=312;play(g,3);
 assert(a.cd[1]<80&&a.cd[2]<107);assert.equal(gauge(g,a,'edge'),'4.0s');
 advance(g,86);b.shield=26;b.ward=180;
 const before=a.cd[3];play(g,1);assert(!b.shield&&!a.traits.pierce);assert(b.hp<92);
 assert(a.cd[3]<before-180);
}
{
 const g=match(['nova']);const [a,b]=g.fighters;
 advance(g,145);assert.equal(gauge(g,a,'nova'),'就绪');
 play(g,2);assert.equal(b.hp,74);
}
{
 const g=match(['return','quiet','palm','kite'],['return']);const [a,b]=g.fighters;
 incoming(g,2);incoming(g,3);
 assert(press(g,4,-1));advance(g,3);
 assert.equal(a.hp,100);assert.equal(a.cd[4],kit('volt')[4].cd-26);
 assert.equal(g.bolts.length,1);assert(b.jam>=148);
 advance(g,stepTicks);play(g,0);
 assert.equal(a.traits.triggered.return,1);assert.equal(b.hp,100-8-13-1);
}
{
 const g=match(['shed','ember']);const [a]=g.fighters;
 a.hp=38;incoming(g,1,10,1);advance(g,1);
 assert.equal(a.hp,43);assert(canShed(a));a.anchor=3;assert(!press(g,4,-1));advance(g,3);
 assert(press(g,4,1));advance(g,1);assert(!a.lock&&!canShed(a));advance(g,83);
 a.lock=32;assert(!press(g,4,-1));incoming(g,1,21);advance(g,1);assert(a.hp<30);
}
{
 const g=match(['ember','harvest','echo']);const [a]=g.fighters;a.hp=19;
 incoming(g,1,21);advance(g,1);assert.equal(a.hp,0);assert.equal(g.stage,'break');
 advance(g,120);assert.equal(g.stage,'done');
 const pref=restorePrefs();recordWin(pref,g);assert.deepEqual(pref.record,{});
}
function simulate(hero,rank,n,weak=false){
 const prefs={hero,rank},code=String(n*7919%1000000).padStart(6,'0');
 const book=restoreTrials(),r=book.pending=newRun(prefs,code);
 let stamp='';
 while(!finished(r)){
   const turn=completed(r);
   if(r.picks.length===turn){
     if(n%5===turn){assert(replace(r));assert(!replace(r))}
     assert(!accept(r,'invalid'));assert(accept(r,offers(r)[(turn+n)%3]));assert(!accept(r,r.picks.at(-1)));
   }
   const boot=restoreTrials(JSON.parse(JSON.stringify(book)));
   assert.deepEqual(boot,book);
   const g=startLeg(r);
   assert.deepEqual(startLeg(boot.pending),g);
   const [a,b]=g.fighters;
   while(g.stage!=='done'&&g.clock<7500){
     if(g.stage==='live'&&!weak&&g.tick%9===0&&!a.lock&&!a.action&&!a.step&&!a.recovery){
       const threat=g.bolts.find(q=>q.from===1&&q.due-g.tick<16&&q.slot);
       if(threat&&!a.cd[4])press(g,4,n%2?1:-1);
       else if(!a.cd[1]&&!b.lock&&!b.resist)press(g,1);
       else if(!a.cd[2])press(g,2);
       else if(!a.cd[3])press(g,3);
       else if(b.action?.slot||a.cd[1]>58&&a.cd[2]>58)press(g,0);
     }
     if(a.lock&&!a.cd[4]&&canShed(a))press(g,4,-1);
     stepDuel(g);
   }
   assert.equal(g.stage,'done');assert(g.stats[0].damage===100-b.hp+b.traits.recovery||g.stats[0].damage>100-b.hp);
   assert.equal(g.wins[0]+g.wins[1],1);
   assert(finishLeg(book,r,g));assert(!finishLeg(book,r,g));
   assert.deepEqual(restoreTrials(JSON.parse(JSON.stringify(book))),book);
   stamp+=g.tick+':'+g.stats[0].damage+' ';
 }
 assert.equal(book.pending,null);assert.equal(book.runs,1);
 assert((completed(r)===4)===(book.clears===1));
 assert(completed(r)===4||losses(r)===2);
 assert.equal(total(r),book.best[rank]);
 return [book,stamp];
}
const perf=[];
for(const rank of [0,1,2]){
 let wins=0,sum=0,score=0;
 for(const {id:hero} of allSchools){
   for(let i=1;i<=6;i++){
     const run=simulate(hero,rank,i);
     if(i===1)assert.deepEqual(run,simulate(hero,rank,i));
     wins+=run[0].clears;sum+=run[0].depth;score+=run[0].best[rank];
   }
 }
 const tests=allSchools.length*6;
 perf.push({rank,tests,wins,mean:+(sum/tests).toFixed(2),score:Math.round(score/tests)});
}
assert.equal(simulate('math',0,42,true)[0].depth,0);
assert.equal(restoreTrials({pending:{...newRun({hero:'math',rank:1}),picks:['x']}}).pending,null);
assert.equal(restoreTrials({pending:{...newRun({hero:'math',rank:1}),history:[null]}}).pending,null);
assert.equal(restoreTrials({best:[-10,NaN,88889]}).best.join(), '0,0,0');
console.log('PASS',relics.length,'trial relics, 2048 identical courses, all disciplines, fresh and resumed, one retry',perf);
