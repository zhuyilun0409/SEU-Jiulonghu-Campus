// The cover is cheap and can be viewed without downloading the game.
const {pictures,files,buildId,cacheName,total}=__EDITION__;
const $=id=>document.getElementById(id);
let busy=false,started=false,failed=false,current=0;
const portrait=matchMedia('(orientation:portrait)');
let photo=null,nextPhoto=0;
function place(){
 const shot=pictures[current];
 const path=portrait.matches?shot.vertical:shot.wide;
 const serial=++nextPhoto;
 const img=new Image();img.className='scenePhoto';img.alt='';
 img.onload=()=>{
   if(serial!==nextPhoto)return;
   const old=photo;
   photo=img;$('view').append(img);
   $('captionPlace').textContent=shot.name;
   requestAnimationFrame(()=>requestAnimationFrame(()=>img.classList.add('shown')));
   if(old)setTimeout(()=>old.remove(),900);
 };
 img.onerror=()=>{if(serial===nextPhoto&&!photo)$('captionPlace').textContent='九龙湖校区'};
 img.src=path;
}
function pick(dx){current=(current+dx+pictures.length)%pictures.length;place()}
place();
portrait.addEventListener('change',()=>{if(!started)place()});
$('nextScene').onclick=()=>pick(1);
$('prevScene').onclick=()=>pick(-1);
const wide=$('wide');
if(document.fullscreenEnabled){
  wide.hidden=false;
  wide.onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
    catch{wide.hidden=true}
  };
  document.addEventListener('fullscreenchange',()=>wide.setAttribute('aria-label',document.fullscreenElement?'退出全屏':'全屏显示'));
}
function tip(touch){
 $('touchTab').setAttribute('aria-pressed',String(touch));$('keyTab').setAttribute('aria-pressed',String(!touch));
 $('touchCopy').hidden=!touch;$('keyCopy').hidden=touch;
}
$('touchTab').onclick=()=>tip(true);$('keyTab').onclick=()=>tip(false);
tip(navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches);
const guide=$('phoneHelp');
function help(){guide.showModal();guide.scrollTop=0}
$('how').onclick=help;
$('helpExit').onclick=$('gotIt').onclick=()=>guide.close();
try{
 if(JSON.parse(localStorage.getItem('jiulonghu-letters-v1'))?.pos)$('label').textContent='继续漫游';
}catch{}
const base=new URL('./',location.href);
const safeTask=p=>p.catch(()=>null);
const storage=safeTask((async()=>('caches'in window?await caches.open(cacheName):null))());
const registered=safeTask((async()=>{
 if(!('serviceWorker' in navigator)||!isSecureContext)return;
 const reg=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
 await navigator.serviceWorker.ready;return reg;
})());
const url=file=>new URL(file,base).href;
async function cached(){
 const cache=await storage;
 if(!cache||busy)return;
 const names=new Set((await cache.keys()).map(r=>r.url));
 if(!busy&&files.every(f=>names.has(url(f.path))))$('weight').textContent='资源已缓存　·　进度仅存本机';
}
safeTask(cached());
const openError=(title,message)=>{
 $('oopsTitle').textContent=title;$('oopsText').textContent=message;
 if(!$('oops').open)$('oops').showModal();
};
$('retry').onclick=()=>location.reload();
$('oops').oncancel=e=>e.preventDefault();
function fail(e){
 if(failed)return;
 failed=true;console.warn('Campus could not start',e?.message||e);
 const msg=e?.reason||((navigator.onLine===false||e?.network)?
   '校园资源还没下载完。恢复网络后再试，已经缓存的部分会继续使用。':
   '请关闭其他占内存的页面，再用较新的 Safari 或 Chrome 打开。游戏需要 WebGL 2 和浏览器压缩支持。');
 openError('暂时没能进入校园',msg);
}
function progress(name,fraction){
 const n=Math.round(fraction*100);
 $('meter').setAttribute('aria-valuenow',String(n));
 $('meter').firstElementChild.style.transform='scaleX('+fraction+')';
 $('stage').textContent=name;$('percent').textContent=n+'%';
}
globalThis.__lettersPage={
 progress,fail,help,
 ready(){
   if(failed)return;
   started=true;progress('欢迎来到九龙湖',1);
   document.documentElement.classList.remove('cover');$('welcome').classList.add('gone');
   $('welcome').inert=true;
   setTimeout(()=>{$('welcome').hidden=true;$('view').replaceChildren();photo=null},550);
   delete globalThis.__lettersAsset;
   safeTask(registered.then(reg=>reg?.active?.postMessage({type:'ready',buildId})));
 },
 graphicsLost(){openError('画面已暂停','图形资源暂时不可用。已尝试保存进度，关闭其他页面后可以重新载入。')},
 graphicsBack(){if(!failed&&$('oops').open)$('oops').close()}
};
const digest=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
const pending=new Map();
function update(f,count){
 pending.set(f.path,count);
 const sum=[...pending.values()].reduce((a,b)=>a+b,0);
 progress(sum>total*.875?'整理随身物品':'正在打开来信',.035+.699*sum/total);
}
async function fetchOne(f){
 const cache=await storage,target=url(f.path);
 for(let attempt=0;attempt<3;attempt++){
  const control=new AbortController();let timer;
  const arm=()=>{clearTimeout(timer);timer=setTimeout(()=>control.abort(),35000)};
  try{
    arm();
    const local=attempt===0&&cache&&await safeTask(cache.match(target));
    const res=local||await fetch(target,{cache:attempt?'reload':'default',signal:control.signal});
    if(!res.ok)throw Error('HTTP '+res.status);
    let bytes;
    if(res.body?.getReader){
      const reader=res.body.getReader();
      bytes=new Uint8Array(f.bytes);
      let n=0;
      for(;;){
        const {value,done}=await reader.read();if(done)break;
        arm();bytes.set(value,n);n+=value.length;update(f,n);
      }
      if(n!==f.bytes)throw Error('resource size mismatch');
    }else bytes=new Uint8Array(await res.arrayBuffer());
    clearTimeout(timer);
    if(bytes.byteLength!==f.bytes||crypto.subtle&&(await digest(bytes))!==f.hash)throw Error('resource checksum mismatch');
    if(cache&&!local)await safeTask(cache.put(target,new Response(bytes,{headers:{'Content-Type':'application/octet-stream'}})));
    update(f,bytes.length);return bytes;
  }catch(e){
    if(cache)await safeTask(cache.delete(target));
    if(attempt===2||navigator.onLine===false)throw Object.assign(Error('Resource unavailable: '+f.key),{network:true,cause:e});
    await new Promise(r=>setTimeout(r,350*(attempt+1)));
  }finally{clearTimeout(timer)}
 }
}
const expanded=bytes=>new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')));
async function openCampus(){
 if(busy||started)return;
 busy=true;$('startGame').hidden=true;$('picker').hidden=true;$('loading').hidden=false;
 $('weight').textContent='左手摇杆移动　·　右手拖动看风景';
 progress('准备启程',.02);
 if(!('DecompressionStream'in window)||!window.WebAssembly)throw Object.assign(Error('Unsupported browser'),{reason:'这个浏览器缺少游戏需要的解压功能。请在近期版本的 Safari 或 Chrome 中打开。'});
 if(!$('game').getContext('webgl2',{antialias:true,powerPreference:'default'}))throw Object.assign(Error('Missing WebGL 2'),{reason:'当前浏览器未能开启 WebGL 2。请在系统浏览器中打开，并启用图形加速。'});
 const queue=files.slice(),data=new Map();
 let engine;
 async function job(){
   while(queue.length&&!failed){
     const f=queue.shift(),bytes=await fetchOne(f);
     if(f.type==='dictionary')for(const [key,v] of Object.entries(await expanded(bytes).json()))data.set(key,v);
     else if(f.type==='program')engine=await expanded(bytes).blob();
     else if(f.type==='font')data.set(f.key,new Uint8Array(await expanded(bytes).arrayBuffer()));
     else data.set(f.key,bytes);
   }
 }
 await Promise.all([job(),job(),job(),job()]);
 progress('展开校园',.755);
 globalThis.__lettersAsset=id=>{
   if(!data.has(id))throw Error('Missing asset '+id);
   const v=data.get(id);data.delete(id);return v;
 };
 const script=document.createElement('script'),objectURL=URL.createObjectURL(new Blob([engine],{type:'application/javascript'}));
 script.src=objectURL;script.onerror=fail;
 script.onload=()=>{URL.revokeObjectURL(objectURL);data.clear()};
 window.addEventListener('error',e=>{if(!started&&e.error)fail(e.error)});
 document.body.append(script);
}
$('startGame').onclick=()=>openCampus().catch(fail);
document.addEventListener('keydown',e=>{
 if(started||busy||guide.open||$('oops').open)return;
 if(e.key==='ArrowRight')pick(1);
 if(e.key==='ArrowLeft')pick(-1);
 if(e.key==='Enter'&&document.activeElement===document.body)openCampus().catch(fail);
});
