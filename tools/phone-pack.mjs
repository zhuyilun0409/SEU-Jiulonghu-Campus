import {readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {namedAsset,phoneHost} from '../server/phone.mjs';

export function phonePack(site,output){
  const names=readdirSync(site,{recursive:true}).filter(namedAsset).sort();
  const data=names.map(file=>readFileSync(resolve(site,file)));
  if(!names.includes('index.html')||!data[names.indexOf('index.html')].includes('guestCheck')||
    !names.some(f=>f.endsWith('.bin')))throw Error('Build the mobile room client first.');
  const header=Buffer.from(JSON.stringify(names.map((file,i)=>[file,data[i].length])));
  const len=Buffer.alloc(4);len.writeUInt32BE(header.length);
  writeFileSync(output,Buffer.concat([len,header,...data]));
  phoneHost(output); // Validate every offset now, before signing the Mac bundle.
  console.log('Phone room',names.length,'files');
}
