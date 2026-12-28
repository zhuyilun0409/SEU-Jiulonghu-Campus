import './chrome-shutdown.mjs';
// Drive the packaged game with a disposable offline browser profile. This
// exercises the real renderer, title/save library, phone and companion NPC.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
const dir=process.env.SHOTS||'.tmp/wardrobe-review';
mkdirSync(dir,{recursive:true});
const url=pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href+'#title-qa';
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--enable-gpu','--use-angle=metal']});
const p=await browser.newPage({viewport:{width:1440,height:908},offline:true,acceptDownloads:false});
p.setDefaultTimeout(12000);
const errors=[];
p.on('pageerror',e=>{errors.push(e.stack?.slice(0,600));console.error(errors.at(-1))});
p.on('console',line=>{if(line.type()==='error')errors.push(line.text().slice(-1200))});
p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,120))});
const press=k=>p.keyboard.press(k),go=k=>p.locator(k).click();
const studio=p.locator('#dressingRoom');
const q=s=>studio.locator(s),tap=s=>q(s).click(),act=(t,v)=>tap('[data-'+t+'="'+v+'"]');
const swatch=(key,value)=>tap('[data-swatch="'+key+'"][data-value="'+value+'"]');
const set=(s,x)=>q(s).evaluate((target,x)=>{
  target.value=x;
  for(const type of ['input','change'])target.dispatchEvent(new Event(type,{bubbles:true}));
},x);
const photo=async name=>{
  if(name!=='failure')await q('#message').waitFor({state:'hidden'});
  await p.mouse.move(4,4);await p.waitForTimeout(552);
  await p.screenshot({path:dir+'/'+name+'.jpg',quality:95});
};
const ready=async()=>{
  await p.waitForFunction(()=>window.qa&&!document.querySelector('#titleScreen')&&!document.querySelector('#boot'),null,{timeout:90000});
  return await p.evaluate(()=>JSON.parse(campusSave()));
};
const open=async()=>{
  await q('dialog[open]').waitFor({state:'visible'});
  await q('#loading').waitFor({state:'hidden'});
  await p.waitForFunction(()=>document.querySelector('#dressingRoom').shadowRoot.querySelector('#model').width>100);
};
const closed=()=>q('dialog').waitFor({state:'hidden'});
const session=()=>p.evaluate(()=>JSON.parse(campusSave()));
const title=async()=>{await go('#pause');await go('#returnTitle');await p.locator('#resume').waitFor({state:'visible',timeout:45000})};
const start=async(name)=>{
  await go('#create');await p.fill('#studentName',name);await go('#begin');
  return ready();
};
try{
  await p.goto(url,{timeout:85000});
  const first=await start('周一');
  const id=first.profile.id;
  assert.equal(first.gender,'male');
  // Both actors must keep full-length trousers in every saved outfit,
  // with no shoulder drift across repeated appearance changes.
  const fitted=await p.evaluate(()=>{
    const report=[];
    for(const player of [qa.actor,qa.peer]){
      const {gender,root}=player;
      const sockets=()=>['L','R'].map(d=>root.getObjectByName('J_Bip_'+d+'_UpperArm').position.toArray());
      const start=JSON.stringify(sockets());
      const looks=qa.state.wardrobe;
      for(const outfit of ['sport','campus','suit','varsity']){
        player.dress({...looks,[gender]:{...looks[gender],outfit}});
        let jeans=0;
        root.traverse(o=>{
          if(o.visible&&o.isSkinnedMesh&&o.material.name==='trousers'){
            const p=o.geometry.attributes.position;
            if(o.geometry.index.array.some(i=>p.getY(i)<.14))jeans++;
          }
        });
        report.push(jeans);
      }
      player.dress(looks);
      for(let i=0;i<4;i++){
        player.setGender(gender==='male'?'female':'male');
        player.setGender(gender);
      }
      if(JSON.stringify(sockets())!==start)throw Error('unstable arm socket');
    }
    return report;
  });
  assert.deepEqual(fitted,Array(8).fill(1));
  await press('u');await open();
  await q('#newName').fill('');await q('#newName').pressSequentially('uCxNJRWM 234');
  assert.equal((await session()).gender,'male');
  assert.equal(await q('#newName').inputValue(),'uCxNJRWM 234');
  await act('page','clothes');
  assert.deepEqual(await q('[data-outfit]').evaluateAll(items=>items.map(x=>x.dataset.outfit)),['campus','suit','varsity','sport']);
  await act('outfit','sport');await act('page','closet');
  assert.deepEqual(await q('[data-combo] b').allTextContents(),['正装日','音乐社','猫咪派对','毕业照']);
  await act('combo',3);await act('store',0);
  const draft=await session();
  assert.deepEqual(draft.names,first.names);assert.deepEqual(draft.wardrobe,first.wardrobe);
  await press('Escape');await closed();
  await p.evaluate(()=>{qa.state.pin=qa.social.marker()});
  await press('Escape');await go('#studioMenu');await open();
  assert.equal(await q('#newName').inputValue(),'周一');
  assert.equal(await q('[data-load]').count(),0);
  await q('#newName').fill('<bad>');await tap('#apply');
  assert.match(await q('#message').innerText(),/姓名/);
  await q('#newName').fill('南枝');await tap('#apply');
  assert.match(await q('#message').innerText(),/不同/);
  await q('#newName').fill('  林  远  ');await act('page','face');
  await set('#t-cheeks',23);await set('#t-tilt',-16);
  await tap('#undo');assert.equal(await q('#t-tilt').inputValue(),'0');
  await tap('#redo');assert.equal(await q('#t-tilt').inputValue(),'-16');
  await act('page','hair');await swatch('hair','#744a3a');await swatch('tips','#d09b58');
  await set('[data-color="eyes"]','#478aba');
  await act('page','clothes');await act('outfit','suit');
  await swatch('coat','#265484');await act('page','extras');
  await act('item','round');await act('item','moon');await act('item','grad');
  await photo('01-毕业日');
  await act('page','closet');await act('store',0);await act('combo',2);
  await act('load',0);
  await act('role','female');await q('#newName').fill('沈知夏');
  await act('page','face');await act('face',2);await set('#t-eyeSize',42);
  await photo('02-捏脸');
  await act('page','hair');await swatch('hair','#744a3a');await swatch('tips','#ed9ca6');await swatch('eyes','#197e70');
  await act('page','closet');await act('combo',1);await act('store',2);
  await act('page','extras');await act('item','lake');
  await photo('03-耳机');
  await act('page','clothes');await tap('#run');
  assert.equal(await q('#run').getAttribute('aria-pressed'),'true');
  await photo('04-试跑');await tap('#run');
  const handle=await q('#compare').boundingBox();
  await p.mouse.move(handle.x+14,handle.y+14);await p.mouse.down();
  assert.equal(await q('#compare').getAttribute('aria-pressed'),'true');
  await p.mouse.move(12,12);await p.mouse.up();
  assert.equal(await q('#compare').getAttribute('aria-pressed'),'false');
  // A failed transaction must keep the draft and not rename a live actor.
  await p.evaluate(()=>{
    const write=Storage.prototype.setItem;
    window.restoreWrite=()=>Storage.prototype.setItem=write;
    Storage.prototype.setItem=()=>{throw new DOMException('full','QuotaExceededError')};
  });
  await tap('#apply');await q('#message').filter({hasText:'保存失败'}).waitFor();
  assert.deepEqual((await session()).names,first.names);
  await p.evaluate(()=>restoreWrite());await tap('#apply');await closed();
  const saved=await session();
  assert.deepEqual(saved.names,{male:'林 远',female:'沈知夏'});
  assert.equal(saved.profile.name,saved.names.male);assert.equal(saved.profile.id,id);
  assert.equal(saved.pin[0],'同行 · 沈知夏');
  assert.equal(saved.gender,'male');assert.equal(saved.term.stage,first.term.stage);
  const {male,female,closet}=saved.wardrobe;
  assert.deepEqual(closet.male[0],male);assert.equal(closet.female[0],null);
  assert.equal(closet.female[2].hat,'phones');
  assert.deepEqual([male.outfit,male.coat,male.hair,male.tips,male.eyes,male.cheeks,male.tilt],
    ['suit','#265484','#744a3a','#d09b58','#478aba',23,-16]);
  assert.deepEqual([male.glasses,male.necklace,male.hat],['round','moon','grad']);
  assert.deepEqual([female.outfit,female.necklace,female.hat,female.eyeSize,female.tips],['varsity','lake','phones',42,'#ed9ca6']);
  assert.deepEqual(await p.evaluate(()=>[qa.social.name(),qa.social.other(),qa.actor.gender,qa.peer.gender,
    qa.actor.root.getObjectByName('造型 · 眼镜').visible,qa.peer.root.getObjectByName('造型 · 眼镜').visible]),
    ['林 远','沈知夏','male','female',true,false]);
  assert.match(await p.getAttribute('#swapPlayer','title'),/沈知夏/);
  await press('c');
  assert.deepEqual(await p.evaluate(()=>[qa.social.name(),qa.social.other(),qa.actor.gender,
    qa.actor.root.getObjectByName('造型 · 眼镜').visible,qa.peer.root.getObjectByName('造型 · 眼镜').visible]),
    ['沈知夏','林 远','female',false,true]);
  await press('n');await go('#hDock [data-do=profile]');
  assert.match(await p.innerText('#hScreen'),/沈知夏/);await go('#hScreen [data-do=studio]');await open();
  assert.equal(await q('#newName').inputValue(),'沈知夏');
  await act('page','clothes');await act('outfit','sport');await photo('05-田径队服');
  await tap('#cancel');await closed();
  assert.deepEqual((await session()).wardrobe,saved.wardrobe);
  await press('j');await go('#pairTab');const log=await p.innerText('#entry');
  assert(log.includes('沈知夏')&&log.includes('林 远'));await go('#journal .close');
  console.log('PASS preview, names, C and U, input isolation, save failure, wardrobe, undo and cancel');
  await title();await go('#load');
  const slot=await p.locator('.slot').first().innerText();
  assert.match(slot,/林 远/);assert.match(slot,/沈知夏/);
  await p.reload({timeout:85000});await go('#resume');const reopened=await ready();
  assert.deepEqual(reopened.names,saved.names);assert.deepEqual(reopened.wardrobe,saved.wardrobe);
  assert.equal(reopened.profile.id,id);assert.equal(reopened.gender,'female');
  await press('u');await open();await act('page','closet');await act('load',2);
  await act('remove',2);assert.equal(await q('[data-load]').count(),0);
  await tap('#undo');assert.equal(await q('[data-load]').count(),1);
  await act('action','original');assert.equal(await q('#newName').inputValue(),'沈知夏');
  assert.equal(await q('[data-load]').count(),1);
  await act('page','clothes');assert.equal(await q('[data-outfit=campus]').getAttribute('aria-pressed'),'true');
  await tap('#cancel');await closed();assert.deepEqual((await session()).wardrobe,saved.wardrobe);
  await title();const second=await start('林 远');
  assert.notEqual(second.profile.id,id);assert.equal(second.names.female,'南枝');
  assert.deepEqual(second.wardrobe,first.wardrobe);assert.deepEqual(errors,[]);
  console.log('PASS saved labels, titles, companion, full reload and independent second save, no network or GL errors');
  // Exercise the old format in a disposable profile, including both actors
  // and a favorite with its own color. Nothing in the real library is read.
  await title();
  await p.evaluate(id=>{
    const key=Object.keys(localStorage).find(k=>k.endsWith('.student.'+id));
    const old=JSON.parse(localStorage.getItem(key));
    for(const role of ['male','female']){
      const w=old.wardrobe;
      Object.assign(w[role],{outfit:'swim',glasses:'goggles',coat:'#3265ab'});
      w.closet[role][0]={...w[role],coat:'#d27a91',hat:'grad'};
    }
    localStorage.setItem(key,JSON.stringify(old));
  },second.profile.id);
  await p.reload({timeout:85000});await go('#resume');const migrated=await ready();
  assert.equal(migrated.profile.id,second.profile.id);
  assert.deepEqual(migrated.names,second.names);
  await press('u');await open();
  for(const role of ['male','female']){
    assert.deepEqual(migrated.wardrobe[role],{...second.wardrobe[role],outfit:'sport',glasses:'goggles',coat:'#3265ab'});
    assert.deepEqual(migrated.wardrobe.closet[role][0],{...migrated.wardrobe[role],coat:'#d27a91',hat:'grad'});
    await act('role',role);await act('page','closet');await act('load',0);
    await act('page','clothes');
    assert.equal(await q('[data-outfit=sport]').getAttribute('aria-pressed'),'true');
    assert.equal(await q('[data-swatch=coat][aria-pressed=true]').getAttribute('data-value'),'#d27a91');
  }
  await tap('#apply');await closed();
  const persisted=await session();
  for(const role of ['male','female'])assert.deepEqual(persisted.wardrobe[role],migrated.wardrobe.closet[role][0]);
  assert.deepEqual(errors,[]);
  console.log('PASS retired outfit migration, both actors and favorites, colors and accessories');
}catch(e){
  console.error(await p.evaluate(()=>({message:document.querySelector('#dressingRoom')?.shadowRoot?.querySelector('#message')?.textContent,boot:document.querySelector('#boot')?.innerText,dialog:document.querySelector('dialog[open]')?.id})).catch(()=>null),errors.slice(0,3));
  await photo('failure').catch(()=>{});throw e;
}finally{
  await Promise.race([
    (async()=>{await p.close();await browser.close()})(),
    new Promise(ok=>setTimeout(ok,4500).unref())
  ]);
}
// macOS Chrome can leave its updater's pipe open after the browser exits.
// This is reached only if all assertions and screenshots completed.
process.exit(0);
