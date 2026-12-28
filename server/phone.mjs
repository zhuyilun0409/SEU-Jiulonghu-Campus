// The room is already listening for desktop peers. Optional mobile guests
// fetch a read-only build from that same port. No request path is ever
// converted to a filesystem path, and nothing is served from the user's
// game directory, save directory, source tree or working directory.
import {openSync,closeSync,readSync,fstatSync,createReadStream} from 'node:fs';
import {isIPv4} from 'node:net';
import {randomBytes} from 'node:crypto';

const mime={html:'text/html; charset=utf-8',webmanifest:'application/manifest+json',bin:'application/octet-stream',
  svg:'image/svg+xml',woff2:'font/woff2',webp:'image/webp',png:'image/png',txt:'text/plain; charset=utf-8'};
export const namedAsset=name=>/^(?:index\.html|credits\.txt|campus-[a-f0-9]{16}\.webmanifest|files\/[a-zA-Z0-9_-]+-[a-f0-9]{16}\.(?:bin|svg|webp|woff2|png))$/.test(name);
export function localV4(s){
  return isIPv4(s)&&(/^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(s)||s==='127.0.0.1');
}
function index(path){
  const fd=openSync(path,'r'),out=new Map();
  try{
    const size=fstatSync(fd).size,b=Buffer.alloc(4);
    if(readSync(fd,b,0,4,0)!==4)throw Error('Missing mobile build');
    const len=b.readUInt32BE(0);
    if(len<24||len>32768||len+4>=size)throw Error('Mobile build header');
    const header=Buffer.alloc(len);
    if(readSync(fd,header,0,len,4)!==len)throw Error('Incomplete mobile build');
    let start=4+len;
    for(const [file,bytes] of JSON.parse(header.toString('utf8'))){
      if(typeof file!=='string'||!namedAsset(file)||out.has(file)||!Number.isSafeInteger(bytes)||bytes<1)
        throw Error('Invalid mobile asset');
      out.set(file,{start,end:start+bytes-1,bytes,type:mime[file.slice(file.lastIndexOf('.')+1)]});
      start+=bytes;
    }
    if(start!==size||!out.has('index.html'))throw Error('Incomplete mobile build');
  }finally{closeSync(fd)}
  return out;
}

export function phoneHost(path){
  const files=index(path);
  const prefix='/'+randomBytes(16).toString('hex')+'/';
  function direct(req){
    const {localAddress,localPort,remoteAddress}=req.socket;
    return localV4(remoteAddress)&&localV4(localAddress)&&req.headers.host===localAddress+':'+localPort;
  }
  function acceptUpgrade(req){
    const from=req.headers.origin;
    // Keep the desktop application's original file:// and native client
    // route separate. A mobile guest can join only its own serving origin.
    if(req.url==='/')return !from||from==='null'||from==='file://';
    return req.url===prefix+'room'&&direct(req)&&from==='http://'+req.headers.host;
  }
  function serve(req,res){
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    if(req.method!=='GET'&&req.method!=='HEAD'){
      res.writeHead(405,{Allow:'GET, HEAD'}).end();return;
    }
    const pathPart=req.url.split('?',1)[0];
    const name=pathPart.startsWith(prefix)?pathPart.slice(prefix.length)||'index.html':'';
    const asset=files.get(name);
    if(!asset||!direct(req)||req.headers.origin&&req.headers.origin!=='http://'+req.headers.host){
      res.writeHead(404).end();return;
    }
    res.setHeader('Content-Security-Policy',"base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'none'");
    const {type,bytes,start,end}=asset;
    res.writeHead(200,{'Content-Type':type,'Content-Length':bytes});
    if(req.method==='HEAD'){res.end();return}
    const file=createReadStream(path,{start,end});
    file.on('error',()=>res.destroy());res.on('close',()=>file.destroy());
    file.pipe(res);
  }
  return {prefix,acceptUpgrade,serve};
}
