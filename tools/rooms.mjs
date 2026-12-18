import {build} from 'esbuild';
import {mkdirSync,copyFileSync} from 'node:fs';

const out='output/联机服务';
mkdirSync(out,{recursive:true});
await build({
 entryPoints:['server/start.mjs'],outfile:out+'/room.cjs',
 bundle:true,minify:false,platform:'node',format:'cjs',target:'node22',
 define:{'process.env.WS_NO_BUFFER_UTIL':'"1"','process.env.WS_NO_UTF_8_VALIDATE':'"1"'},
 legalComments:'inline'
});
copyFileSync('node_modules/ws/LICENSE',out+'/ws-LICENSE.txt');
