// Developer utility. Rebuild the small embedded textures for the detailed
// props from an installed pack, without executing any of its JS wrappers.
import {inflateSync,gzipSync} from 'node:zlib';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const pack=process.argv[2]??'output/packs/pbr';
const scans=JSON.parse(readFileSync('src/hd-scans.json','utf8'));
const size=128,step=512/size;
const layers=[];
for(const id of Object.keys(scans).sort()){
  for(const channel of [0,1]){
    const key=id+'-'+channel+'6';
    const text=readFileSync(join(pack,key+'.js'),'ascii');
    const head=`globalThis.seuTile("${id}",${channel},6,"`;
    assert(text.startsWith(head)&&text.endsWith('");\n'),key);
    const raw=inflateSync(Buffer.from(text.slice(head.length,-4),'base64'),{maxOutputLength:512*512*4});
    assert.equal(raw.length,512*512*4,key);
    const preview=Buffer.alloc(size*size*4);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const offset=(y*512+x)*step*4;
      for(let c=0;c<4;c++){
        let sum=0;
        for(let j=0;j<step;j++)for(let i=0;i<step;i++)sum+=raw[offset+4*(512*j+i)+c];
        preview[4*(y*size+x)+c]=Math.round(sum/(step*step));
      }
    }
    layers.push(preview);
  }
}
const result=gzipSync(Buffer.concat(layers),{level:9});
writeFileSync('hd/lib/previews.gz',result);
console.log('Embedded texture layers',layers.length,'bytes',result.length);
