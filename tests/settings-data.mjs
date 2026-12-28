import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bindings,groups,rows,scenes,stops,explain} from '../src/settings/keymap.js';
import {cleanOptions,deviceOptions,initialType,typefaces,volumes} from '../src/settings/preferences.js';

const keys=rows.flat().map(([code])=>code);
assert.equal(new Set(keys).size,keys.length);
for(const [code,{label,help,modes,group}] of Object.entries(bindings)){
  assert(keys.includes(code),code+' is missing a keycap');
  assert(label&&help&&groups[group],code);
  assert(modes.every(id=>scenes[id]),code);
}
for(const [id,[name,code]] of Object.entries(scenes)){
  assert(name&&bindings[code]&&explain(code,id),id);
}
for(const name of ['play.js','handset/main.js','blink.js','title/menu.js','map.js']){
  const source=readFileSync(new URL('../src/'+name,import.meta.url),'utf8');
  for(const match of source.matchAll(/['"](Key[A-Z]|Arrow(?:Up|Down|Left|Right)|ShiftLeft|ShiftRight|Escape|Space|F\d+|Backspace|Enter|Tab)['"]/g)){
    assert(bindings[match[1]],name+': no guide entry for '+match[1]);
  }
}
for(const [i,name] of stops.entries())assert(bindings['Digit'+(i+1)].help.includes(name));
assert.equal(stops.length,8);
assert.match(explain('KeyR','desk','翻页'),/翻页/);
assert.match(explain('Space','air'),/上升/);
assert.match(explain('Space','car'),/刹车/);

const memory=new Map([['library.student.1','do not change']]);
const env={localStorage:{getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)}};
const config=()=>deviceOptions('library',env);
const a=config();
await a.ready;
assert.deepEqual(a.values,{});
assert.equal(initialType,'kai');
assert.equal(typefaces[initialType],'文楷');
assert.equal(typefaces.round,'圆体');
assert.deepEqual(cleanOptions({sound:'yes',quality:3,stats:0,idleSaver:1,frameLimit:'30',typeface:'nope',motion:'false'}),{});
assert.deepEqual(cleanOptions({motion:false}),{motion:false});
for(const face of Object.keys(typefaces)){
  await a.change({typeface:face,sound:false,quality:0,frameLimit:0,pos:[1,1],profile:{name:'ignore'}});
  const b=config();
  await b.ready;
  assert.deepEqual(b.values,{typeface:face,sound:false,quality:0,frameLimit:0});
}
assert.equal(memory.size,2);assert.equal(memory.get('library.student.1'),'do not change');
await a.change({textures:1});const full=config();await full.ready;
assert.equal(full.values.textures,1);
assert.deepEqual(cleanOptions({textures:2}),{});
await full.change({textures:0});const plain=config();await plain.ready;
assert.equal(plain.values.textures,0);
assert.equal(volumes.stepVolume,65);
assert.deepEqual(cleanOptions({masterVolume:-1,stepVolume:101,noticeVolume:null,ambientVolume:1.5,effectVolume:'50'}),{});
const levels={masterVolume:78,ambientVolume:100,stepVolume:0,effectVolume:44,noticeVolume:9};
await plain.change(levels);
await plain.change({sound:false});
const muted=config();await muted.ready;
const migrated={masterVolume:78,ambienceLevel:100,stepVolume:0,actionLevel:44,cueLevel:9};
for(const [name,value] of Object.entries(migrated))assert.equal(muted.values[name],value);
assert.deepEqual(cleanOptions({...levels,actionLevel:0,cueLevel:85}),{...migrated,actionLevel:0,cueLevel:85});
assert.deepEqual(cleanOptions({ambienceLevel:0,ambientVolume:99}),{ambienceLevel:0});
assert.equal(muted.values.sound,false);
const broken=deviceOptions('bad',{get localStorage(){throw Error('disabled')}});
await broken.ready;await broken.change({sound:false});
assert(broken.failed);assert.equal(broken.values.sound,false);
const files={async postMessage({op,json}){
  if(op==='getSettings')return this.json;
  assert.equal(op,'putSettings');this.json=json;
}};
const native=()=>deviceOptions('a',{webkit:{messageHandlers:{studentFiles:files}}});
const mac=native();await mac.ready;
await mac.change({stats:true,quality:0,typeface:'serif'});
const restored=native();await restored.ready;
assert.deepEqual(restored.values,{stats:true,quality:0,typeface:'serif'});
console.log('PASS key coverage, contextual hints, snapshot separation, invalid values and native/browser preferences');
