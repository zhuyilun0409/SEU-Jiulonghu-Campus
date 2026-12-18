import {Vector3} from 'three';

// The shadow volume is independent of view direction. Distant movement
// and wind can reuse it, but a warp or an abrupt change of sun cannot.
export function lightBudget(scene,sun){
  const center=new Vector3(Infinity,0,0),direction=new Vector3();
  let last=-Infinity,previousQuality=-1;
  sun.shadow.autoUpdate=false;
  return (pos,dir,time,quality,rate,moonlit=false)=>{
    scene.userData.reflectionInterval=rate===15?.19:rate===30?.093:0;
    // When only the moon is casting, rotating the view does not move the
    // shadow volume. Reuse its full resolution and keep moving shadows live.
    const movement=pos.distanceToSquared(center);
    const delay=Math.max(rate===15?.19:rate===30?.063:quality===2?.031:.046,
      moonlit?(movement<.0004?.094:.047):0);
    if(quality&&(!sun.shadow.map||quality!==previousQuality||time<last||time-last>=delay||
       movement>.4||dir.distanceToSquared(direction)>.00001)){
      sun.shadow.needsUpdate=true;
      center.copy(pos);direction.copy(dir);last=time;
    }
    previousQuality=quality;
  };
}
