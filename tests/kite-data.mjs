import assert from 'node:assert/strict';
import {createFlight,defaultKite,kitePatterns,kiteRing,normalizeKite,stepFlight} from '../src/kite/model.js';

const lake=defaultKite();
assert.equal(lake.pattern,'lake');
assert.equal(lake.strokes.length,3);
assert.equal(kitePatterns().length,4);

const clean=normalizeKite({name:'  我的风筝  ',shape:'butterfly',base:'#123456',tail:'#654321',tailLength:4,
  strokes:[{color:'#abcdef',size:99,points:[[-1,2],[.4,.5],[3,.8]]},{color:'bad',points:[[0,0]]}]});
assert.equal(clean.name,'我的风筝');
assert.equal(clean.shape,'butterfly');
assert.equal(clean.tailLength,1);
assert.deepEqual(clean.strokes[0].points,[[0,1],[.4,.5],[1,.8]]);
assert.equal(clean.strokes[0].size,38);
assert.equal(clean.strokes.length,1);

const flight=createFlight(1);
for(let i=0;i<120;i++)stepFlight(flight,{x:.2,boost:i<60},1/60);
assert(flight.time>1.9&&flight.altitude>12);
assert(flight.score>0);
const before=flight.x;stepFlight(flight,{x:-1},1);assert(flight.x<before);
const ringFlight=createFlight();const [ringX,ringY]=kiteRing(0);ringFlight.x=ringX;ringFlight.y=ringY;stepFlight(ringFlight,{},1/60);assert.equal(ringFlight.rings,1);
flight.time=flight.limit;stepFlight(flight,{},.1);assert(flight.finished&&flight.landed);
console.log('PASS kite data, normalization and flight model');
