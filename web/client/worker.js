// Strictly scoped to this repository. Do not store responses for requests
// outside our public asset list. A new shell is pinned only after all its
// data files have arrived; interrupted updates keep the old offline version.
const {cacheName,buildId,art,inputs}=__CACHE__;
const home=self.registration.scope;
const resolve=p=>new URL(p,home).href;
const media=new Set(art.map(resolve));
const pinned=resolve('__last_playable__');
const shell=resolve('__edition_'+buildId+'__');
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
async function remember(key,res){
 if(!res.ok||res.type==='opaque')return;
 const copy=res.clone();
 try{await (await caches.open(cacheName)).put(key,copy)}catch{}
}
self.addEventListener('fetch',e=>{
 const req=e.request;
 if(req.method!=='GET')return;
 const a=new URL(req.url);
 if(req.mode==='navigate'&&(a.origin+a.pathname===home||a.origin+a.pathname===resolve('index.html'))){
  const network=fetch(req);
  e.waitUntil(network.then(async r=>{
    if(!r.ok)return;
    const copy=r.clone();
    if((await r.clone().text()).includes('data-build="'+buildId+'"'))await remember(shell,copy);
  }).catch(()=>{}));
  e.respondWith((async()=>{
    try{
      const res=await network;
      if(res.ok)return res;
    }catch{}
    const cache=await caches.open(cacheName);
    return await cache.match(pinned)||await cache.match(shell)||new Response('首次进入请保持联网。',{status:503,headers:{'Content-Type':'text/plain;charset=UTF-8'}});
  })());return;
 }
 if(media.has(req.url)){
   e.respondWith((async()=>{
     const cache=await caches.open(cacheName),hit=await cache.match(req);
     if(hit)return hit;
     const res=await fetch(req);await remember(req,res);return res;
   })());
 }
});
async function pin(){
 const cache=await caches.open(cacheName);
 const keys=await cache.keys(),present=new Set(keys.map(r=>r.url));
 if(!inputs.every(path=>present.has(resolve(path))))return;
 const page=await cache.match(shell)||await fetch(home,{cache:'no-cache'});
 if(!page.ok||!(await page.clone().text()).includes('data-build="'+buildId+'"'))return;
 for(const href of media){
   if(!present.has(href)){
     const file=await fetch(href);if(!file.ok)return;
     await cache.put(href,file);
   }
 }
 await cache.put(pinned,page);
 const active=new Set([pinned,...media,...inputs.map(resolve)]);
 for(const old of keys){
   if(old.url.startsWith(home)&&!active.has(old.url))await cache.delete(old);
 }
}
self.addEventListener('message',e=>{
 if(e.data?.type==='ready'&&e.data?.buildId===buildId)e.waitUntil(pin().catch(()=>{}));
});
