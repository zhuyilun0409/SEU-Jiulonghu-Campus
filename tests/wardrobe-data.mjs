import assert from 'node:assert/strict';
import {namesFor,castNames,makeProfile} from '../src/identity.js';
import {faceControls,restoreLook,restoreWardrobe,outfits,looks,roles,accessories} from '../src/dressing/catalog.js';
import {garment} from '../src/dressing/tailoring.js';
import {accessory,chain} from '../src/dressing/accessories.js';

assert.deepEqual(outfits.map(([id])=>id),['campus','suit','varsity','sport']);
assert.deepEqual(looks.map(([name])=>name),['正装日','音乐社','猫咪派对','毕业照']);
for(const [,preset,icon] of looks){
  assert.equal(restoreLook(preset).outfit,preset.outfit);
  assert(icon);
}
// Retired clothing can also be in a favorite that has not been worn in a while.
for(const role of roles){
  const old={...restoreLook({coat:'#3265ab',hair:'#d8956b',glasses:'goggles',jaw:32}),outfit:'swim'};
  const favorite={...old,coat:'#d27a91',glasses:'none',necklace:'moon'};
  const raw={version:1,[role]:old,closet:{[role]:[favorite,null,old]}};
  const restored=restoreWardrobe(raw);
  assert.deepEqual(restored[role],{...old,outfit:'sport'});
  assert.deepEqual(restored.closet[role],[{...favorite,outfit:'sport'},null,restored[role]]);
  assert.notEqual(restored[role],restored.closet[role][2]);
  assert.equal(old.outfit,'swim');
  assert.equal(favorite.outfit,'swim');
  assert.deepEqual(restoreWardrobe(restored),restored);
}

const clean=restoreWardrobe();
const malformed={version:1,male:{mouth:123456,jaw:-1234,eyeSize:NaN,eyes:'red',coat:'url(bad)',outfit:'test',tips:'#BB3333',hat:'__proto__'},
 female:{hair:'<bad>',necklace:'fake'},closet:{male:[1,null,{cheeks:18.2},'too many']}};
const safe=restoreWardrobe(malformed);
assert.equal(safe.male.mouth,100);assert.equal(safe.male.jaw,-100);
assert.equal(safe.male.eyeSize,0);assert.equal(safe.male.tips,'#bb3333');
assert.equal(safe.male.coat,'');assert.equal(safe.male.eyes,'');assert.equal(safe.male.outfit,'campus');
assert.equal(safe.male.hat,'none');assert.deepEqual(safe.female,clean.female);
assert.deepEqual(safe.closet.male,[null,null,restoreLook({cheeks:18})]);
assert.deepEqual(restoreWardrobe({...safe,version:-1}),clean);
assert.deepEqual(restoreWardrobe(JSON.parse(JSON.stringify(safe))),safe);
const customized=restoreWardrobe(safe);
customized.closet.male[2].cheeks=3;
assert.equal(safe.closet.male[2].cheeks,18);
assert.notEqual(clean.male,clean.female);
for(const [id] of faceControls)assert.equal(clean.male[id],0);
for(const [key,[,,options]] of Object.entries(accessories)){
  for(const [id] of options)assert.equal(restoreLook({[key]:id})[key],id);
}

for(const gender of roles){
  const profile=makeProfile({gender,name:'林亦',schoolId:'arch'});
  const other=roles.find(k=>k!==gender);
  const names=namesFor(profile,{[gender]:'旧名字',[other]:'小齐'});
  assert.equal(names[gender],'林亦');assert.equal(names[other],'小齐');
  assert.equal(castNames({profile,names}),names);
  assert.notEqual(namesFor(profile,{[other]:'林亦'})[other],'林亦');
  assert(!namesFor(profile,{[other]:'<other>'})[other].includes('<'));
}
assert.deepEqual(namesFor(null,{male:'杨帆',female:'何念'}),{male:'杨帆',female:'何念'});

// Verify all patterns without requiring a renderer or any personal data.
const joints=['Shoulder','UpperArm','LowerArm','Hand','UpperLeg','LowerLeg','Foot','ToeBase'];
const skeleton={bones:['Root','C_Hips','C_Spine','C_Chest','C_UpperChest','C_Neck',
  ...['L_','R_'].flatMap(s=>joints.map(n=>s+n))].map(name=>({name:'J_Bip_'+name}))};
let count=0;
function inspect(g){
  const {skinWeight:w,skinIndex:j,position:p}=g.attributes;
  assert(p.count>0&&g.index.count%3===0);
  assert(g.index.array.every(i=>i<p.count));
  for(const attr of [...Object.values(g.attributes),...(g.morphAttributes.position||[])]){
    assert.equal(attr.count,p.count);assert(attr.array.every(Number.isFinite));
  }
  if(w){
    assert(j.array.every(i=>i<skeleton.bones.length));
    for(let i=0;i<w.count;i++){
      assert(j.getX(i)>0);
      assert(Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1)<1e-5);
    }
    assert(w.array.every(n=>n>=0&&n<=1));
  }
  count++;
}
for(const female of [false,true]){
  for(const [id] of outfits.slice(1)){
    const g=garment(skeleton,female,id);
    inspect(g);
    // Each sleeve must reach its own wrist in the bind pose.
    const {position:p,uv}=g.attributes;
    for(const side of [-1,1]){
      let cuff=0;
      for(let i=0;i<p.count;i++){
        if(p.getX(i)*side>.60&&p.getY(i)>1.30&&uv.getX(i)!==2)cuff++;
      }
      assert(cuff>=24,id+' missing cuff on '+side);
    }
    const look=restoreLook({outfit:id,coat:'#135784',necklace:'star'});
    const old=restoreWardrobe({version:1,female:look,closet:{male:[look]}});
    assert.equal(old.female.outfit,id);
    assert.deepEqual(old.closet.male[0],look);
    for(const [key] of accessories.necklace[2].slice(1))inspect(chain(skeleton,g,key,id));
  }
  for(const part of ['glasses','jewel','hat']){
    for(const [key] of accessories[part][2]){
      if(!['original','none'].includes(key))inspect(accessory(part,key,female));
    }
  }
}
console.log('PASS wardrobe · validated names and drafts, isolated closets, '+count+' fitted meshes and weights');
