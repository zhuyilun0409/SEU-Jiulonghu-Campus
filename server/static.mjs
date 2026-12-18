import {createReadStream,readdirSync,statSync} from 'node:fs';
import {pipeline} from 'node:stream';
import {extname,join} from 'node:path';
import {appProtocol} from '../src/online/protocol.js';

// Only serve assets in the generated public tree. Never resolve request
// paths on disk or expose the node bundle, package metadata or dotfiles.
const types={'.html':'text/html; charset=utf-8','.txt':'text/plain; charset=utf-8',
  '.js':'text/javascript; charset=utf-8','.bin':'application/octet-stream','.woff2':'font/woff2',
  '.webmanifest':'application/manifest+json','.webp':'image/webp','.jpg':'image/jpeg',
  '.png':'image/png','.svg':'image/svg+xml'};
export function staticFiles(root){
  const publicFiles=new Map();
  function scan(dir){
    for(const item of readdirSync(join(root,dir),{withFileTypes:true})){
      if(item.name.startsWith('.'))continue;
      const url=dir+item.name;
      if(item.isDirectory()){scan(url+'/');continue}
      const type=types[extname(item.name)];
      if(!type||!item.isFile())continue;
      const path=join(root,url),size=statSync(path).size;
      const cache=url.startsWith('/data/')||url.startsWith('/mobile/files/')?'public,max-age=31536000,immutable':'no-cache';
      const asset={path,headers:{'Content-Type':type,'Content-Length':size,'Cache-Control':cache,
        'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}};
      publicFiles.set(url,asset);
      if(item.name==='index.html')publicFiles.set(dir,asset);
    }
  }
  scan('/');
  return (req,res)=>{
    if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,{Allow:'GET, HEAD'}).end();return}
    const url=req.url.split('?',1)[0],entry=publicFiles.get(url);
    if(!entry){
      if(publicFiles.has(url+'/'))res.writeHead(308,{Location:url+'/'}).end();
      else res.writeHead(404,{'Cache-Control':'no-store'}).end();
      return;
    }
    res.writeHead(200,entry.headers);
    if(req.method==='HEAD'){res.end();return}
    pipeline(createReadStream(entry.path),res,()=>{});
  };
}
export function sameSite(req,publicOrigin){
  if(!req.headers.host)return false;
  const host=req.headers.host.toLowerCase();
  const local=/^(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]+)?$/.test(host);
  const origin=req.headers.origin;
  // A file:// app has an opaque origin. Keep its endpoint separate from
  // the web client. Both go through the same room admission checks.
  if(req.url==='/rooms/app')return (origin==='null'||origin==='file://'||!origin)&&
    req.headers['sec-websocket-protocol']===appProtocol;
  if(req.url!=='/rooms')return false;
  // A platform alias can terminate HTTPS on the public name while
  // forwarding Host as the canonical app name. Trust only that exact
  // configured HTTPS origin, never an arbitrary forwarded host header.
  if(publicOrigin&&origin===publicOrigin&&origin.startsWith('https://'))return true;
  return origin==='https://'+host||local&&origin==='http://'+host;
}
