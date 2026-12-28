import {grid,lap,rankRace,raceStep} from './circuit.js';
import {field,spawn,hideStep} from './square.js';

export const tick=1/60;
export const modes=['hide','race','basket','cup'];
export {titles} from './catalog.js';
export const freshInput=()=>({x:0,y:0,yaw:0,act:0,fast:false,brake:false});
export const validInput=v=>v&&[v.x,v.y,v.yaw].every(Number.isFinite)&&Math.abs(v.x)<=1&&Math.abs(v.y)<=1&&
  Math.abs(v.yaw)<=3.142&&typeof v.fast==='boolean'&&typeof v.brake==='boolean'&&Number.isInteger(v.act)&&v.act>=0&&v.act<=3;
const random=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
export const stamp=seconds=>{
  const n=Math.max(0,Math.round(seconds*100));
  return String(Math.floor(n/6000)).padStart(2,'0')+':'+String(Math.floor(n/100)%60).padStart(2,'0')+'.'+String(n%100).padStart(2,'0');
};
export function createMatch({mode,laps=1,seeker=0,players,seed=Math.floor(Math.random()*65536)}){
  if(!modes.includes(mode)||![1,2].includes(laps)||!players||players.length<2||players.length>6||
     !Number.isInteger(seeker)||!players[seeker])throw Error('无效的比赛设置');
  const g={mode,laps:mode==='cup'?1:laps,seeker,seed,random:random(seed),round:0,
    players:players.map((p,index)=>({index,name:p.name,id:p.id,bot:!!p.bot,female:!!p.female,outfit:p.outfit||'campus',
      out:false,points:0,results:[]})),inputs:players.map(freshInput)};
  begin(g);
  return g;
}
function begin(g){
  g.kind=g.mode==='cup'?g.round?'race':'hide':g.mode;
  g.phase='ready';g.left=3;g.elapsed=0;g.finishGrace=false;
  g.field=g.kind==='hide'?field(g.seed):null;
  g.duration=g.kind==='hide'?85:g.laps*85;
  for(const p of g.players){
    p.seeker=g.kind==='hide'&&p.index===g.seeker;
    Object.assign(p,g.kind==='hide'?spawn(p.index,p.seeker):grid(p.index));
    p.ai={age:0,think:.5};
    g.inputs[p.index]=freshInput();
  }
}
export function solo(config,student){
  const bots=['青禾','南枝','松风'].map((name,i)=>({id:'cpu'+i,bot:true,name,female:i!==2,outfit:['club','campus','team'][i]}));
  return createMatch({...config,players:[student,...bots]});
}
export const setInput=(g,i,input)=>{
  if(!g.players[i]||g.players[i].out||!validInput(input))return false;
  const previous=g.inputs[i];
  g.inputs[i]={x:input.x,y:input.y,yaw:input.yaw,fast:input.fast,brake:input.brake,act:input.act||previous.act};
  return true;
};
export function standings(g){
  return g.players.slice().sort((a,b)=>Number(a.out)-Number(b.out)||b.points-a.points||
    (g.kind==='race'?rankRace(a,b):a.index-b.index));
}
function score(g){
  const race=g.kind==='race',placed=race?g.players.slice().sort(rankRace):null;
  const hiders=g.players.filter(p=>!p.seeker&&!p.out);
  const caught=hiders.filter(p=>p.found).length;
  for(const p of g.players){
    let pts=0,summary='已退出';
    if(!p.out){
      if(race){
        const place=placed.indexOf(p)+1;
        if(p.finish){
          summary='第 '+place+' 名 · '+stamp(p.finish);
          pts=Math.round(100-65*(place-1)/(placed.length-1));
        }else{
          summary='未冲线 · '+Math.floor(Math.max(0,p.d))+' 米';
          pts=Math.floor(Math.max(0,p.d)/(lap*g.laps)*30);
        }
      }else if(p.seeker){
        summary='寻找者 · 找到 '+caught+' / '+hiders.length;
        pts=hiders.length?Math.round(caught*100/hiders.length):0;
      }else{
        summary=p.found?'藏了 '+p.found.toFixed(1)+' 秒':'成功藏到最后';
        pts=p.found?Math.floor(p.found/g.duration*80):100;
      }
    }
    p.points+=pts;p.results.push({summary,pts});
  }
  g.phase=g.mode==='cup'&&!g.round?'break':'end';
  g.left=g.phase==='break'?8:0;
}
function live(g){
  g.phase='live';g.left=g.duration;g.elapsed=0;
}
export function stepMatch(g,dt=tick){
  if(g.phase==='end')return;
  g.left=Math.max(0,g.left-dt);
  const expired=g.left<1e-7;
  if(g.phase==='break'){
    if(expired){g.round++;begin(g)}
  }else if(g.phase==='ready'){
    if(expired){
      if(g.kind==='hide'){g.phase='cover';g.left=12}
      else live(g);
    }
  }else if(g.phase==='cover'){
    hideStep(g,g.inputs,dt);
    if(expired)live(g);
  }else{
    g.elapsed+=dt;
    const done=g.kind==='race'?raceStep(g,g.inputs,dt):hideStep(g,g.inputs,dt);
    if(done||expired)score(g);
  }
  for(const input of g.inputs)input.act=0;
}
// Only solo seekers may fast-forward their own blind countdown. Give bots
// the full preparation time so skipping never changes their hiding chances.
export function skipCover(g){
  if(g.phase!=='cover'||!g.players[0].seeker||!g.players.slice(1).every(p=>p.bot))return;
  while(g.phase==='cover')stepMatch(g);
}
export function skipSpectating(g){
  if(g.phase!=='live'||!g.players.slice(1).every(p=>p.bot))return;
  const user=g.players[0];
  if(!(g.kind==='hide'?user.found:user.finish))return;
  while(g.phase==='live')stepMatch(g);
}
export function withdraw(g,i){
  const p=g.players[i];
  if(!p||p.out||g.phase==='end')return;
  p.out=true;p.speed=0;
  const left=g.players.filter(x=>!x.out);
  if(left.length<2||g.kind==='hide'&&p.seeker&&g.phase!=='break'){
    g.cancelled=true;g.phase='end';g.left=0;return;
  }
  if(g.phase==='live'&&(g.kind==='race'?left.every(x=>x.finish):left.every(x=>x.seeker||x.found)))score(g);
}
const round=n=>Math.round(n*1000)/1000;
// A caught player follows the seeker. Keep only the public roster for a
// disguise that is still in play. Accept snapshots from older hosts too.
export function concealHiders(g,viewer){
  if(g.kind!=='hide'||!g.players[viewer].found)return g;
  for(const p of g.players){
    if(p.seeker||p.found||p.index===viewer)continue;
    delete p.x;delete p.z;delete p.speed;delete p.yaw;delete p.form;delete p.turn;
    p.concealed=true;
  }
  return g;
}
export function snapshot(g,viewer,privateWatch=true){
  const hide=g.kind==='hide',blind=hide&&['ready','cover'].includes(g.phase)&&g.players[viewer].seeker;
  const players=g.players.map(p=>{
    const info={index:p.index,name:p.name,out:p.out,female:p.female,outfit:p.outfit,bot:p.bot,points:p.points,
      results:p.results,seeker:p.seeker};
    if(!hide)return {...info,d:round(p.d),lane:round(p.lane),steer:round(p.steer),speed:round(p.speed),slip:round(p.slip),
      energy:round(p.energy),boost:p.boost,brake:p.brake,bump:round(p.bump),flash:round(p.flash),gate:p.gate,
      finish:round(p.finish),accel:round(p.accel)};
    if(!blind||p.seeker)Object.assign(info,{x:round(p.x),z:round(p.z),speed:round(p.speed),yaw:round(p.yaw),
      form:p.form,turn:p.turn,found:round(p.found)});
    if(p.index===viewer)Object.assign(info,{scan:round(p.scan),wait:round(p.wait),locked:p.locked,
      signal:p.signal,signalTime:round(p.signalTime),marks:p.marks,misses:p.misses,echo:round(p.echo||0)});
    return info;
  });
  const packet={kind:g.kind,mode:g.mode,phase:g.phase,round:g.round,laps:g.laps,seed:g.seed,seeker:g.seeker,
    elapsed:round(g.elapsed),duration:g.duration,left:round(g.left),finishGrace:g.finishGrace,cancelled:!!g.cancelled,players};
  return privateWatch?concealHiders(packet,viewer):packet;
}
