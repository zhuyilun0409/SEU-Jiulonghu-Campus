// Adjust the 3-D drawing buffer only. Keep CSS pixels, camera, simulation
// ticks and per-device quality choice independent of an overloaded GPU.
const sizes=[1,.92,.84,.76,.69];
const span=1650;
export function resolutionBudget(){
  let target=0,level=0,last=null,elapsed=0,frames=0,slow=0,weak=0,strong=0;
  let before=0,afterDown=0,probe=false,cooldown=0,holdDown=0,failures=0;
  function pause(){
    last=null;elapsed=frames=slow=weak=strong=0;
    afterDown=0;probe=false;
  }
  function configure(limit){
    pause();target=limit;level=failures=cooldown=holdDown=0;
  }
  function step(now,skip=false){
    if(!target)return false;
    if(skip){if(last!==null)pause();return false}
    const dt=last===null?0:now-last;
    last=now;
    // A new scene, system sleep or debugger stop isn't a GPU sample.
    if(dt<=0||dt>280){
      elapsed=frames=slow=weak=strong=0;afterDown=0;probe=false;
      return false;
    }
    elapsed+=Math.min(dt,5000/target);
    frames++;
    if(dt*target>1060)slow++;
    if(elapsed<span)return false;
    const ratio=frames*1000/(elapsed*target),late=slow/frames;
    elapsed=frames=slow=0;
    if(cooldown)cooldown--;
    if(holdDown)holdDown--;
    // An expensive scene warrants a quick second step. Borderline
    // performance must persist, so an occasional shader hitch is ignored.
    const poor=ratio<.93&&late>.065;
    const severe=ratio<.8&&late>.2;
    weak=poor?weak+1:0;
    strong=ratio>.979?strong+1:0;
    if(afterDown){
      // A 30 Hz panel, a CPU bottleneck or external frame limiting can
      // survive a reduction unchanged. Undo it and wait before retrying.
      const unchanged=poor&&ratio<=afterDown*1.035;
      afterDown=0;
      if(unchanged){
        level=before;weak=strong=0;holdDown=9;return true;
      }
    }
    if(probe){
      probe=false;
      if(poor){
        level++;weak=strong=0;cooldown=Math.min(36,9*2**failures);
        failures=Math.min(2,failures+1);
        return true;
      }
      failures=0;
    }
    if(holdDown&&poor)return false;
    if((severe||weak>=2)&&level<sizes.length-1){
      before=level;afterDown=ratio;
      // A one-step trial can be lost in v-sync jitter on a busy Retina
      // view. Probe 84% once for sustained >11% loss at full resolution.
      const jump=severe||(level===0&&ratio<.89);
      level=Math.min(sizes.length-1,level+(jump?2:1));
    }else if(level&&strong>=6&&!cooldown){
      level--;probe=true;
    }else return false;
    weak=strong=0;
    return true;
  }
  return {configure,step,get scale(){return sizes[level]}};
}

export function drawingBuffer(renderer,phone){
  const budget=resolutionBudget(),canvas=renderer.domElement;
  let width=0,height=0,base=0,fullRatio=0,target=-1,requested=0,adaptive=false,quality,photo=false;
  function apply(full=false){
    const ratio=full?fullRatio:base*budget.scale;
    if(renderer.getPixelRatio()===ratio&&canvas.width===Math.floor(width*ratio)&&canvas.height===Math.floor(height*ratio))return;
    // setPixelRatio followed by setSize would allocate twice on rotation.
    renderer.setDrawingBufferSize(width,height,ratio);
  }
  function resize(state){
    const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight),q=state.quality;
    const dpi=phone?phone.ratio(q):Math.min(devicePixelRatio,[1,1.5,2][q],Math.sqrt([1200000,2200000,4050000][q]/(w*h)));
    // Cap pixel work, not CSS size. A portrait or ultra-wide view has
    // the same budget, and no option upscales a lower-resolution device.
    const pixels=state.renderCap===720?1280*720:state.renderCap===1080?1920*1080:Infinity;
    const limited=Math.min(dpi,Math.sqrt(pixels/(w*h)));
    const rate=state.adaptiveScale?(state.frameLimit||(phone?30:0)):0;
    adaptive=state.adaptiveScale;
    if(w!==width||h!==height||base!==limited||fullRatio!==dpi||quality!==q||requested!==rate){
      width=w;height=h;base=limited;fullRatio=dpi;quality=q;target=requested=rate;
      budget.configure(rate);
    }
    photo=false;apply();
  }
  function sample(now,skip,roaming=false){
    // Do not interpret the deliberate campus rate cap as dropped frames.
    const rate=adaptive&&roaming?30:requested;
    if(rate!==target){target=rate;budget.configure(rate);photo=false;apply()}
    if(budget.step(now,skip)||photo){photo=false;apply()}
  }
  function still(){
    if(budget.scale===1&&base===fullRatio)return;
    // Keep the frame visible while the game is paused. Restore on the
    // next draw, not between rendering and taking the screenshot.
    photo=true;apply(true);budget.step(0,true);
  }
  return {resize,sample,still,get scale(){return budget.scale},get capped(){return base<fullRatio}};
}
