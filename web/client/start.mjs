import {createSettings} from '../../src/settings/index.js';
import {runProgress,showRunner} from '../../src/loading.js';
import {isShortcut} from '../../src/settings/keymap.js';

// The cover is cheap and can be viewed without downloading the game.
const {pictures,files,buildId,cacheName,total,guest}=__EDITION__;
const $=id=>document.getElementById(id);
let busy=false,started=false,failed=false,current=0;
const embedded=/MicroMessenger|XWEB|XiaoHongShu|\bRedApp\b|; wv\)/i.test(navigator.userAgent);
const profileParam=new URL(location.href).searchParams.get('mode');
const mobile=embedded||/Android|iPhone|iPod|iPad|Mobile/i.test(navigator.userAgent)||navigator.maxTouchPoints>0&&matchMedia('(pointer:coarse)').matches;
let light=profileParam==='lite'||(profileParam!=='full'&&mobile);
// Retry after a WebView killed this tab during setup with smaller buffers.
const marker='jiulonghu-incomplete-start-v1';
let interrupted=false;
try{interrupted=sessionStorage.getItem(marker)==='building'}catch{}
if(interrupted&&profileParam!=='full')light=true;
function describeMode(){
 $('modeChoice').textContent=light?'省内存':'标准画质';
 $('modeChoice').setAttribute('aria-pressed',String(light));
}
describeMode();
$('modeChoice').onclick=()=>{if(!busy){light=!light;describeMode()}};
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
const settings=createSettings('jiulonghu-letters-v1',{quality:0});
$('coverSettings').onclick=()=>{if(!busy)settings.open({limited:light})};
const guide=$('phoneHelp');
function help(){guide.showModal();guide.scrollTop=0}
$('how').onclick=help;
$('helpExit').onclick=$('gotIt').onclick=()=>guide.close();
function currentSave(){
 if(guest)return;
 try{
  const save=JSON.parse(localStorage.getItem('jiulonghu-letters-v1'));
  if(Array.isArray(save?.pos)&&save.pos.length===2&&save.pos.every(Number.isFinite))return save;
 }catch{}
}
if(currentSave())$('label').textContent='继续漫游';
const base=new URL('./',location.href);
const safeTask=p=>p.catch(()=>null);
// A blocked or read-only CacheStorage is a cache miss. Stop attempting
// that store for this session if a native operation never settles.
let blocked=false;
async function cacheTask(task,ms=900){
 if(blocked)return null;
 let timer;
 try{
   return await Promise.race([task(),new Promise(resolve=>{
     timer=setTimeout(()=>{blocked=true;resolve(null)},ms);
   })]);
 }catch{return null}finally{clearTimeout(timer)}
}
const storage=guest?null:cacheTask(()=>caches.open(cacheName));
const registered=safeTask((async()=>{
 if(guest||!('serviceWorker' in navigator)||!isSecureContext)return;
 const reg=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
 await navigator.serviceWorker.ready;return reg;
})());
// On upgrade the old worker may still own the page when the first frame
// appears. Notify the replacement as soon as it takes control, too.
function pinPlayable(){
 if(guest||!started||failed||blocked)return;
 safeTask(registered.then(reg=>{
   const worker=navigator.serviceWorker?.controller||reg?.active;
   worker?.postMessage({type:'ready',buildId});
 }));
}
try{navigator.serviceWorker?.addEventListener('controllerchange',pinPlayable)}catch{}
const url=file=>new URL(file,base).href;
async function cached(){
 const cache=await storage;
 if(!cache||busy)return;
 const names=new Set((await cacheTask(()=>cache.keys())||[]).map(r=>r.url));
 if(!busy&&files.every(f=>names.has(url(f.path))))$('estimate').textContent='资源已缓存';
}
safeTask(cached());
const openError=(title,message)=>{
 $('oopsTitle').textContent=title;$('oopsText').textContent=message;
 if(!$('oops').open){
   if(typeof $('oops').showModal==='function')$('oops').showModal();
   else $('oops').setAttribute('open','');
 }
};
const trial=new URL('./',location.href);
trial.searchParams.set('mode','lite');
trial.searchParams.set('v',buildId);
if(guest)trial.hash=location.hash;
$('trialURL').value=trial.href;
$('copyTrial').onclick=async()=>{
 try{
   await navigator.clipboard.writeText(trial.href);
   $('copyTrial').textContent='链接已复制，可粘贴到 Safari 或 Chrome';
 }catch{
   $('copyTrial').textContent='长按下方链接复制，再用系统浏览器打开';
   const input=$('trialURL');input.hidden=false;input.focus();input.select();input.scrollLeft=0;
 }
};
$('retry').onclick=()=>location.replace(trial.href);
let watcher,slow=false;
function disarm(){
 clearTimeout(watcher);
 if(slow&&!failed){if($('oops').close)$('oops').close();else $('oops').removeAttribute('open');slow=false}
}
function watch(){
 disarm();
 if(!busy||failed||started||document.hidden)return;
 watcher=setTimeout(()=>{
   if(started||failed||document.hidden)return;
   slow=true;
   const stage=$('meter').getAttribute('aria-valuetext');
   openError('这一步比平常久一些',guest?'请确认手机和房主仍在同一 Wi-Fi，可继续等待或重新加入。':'卡在「'+stage+'」时，可以稍等片刻，也可以重试或先飞览校园。进度保留在本机。');
 },18000);
}
document.addEventListener('visibilitychange',watch);
window.addEventListener('pageshow',e=>{
 if(e.persisted&&busy&&!started)location.reload();
});
$('oops').oncancel=e=>e.preventDefault();
function fail(e){
 if(failed)return;
 disarm();failed=true;console.warn('Campus could not start',e?.message||e);
 $('loading').hidden=true;
 if(guest)globalThis.__lettersPage.guest?.room.close();
 const msg=typeof e?.reason==='string'?e.reason:guest?'请确认房主尚未退出，使用手机系统浏览器重新扫码。':((navigator.onLine===false||e?.network)?
   '校园资源还没下载完。恢复网络后再试，已经缓存的部分会继续使用。':
   '请关闭其他占内存的页面，再用较新的 Safari 或 Chrome 打开。游戏需要 WebGL 2 和浏览器压缩支持。');
 openError('暂时没能进入校园',msg);
}
function progress(name,fraction){
 if(failed)return;
 watch();
 runProgress(name,fraction);
}
globalThis.__lettersPage={
 get light(){return light},
 progress,fail,help,settings,
 ready(){
   if(failed)return;
   try{sessionStorage.removeItem(marker)}catch{}
   started=true;progress('欢迎来到九龙湖',1);
   document.documentElement.classList.remove('cover');$('welcome').classList.add('gone');
   $('welcome').inert=true;
   setTimeout(()=>{$('welcome').hidden=true;$('view').replaceChildren();photo=null},550);
   delete globalThis.__lettersAsset;
   pinPlayable();
 },
 graphicsLost(){openError('画面已暂停',guest?'图形资源暂时不可用。可关闭其他页面后重新加入，联机漫游不写入存档。':'图形资源暂时不可用。已尝试保存进度，关闭其他页面后可以重新载入。')},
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
    // Even after Cache.match resolves the WebView may stop supplying
    // its body. Bound both reads and fall through to ordinary HTTP.
    const local=attempt===0&&cache&&await cacheTask(async()=>{
      const hit=await cache.match(target);
      return hit?.ok?hit.arrayBuffer():null;
    },1600);
    const res=local?null:await fetch(target,{cache:attempt?'reload':'default',signal:control.signal});
    if(res&&!res.ok)throw Error('HTTP '+res.status);
    let bytes;
    if(local)bytes=new Uint8Array(local);
    else if(res.body?.getReader){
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
    if(cache&&!local)await cacheTask(()=>cache.put(target,new Response(bytes,{headers:{'Content-Type':'application/octet-stream'}})),1600);
    update(f,bytes.length);return bytes;
  }catch(e){
    if(cache)await cacheTask(()=>cache.delete(target));
    if(attempt===2||navigator.onLine===false)throw Object.assign(Error('Resource unavailable: '+f.key),{network:true,cause:e});
    await new Promise(r=>setTimeout(r,350*(attempt+1)));
  }finally{clearTimeout(timer)}
 }
}
const expanded=bytes=>new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')));
export async function openCampus(){
 if(busy||started)return;
 busy=true;$('startGame').hidden=true;$('picker').hidden=true;
 showRunner(guest?globalThis.__lettersPage.guest?.gender:currentSave()?.gender,$('loading'));$('loading').hidden=false;
 $('weight').classList.add('inFlight');
 $('modeChoice').hidden=true;$('coverSettings').hidden=true;
 $('estimate').textContent=light?'省内存模式':'标准画质';
 $('retry').textContent=light?'重新加载':'省内存重试';
 $('game').addEventListener('webglcontextlost',e=>{
    if(!started){e.preventDefault();fail({reason:guest?'图形内存不足。请关闭多余页面，使用省内存模式重新加入。':'图形内存不足或暂时被回收，请重试，或选择「极速飞览」。'})}
 });
 window.addEventListener('error',e=>{if(!started&&e.error)fail(e.error)});
 window.addEventListener('unhandledrejection',e=>{if(!started&&e.reason)fail(e.reason)});
 progress('准备启程',.02);
 if(!('DecompressionStream'in window)||!window.WebAssembly)throw Object.assign(Error('Unsupported browser'),{reason:guest?'当前浏览器不支持好友房，请使用较新的 Safari 或 Chrome。':'当前浏览器缺少完整游戏需要的功能。可以直接进入「极速飞览」，或复制链接到 Safari 或 Chrome。'});
 if(!$('game').getContext('webgl2',{antialias:!light,powerPreference:'default'}))throw Object.assign(Error('Missing WebGL 2'),{reason:guest?'未能开启 WebGL 2，请用系统浏览器扫码并关闭多余的标签页。':'当前浏览器未能开启 WebGL 2。可以试试「极速飞览」，或复制链接到 Safari 或 Chrome。'});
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
 if(failed)return;
 try{sessionStorage.setItem(marker,'building')}catch{}
 progress('展开校园',.755);
 globalThis.__lettersAsset=id=>{
   if(!data.has(id))throw Error('Missing asset '+id);
   const v=data.get(id);data.delete(id);return v;
 };
 const script=document.createElement('script'),objectURL=URL.createObjectURL(new Blob([engine],{type:'application/javascript'}));
 script.src=objectURL;script.onerror=fail;
 script.onload=()=>{URL.revokeObjectURL(objectURL);data.clear()};
 document.body.append(script);
}
if(!guest)$('startGame').onclick=()=>openCampus().catch(fail);
document.addEventListener('keydown',e=>{
 if(started||busy||document.getElementById('phoneJoin')?.open||guide.open||$('oops').open)return;
 if(isShortcut(e)){e.preventDefault();if(!e.repeat)$('coverSettings').click();return}
 if(e.key==='ArrowRight')pick(1);
 if(e.key==='ArrowLeft')pick(-1);
 if(e.key==='Enter'&&document.activeElement===document.body)$('startGame').click();
});
