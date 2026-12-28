import {outdoorShadow} from './static-region.js';
import {lastWaterPass} from './planar.js';
import {Vector3} from 'three';

// The shadow volume is independent of view direction. Distant movement
// and wind can reuse it, but a warp or an abrupt change of sun cannot.
export function lightBudget(scene,sun){
  const center=new Vector3(Infinity,0,0),direction=new Vector3();
  let last=-Infinity,previousQuality=-1,held=false;
  sun.shadow.autoUpdate=false;
  outdoorShadow(scene,sun.shadow);
  return (pos,dir,time,quality,rate,moonlit=false)=>{
    scene.userData.reflectionInterval=rate===15?.19:rate===30?.093:0;
    // When only the moon is casting, rotating the view does not move the
    // shadow volume. Reuse its full resolution and keep moving shadows live.
    const movement=pos.distanceToSquared(center);
    const delay=Math.max(rate===15?.19:rate===30?.063:quality===2?.031:.046,
      moonlit?(movement<.0004?.094:.047):0);
    const age=time-last;
    const required=!sun.shadow.map||sun.shadow.needsUpdate||quality!==previousQuality||time<last||
       movement>.4||dir.distanceToSquared(direction)>.00001;
    // At 60 Hz the near-water mirror and the sun both run on alternate
    // frames. If they coincided, put the next routine shadow on the other
    // frame once. Lens/lighting changes, warps and slower presets stay live.
    const separate=quality===2&&rate!==30&&rate!==15&&!held&&!moonlit&&
       !required&&age>=delay&&age<.044&&lastWaterPass(scene)===last;
    if(quality&&(required||age>=delay&&!separate)){
      sun.shadow.needsUpdate=true;
      center.copy(pos);direction.copy(dir);last=time;held=false;
    }else if(separate)held=true;
    previousQuality=quality;
  };
}
