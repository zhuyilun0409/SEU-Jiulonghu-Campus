import {rushLength} from './rush-route.js';
import {rushTick} from './rush.js';

const tickMs=1000*rushTick;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));

// The LAN host normally sends two 60 Hz simulation steps per message.
// Keep one display pose per runner, centred on the newest confirmed tick.
// Only transforms are sampled between packets. Collisions, pickup state,
// input, UI and standings never read this object.
export function sprintMotion(game){
  const data=game.sprint,players=data.team;
  const team=players.map(p=>Object.create(p));
  const group=Object.create(data);group.team=team;
  const display=Object.create(game);
  display.sprint=group;display.players=[team[data.slot]];
  let tick=0,origin,lastFrame,lastTick;
  function sync(to,now){
    tick=to;
    const next=now-tick*tickMs;
    // Filter packet jitter; reset rather than replay a backlog after sleep.
    origin=origin==null||Math.abs(next-origin)>85?next:origin+(next-origin)*.12;
  }
  function sample(now){
    if(!tick||game.phase!=='live')return game;
    const estimate=(now-origin)/tickMs-1;
    const t=clamp(estimate-tick,-1,1);
    const continuous=now>=lastFrame&&now-lastFrame<=90&&tick-lastTick<=5;
    for(let i=0;i<players.length;i++){
      const p=players[i],q=team[i];
      if(p.finish||p.out){q.d=p.d;q.lane=p.lane;q.y=p.y;continue}
      const dt=t*rushTick*(p.focus>0?.5:1);
      const aim=p.d+clamp(p.speed*dt,-.185,.185);
      if(continuous&&Object.hasOwn(q,'d')){
        // Integrate in display time, gently aligning with the filtered clock.
        // Bound both prediction and lag even if the next packet is late.
        const projected=q.d+p.speed*(now-lastFrame)*(p.focus>0?.0005:.001);
        q.d=clamp(projected+(aim-projected)*.08,Math.max(q.d,p.d-.185),Math.min(p.d+.185,rushLength));
      }else q.d=clamp(aim,0,rushLength);
      const step=clamp((p.target-p.lane)*17,-7.1,7.1);
      q.lane=clamp(p.lane+clamp(step*dt,-.044,.044),-1,1);
      q.y=p.y?Math.max(0,p.y+clamp(p.vy*dt,-.085,.085)):0;
    }
    lastFrame=now;lastTick=tick;
    const me=players[data.slot];
    display.elapsed=Math.max(0,game.elapsed+t*rushTick*(me.focus>0?.5:1));
    return display;
  }
  return {sync,sample};
}
