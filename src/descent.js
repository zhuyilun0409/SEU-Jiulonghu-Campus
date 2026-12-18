import {MathUtils} from 'three';
const {damp,smoothstep}=MathUtils;

// This is a visual blend, never a flight toggle. Measure the continuous drop
// from the last apex, not altitude above the lake or time since a jump key.
export function descent(){
  let peak=null,glide=0,age=0,impact=0,drop=0,lift=0,reach=Infinity;
  function reset(){peak=null;glide=age=impact=drop=lift=0;reach=Infinity}
  function speed(v,foot,ground){
    if(peak===null||peak-foot.y<1.55||v>=-3.2)return v;
    const floor=ground(foot.x,foot.z,foot.y+.02);
    if(floor==null||floor<0)return v; // Preserve water entry speed and the splash.
    // Flare only in the final metres. No lift, horizontal steering or snap.
    return Math.max(v,-Math.sqrt(3.2**2+86*Math.max(0,foot.y-floor)));
  }
  function step(dt,from,to,grounded){
    age+=dt;
    if(!grounded){
      peak=Math.max(peak??from,from,to);
      drop=peak-to;
      glide=damp(glide,smoothstep(drop,1.55,4.1),12,dt);
      impact=0;
      return 0;
    }
    drop=0;
    glide=glide<.001?0:damp(glide,0,16,dt);
    if(peak===null)return 0;
    const fall=peak-to;
    peak=null;
    if(fall<1.72)return 0;
    age=0;impact=.29+.71*smoothstep(fall,1.72,8.8);
    return impact;
  }
  // The normal chase ray can point straight back into the ledge. Search
  // higher along the same orbit, then ease the camera out once the lip clears.
  // No additional casts on the ground, on stairs, or during normal flight.
  function camera(focus,back,pitch,dist,zoom,cast,dt){
    if(drop<.47&&glide<.02&&lift===0){reach=Infinity;return}
    const angle=.164-pitch,limit=Math.max(0,1.505-angle);
    const x=back.x,z=back.z,factor=1/(Math.hypot(x,z)||1);
    const low=focus.clone();low.y-=1.187;
    const sight=back.clone();
    const ray=extra=>{
      const a=angle+extra,k=Math.cos(a)*factor;
      back.set(x*k,Math.sin(a),z*k);
      const free=Math.max(.24,Math.min(dist,(cast(focus,back,dist+.33)??dist+.33)-.33));
      if(drop<.46||free<1.1)return free;
      // A clear centre ray can still leave the legs hidden behind a roof.
      sight.copy(back).multiplyScalar(free);sight.y+=1.187;
      const length=sight.length(),hit=cast(low,sight.normalize(),length+.14);
      return hit==null?free:Math.max(.24,Math.min(free,free*(hit-.155)/length));
    };
    // Raise immediately if the player would disappear. The return is damped,
    // including when a narrow overhang briefly separates two clear positions.
    const aim=Math.min(4.18,dist);
    let wanted=0,best=ray(0);
    if(best<aim&&drop>.46){
      for(let d=.096;d<limit+.096;d+=.096){
        const n=Math.min(d,limit),available=ray(n);
        if(available>best){best=available;wanted=n}
        if(best>=aim)break;
      }
    }
    lift=Math.min(limit,Math.max(wanted,damp(lift,wanted,7.8,dt)));
    if(lift<.002)lift=0;
    const available=lift?ray(lift):best;
    reach=Number.isFinite(reach)?Math.min(available,damp(reach,available,9,dt)):available;
    return {zoom:reach,pitch:pitch-lift};
  }
  return {reset,speed,step,camera,get glide(){return glide},
    get brace(){return impact*smoothstep(age,0,.095)*(1-smoothstep(age,.095,.43))}};
}
