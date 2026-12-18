// Compare the model to the two independently surveyed carriageways beside
// Taoyuan North. A sign on the old south wall must fail even if the doors,
// map pins, and stairs rotate together with it.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {autumnPlaces} from '../src/autumn-plan.js';
import {lakeRide} from '../src/lake-ride.js';
import {taobei,diningPoint,diningSteps,diningUpper,diningDoor,diningPlaza,restoreTerrace} from '../src/taobei-plan.js';
const data=JSON.parse(readFileSync(new URL('../references/map-data.geojson',import.meta.url),'utf8'));
const streets=data.features.filter(f=>f.properties.name==='两江东路').map(f=>f.geometry.coordinates
  .map(([lon,lat])=>[(lon-118.814083615)*94500,(31.88984205-lat)*110900])
  .filter(([x,z])=>x>450&&x<515&&z> -300&&z< -200)
  .sort((a,b)=>b[1]-a[1])).filter(p=>p.length>=2);
assert.equal(streets.length,2);
const direction=([x,z],[u,v])=>{
  const length=Math.hypot(u-x,v-z);
  return [(u-x)/length,(v-z)/length];
};
const dot=([x,z],[u,v])=>x*u+z*v;
const along=direction(diningPoint(-10,5),diningPoint(13,5));
const normal=direction(taobei,diningPoint(0,5));
const track=autumnPlaces.find(p=>p[0]==='桃园田径场').slice(1);
assert(along[1]<-.94&&normal[0]>.94,'characters must run south to north on the east elevation');
for(const lane of streets)assert(dot(along,direction(lane[0],lane.at(-1)))>Math.cos(Math.PI/180),'facade is not parallel to 两江东路');
assert(dot(normal,direction(taobei,track))>.97,'front does not face the track');
assert(diningSteps[2]<diningUpper[2]&&diningUpper[2]<diningDoor[2],'stairs must start north of the upper landing');
const stop=lakeRide.stops.find(s=>s.name===diningPlaza[0]);
assert(Math.hypot(stop.x-diningPlaza[1],stop.z-diningPlaza[2])<2,'guided ride misses the front plaza');
assert(dot(normal,direction(diningPlaza.slice(1),[stop.x,stop.z]))>.99);
const oldHeading=.249,u=-4.56,v=2.43;
const saved={pos:[580.41+Math.cos(oldHeading)*u+Math.sin(oldHeading)*v,-227.11-Math.sin(oldHeading)*u+Math.cos(oldHeading)*v],yaw:oldHeading-Math.PI/2,angle:oldHeading};
const original=structuredClone(saved);
restoreTerrace(saved);
assert.deepEqual(saved,original,'ordinary positions must not be migrated');
restoreTerrace(saved,4.915);
assert(Math.hypot(saved.pos[0]-diningUpper[1],saved.pos[1]-diningUpper[2])<.01&&Math.abs(saved.yaw-diningUpper[3])<.001);
const migrated=structuredClone(saved);restoreTerrace(saved,4.915);
assert.deepEqual(saved,migrated,'migration must be idempotent');
console.log('PASS Taoyuan North / both road bearings / sign and stair direction / cycling stop / old landing saves');
