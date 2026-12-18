import {strict as assert} from 'node:assert';
import {studentLibrary} from '../src/title/storage.js';
import {schools,schoolName,makeProfile,namesFor,normalizeName,validName} from '../src/identity.js';
import {letters} from '../src/year-plan.js';
const ids=schools.map(([id])=>id);
assert.equal(schools.length,40);
assert.equal(new Set(ids).size,schools.length);
for(const [schoolId,label] of schools){
  const a=makeProfile({name:'赵一',gender:'male',schoolId});
  assert.equal(schoolName(a),label);
}
assert.equal(normalizeName('  林  知夏 '),'林 知夏');
assert.equal(validName('J. 李·东南'),true);
for(const x of ['', ' ','\u200d','文字\n换行','<abc>','1234567890123'])assert(!validName(x));
const twin=namesFor({gender:'female',name:'松风'});
assert.notEqual(twin.female,twin.male);
assert.equal(twin.female,'松风');
const imprint=letters({letters:{male:{question:0,inscription:'海上生明月'}}},{name:'李舟',gender:'male'});
assert.match(imprint,/李舟/);
class LocalStore extends Map{
  get length(){return this.size}
  key(i){return [...this.keys()][i]}
  getItem(k){return this.get(k)??null}
  setItem(k,v){this.set(k,v)}
  removeItem(k){this.delete(k)}
}
const base='test',suffix='-handset-photos-v1';
const legacy=JSON.stringify({pos:[-7,133],gender:'female',term:{stage:2},handset:{balance:67}});
const album=JSON.stringify([{url:'data:image/jpeg;base64,AAA=',caption:'旧照片'}]);
const db=new LocalStore([[base,legacy],[base+suffix,album],['another',legacy]]);
const files=studentLibrary(base,{localStorage:db});
assert.equal((await files.list()).items.length,1);
const old=await files.open('legacy');
assert.equal(old.saved.profile.imported,true);
assert.equal(old.saved.profile.name,'南枝');
assert.equal(old.saved.profile.schoolId,'wjx');
assert.equal(old.saved.term.stage,2);
assert.equal(db.getItem(old.key+suffix),album);
assert.equal((await files.list()).items.length,1);
const newStudent={gender:'male',name:'青 松',schoolId:'cse'};
const a=await files.create(newStudent),b=await files.create(newStudent);
assert.notEqual(a.key,b.key);
await assert.rejects(()=>b.commit(JSON.stringify(a.saved)));
assert.equal(db.getItem(b.key+suffix),null);
assert.deepEqual((await files.open(b.saved.profile.id)).saved,b.saved);
assert.equal((await files.list()).items.length,3);
await a.commit(JSON.stringify({...a.saved,gender:'female',term:{stage:3},savedAt:Date.now()+1000}));
const current=(await files.list()).items[0];
assert.equal(current.profile.id,a.saved.profile.id);
assert.equal(current.profile.gender,'male');
assert.equal(current.gender,'female');
assert.deepEqual(JSON.parse(db.getItem(base)),JSON.parse(legacy));
assert.equal(db.getItem(base+suffix),album);
await assert.rejects(()=>files.open('../legacy'));
const badSlot=base+'.student.'+crypto.randomUUID();
db.setItem(badSlot,'{');
const broken=await files.list();
assert.equal(broken.items.length,3);
assert.equal(broken.broken,1);
assert.equal(db.getItem(badSlot),'{');
db.setItem(badSlot,JSON.stringify(a.saved));
await assert.rejects(()=>files.open(badSlot.slice(-36)));
assert.equal(db.getItem('another'),legacy);
const full=new LocalStore([[base,legacy],[base+suffix,album]]);
full.setItem=function(k,v){if(k.endsWith(suffix))this.set(k,v);else throw Error('quota')};
await assert.rejects(()=>studentLibrary(base,{localStorage:full}).open('legacy'));
assert.equal(full.length,2);
assert.equal(full.get(base),legacy);
assert.equal(full.get(base+suffix),album);
console.log('PASS 40 schools / typed names / legacy progress and photo copy / distinct same-name saves / malformed and full storage');
