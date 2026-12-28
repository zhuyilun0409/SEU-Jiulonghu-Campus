// Fixed-step, non-contact multiplayer. Everyone gets the same course,
// but medals and pocket items belong to one runner. Only the host service
// advances the clock and accepts input. Its ordered WebSocket stream sends
// short batches of commands, not character poses or the obstacle arrays.
import {rushSolo,rushInput,stepRush} from './rush.js';

export const sprintTypes=['normal','late'];
export const sprintOrders=['time','score'];
const moves=new Set(['left','right','jump','duck','use']);
const validMoves=a=>Array.isArray(a)&&a.length>0&&a.length<=6&&a.every(x=>moves.has(x));
const maxTick=60*240;
export function validSprint(t){
  return sprintTypes.includes(t.course)&&(t.order===undefined||sprintOrders.includes(t.order))&&Array.isArray(t.names)&&t.names.length>0&&t.names.length<=6&&
    t.names.every(n=>typeof n==='string'&&n.length<=36)&&
    (!t.underway||(t.names.length>=2&&Number.isInteger(t.seed)&&t.seed>=0&&t.seed<65536&&
     Array.isArray(t.female)&&t.female.length===t.names.length&&t.female.every(f=>typeof f==='boolean')));
}
export function sprintRace({course,seed,names,female}){
  const runs=names.map((name,i)=>rushSolo({course,seed,student:{name,female:female[i],seat:i,out:false}}));
  const players=runs.map(g=>g.players[0]);
  return {runs,players,tick:0,out:0,done:false,queue:names.map(()=>[]),scores:null};
}
export function queueRun(race,i,actions){
  if(!Number.isInteger(i)||i<0||i>=race.players.length||race.done||race.players[i].out||
     race.runs[i].phase!=='live'||!validMoves(actions)||actions.length+race.queue[i].length>6)return false;
  race.queue[i].push(...actions);
  return true;
}
export function dropRunner(race,i){
  if(!race.players[i]||race.players[i].out)return;
  race.out|=1<<i;race.players[i].out=true;race.queue[i].length=0;
  race.cancelled=race.players.filter(p=>!p.out).length<2;
}
function simulate(race,packet){
  const {runs,players}=race;
  for(const [i,actions] of packet.moves)rushInput(runs[i],actions);
  for(let i=0;i<runs.length;i++){
    players[i].out=!!(packet.out&(1<<i));
    if(players[i].out)continue;
    for(let j=race.tick;j<packet.to;j++)stepRush(runs[i]);
  }
  race.tick=packet.to;race.out=packet.out;
  race.done=runs.every((g,i)=>players[i].out||g.phase==='end')||race.tick>=maxTick;
}
// The official finish time includes collision penalties and the watch's
// slowed clock. Ties on the same millisecond use points, then share place.
function marks(p){
  return p.out?null:[Math.round(p.finish*1000),p.points,p.badges,p.hits,p.clears];
}
export function advanceRun(race,ticks){
  if(race.done||race.cancelled||!Number.isInteger(ticks)||ticks<1||ticks>16)return;
  const packet={from:race.tick,to:Math.min(race.tick+ticks,maxTick),moves:[],out:race.out};
  for(let i=0;i<race.queue.length;i++){
    const q=race.queue[i];
    if(q.length)packet.moves.push([i,q.splice(0)]);
  }
  simulate(race,packet);
  if(race.done)packet.scores=race.scores=race.players.map(marks);
  return packet;
}
function validMarks(data,mask,n){
  return Array.isArray(data)&&data.length===n&&data.every((a,i)=>mask&(1<<i)?a===null:
    Array.isArray(a)&&a.length===5&&a.every(x=>Number.isInteger(x)&&x>=0&&x<500000));
}
export function replayRun(race,m){
  const n=race.players.length;
  if(race.scores||m.from!==race.tick||!Number.isInteger(m.to)||m.to<=m.from||m.to>maxTick||m.to-m.from>16||
     !Number.isInteger(m.out)||m.out<0||m.out>=(1<<n)||(m.out&race.out)!==race.out||
     m.scores!==undefined&&!validMarks(m.scores,m.out,n)||
     !Array.isArray(m.moves)||m.moves.length>n)return false;
  let seen=0;
  for(const row of m.moves){
    if(!Array.isArray(row)||row.length!==2)return false;
    const [i,a]=row;
    if(!Number.isInteger(i)||i<0||i>=n||((seen|m.out)&(1<<i))||!validMoves(a))return false;
    seen|=1<<i;
  }
  simulate(race,m);
  // Even a small maths-library difference on another device must not
  // decide the podium. The final figures always come from the room.
  if(m.scores)race.scores=m.scores;
  return true;
}
export function standingsRun(scores,order='time'){
  const rows=scores.map((marks,i)=>({i,marks})).filter(r=>r.marks);
  rows.sort(({marks:a},{marks:b})=>{
    if(!a[0]!==!b[0])return !a[0]?1:-1;
    return order==='score'?b[1]-a[1]||a[0]-b[0]:a[0]-b[0]||b[1]-a[1];
  });
  for(let k=0;k<rows.length;k++){
    const row=rows[k],prev=rows[k-1];
    row.rank=prev&&prev.marks[0]===row.marks[0]&&prev.marks[1]===row.marks[1]?prev.rank:k+1;
  }
  return rows;
}

export function sprintClient(t){
  const race=sprintRace(t),own=race.runs[t.index];
  const data={id:t.id,order:t.order||'time',slot:t.index,team:race.players,remaining:t.names.length,scores:null};
  const view={sprint:data};
  function refresh(){
    Object.assign(view,own);
    let left=0;
    for(const p of data.team)if(!p.out&&!p.finish)left++;
    data.remaining=left;data.scores=race.scores;
    view.phase=race.scores?'end':own.phase==='end'?'arrival':own.phase;
    return view;
  }
  refresh();
  return {view,runs:race.runs,receive(m){
    if(!replayRun(race,m)||race.players[t.index].out)return false;
    refresh();return true;
  }};
}
