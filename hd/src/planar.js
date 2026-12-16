// A façade, the fountain and the lake can be visible in the same frame.
// Mask the other planes during each off-screen pass, including for shadows.
export function reflectScene(plane,pass,renderer,scene,camera){
  const hidden=[];
  for(const obj of scene.children){
    if(obj.isReflector&&obj!==plane&&obj.visible){hidden.push(obj);obj.visible=false}
  }
  try{pass.call(plane,renderer,scene,camera)}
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
