// Build a self-contained offline trace viewer beside the performance report.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
const root=resolve(process.env.OUT||'.tmp/preview');
const {system,mac,flight}=JSON.parse(readFileSync(join(root,'帧率记录.json'),'utf8'));
const valid=({gapsMs,fps,p95,worst})=>{
  assert(gapsMs.length>2&&gapsMs.every(n=>Number.isFinite(n)&&n>=0));
  assert([fps,p95,worst].every(Number.isFinite));
  assert(Math.abs(Math.max(...gapsMs)-worst)<.02);
};
const titles=mac.standard.samples.map(s=>s.title);
assert(titles.includes('南广场喷泉'));
for(const name of ['standard','hdBalanced','hdFine']){
  const set=mac[name].samples;
  assert.deepEqual(set.map(s=>s.title),titles);
  set.forEach(valid);
}
assert.deepEqual(Object.keys(flight),['long-v11-1','long-v12-1','long-v12-2','long-v11-2']);
for(const f of Object.values(flight))valid(f.sections.air);
const source=readFileSync(new URL('./shore-frames.html',import.meta.url),'utf8');
const data=JSON.stringify({system,mac,flight}).replaceAll('<','\\u003c');
writeFileSync(join(root,'帧率曲线.html'),source.replace('__MEASUREMENTS__',()=>data));
console.log('Frame traces',titles.length*3+4);
