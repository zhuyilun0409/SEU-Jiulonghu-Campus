import './chrome-shutdown.mjs';
import {pair} from './party-pair.mjs';
import assert from 'node:assert/strict';

const touch=process.argv.includes('--touch');
const {client,pages,both,errors,shot,close}=await pair(touch?'.tmp/pitch-connect':'.tmp/pitch-duo',{touch});
const tap=(p,id)=>touch&&p===pages[1]?p.tap(id):p.click(id);
const state=p=>p.evaluate(()=>qa.football.game);
const ready=p=>p.waitForFunction(()=>qa.football.active&&qa.football.ready&&!fcDesk.open,null,{timeout:34000});
const paused=p=>p.waitForFunction(()=>qa.football.active&&fcDesk.open,null,{timeout:13000});
const land=p=>p.waitForFunction(()=>!qa.football.active&&!fcDesk.open&&qa.actor.root.parent===qa.scene,null,{timeout:9000});
async function equal(){
 const pair=await both(state);
 assert.equal(JSON.stringify(pair[0])===JSON.stringify(pair[1]),true,'peers diverged');
 return pair[0];
}
async function play(p,mode,other){
 await p.click('#roomButton');await p.click('#roomSoccer');
 await p.click('[data-fc-mode="'+mode+'"]');await p.click('#fcGo');
 await other.waitForSelector('#SoccerInvite');await tap(other,'#SoccerInvite');
 assert.equal(await other.getAttribute('[data-fc-mode][aria-pressed=true]','data-fc-mode'),String(mode));
 await shot(other,'invited'+mode);await tap(other,'#fcGo');await both(ready);
}
async function simulate(p){
 await p.evaluate(()=>{
   const f=qa.football;
   let prev=new Set();
   window.fcBot=setInterval(()=>{
     if(!f.game||!f.ready||f.phase!=='play')return;
     const g=f.game,b=g.ball,p=g.line[g.control[f.side]],d=p.team?-1:1;
     const next=new Set(),vert=innerWidth<innerHeight*1.03;
     const steer=(dx,dz)=>{
       if(Math.abs(dx)>.23)next.add(vert?dx*d>0?'KeyW':'KeyS':dx>0?'KeyD':'KeyA');
       if(Math.abs(dz)>.23)next.add(vert?dz*d>0?'KeyD':'KeyA':dz>0?'KeyS':'KeyW');
     };
     if(g.stage==='play'){
       if(p.n===b.owner){
         if(p.x*d<9.7){steer(d,Math.abs(p.z)>3?-p.z:0);next.add('Space')}
         else if(p.charge<26){next.add('KeyE');steer(0,p.z>0?-1:1)}
       }else{
         steer(b.x-p.x,b.z-p.z);next.add('Space');
         if(Math.hypot(p.x-b.x,p.z-b.z)<1.38&&b.owner>=0&&!p.reach)next.add('KeyE');
       }
     }
     for(const code of prev)if(!next.has(code))f.keyup({code});
     for(const code of next)if(!prev.has(code))f.keydown({code});
     prev=next;
   },27);
 });
}
try{
 const a=await client('炽夏'),b=await client('清风',await a.evaluate(()=>qa.online.room.invite));
 assert.deepEqual(await both(p=>p.evaluate(()=>qa.online.room.football)),[true,true]);
 await play(a,2,b);
 assert.deepEqual(await both(p=>p.evaluate(()=>qa.football.side)),[0,1]);
 assert.deepEqual((await state(a)).control,[0,1]);
 await a.keyboard.down('d');
 if(touch)await tap(b,'.fcP0 [data-fck="128"]');else await b.keyboard.press('f');
 await both(p=>p.waitForFunction(()=>qa.football.game.held[0]===2&&qa.football.game.line[1].cd>0));
 await a.keyboard.up('d');
 await shot(b,'play');
 await tap(b,'#fcPause');await both(paused);
 const m=await equal();assert(m.team);assert.deepEqual(m.held,[0,0]);
 await a.click('#fcGo');await a.waitForTimeout(260);assert.equal((await state(b)).t,m.t);
 await tap(b,'#fcGo');await both(ready);
 await both(p=>p.waitForFunction(t=>qa.football.game.t>t+20,m.t));
 await a.click('#fcPause');await both(paused);await equal();
 await tap(b,'#fcExit');await both(land);
 assert.deepEqual(await both(p=>p.evaluate(()=>qa.online.room.connected)),[true,true]);
 await play(a,0,b);
 await both(simulate);
 await both(p=>p.waitForFunction(()=>qa.football.phase==='end',null,{timeout:172000}));
 await both(p=>p.evaluate(()=>clearInterval(fcBot)));
 const g=await equal();await shot(b,'end');
 assert(g.over&&!g.team&&!g.localPair&&g.stats.some(s=>s.shots));assert(g.score[0]+g.score[1]>0);
 assert.deepEqual(await both(p=>p.evaluate(()=>[campusSave(),qa.state.football.played,qa.renderer.getContext().getError()])),[[null,0,0],[null,0,0]]);
 await tap(b,'#fcGo');await a.waitForTimeout(260);assert.equal((await state(a)).t,g.t);
 await a.click('#fcGo');await both(ready);
 assert.deepEqual(await both(p=>p.evaluate(()=>qa.football.game.score)),[[0,0],[0,0]]);
 await a.click('#fcPause');await both(paused);await equal();
 await b.close();await land(a);
 assert(await a.evaluate(()=>qa.online.room.connected));assert.deepEqual(errors,[]);
 console.log('PASS',touch?'phone guest':'desktops','team pause, exit, versus final, rematch, disconnect',g.score);
}catch(e){
 for(let i=0;i<pages.length;i++){
   if(pages[i].isClosed())continue;
   console.log('last',i,await pages[i].evaluate(()=>{const f=qa.football,g=f?.game;return [f?.phase,g?.stage,g?.t,g?.control,g?.score,g?.held,fcNotice.innerText]}).catch(()=>{}));
   await shot(pages[i],'error'+i).catch(()=>{});
 }
 console.error(errors);throw e;
}finally{await close()}
