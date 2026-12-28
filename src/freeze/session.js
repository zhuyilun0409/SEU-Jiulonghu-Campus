import html from './session.html';
import css from './view.css';
import {stamps} from '../activity-stamps.js';
import {sealSVG} from '../stamp-art.js';
import {lensRig,frameRatio,freshLens,printArea,printSize} from './rig.js';
import {compose} from './print.js';

const $=id=>document.getElementById(id);
const clamp=(x,l,h)=>Math.max(l,Math.min(x,h));
export function installFreeze(){
  const style=document.createElement('style');style.textContent=css;document.head.append(style);
  document.body.insertAdjacentHTML('beforeend',html);
  $('photoQuest').insertAdjacentHTML('beforebegin','<button class="action" id="fcMenu" aria-haspopup="dialog" aria-keyshortcuts="Shift+P"><i data-lucide="camera"></i><span>定格摄影</span><kbd>Shift + P</kbd></button>');
}

export function photographer({state,renderer,buffer,phone,lightMode,begin,redraw,snapshot,shutter,reset}){
  const dialog=$('freezeCam'),mat=$('fcMat'),out=$('fcPrint'),positive=$('fcPositive'),grid=$('fcGrid');
  const backing=document.createElement('canvas'),surface=renderer.domElement;
  const native=window.webkit?.messageHandlers?.campus;
  const mobile=!!phone;
  const selectors=[...dialog.querySelectorAll('[data-fc]')],touches=new Map();
  let source,rig,config,lens,request,dirty=true,review=false,exported=null,previous=0;
  const size=printing=>{
    const ratio=frameRatio(config.crop,rig.aspect);
    const limit=Math.min(renderer.capabilities.maxTextureSize,lightMode?1320:mobile?1872:2880);
    if(printing)return printSize(ratio,lightMode?1080000:mobile?2100000:4320000,limit);
    // Avoid allocating a new WebGL framebuffer with every CSS pixel of
    // a window resize. Bounds depend only on preset and selected format.
    return printSize(ratio,lightMode?340000:mobile?490000:1180000,Math.min(limit,mobile?1110:1730));
  };
  function layout(){
    if(!dialog.open||!rig)return;
    const w=out.width,h=out.height,rect=mat.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    const f=Math.min(Math.max(1,rect.width-2)/w,Math.max(1,rect.height-2)/h);
    const item=review?positive:out;
    item.style.width=w*f+'px';item.style.height=h*f+'px';
    const a=printArea(w,h,config.border);
    grid.style.width=f*a.width+'px';grid.style.height=f*a.height+'px';
    grid.style.left=((rect.width-w*f)*.5+f*a.x)+'px';
    grid.style.top=((rect.height-h*f)*.5+f*a.y)+'px';
    grid.hidden=review||!config.grid;
  }
  const observer=new ResizeObserver(layout);
  // WebGL is only touched for a changed lens or a full-size print.
  // Decorating or changing the exposure reuses this shot in a 2D canvas.
  function draw(full=false){
    if(!dialog.open||!rig)return false;
    try{
      const {w,h}=size(full);
      if(out.width!==w)out.width=w;
      if(out.height!==h)out.height=h;
      const a=printArea(w,h,config.border);
      if(dirty||backing.width!==a.width||backing.height!==a.height||full){
        const cam=rig.resolve(lens,a.width/a.height);
        if(surface.width!==a.width||surface.height!==a.height||renderer.getPixelRatio()!==1)
          renderer.setDrawingBufferSize(a.width,a.height,1);
        source.expose(cam);
        if(renderer.getContext().isContextLost())throw Error('graphics');
        if(backing.width!==a.width)backing.width=a.width;
        if(backing.height!==a.height)backing.height=a.height;
        backing.getContext('2d',{alpha:false}).drawImage(surface,0,0);
        dirty=false;
      }
      compose(out,backing,config,source.label);
      $('fcError').textContent='';layout();return true;
    }catch(error){
      $('fcError').textContent='这次取景未完成。请复位镜头或返回游戏重试。';
      dirty=true;return false;
    }
  }
  function schedule(update=true){
    if(!dialog.open||review)return;
    dirty=dirty||update;
    if(request!=null)return;
    const flush=now=>{
      if(review||!dialog.open){request=null;return}
      if(dirty&&now-previous<31){request=requestAnimationFrame(flush);return}
      request=null;previous=now;draw();
    };
    request=requestAnimationFrame(flush);
  }
  function sync(){
    for(const group of selectors){
      const selected=config[group.dataset.fc];
      for(const item of group.querySelectorAll('button')){
        const on=item.dataset.opt===selected;
        item.setAttribute('aria-pressed',String(on));
        if(on&&group.dataset.fc==='stamp')$('fcNote').textContent=item.title;
      }
    }
    const {w,h}=size(true);$('fcPixels').textContent=w+' × '+h;
    $('fcZoom').value=lens.zoom;$('fcRoll').value=lens.roll;$('fcLight').value=config.light;
    $('fcFocal').textContent=lens.zoom.toFixed(2)+'×';$('fcAngle').textContent=lens.roll+'°';
    $('fcEV').textContent=(config.light>0?'+':'')+config.light.toFixed(2);
    $('fcThirds').setAttribute('aria-pressed',String(config.grid));
    out.style.cursor=config.move==='aim'?'move':'grab';
  }
  function view(value){
    review=value;touches.clear();
    dialog.querySelector('.fc-strip').hidden=$('fcSettings').hidden=$('fcShoot').hidden=out.hidden=review;
    $('fcAdvice').hidden=$('fcExport').hidden=positive.hidden=!review;
    dialog.toggleAttribute('data-preview',review);
    if(!review){
      exported=null;positive.removeAttribute('src');
      $('fcFlash').hidden=true;
      $('fcFeedback').textContent='选择保存位置，或返回取景继续调整。';
      $('fcDownload').textContent=native?'保存原图到 Mac':'下载原图';
      $('fcAlbum').disabled=false;$('fcAlbum').textContent='收入校园相册';
      $('fcAdvice').textContent=mobile?'也可以长按照片保存原图':'原图预览 · 取景辅助线不会出现在照片里';
    }
    layout();
  }
  function open(){
    if(dialog.open)return true;
    const chosen=begin();
    if(!chosen)return false;
    source=chosen;rig=lensRig(chosen.source,chosen.depth,chosen.room);
    $('fcStations').hidden=!chosen.views?.length;
    $('fcPosition').replaceChildren(...(chosen.views||[]).map((v,i)=>{
      const b=document.createElement('button');b.dataset.opt=String(i);b.textContent=v.name;return b;
    }));
    config={station:'0',move:'spin',crop:'native',tone:'neutral',light:0,border:'clean',grid:false,stamp:''};
    lens=freshLens();dirty=true;previous=0;
    reset();
    $('fcLocation').textContent=source.label.title;
    const all=stamps(state),items=all.filter(item=>item.tier>0);
    $('fcEarned').textContent='已收集 '+items.length+' / '+all.length;
    const title=items.length?'不加纪念章':'在手机「活动 → 集章」里点亮纪念章，就能印在照片上。';
    $('fcSeals').innerHTML=`<button data-opt="" title="${title}">无</button>`+
      items.map(item=>`<button data-opt="${item.id}" title="${item.title}" aria-label="${item.title}">${sealSVG(item.id)}</button>`).join('');
    dialog.showModal();observer.observe(mat);
    view(false);sync();draw();$('fcSettings').scrollTop=0;
    out.focus({preventScroll:true});return true;
  }
  function release(){
    if(!source||dialog.open)return;
    if(request!=null)cancelAnimationFrame(request);
    request=null;observer.disconnect();touches.clear();
    const held=source;
    source=null;rig=null;exported=null;positive.removeAttribute('src');
    backing.width=backing.height=out.width=out.height=1;
    // A paused arena may have no pending render. Restore its original
    // picture too, rather than leaving a clear buffer behind its menu.
    buffer.resize(state);
    if(!renderer.getContext().isContextLost())held.expose(held.source);
    held.resume?.();redraw();
  }
  function close(){dialog.close();release()}
  dialog.addEventListener('close',release);
  function shoot(){
    if(review)return;
    if(request!=null)cancelAnimationFrame(request);request=null;
    if(!draw(true))return;
    try{
      exported=out.toDataURL('image/jpeg',.956);
      if(!exported.startsWith('data:image/jpeg;base64,'))throw Error('encode');
      positive.src=exported;
    }catch{
      $('fcError').textContent='生成照片失败，试试换个画幅。';return;
    }
    shutter();view(true);$('fcFlash').hidden=document.documentElement.hasAttribute('data-still-ui');
    $('fcReturn').focus({preventScroll:true});
  }
  function edit(){
    if(!review)return;
    view(false);sync();draw();out.focus({preventScroll:true});
  }
  $('fcDownload').onclick=()=>{
    if(!review||!exported)return;
    try{
      if(native){
        native.postMessage({type:'photo',data:exported.split(',')[1]});
        $('fcFeedback').textContent='已交给 Mac 保存。照片在当前学生的存档目录。';
      }else{
        const link=document.createElement('a');
        link.download='九龙湖来信-定格-'+Date.now()+'.jpg';link.href=exported;
        document.body.append(link);link.click();link.remove();
        $('fcFeedback').textContent=mobile?'若浏览器没有开始下载，请长按照片保存。':'已请求下载原图，文件名以「九龙湖来信-定格」开头。';
      }
    }catch{$('fcFeedback').textContent='未能导出，请检查存储空间或浏览器权限。'}
  };
  $('fcAlbum').onclick=()=>{
    if(!review||!exported)return;
    const station=source.views?.[Number(config.station)];
    const ok=snapshot(out,station?{sport:true,caption:source.label.title+'　·　'+station.name}:null);
    $('fcFeedback').textContent=ok?'已存入校园相册。完整分辨率请另存原图。':ok===false?'仅在本次游戏保留缩略图。请另存原图。':'本次未能存入相册，请另存原图。';
    if(ok){$('fcAlbum').textContent='已收入相册';$('fcAlbum').disabled=true}
  };
  $('fcClose').onclick=close;$('fcReturn').onclick=edit;$('fcShoot').onclick=shoot;
  $('fcReset').onclick=()=>{lens=freshLens();config.light=0;sync();schedule()};
  $('fcThirds').onclick=()=>{config.grid=!config.grid;sync();layout()};
  for(const group of selectors)group.onclick=e=>{
    const b=e.target.closest('[data-opt]');if(!b)return;
    const name=group.dataset.fc;
    if(b.dataset.opt===config[name])return;
    if(name==='station'){
      const v=source.views?.[Number(b.dataset.opt)];if(!v)return;
      rig=lensRig(v.camera,v.depth,v.room,v.fit);lens=freshLens();touches.clear();
    }
    config[name]=b.dataset.opt;sync();
    if(name!=='move')schedule(name==='border'||name==='crop'||name==='station');
  };
  function setLens(value){
    lens.zoom=Math.round(clamp(value,.72,3)*100)/100;
    $('fcZoom').value=lens.zoom;$('fcFocal').textContent=lens.zoom.toFixed(2)+'×';schedule();
  }
  $('fcZoom').oninput=e=>setLens(e.target.valueAsNumber);
  $('fcRoll').oninput=e=>{lens.roll=e.target.valueAsNumber;sync();schedule()};
  $('fcLight').oninput=e=>{config.light=e.target.valueAsNumber;sync();schedule(false)};

  const gap=()=>{
    const [a,b]=touches.values();
    return a&&b?Math.max(12,Math.hypot(a.x-b.x,a.y-b.y)):0;
  };
  out.onpointerdown=e=>{
    if(review||touches.size===2)return;
    e.preventDefault();
    out.focus({preventScroll:true});out.setPointerCapture(e.pointerId);
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  };
  out.onpointermove=e=>{
    const last=touches.get(e.pointerId);
    if(!last||!rig||review)return;
    const distance=gap(),dx=e.clientX-last.x,dy=e.clientY-last.y;
    last.x=e.clientX;last.y=e.clientY;
    if(touches.size===2){setLens(lens.zoom*gap()/distance);return}
    const r=out.getBoundingClientRect();
    rig.drag(lens,dx/Math.max(1,r.width),dy/Math.max(1,r.height),config.move==='aim'||!!(e.buttons&2));
    schedule();
  };
  out.onlostpointercapture=out.onpointerup=out.onpointercancel=e=>touches.delete(e.pointerId);
  out.oncontextmenu=e=>e.preventDefault();
  out.addEventListener('wheel',e=>{
    e.preventDefault();e.stopPropagation();setLens(lens.zoom*Math.exp(clamp(-e.deltaY*.0015,-.16,.16)));
  },{passive:false});
  function keys(e){
    const down=e.type==='keydown';
    if(!dialog.open){
      if(down&&e.shiftKey&&e.code==='KeyP'&&!e.metaKey&&!e.altKey&&!e.ctrlKey&&!e.isComposing&&!e.repeat&&
        !e.composedPath()[0]?.matches?.('input,textarea,select,[contenteditable]')&&open()){
        e.preventDefault();e.stopImmediatePropagation();
      }
      return;
    }
    e.stopImmediatePropagation();
    if(!down||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
    if(e.code==='Escape'){
      e.preventDefault();if(!e.repeat)review?edit():close();return;
    }
    if(review||e.target?.matches?.('input'))return;
    if(e.code==='Space'&&e.target?.tagName!=='BUTTON'){
      e.preventDefault();if(!e.repeat)shoot();
    }else if(e.code.startsWith('Arrow')){
      e.preventDefault();
      const dx=Number(e.code==='ArrowRight')-Number(e.code==='ArrowLeft');
      const dy=Number(e.code==='ArrowDown')-Number(e.code==='ArrowUp');
      rig.drag(lens,.021*dx,.03*dy,config.move==='aim');schedule();
    }
  }
  addEventListener('keydown',keys,true);addEventListener('keyup',keys,true);
  dialog.oncancel=e=>{e.preventDefault();review?edit():close()};
  $('fcMenu').onclick=open;
  for(const id of ['discFreeze','kiteFreeze','duelFreeze'])$(id).onclick=open;
  $('duelFreeze').hidden=false;
  return {get open(){return dialog.open},launch:open};
}
