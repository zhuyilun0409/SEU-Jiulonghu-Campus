import {roomService} from './room.mjs';
import {staticFiles,sameSite} from './static.mjs';

import {publicOrigin} from '../src/online/protocol.js';
const hub=roomService({serve:staticFiles('public'),acceptUpgrade:req=>sameSite(req,publicOrigin),maxRooms:24});
const port=Number(process.env.PORT||8080);
hub.listen(port,process.argv.includes('--loopback')?'127.0.0.1':'0.0.0.0').then(addr=>{
  console.log('Campus ready',addr.port);
  const stop=()=>hub.close().then(()=>process.exit(0));
  process.once('SIGTERM',stop);
  process.once('SIGINT',stop);
}).catch(e=>{console.error('Startup failed',e.code);process.exitCode=1});
