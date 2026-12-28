// The tape belongs to the current result screen. No video, save writes,
// chat or room credentials. A restore point keeps only the moving state
// and the few live objects already touched by a runner or a coffee pickup.
import {rushSolo,rushInput,stepRush} from './rush.js';

const every=180;
const player=p=>({...p,results:p.results.slice()});
function checkpoint(g){
  const {phase,left,elapsed,penalty,stage,first,arrival,signal,signalTime,pickup,power,powerTime,onTime}=g;
  // Paper wings insert extra objects into the sorted course, even before
  // 'first'. Retain their indices when seeking across a flight or landing.
  const changed=[],air=[];
  for(let i=0;i<g.objects.length;i++)if(g.objects[i].air)air.push([i,{...g.objects[i]}]);
  for(let i=first;i<g.objects.length;i++){
    const item=g.objects[i];
    if(!item.air&&(item.done||item.pull||item.missed||item.hit))changed.push([i,{...item}]);
  }
  return {state:{phase,left,elapsed,penalty,stage,first,arrival,signal,signalTime,pickup,power,powerTime,onTime},
    runner:player(g.players[0]),changed,air};
}
function restore(g,base,snap){
  Object.assign(g,snap.state);
  g.players[0]=player(snap.runner);g.queue.length=0;
  // The simulation and renderer both skip everything behind 'first'.
  g.objects=base.slice();
  for(const [i,item] of snap.air)g.objects.splice(i,0,item);
  for(let i=g.first;i<g.objects.length;i++)g.objects[i]={...g.objects[i]};
  for(const [i,item] of snap.changed)g.objects[i]={...item};
}
function observe(entry,p,t){
  const old=entry.last;
  let caption='';
  if(p.finish&&!old.finish){entry.arrived=t;caption='冲线'}
  else if(p.hits>old.hits)caption='碰撞';
  else if(p.saves>old.saves)caption='单车保护';
  else if(p.glide&&!old.glide)caption='展开纸翼';
  else if(p.focus&&!old.focus)caption='怀表减速';
  else if(p.boost&&!old.boost)caption='骑上单车';
  else if(p.wind&&!old.wind)caption='连章顺风';
  else if(p.jumps===2&&old.jumps!==2)caption='二段跳';
  else if(p.slide&&!old.slide&&p.d>0)caption='滑铲';
  if(caption){
    const last=entry.marks.at(-1);
    if(!last||t-last.tick>=45||!['二段跳','滑铲','连章顺风'].includes(caption))entry.marks.push({tick:t,caption});
  }
  for(const key in old)old[key]=p[key];
}

export function rushTape(runs,slot=0){
  const {seed,course}=runs[0];
  const riders=runs.map(g=>{
    const p=g.players[0];
    return {name:p.name,female:!!p.female,marks:[],out:false,arrived:0,
      last:{hits:0,saves:0,jumps:0,slide:0,boost:0,wind:0,glide:0,focus:0,finish:0}};
  });
  const changes=[],anchors=[];
  let tick=0,out=0;
  const anchor=()=>anchors.push({tick,out,offset:changes.length,snapshots:runs.map(checkpoint)});
  anchor();
  function stamp(){
    for(let i=0;i<runs.length;i++){
      const p=runs[i].players[0];
      if(p.out)riders[i].out=true;
      else observe(riders[i],p,tick);
    }
    if(tick-anchors.at(-1).tick>=every)anchor();
  }
  return {
    // Solo input is consumed at the start of each fixed step.
    before(){
      const q=runs[0].queue;
      if(q.length)changes.push({tick,out:0,moves:[[0,q.slice()]]});
    },
    after(){tick++;stamp()},
    // Only accepted host messages reach here. Empty batches cost no storage.
    packet(m){
      if(m.out!==out||m.moves.length)changes.push({tick:m.from,out:m.out,moves:m.moves});
      out=m.out;tick=m.to;stamp();
    },
    get length(){return tick},
    get count(){return changes.length},
    open(){
      const base=rushSolo({course,seed,student:{}}).objects;
      const games=riders.map(()=>rushSolo({course,seed,student:{}}));
      let at=-1,index=0,mask=0,seat=slot;
      const data={slot,team:[]};
      function jump(t){
        const aim=Math.max(0,Math.min(tick,Math.round(t)));
        if(at<0||aim<at||aim-at>every){
          let j=anchors.length-1;while(j>0&&anchors[j].tick>aim)j--;
          const snap=anchors[j];
          at=snap.tick;mask=snap.out;index=snap.offset;
          for(let i=0;i<games.length;i++)restore(games[i],base,snap.snapshots[i]);
          data.team=games.map(g=>g.players[0]);
        }
        for(;at<aim;at++){
          const change=changes[index];
          if(change?.tick===at){
            index++;mask=change.out;
            for(const [i,moves] of change.moves)rushInput(games[i],moves);
          }
          for(let i=0;i<games.length;i++){
            data.team[i].out=!!(mask&(1<<i));
            if(!data.team[i].out)stepRush(games[i]);
          }
        }
        const current=games[seat];
        if(games.length>1)current.sprint=data;
        return current;
      }
      jump(0);
      return {
        jump,riders,slot,
        watch(i){
          if(!Number.isInteger(i)||!riders[i]||riders[i].out)return false;
          seat=data.slot=i;return true;
        },
        get seat(){return seat},get tick(){return at},
        get duration(){return riders[seat].arrived?Math.min(tick,riders[seat].arrived+87):tick},
        get actor(){return riders[seat]}
      };
    }
  };
}
