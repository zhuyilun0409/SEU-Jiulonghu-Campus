// Chromium on macOS sometimes passes its output pipes to a helper. Node's
// ChildProcess "close" then waits for that helper long after Chrome's actual
// exit, so Playwright never finishes browser.close(). Only release our own
// test child's stdio *after* the OS reports its exit. A running browser,
// failed assertion or active relay must never be skipped by a timeout.
import {subscribe} from 'node:diagnostics_channel';
import {basename} from 'node:path';

export function releaseExitedChrome(child){
  const chrome=basename(child.spawnfile||'');
  if(!['Google Chrome','Chromium'].includes(chrome)||!child.spawnargs.includes('--remote-debugging-pipe'))return;
  child.once('exit',()=>{
    const drain=setTimeout(()=>{
      for(const stream of child.stdio)if(stream&&!stream.destroyed)stream.destroy();
    },1200);
    drain.unref();
    child.once('close',()=>clearTimeout(drain));
  });
}
if(process.platform==='darwin'){
  subscribe('child_process',({process:child})=>{
    child.once('spawn',()=>releaseExitedChrome(child));
  });
}
