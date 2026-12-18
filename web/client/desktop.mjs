import {title} from '../../src/title/menu.js';
import {normalizeCode,validCode} from '../../src/online/protocol.js';
import {meshOrder} from './mesh-order.mjs';

const {files,online}=__SITE__;
const invitation=normalizeCode(location.hash.slice(1));
// A private invite is only a prefill. Returning to the menu must not rejoin.
if(online&&validCode(invitation))history.replaceState(null,'',location.pathname+location.search);
const boot=document.getElementById('boot');
window.materialPack=false;

function fail(message){
  boot.textContent='加载失败，'+message;
  const retry=document.createElement('button'),lite=document.createElement('a');
  retry.textContent='刷新重试';retry.className='action';retry.onclick=()=>location.reload();
  lite.textContent='打开轻量试玩';lite.href='./mobile/';lite.className='action';
  boot.append(retry,lite);
}

async function download(file,progress){
  for(let n=0;n<3;n++){
    const controller=new AbortController();
    let timer;
    const renew=()=>{clearTimeout(timer);timer=setTimeout(()=>controller.abort(),35000)};
    try{
      renew();
      const r=await fetch(file.path,{signal:controller.signal,cache:n?'reload':'default'});
      if(!r.ok)throw Error('HTTP '+r.status);
      const bytes=new Uint8Array(file.bytes);
      let offset=0;
      const stream=r.body.getReader();
      for(;;){
        const {done,value}=await stream.read();
        if(done)break;
        renew();bytes.set(value,offset);offset+=value.length;
        progress(offset);
      }
      if(offset!==file.bytes)throw Error('size');
      if(crypto.subtle){
        const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
        if(hash!==file.hash)throw Error('digest');
      }
      return bytes;
    }catch(e){
      controller.abort();
      if(n===2)throw e;
      await new Promise(done=>setTimeout(done,(n+1)*450));
    }finally{clearTimeout(timer)}
  }
}

async function loadGame(session){
  const label=document.getElementById('titleScreen').shadowRoot.querySelector('#waiting span');
  const queue=files.slice(),total=files.reduce((sum,f)=>sum+f.bytes,0);
  const data=new Map(),counts=new Map();
  let engine,terrain,failed=false;
  const unpack=b=>new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')));
  async function next(){
    while(queue.length&&!failed){
      const file=queue.shift();
      const bytes=await download(file,count=>{
        counts.set(file.key,count);
        const sum=[...counts.values()].reduce((a,b)=>a+b,0);
        label.textContent='载入校园　'+(sum/1e6).toFixed(1)+' / '+(total/1e6).toFixed(1)+' MB';
      });
      if(file.type==='dictionary'){
        for(const [k,v] of Object.entries(await unpack(bytes).json()))data.set(k,v);
      }else if(file.type==='program')engine=await unpack(bytes).blob();
      else if(file.type==='terrain')terrain=new Uint8Array(await unpack(bytes).arrayBuffer());
      else if(file.type==='font')data.set(file.key,new Uint8Array(await unpack(bytes).arrayBuffer()));
      else data.set(file.key,bytes);
    }
  }
  let script;
  try{
    if(!window.DecompressionStream||!window.WebAssembly||!window.WebGL2RenderingContext){
      session.room?.close();fail('当前浏览器缺少 3D 支持，请使用新版浏览器或轻量试玩中的极速飞览。');return;
    }
    await Promise.all([next(),next(),next(),next()]);
    label.textContent='正在布置校园';
    data.set('campus.bin.gz',meshOrder(terrain,data.get('campus.json').groups,true).buffer);
    globalThis.__lettersAsset=id=>{
      if(!data.has(id))throw Error('missing '+id);
      const entry=data.get(id);data.delete(id);return entry;
    };
    script=URL.createObjectURL(new Blob([engine],{type:'text/javascript'}));
    const {startGame}=await import(script);
    startGame(session);
  }catch(err){
    failed=true;session.room?.close();console.error(err);
    fail('请检查网络后重试，原有进度仍保存在本机。');
  }finally{
    if(script)URL.revokeObjectURL(script);
    data.clear();delete globalThis.__lettersAsset;
  }
}
title('jiulonghu-letters-v1',loadGame,{hosted:true,online,invitation:validCode(invitation)?invitation:''})
  .catch(e=>{console.error(e);fail('请重新打开游戏。')});
