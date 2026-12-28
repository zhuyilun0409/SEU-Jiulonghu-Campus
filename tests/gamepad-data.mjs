import assert from 'node:assert/strict';
import {axes,controls,seat,layouts,mapFor,options} from '../src/gamepads/mapping.js';
import {reader,deviceOrder} from '../src/gamepads/reader.js';
const defaults=options('');
const pad=(index,on=[],axes=[],mapping='standard')=>({index,id:'device '+index,connected:true,mapping,axes,
 buttons:Array.from({length:17},(_,k)=>({value:on.includes(k)?1:0,pressed:on.includes(k)}))});
assert.deepEqual(defaults,options({zone:0,enabled:'n',gain:100,invert:1,home:false}));
assert.deepEqual(deviceOrder([pad(2)],[null,pad(1),pad(2),pad(3)]).map(p=>p.index),[2,1]);
assert.deepEqual(deviceOrder([], [pad(0,[],[],''), null,pad(3)]).map(p=>p.index),[3]);
assert.deepEqual(axes([.12,.14],0,defaults.zone),[0,0]);
assert.deepEqual(axes([Infinity,0],0,defaults.zone),[0,0]);
assert.equal(seat(0,1,true,defaults),1);
assert.equal(seat(0,1,true,options({home:1})),0);
assert.equal(seat(0,2,true,options({swap:true})),1);
for(const zone of [.14,.21,.31,.42])for(let j=0;j<=100;j++){
 const [x,y]=axes([j*.01,j*-.012],0,zone);
 assert(Math.hypot(x,y)<1.00001);assert(x>=0&&y<=0);
}
const bits=(x,b=0)=>controls(pad(0,[],[x]),defaults,b).bits;
assert(!bits(.5));assert(bits(.72));assert(bits(.5,bits(.72)));assert(!bits(.32,bits(.72)));
const events=[];
const r=reader({map:(p,i)=>mapFor(p.kind,p.pair,i),send:(c,on)=>events.push([c,on]),action:(_,v)=>events.push([v])},defaults);
let t=100;
const poll=(name,pair,list)=>r.update(list,{kind:name,pair,token:name+pair},t+=17);
for(const name of Object.keys(layouts)){
 const keys=mapFor(name,false,0);
 assert(keys[9],name);
 for(const [n,k] of keys.entries()){
   if(!k)continue;
   events.splice(0);
   poll(name,false,[pad(0)]);
   for(let j=0;j<8;j++)poll(name,false,[pad(0,[n])]);
   poll(name,false,[pad(0)]);
   assert.deepEqual(events,k.startsWith('@')?[[k.slice(1)]]:[[k,true],[k,false]],name+' '+k);
 }
}
events.splice(0);
poll('basket',true,[pad(0,[0]),pad(1,[0])]);
assert(!events.length);
poll('basket',true,[pad(0),pad(1)]);
poll('basket',true,[pad(0,[0,7]),pad(1,[0])]);
poll('basket',true,[pad(0,[5]),pad(1,[0])]);
assert.deepEqual(events,[['KeyE',true],['ShiftLeft',true],['KeyK',true],['KeyE',false]]);
r.release();assert.deepEqual(events.slice(-2),[['ShiftLeft',false],['KeyK',false]]);
events.splice(0);
poll('cook',true,[pad(0)]);
poll('cook',true,[pad(0,[7])]);
poll('campus',false,[pad(0,[7])]);
assert.deepEqual(events,[['Numpad6',true],['Numpad6',false]]);
console.log('PASS',Object.keys(layouts).length,'controller profiles, slots, analog dead zones, hysteresis, single press, trigger handoff, combined holds, safe releases');
