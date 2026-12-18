// Classic, file-relative chunks also work when CORS forbids fetch(file:).
// The mip tail is kept for the distance material. Only local surfaces can
// request the expensive levels. Swaps happen between renders, never mid-draw.
import * as T from 'three';
import {flightUpload} from './flight-upload.js';
import scans from './hd-scans.json';
import previews from '../hd/lib/previews.gz';
const decode=s=>Uint8Array.fromBase64?Uint8Array.fromBase64(s):(()=>{
 const bin=atob(s),out=new Uint8Array(bin.length);
 for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);
 return out
})();
const tileBytes=[1398128,4194304,4194304,4194304,4194304,4194304];
function chain(buffer,w,levels=20){
 const result=[];let p=0;
 while(w>0&&levels--){
  const size=Math.max(w,4)**2;
  result.push({width:w,height:w,data:buffer.subarray(p,p+size)});
  p+=size;w>>=1;
 }
 if(buffer.length!==p)throw Error('Invalid ASTC level size '+buffer.length+' != '+p);
 return result
}
function bitmap(data,n){
 const b=new T.DataTexture(new Uint8Array(data),n,n,T.RGBAFormat);
 b.generateMipmaps=n>1;
 return b;
}
function configure(t,name){
 t.needsUpdate=true;t.name='实景 · '+name;
 t.wrapS=t.wrapT=T.RepeatWrapping;
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
 t.anisotropy=4;
 return t;
}
function combined(coarse,level){
 const out=new T.CompressedTexture([level,...coarse.mipmaps],level.width,level.height,T.RGBA_ASTC_4x4_Format,T.UnsignedByteType);
 return out;
}
const nativeTiles=window.webkit?.messageHandlers?.hdMaterial;
function read(id,c,i){
 if(nativeTiles)return nativeTiles.postMessage(id+'-'+c+i);
 return new Promise((resolve,reject)=>{
  const tag=document.createElement('script');
  const key=id+'-'+c+i;
  let received=false;
  const accept=raw=>{received=true;resolve(raw)};
  const complete=()=>{
   tag.remove();clearTimeout(timer);
   if(callbacks.get(key)===accept)callbacks.delete(key);
   if(!received)reject(Error('分片不可用 '+key));
  };
  const timer=setTimeout(complete,12000);
  callbacks.set(key,accept);
  tag.onload=tag.onerror=complete;tag.async=true;
  tag.src='packs/pbr/'+key+'.js';
  document.head.appendChild(tag);
 });
}
const callbacks=new Map();
globalThis.seuTile=(id,c,i,s)=>callbacks.get(id+'-'+c+i)?.(s);
const countMips=t=>t.mipmaps.length?t.mipmaps.reduce((n,m)=>n+Math.max(4,m.width)**2,0):t.image.data.length;
const frame=()=>new Promise(r=>requestAnimationFrame(r));
export function stream(renderer){
 const gl=renderer.getContext();
 const astc=!!gl.getExtension('WEBGL_compressed_texture_astc')&&location.hash!=='#proxy';
 const all=new Map();
 let epoch=0,busy=0,serial=0,bytesRead=0,uploads=0,swaps=0,target='',prior='',errors=[],center=[NaN,NaN],lastQuality=-1;
 // In transit, retain existing mip chains and only bring in missing tails.
 // A coarse 1024 px tile already oversamples a typical 3 m surface at 40 m.
 let transit=false,approach=false,slowFrames=0,upcoming=null,previewAfter=0;
 let enabled=false,active=false,listener=null,warning='';
 const progress=document.getElementById('hdReady');
 const base=new Map();
 // These two small layers per surface travel with the game. The standard
 // setting never opens a pack file, even for objects only available as PBR.
 async function prepare(){
  const bytes=new Uint8Array(await new Response(new Blob([previews]).stream()
    .pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const ids=Object.keys(scans).sort(),stride=128*128*4;
  if(bytes.length!==ids.length*2*stride)throw Error('内置材质大小异常');
  for(const [i,id] of ids.entries()){
    base.set(id,[0,1].map(c=>{
      const offset=(2*i+c)*stride;
      return configure(bitmap(bytes.subarray(offset,offset+stride),128),id+'-preview');
    }));
  }
 }
 function setEnabled(value,reason=''){
   value=!!value;
   if(value===enabled&&!reason)return;
   enabled=value;active=false;warning=reason;epoch++;
   lastQuality=-1;signView=null;prior='';serial=previewAfter=slowFrames=0;
   transit=approach=false;upcoming=null;
   if(enabled)errors=[];
   for(const s of all.values()){
     s.target=s.keep=0;s.failed=false;
     if(s.level)swap(s,s.base,0);
   }
   if(progress){progress.hidden=!enabled;progress.textContent='高清';progress.classList.toggle('loading',enabled)}
   listener?.(reason);
 }
 const levels=astc?['','1K','2K','4K']:['','512'];
 function slot(id){
  if(all.has(id))return all.get(id);
  const desc=scans[id]||{mean:[190,190,190,250],surface:[127,127,180,127],linear:[.5,.5,.5],scale:2};
  const original=base.get(id)??[desc.mean,desc.surface].map(v=>configure(bitmap(v,1),id+'-avg'));
  const pair=original.map(value=>({value}));
  const s={id,desc,pair,base:original,level:0,target:0,keep:0,rank:0,sources:[],distance:1e6,loading:false,failed:false};
  all.set(id,s);return s;
 }
 function register(id,x,z,radius=55){
  const s=slot(id);s.sources.push([x,z,radius]);return s;
 }
 function swap(s,pair,level){
  for(let i=0;i<2;i++){
   const t=s.pair[i].value;
   if(t!==pair[i]&&t!==s.base[i])t.dispose();
   s.pair[i].value=pair[i];
  }
  s.level=level;swaps++;
 }
 async function loadTile(s,level){
  const startEpoch=epoch,current=()=>s.keep>=level&&startEpoch===epoch;
  const textures=[],buffers=[];
  const pages=astc?[[],[0],[1],[2,3,4,5]][level]:[6];
  const n=astc?(512<<level):512;
  try{
   // Read two blocks concurrently. Yield on each pair to avoid long
   // main-thread stalls even on a slow removable drive.
   for(const i of pages){
    const chunks=await Promise.all([read(s.id,0,i),read(s.id,1,i)]);
    if(!current())return;
    for(let c=0;c<2;c++){
     const raw=decode(chunks[c]);
     bytesRead+=raw.length;
     if(!astc){
      const decoded=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
      if(decoded.byteLength!==512**2*4)throw Error('Invalid proxy');
      buffers[c]=decoded;
     }else{
      if(raw.length!==tileBytes[i])throw Error('Invalid ASTC page '+i+' '+raw.length);
      if(level<3)buffers[c]=raw;
      else{
       buffers[c]??=new Uint8Array(4096*4096);
       buffers[c].set(raw,(i-2)*4194304);
      }
     }
    }
    if(level===3)await frame();
   }
   for(let c=0;c<2;c++){
    if(!current())return;
    const texture=!astc?bitmap(buffers[c],512):level===1?
     new T.CompressedTexture(chain(buffers[c],n),n,n,T.RGBA_ASTC_4x4_Format,T.UnsignedByteType):
     combined(s.pair[c].value,chain(buffers[c],n,1)[0]);
    configure(texture,s.id+'-'+c+' · '+n);
    textures.push(texture);
    if(level>=2){
     await frame();if(!current())return;
     if(approach||transit){
       if(!await flightUpload(renderer,texture,frame,current))return;
     }else renderer.initTexture(texture);
     uploads++;
     // compressedTexSubImage2D consumed its source. Keep 1K/2K for evictions,
     // release the two unneeded 16 MiB CPU pages per full surface.
     if(level===3)texture.mipmaps[0].data=null;
    }
   }
   if(!current())return;
   swap(s,textures,level);
   textures.length=0;
  }finally{textures.forEach(t=>t.dispose())}
 }
 function pump(){
  if(!enabled||busy>=(transit||approach?1:2))return;
  let pick=null,best=Infinity;
  for(const s of all.values()){
   if(s.failed||s.loading||s.level>=s.keep)continue;
   // Load the active shot first. Only one speculative pair at a time.
   const ahead=s.level>=s.target;
   if(ahead&&(busy||serial<previewAfter))continue;
   const cost=ahead?1e6+s.level*10000+s.rank:
                    s.level*10000+(3-s.target)*500+s.distance;
   if(cost<best){pick=s;best=cost}
  }
  if(!pick)return;
  const s=pick,speculative=s.level>=s.target,start=epoch;
  busy++;s.loading=true;
  loadTile(s,s.level+1).catch(e=>{
   if(start!==epoch||!s.keep)return;
   errors.push(s.id+' '+(e?.message||e));
   setEnabled(false,'高清包缺失或损坏，已切回标准材质');
   console.warn('高清材质未就绪',s.id);
  }).finally(()=>{
    if(speculative&&start===epoch)previewAfter=serial+2;
    s.loading=false;busy--;pump();
    if(enabled&&busy===0)listener?.();
  });
 }
 function evict(s){
  if(s.loading||s.level<=s.keep)return false;
  if(!s.keep||!astc){swap(s,s.base,0);return true}
  // Reuse CPU mip tails after deleting the full GPU allocation.
  const m=s.keep===2?2:1;
  const coarse=s.pair.map(u=>{
    const tex=u.value;
    const w=512<<m;
    return configure(new T.CompressedTexture(tex.mipmaps.filter(x=>x.width<=w),w,w,T.RGBA_ASTC_4x4_Format,T.UnsignedByteType),s.id+' low');
  });
  swap(s,coarse,m);return true;
 }
 renderer.domElement.addEventListener('webglcontextrestored',()=>{
  // Restore tails first, then stream the missing top levels from disk.
  epoch++;lastQuality=-1;
  for(const s of all.values())if(s.level===3){
   s.keep=s.target=2;
   const was=s.loading;s.loading=false;evict(s);s.loading=was;
  }
 });
 // Texture pairs for the following camera, in MiB. Existing base mips
 // remain usable across cuts. Keep the foreground and look-ahead budgets
 // separate so a pending cut cannot demote a visible surface.
 function planNext(eye,q){
  const size=[0,8/3,32/3,128/3];
  let budget=q===2?800:256;
  const list=[];
  for(const s of all.values()){
    s.keep=s.target;
    if(!eye||s.failed||!scans[s.id])continue;
    budget-=size[s.target];
    let d=Infinity;
    for(const [x,z,r] of s.sources)d=Math.min(d,Math.hypot(eye[0]-x,eye[2]-z)-r);
    if(d<225){s.rank=d;list.push(s)}
  }
  if(!eye)return;
  budget=Math.min(q===2?432:144,budget);
  list.sort((a,b)=>a.rank-b.rank);
  // Fill the lower levels for every visible finish before any 4K tiles.
  for(let level=1;level<=q+1;level++){
    const cost=size[level]-size[level-1];
    for(const [i,s] of list.entries()){
      if(cost>budget+.001)return;
      if(s.rank>=[0,225,85,6][level]||(level===3&&i>=12))break;
      if(s.keep>=level)continue;
      s.keep=level;budget-=cost;
    }
  }
 }
 function changed(p,q,air,nextEye){
  // Different entry and exit speeds prevent a full texture replacement on
  // every change of direction. Start preparing the destination on approach.
  const rushing=!!air&&(air.horizontal>(transit?5:8)||(!air.landing&&
    (air.climb>6||p.y>(air.climb< -3?67:transit?34:42))));
  if(rushing)slowFrames=0;
  else if(transit&&air&&!air.landing&&air.climb>=-3)slowFrames++;
  const flying=rushing||!!air&&transit&&!air.landing&&air.climb>=-3&&slowFrames<15;
  const future=astc&&q>0&&!air?nextEye:null;
  if(future===upcoming&&q===lastQuality&&transit===flying&&Math.hypot(p.x-center[0],p.z-center[1])<(flying?10:3.5))return;
  if(upcoming!==future)previewAfter=serial+6;
  upcoming=future;
  if(flying)approach=false;
  else if(transit)approach=true;
  center=[p.x,p.z];lastQuality=q;transit=flying;
  const near=[];
  for(const s of all.values()){
   s.distance=Infinity;
   for(const [x,z,r] of s.sources)s.distance=Math.min(s.distance,Math.hypot(p.x-x,p.z-z)-r);
   if(!scans[s.id]||s.distance>=(transit?315:225)&&s.level===0){s.target=0;continue}
   if(transit){
    // Mipmaps already filter the textures in memory. Retaining them costs
    // no disk I/O and makes a U-turn back to the departure square instant.
    s.target=astc?Math.min(q+1,Math.max(1,s.level)):1;continue;
   }
   s.target=1;
   if(q>0&&astc&&s.distance<(s.level>=2?102:85))near.push(s);
  }
  // Bound the set of top-level PBR pairs near fuzzy district borders.
  near.sort((a,b)=>a.distance-b.distance);
  for(const [i,s] of near.entries()){
   s.target=i<12&&q>1&&s.distance<(s.level===3?19:6)?3:2;
  }
  planNext(upcoming,q);
 }
 // Narrow nameplate views share just two nearby building finishes. In the
 // general distance pass the library also pulls in the whole lakeshore, the
 // lawn, street and plaza (up to twelve 4K pairs). The letters are geometry.
 // Keep the player’s resident surfaces; warm only what the reel can show.
 const focal={gate:[],library:['lime','block'],college:['wood','plaster','paint','tiles']};
 const faces=new Set(['lime','wood','plaster']);
 let signView=null;
 function prepareSigns(shot,q,nextEye){
  if(signView===shot&&lastQuality===q&&upcoming===nextEye)return;
  signView=shot;lastQuality=q;upcoming=nextEye;
  transit=false;approach=false;slowFrames=0;
  previewAfter=serial+2;
  for(const s of all.values()){
   const index=focal[shot].indexOf(s.id),hero=faces.has(s.id);
   const level=astc?Math.min(q+1,hero?3:2):1;
   s.distance=index<0?500:index;
   s.target=index>=0&&scans[s.id]?level:0;
   s.rank=s.id==='lime'?0:hero?1:2;
   const later=(hero||focal.library.includes(s.id)||focal.college.includes(s.id))&&scans[s.id]?level:0;
   s.keep=Math.max(s.level,s.target,later);
  }
 }
 function update(p,q,air=null,nextEye=null,shot=null){
  if(!enabled)return;
  if(shot&&focal[shot])prepareSigns(shot,q,nextEye);
  else{
   if(signView){signView=null;lastQuality=-1}
   changed(p,q,air,nextEye);
  }
  serial++;
  // Spread outgoing GPU allocations over successive frames on descent.
  let evicted=false,pending=false;
  for(const s of all.values()){
   if(s.level>s.keep&&!s.loading){
    if(!approach||!evicted)evicted=evict(s)||evicted;
    else pending=true;
   }
   if(!s.failed&&s.level<s.target)pending=true;
  }
  if(!busy&&!pending)approach=false;
  if(!active&&[...all.values()].some(s=>s.level)&&[...all.values()].every(s=>!s.target||s.level))active=true;
  pump();pump();
  if(progress&&(serial%6===0||!prior||!busy)){
   let count=0,done=0,hi=0;
   for(const s of all.values()){
    if(!s.target||s.failed)continue;
    count+=s.target;done+=Math.min(s.target,s.level);hi=Math.max(s.target,hi);
   }
   target=transit?'飞行':levels[hi]||'高清';
   const text=count===done?target:target+' · '+Math.floor(100*done/count)+'%';
   if(text!==prior){
    progress.textContent=text;
    progress.classList.toggle('loading',done<count);prior=text;
   }
  }
 }
 function stats(){
  let mb=0,ahead=0;
  const state={},desired={},sources={};
  for(const [k,s] of all){
   state[k]=s.level;desired[k]=s.target;
   if(s.keep>s.target&&s.level>s.target)ahead++;
   sources[k]=s.sources.length;
   if(s.level)for(const u of s.pair)mb+=countMips(u.value);
  }
  return {enabled,active,warning,transit,approach,ahead,io:nativeTiles?'native':'script',mode:astc?'ASTC 4×4':'RGBA',mb:Math.round(mb/1048576),read:Math.round(bytesRead/1048576),uploads,swaps,busy,state,desired,sources,errors};
 }
 return {slot,register,update,stats,prepare,setEnabled,
  invalidate(){lastQuality=-1},observe(fn){listener=fn},get enabled(){return enabled},get active(){return active},get astc(){return astc},
  get ready(){return !enabled?!busy:lastQuality>=0&&(!busy||upcoming!==null)&&!approach&&[...all.values()].every(s=>s.level>=s.target)}}
}
