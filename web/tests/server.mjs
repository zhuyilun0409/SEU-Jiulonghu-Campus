import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {extname,resolve,sep} from 'node:path';
const dist=resolve('output/web');
const prefix='/SEU-Jiulonghu-Campus/';
const types={'.html':'text/html;charset=utf-8','.svg':'image/svg+xml','.js':'text/javascript',
 '.woff2':'font/woff2','.webmanifest':'application/manifest+json','.webp':'image/webp','.png':'image/png'};
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(!path.startsWith(prefix)){res.writeHead(404).end();return}
 try{
   const file=resolve(dist,path.slice(prefix.length)+(path.endsWith('/')?'index.html':''));
   assert(file.startsWith(dist+sep));
   res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');
   res.end(readFileSync(file));
 }catch{res.writeHead(404).end()}
});

export {server};
export async function testSite(){
 if(process.env.CAMPUS_URL)return process.env.CAMPUS_URL;
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 return 'http://127.0.0.1:'+server.address().port+prefix;
}
