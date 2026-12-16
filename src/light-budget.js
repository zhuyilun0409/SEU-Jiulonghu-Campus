import {Vector3} from 'three';

// The shadow volume is independent of view direction. Distant movement
// and wind can reuse it, but a warp or an abrupt change of sun cannot.
export function lightBudget(scene,sun){
  const center=new Vector3(Infinity,0,0),direction=new Vector3();
  let last=-Infinity,previousQuality=-1;
  sun.shadow.autoUpdate=false;
  return (pos,dir,time,quality,rate)=>{
    scene.userData.reflectionInterval=rate===15?.19:rate===30?.093:0;
    const delay=rate===15?.19:rate===30?.063:quality===2?.031:.046;
    if(quality&&(!sun.shadow.map||quality!==previousQuality||time<last||time-last>=delay||
       pos.distanceToSquared(center)>.4||dir.distanceToSquared(direction)>.00001)){
      sun.shadow.needsUpdate=true;
      center.copy(pos);direction.copy(dir);last=time;
    }
    previousQuality=quality;
  };
}
