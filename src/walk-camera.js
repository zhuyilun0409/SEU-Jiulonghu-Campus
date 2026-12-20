import {MathUtils,Vector3} from 'three';

// The camera can slide along the wall without turning the movement axes.
// Remember the chosen shoulder until the ordinary view is clear again.
export function walkCamera(cast){
  const last=new Vector3(),probe=new Vector3(),ray=new Vector3();
  let side=0,turn=0,reach=Infinity,tracking=false,passing=false;
  function reset(){side=turn=0;reach=Infinity;tracking=passing=false}
  function frame(focus,back,yaw,pitch,dist,zoom,dt){
    if(last.distanceToSquared(focus)>2.25)reset();
    const x=Math.cos(yaw),z=-Math.sin(yaw);
    const lateral=tracking&&dt>0?((focus.x-last.x)*x+(focus.z-last.z)*z)/dt:0;
    last.copy(focus);
    const limit=Math.min(3.65,dist);
    let room=zoom;
    // A steep mouse angle can put the floor or ceiling on the camera
    // ray even in an empty room. Do not turn sideways for those surfaces.
    const steep=Math.abs(back.y)>.38;
    if(steep&&room<limit){
      const wall=cast(focus,ray.set(-z,0,x),limit+.26);
      room=wall==null?limit:Math.max(.24,wall-.26);
    }
    // A narrow pillar can cross the centre ray in one frame. Look part
    // of a stride ahead on the moving side before the head gets there.
    if(!steep&&Math.abs(lateral)>.35){
      const lead=MathUtils.clamp(lateral*.33,-1.35,1.35);
      probe.set(focus.x+x*lead,focus.y,focus.z+z*lead);
      const ahead=cast(probe,back,limit+.26);
      if(ahead!=null){
        room=Math.min(room,Math.max(.24,ahead-.26));
        passing=true;
      }
    }
    // Keep the shoulder through the full width of a column. The centre
    // ray clears first, but swinging straight back now would cross it.
    if(!steep&&passing&&side&&room>limit*.35){
      for(const offset of [.72,1.44,2.16,2.88]){
        probe.set(focus.x+x*side*offset,focus.y,focus.z+z*side*offset);
        const edge=cast(probe,back,Math.min(room+.26,3.12));
        if(edge>.08)room=Math.min(room,Math.max(.24,edge-.26));
      }
    }
    const squeeze=Math.max(0,1-room/limit);
    if(squeeze>0&&!side){
      ray.set(x,0,z);
      const right=cast(focus,ray,limit)??limit;
      const left=cast(focus,ray.negate(),limit)??limit;
      side=Math.abs(right-left)>.3?(right>left?1:-1):lateral<-.35?1:-1;
    }
    const target=side*Math.min(1.92,2.16*squeeze);
    const change=MathUtils.damp(turn,target,target?11:6,dt)-turn;
    turn=tracking?turn+MathUtils.clamp(change,-3.5*dt,3.5*dt):target;
    tracking=true;
    if(!target&&Math.abs(turn)<.003){turn=side=0;passing=false}
    if(!turn&&zoom>=dist-.001&&reach>=dist-.01){reach=Infinity;return}

    const blend=MathUtils.smoothstep(Math.abs(turn),0,1.4);
    const theta=MathUtils.lerp(.164-pitch,.53,blend);
    const angle=yaw+turn;
    const length=MathUtils.lerp(dist,Math.min(dist,3.16),blend);
    let lift=theta;
    const sample=a=>{
      const k=Math.cos(a);
      ray.set(Math.sin(angle)*k,Math.sin(a),Math.cos(angle)*k);
      return Math.min(length,Math.max(.12,(cast(focus,ray,length+.2)??length+.2)-.2));
    };
    let free=turn?sample(theta):zoom;
    if(turn)back.copy(ray);
    // At a corner both shoulders can be blocked. Use available headroom
    // inside the room, still stopping short of its ceiling and walls.
    const minimum=Math.min(2.32,length);
    if(steep&&free<minimum){
      const d=sample(.36);
      if(d>free){free=d;lift=.36;back.copy(ray)}
    }
    for(let a=theta;free<minimum&&a<1.51;){
      a=Math.min(1.51,a+.15);
      const d=sample(a);
      if(d>free){free=d;lift=a;back.copy(ray)}
    }
    reach=Number.isFinite(reach)?Math.min(free,MathUtils.damp(reach,free,8,dt)):free;
    const correction=Math.max(blend,Math.min(1,Math.abs(lift-theta)/1.6));
    return {yaw:angle,pitch:-lift+MathUtils.lerp(.164,-.063,correction),zoom:reach};
  }
  return {frame,reset};
}
