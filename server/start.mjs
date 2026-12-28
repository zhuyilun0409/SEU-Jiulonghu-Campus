import {randomBytes} from 'node:crypto';
import {networkInterfaces} from 'node:os';
import {readFileSync} from 'node:fs';
import {roomService} from './room.mjs';
import {phoneHost} from './phone.mjs';
import {resolve,dirname} from 'node:path';

async function main(){
  const embedded=process.argv.includes('--embedded');
  const lan=process.argv.includes('--lan');
  const {TLS_KEY:key,TLS_CERT:cert,PORT:port=8787,HOST:host,ORIGIN:origin}=process.env;
  const tls=!embedded&&(key||cert)?{key:readFileSync(key),cert:readFileSync(cert)}:null;
  const secret=embedded?randomBytes(20).toString('hex'):'';
  const mobile=embedded&&process.argv.includes('--phone')?
    phoneHost(resolve(dirname(process.argv[1]),'phone.pack')):null;
  const hub=roomService({tls,secret,maxRooms:embedded?1:48,origin,...mobile});
  const bind=embedded?(lan?'0.0.0.0':'127.0.0.1'):host||(lan?'0.0.0.0':'127.0.0.1');
  const addr=await hub.listen(embedded?0:Number(port),bind);
  const local='ws://127.0.0.1:'+addr.port+'/';
  // Prefer Wi-Fi/Ethernet over a tunnel when several private addresses
  // are available. The host can switch the QR to another interface.
  const options=Object.entries(networkInterfaces())
    .sort(([a],[b])=>Number(/^en\d+$/.test(b))-Number(/^en\d+$/.test(a)))
    .flatMap(([,rows])=>rows||[]).filter(n=>n.family==='IPv4'&&!n.internal&&
    /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(n.address));
  const urls=options.map(n=>'ws://'+n.address+':'+addr.port+'/');
  const close=()=>hub.close().then(()=>process.exit(0));
  process.once('SIGTERM',close);process.once('SIGINT',close);
  if(embedded){
    // Only the launching app receives the single-use creation credential.
    const phones=mobile?[...new Set(lan?urls:[local])].slice(0,6)
      .map(u=>u.replace(/^ws:/,'http:').slice(0,-1)+mobile.prefix):[];
    process.stdout.write(JSON.stringify({url:local,invite:lan&&urls[0]||local,secret,phones})+'\n');
    process.stdin.once('end',close);process.stdin.resume();
  }else{
    console.log('九龙湖来信 · 房间服务',tls?'wss':'ws',bind,addr.port);
    if(lan&&!tls)console.log('同一局域网可使用',urls.join('  ')||local);
    console.log('关闭此窗口或按 Ctrl+C 停止服务。');
  }
}
main().catch(e=>{console.error('房间服务未启动',e.code||'配置错误');process.exitCode=1});
