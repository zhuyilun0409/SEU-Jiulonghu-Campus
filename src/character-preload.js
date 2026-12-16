import * as T from 'three';

// A second student may be hidden at spawn. Prepare both appearances at the
// first outdoor draw, so meeting the companion doesn't block a riding frame.
const players=new WeakMap();
export function registerPlayer(scene,root){
  if(!players.has(scene))players.set(scene,{roots:[],done:0});
  players.get(scene).roots.push(root);
}
export function preparePlayers(renderer,scene,camera){
  const entry=players.get(scene);
  if(!entry)return;
  const previous=renderer.getRenderTarget(),bit=previous?2:1;
  if(entry.done&bit)return;
  const first=!entry.done;
  entry.done|=bit;
  for(const root of entry.roots){
    if(renderer.extensions.has('KHR_parallel_shader_compile')){
      renderer.compileAsync(root,camera,scene).catch(e=>console.warn('预载人物',e));
    }else renderer.compile(root,camera,scene);
  }
  // The first draw of each *geometry* uploads the expression texture array.
  // compile() alone doesn't do that. Use a one-pixel pass only at spawn.
  if(!first||!entry.roots.some(r=>!r.visible))return;
  const target=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
  const view=new T.PerspectiveCamera(42,1,.1,6),pass=new T.Scene();
  pass.fog=scene.fog;pass.environment=scene.environment;
  pass.matrixWorldAutoUpdate=false;
  // A borrowed draw list. Keep the live scene hierarchy and hidden flags.
  scene.traverseVisible(o=>{if(o.isLight)pass.children.push(o)});
  const lights=pass.children.length;
  const shadow=renderer.shadowMap,auto=shadow.autoUpdate,needs=shadow.needsUpdate;
  try{
    shadow.autoUpdate=false;shadow.needsUpdate=false;
    renderer.setRenderTarget(target);
    for(const root of entry.roots){
      if(root.visible)continue;
      pass.children.length=lights;
      // Enter below the hidden root, keeping its selected appearance. The
      // skeleton textures are allocated here alongside the face geometry.
      pass.children.push(...root.children);
      view.position.copy(root.position);view.position.y+=1.48;view.position.z+=2;
      renderer.render(pass,view);
    }
  }finally{
    shadow.autoUpdate=auto;shadow.needsUpdate=needs;
    renderer.setRenderTarget(previous);target.dispose();
  }
}
