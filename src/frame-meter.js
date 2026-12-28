// Count displayed frames (not shadow, reflection or postprocessing passes).
// Dialogs are in the browser's top layer, so move the existing label with
// the player rather than adding a second counter or another animation loop.
export function frameMeter(node,canvas,hd){
  let since=null,frames=0,owner=null,before;
  node.setAttribute('aria-live','off');
  function show(now,host,scale,idle,fresh,capped=false,conserve=false){
    if(node.hidden){since=null;return}
    if(!host||fresh||since===null||host!==owner||before!==idle||now<=since||now-since>1400){
      const dest=host||document.body;
      if(node.parentNode!==dest)dest.append(node);
      node.classList.toggle('inGame',dest!==document.body);
      owner=host;before=idle;frames=0;since=host?now:null;
      node.textContent=host?'… FPS':'';
      return;
    }
    frames++;
    if(now-since<960)return;
    const fps=Math.round(frames*1000/(now-since)),full=host===document.body;
    const info=scale===1?'':' · '+Math.round(scale*100)+'%';
    const size=full&&(hd?.enabled||capped)?' · '+canvas.width+'×'+canvas.height:'';
    const detail=full&&hd?.enabled?' · 贴图 '+hd.stats().mb+' MiB':'';
    const limit=full?(idle?' · 省电':conserve?' · 漫游限帧':''):'';
    const value=fps+' FPS'+info+limit+size+detail;
    if(node.textContent!==value)node.textContent=value;
    since=now;frames=0;
  }
  return show;
}
