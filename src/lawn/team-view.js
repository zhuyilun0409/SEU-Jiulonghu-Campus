import {limits,newRelay,launch,atDistance,pointOf,moveReceiver,aimThrow,solveFlight,cancel} from './model.js';
import {laneLength as dist,windFor,targetFor,validSnapshot} from './tandem.js';
const {min,max,abs,exp}=Math;
const signs={caught:'接稳了',bonus:'穿环接住',high:'飞高了 · 提早松手',low:'飞低了 · 多蓄一点力',wide:'差了一点 · 往光圈跑'};
const loss=tag=>['low','wide','high'].includes(tag);
const smooth=(v,target,dt,k=18)=>target+(v-target)*exp(-k*dt);

// View coordinates always face away from the user's own baseline. Keep
// aim, charge and local movement responsive while the host owns outcomes.
export function teamView(index,send){
  const g=newRelay(),mine=2*index,theirs=2-mine;
  g.relay=true;g.dist=g.distance=dist;g.radius=.91;g.height=.665;
  g.ideal=atDistance(dist,1.17);g.lo=atDistance(dist,1.17-.745);g.hi=atDistance(dist,1.17+.745);
  let sample,age=0,viewLeg=-1,ack=false,releaseAt=0,previous,previousTime=0;
  const second=()=>sample?.turn!==index;
  function apply(s){
    if(!validSnapshot(s)||sample&&(s.elapsed<sample.elapsed||s.tries<sample.tries))return false;
    const reset=s.tries!==viewLeg,first=!sample;
    sample=s;age=0;
    const other=second(),type=s.phase;
    if(reset){
      viewLeg=s.tries;g.turn=s.turn;ack=false;previous=null;
      g.gate=targetFor(viewLeg);g.wind=windFor(viewLeg)*(other?-1:1);
      g.trajectory=launch(dist,g.ideal,g.wind);g.trajectory.arc=.20;
      g.hold=g.aim=0;g.power=.08;g.charge=false;g.shot=null;
      g.vx=0;g.runnerVel=0;g.leg=viewLeg;
      g.x=s.xy[mine];g.runner=-s.xy[theirs];
    }
    if(s.shot&&!g.shot){
      const shot=g.shot=solveFlight(dist,s.shot[1],windFor(viewLeg),s.xy[2*s.turn],s.shot[0]);
      if(other){
        shot.reverse=true;
        shot.end=pointOf(shot,shot.time);
      }
    }
    if(type!=='ready'){ack=false;g.charge=false}
    g.mateReady=other&&type==='ready';
    g.mateArmed=g.mateReady&&s.armed;
    g.mateThrow=other&&type==='throw';
    g.mateCaught=!other&&type==='catch';
    g.phase=other?({ready:'turn',throw:'turn',out:'back'})[type]||type:
      type==='catch'?'turn':type;
    // Publish the role before calculating aim. A touch/keyboard event can
    // arrive between receipt of the frame and requestAnimationFrame.
    if(reset&&g.phase==='ready')aimThrow(g,{},0);
    g.discAt=type==='out'?'flight':type==='miss'?'grass':(type==='catch')!==other?'mate':'you';
    g.receiveX=s.shot?g.shot.end.x:-g.gate;
    if(type==='catch')g.saved=g.shot.end;
    g.elapsed=s.elapsed;g.started=s.started;g.playTime=s.playTime;g.age=s.age;
    g.caught=g.passed=s.caught;g.score=s.score;g.best=s.best;g.perfect=s.perfect;
    g.chain=s.chain;g.thrown=s.tries+(s.shot?1:0);
    if(s.event!==g.event||first){
      g.event=s.event;
      const tag=s.tag==='throw'?other?'return':'throw':loss(s.tag)?'miss':other?'catch':'pass';
      g.last=s.tag?{at:s.at,points:s.points,tag,text:signs[s.tag]||''}:null;
    }
    return true;
  }
  function transmit(input,t){
    if(!sample||ack||!['ready','throw','out'].includes(sample.phase))return;
    const axis=input.axis||0,move=Number.isFinite(input.move)?Math.round(input.move*100)/100:null;
    const old=previous;
    const armed=g.charge;
    // Only send a changed state. Even a continuously dragged pointer stays
    // below the shared room rate limit, leaving headroom for a throw.
    if(old&&(t-previousTime<.08||old.move===move&&old.axis===axis&&old.armed===armed))return;
    const data=second()?{axis,move}:{armed};
    if(send('input',{leg:viewLeg,...data})){
      previous={move,axis,armed};previousTime=t;
    }
  }
  function commit(){
    if(ack||!g.charge||!sample||second()||sample.phase!=='ready')return false;
    ack=send('toss',{leg:viewLeg,aim:g.aim,power:g.power});
    releaseAt=g.elapsed;
    g.charge=false;
    return ack;
  }
  function animate(input={},dt=0){
    if(!sample)return;
    age=min(.12,age+dt);
    const s=sample,other=second(),moving=other&&['ready','throw','out'].includes(s.phase);
    g.elapsed=s.elapsed+age;
    g.age=s.age+age;
    g.playTime=min(g.limit,s.playTime+(s.started?age:0));
    if(ack&&g.elapsed-releaseAt>.65)ack=false;
    if(moving){
      // Predict from local controls and gently correct to the room track.
      const parts=max(1,Math.ceil(dt/limits.step));
      for(let i=0;i<parts;i++)moveReceiver(g,input,dt/parts);
      g.x=smooth(g.x,s.xy[mine]+s.xy[mine+1]*min(.07,age+.024),dt,5);
      g.x=max(-limits.lane,min(limits.lane,g.x));
    }else{
      g.x=smooth(g.x,s.xy[mine],dt);
      g.vx=0;
    }
    g.runner=smooth(g.runner,-s.xy[theirs]-s.xy[theirs+1]*age,dt);
    g.runner=max(-limits.lane,min(limits.lane,g.runner));
    g.runnerVel=-s.xy[theirs+1];
    if(g.phase==='ready'&&!ack)aimThrow(g,input,dt);
    if(g.discAt==='flight')pointOf(g.shot,min(g.age,g.shot.travel),g.disc);
    if(g.phase==='miss'){
      const x=pointOf(g.shot,g.shot.travel,g.disc);
      x.y=max(.049,x.y-g.age*(x.y*1.98+g.age*3));
      x.z+=(other?1:-1)*(1-exp(-3.8*g.age))*2.05;
    }
    if(dt)transmit(input,g.elapsed);
  }
  function clear(){
    cancel(g);previous=null;ack=false;
  }
  return {g,apply,animate,commit,clear,get ack(){return ack}};
}
