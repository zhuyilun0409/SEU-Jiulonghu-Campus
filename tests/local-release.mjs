// A read-only check on a local Mac bundle or an extracted release folder.
// Never opens a save, launches the app or starts a network service.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,accessSync,constants} from 'node:fs';
import {resolve,join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {namedAsset,phoneHost} from '../server/phone.mjs';

assert.equal(process.platform,'darwin','App signature checks require macOS');
const args=process.argv.slice(2),hd=args.includes('--hd');
const ref=resolve('output');
const parent=resolve(args.find(x=>!x.startsWith('--'))||'output');
const app=join(parent,'九龙湖来信.app'),trial=join(parent,'手机扫码试玩.app');
const pkg=JSON.parse(readFileSync('package.json','utf8'));
const content=(a,p)=>join(a,'Contents',p);
const resources=(a,p)=>content(a,'Resources/'+p);
const list=d=>readdirSync(d,{recursive:true,withFileTypes:true}).filter(x=>x.isFile())
  .map(x=>join(x.parentPath,x.name).slice(d.length+1)).filter(x=>!/(^|\/)\./.test(x)).sort();
function same(a,b){
  if(a===b)return;
  assert(readFileSync(a).equals(readFileSync(b)),b+' differs from '+a);
}
const plist=file=>JSON.parse(execFileSync('/usr/bin/plutil',['-convert','json','-o','-',file],{encoding:'utf8'}));
for(const file of [app,trial]){
  execFileSync('/usr/bin/codesign',['--verify','--strict','--deep',file]);
  const meta=plist(content(file,'Info.plist'));
  assert.equal(meta.CFBundleShortVersionString,pkg.version,file+' version mismatch');
  accessSync(content(file,'MacOS/'+meta.CFBundleExecutable),constants.X_OK);
}
accessSync(content(app,'Helpers/CampusRooms'),constants.X_OK);
const game=join(parent,'九龙湖来信.html');
same(join(ref,'九龙湖来信.html'),game);
same(game,resources(app,'campus.html'));
for(const name of ['room.cjs','ws-LICENSE.txt'])same(join(ref,'联机服务',name),resources(app,name));
console.log('PASS signed apps v'+pkg.version+', executable helpers, standalone game, room service');

const source=join(ref,'web'),site=resources(trial,'Site');
const inventory=list(site);
assert.deepEqual(inventory,list(source),'Missing files in Mac phone trial');
assert.deepEqual([...plist(resources(trial,'site.plist'))].sort(),inventory,'Phone trial manifest mismatch');
for(const name of inventory)same(join(source,name),join(site,name));
const id=readFileSync(join(site,'index.html'),'utf8').match(/data-build="([\da-f]{16})"/)?.[1];
assert(id&&readFileSync(join(site,'sw.js'),'utf8').includes('"buildId":"'+id+'"'),'Stale web cache version');
console.log('PASS phone single player, '+inventory.length+' files, matching service worker');

const guest=join(ref,'phone-room'),pack=resources(app,'phone.pack');
phoneHost(pack); // validate the offset table with the same reader as the host
const data=readFileSync(pack);
let offset=4+data.readUInt32BE(0);
const entries=JSON.parse(data.subarray(4,offset).toString());
assert.deepEqual(entries.map(([name])=>name),list(guest).filter(namedAsset),'Guest asset inventory mismatch');
for(const [name,size] of entries){
  assert(namedAsset(name)&&data.subarray(offset,offset+size).equals(readFileSync(join(guest,name))),'Stale room asset '+name);
  offset+=size;
}
assert.equal(offset,data.length);
console.log('PASS signed local room guest, '+entries.length+' files');
if(hd){
  const scans=JSON.parse(readFileSync('src/hd-scans.json','utf8'));
  const names=Object.keys(scans).flatMap(k=>['0','1'].flatMap(layer=>Array.from({length:7},(_,i)=>k+'-'+layer+i+'.js'))).sort();
  const folder=join(parent,'packs/pbr');
  assert.deepEqual(list(folder),names,'Incomplete HD pack');
  let total=0;
  for(const name of names){
    const fragment=readFileSync(join(folder,name));
    assert(fragment.length>0,name+' empty');
    if(parent!==ref)assert(fragment.equals(readFileSync(join(ref,'packs/pbr',name))),name+' differs');
    total+=fragment.length;
  }
  assert.equal(total,Object.values(scans).reduce((sum,scan)=>sum+scan.bytes,0),'HD pack byte count');
  console.log('PASS HD pack, '+names.length+' files, '+total+' bytes');
}
