// A façade, the fountain and the lake can be visible in the same frame.
// Mask the other planes during each off-screen pass, including for shadows.
export function reflectScene(plane,pass,renderer,scene,camera,crop){
  const hidden=[];
  for(const obj of scene.children){
    if((obj.isReflector||obj.userData.mirrorSkip)&&obj!==plane&&obj.visible){hidden.push(obj);obj.visible=false}
  }
  try{
    if(crop&&camera.position.y>plane.position.y)crop.draw(plane,pass,renderer,scene,camera);
    else pass.call(plane,renderer,scene,camera);
  }
  finally{for(const obj of hidden)obj.visible=true}
}

// Pausing the game stops the animation clock. Switching time of day in the
// menu still needs a new reflection on the first frame after a change.
export function reflectionSky(light,camera){
  const {solar,day,overcast,wet,afterHours}=light;
  return [Math.round(solar.value.x*196),Math.round(solar.value.y*196),
          Math.round(day.value*100),Math.round(afterHours.value*100),
          wet.value,overcast.value,camera.aspect,camera.fov].join('/');
}

// Only the planar image is reused. Ripples, wake, foam and the stone bed
// still animate every frame. A lens, lighting or abrupt pose change always
// wins over scheduling. Keep two nearby mirrors off the same frame when safe.
const waterRefresh=new WeakMap();
export const lastWaterPass=scene=>waterRefresh.get(scene);
export function waterSchedule(plane,light){
  const eye=plane.position.clone(),rotation=plane.quaternion.clone();
  let last=-Infinity,skyState='',size=0;
  return function(scene,camera,interval,travel,visible){
    const now=light.t.value,sky=reflectionSky(light,camera);
    const target=plane.getRenderTarget();
    const key=target.width*65536+target.height;
    const age=now-last;
    if(age>=0&&size===key&&sky===skyState&&eye.distanceToSquared(camera.position)<travel&&
       Math.abs(rotation.dot(camera.quaternion))>.998){
      const period=Math.max(interval,scene.userData.reflectionInterval||0);
      if(age<period||waterRefresh.get(scene)===now&&age<period+.042)return false;
    }
    if(visible&&!visible(camera))return false;
    last=now;size=key;skyState=sky;eye.copy(camera.position);rotation.copy(camera.quaternion);
    waterRefresh.set(scene,now);
    return true;
  };
}
