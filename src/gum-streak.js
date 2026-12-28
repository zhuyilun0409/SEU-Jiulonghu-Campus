// A streak survives the contact tick only if an armed bubble launches
// the player on that contact. Normal jumps and fast travel never count.
export function gumStreak(){
  let run=null;
  function update(dt,y,onFoot,grounded,bounced){
    if(!onFoot){run=null;return}
    if(bounced){
      if(!run?.air)run={count:0,base:y,peak:0,air:true,hold:0};
      run.count++;run.air=true;
    }else if(run?.air&&grounded){
      run.air=false;run.hold=1.65;
    }
    if(!run)return;
    if(run.air)run.peak=Math.max(run.peak,y-run.base);
    else if((run.hold-=dt)<=0)run=null;
  }
  return {update,clear(){run=null},get current(){return run}};
}
