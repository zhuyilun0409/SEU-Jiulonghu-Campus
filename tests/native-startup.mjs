// Boot and light a real outdoor shot in the app's WebKit, even if occluded.
// This deliberately does not turn diagnostic frame timings into FPS estimates.
window.offscreenFrames=true;
(async()=>{
 const $=id=>document.getElementById(id);
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),check=(ok,k)=>{if(!ok)throw Error(k)};
 window.nativeStage='scenery';
 for(let i=0;(!window.qa||$('boot'))&&i<1400;i++)await wait(55);
 const {scene,camera,renderer:r,fishing:f}=qa;
 const stats={hidden:document.hidden,ready:Math.round(performance.now())};
 r.info.reset();r.setRenderTarget(null);r.render(scene,camera);
 stats.drawn=r.info.render.triangles;stats.programs=[r.info.programs.length];
 let tex;
 scene.traverse(o=>{
   const t=o.material?.uniforms?.districtLayers?.value??(o.material&&r.properties.get(o.material)?.uniforms?.districtLayers?.value);
   if(t)tex=t;
 });
 stats.background=!!tex?.userData.background;
 check(tex?.image.width===2048&&tex.image.depth===4&&tex.image.data.length===67108864,'layers');
 stats.leaves=scene.userData.ginkgo?.leaves;
 check(stats.leaves?.LAKE>50,'floating leaves');
 const gl=r.getContext();
 check(!gl.getError(),'outdoor render');
 for(const slot of [3,1,3]){
   window.nativeStage='shore '+slot;
   f.open();document.querySelector('[data-fish-select=slot'+slot+']').click();$('afLaunch').click();
   check(f.active&&f.game?.slot===slot,'fishing');
   r.info.reset();f.frame(0,true);
   stats.night=r.info.render.triangles;
   check(stats.night>1000&&!gl.getError(),'shore render');
   stats.programs.push(r.info.programs.length);
   f.finish();check(!f.active&&!scene.getObjectByName('湖畔垂钓 · 银杏浅滩'),'leave');
 }
 stats.errors=gl.getError();
 window.nativeResult=stats;
})().catch(e=>window.nativeResult={error:String(e),stage:window.nativeStage,stack:e.stack});
void 0;
