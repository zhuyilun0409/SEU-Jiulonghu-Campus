import assert from 'node:assert/strict';
import {cats,sitePoint,entry} from '../src/cats/guide.js';
import {step,grade,shootGame,cue,zoom,pan,home} from '../src/cats/model.js';
import {restoreCats,countCats,requests,recordShot,renew,total} from '../src/cats/album.js';
import {pictureKey,keepShots,loadShots} from '../src/handset/album.js';
import {stampFor} from '../src/activity-stamps.js';
assert.equal(cats.length,8);
assert.equal(new Set(cats.map(a=>a.id)).size,8);
const center={x:.5,y:.445,h:.44,aspect:1.67};
let trials=0;
for(let i=0;i<8;i++){
 assert.deepEqual(entry(i).slice(1,3),sitePoint(i,0,4.35));
 for(const rate of [12,18,24,30,45,60,90,120])for(let pose=1;pose<=5;pose++){
   const g=shootGame(i,pose);
   if(pose===1||pose===4){assert(cue(g,pose));assert(!cue(g,1))}
   else assert(!cue(g,pose));
   let windows=0;
   for(let t=0;t<rate*12;t++){
     step(g,1/rate);
     const result=grade(g,center);
     if(g.pose===pose){windows++;assert.equal(result.score,100);assert.equal(result.stars,3)}
     else assert(result.stars<3);
     assert(Math.abs(g.u)<=cats[i].lane+.001);
     for(const n of Object.values(g.p))assert(Number.isFinite(n));
   }
   assert(windows>rate*.56);
   for(const focus of [{x:.001},{x:1.1},{y:0},{aspect:.43,x:.23},{h:.09},{blocked:true}]){
     const q=grade(g,{...center,...focus});assert.equal(q.score,0);assert.equal(q.stars,0);assert(q.hint);
   }
   zoom(g,100);pan(g,8,-8);g.focus={...center,pointX:.59,pointY:.21};
   home(g);assert.equal(g.x,.59);assert.equal(g.y,.21);
   trials++;
 }
}
const malformed=restoreCats({friend:-1,last:4.1,photos:NaN,pages:[{best:3000,stars:3,bits:1e7,picture:'data:image/gif'}]});
assert.deepEqual(malformed.pages[0],{best:0,stars:0,bits:0,picture:''});
assert.equal(malformed.last,0);
assert.equal(restoreCats({friend:0,pages:[{best:51,stars:1}]}).friend,-1);
const book=restoreCats(null,0);
for(let day=20261201;day<20262201;day++){
 const daily=requests(day);
 assert.deepEqual(daily,requests(day));assert.equal(new Set(daily.map(a=>a.id)).size,3);
 renew(book,day);assert.equal(total(book),0);
 for(const {id,pose} of daily){
   assert(id>=0&&id<8&&pose>0&&pose<=5);
   const shot=(score,v,stars=1)=>recordShot(book,id,{pose:v,score,stars},day);
   assert(!shot(99,0,2).daily);assert(!shot(59,pose).daily);
   assert(shot(77,pose,2).daily);assert(!shot(75,pose,2).daily);assert(shot(100,pose,3).daily);
 }
 assert.equal(total(book),300);assert.equal(book.won,day-20261200);
}
book.friend=6;
const loaded=restoreCats(JSON.parse(JSON.stringify(book)),20262200);
assert.deepEqual(loaded,book);assert.equal(loaded.best,300);
assert.deepEqual(countCats(loaded),{gold:8,stars:24,found:8});
assert.equal(stampFor({catBook:loaded},'cats').tier,3);
const records=Array.from({length:72},(_,i)=>({url:'data:image/jpeg;base64,QXhy',caption:'留影 '+i}));
const group=records.slice(7,16).map(pictureKey),pins=records.slice(-8).map(pictureKey);
const phone={sharedPhoto:group[0],meet:{photo:group[1]},minutes:group.slice(2).map(photo=>({photo}))};
const kept=keepShots([records[0],...records],phone,pins);
assert.equal(kept.length,23);
assert.deepEqual(kept.map(pictureKey),[...records.slice(0,6).map(pictureKey),...group,...pins]);
assert.equal(loadShots(kept).length,15);
assert.deepEqual(loadShots(kept,true),kept);
assert.equal(loadShots([{url:'javascript:hello',caption:'invalid'}],true).length,0);
console.log('PASS',trials,'cat pose windows, 1000 daily sets, 23 unique album slots, 8 pins, saves and missed shots');
