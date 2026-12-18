// A save is identified by a random id, never by the student name, class, or
// selected character. Legacy games are copied on first play, never rewritten.
import {arriving} from '../north-arrival.js';
import {isSlot,makeProfile,validProfile,namesFor} from '../identity.js';

const albumSuffix='-handset-photos-v1';
const fail=()=>{throw Error('这份存档暂时无法读取，原文件已保留')};
function decode(id,json){
  const s=JSON.parse(json);
  if(!Array.isArray(s?.pos)||s.pos.length!==2||!s.pos.every(Number.isFinite))fail();
  if(id!=='legacy'&&(!validProfile(s.profile)||s.profile.id!==id))fail();
  if(s.term&&(!Number.isInteger(s.term.stage)||s.term.stage<0||s.term.stage>3))fail();
  return s;
}
function oldIdentity(s){
  const gender=s.gender==='female'?'female':'male';
  return {gender,name:namesFor(null,s.names)[gender],schoolId:'wjx'};
}
export function studentLibrary(base,env=window){
  const files=env.webkit?.messageHandlers?.studentFiles;
  const prefix=base+'.student.';
  const keyOf=id=>id==='legacy'?base:prefix+id;
  const file=(op,params={})=>files.postMessage({op,...params});
  function listBrowser(){
    const rows=[],db=env.localStorage;
    for(let i=0;i<db.length;i++){
      const key=db.key(i);
      if(!key)continue;
      const id=key===base?'legacy':key.startsWith(prefix)?key.slice(prefix.length):'';
      if(key===base||isSlot(id))rows.push({id,json:db.getItem(key)});
    }
    return rows;
  }
  async function list(){
    const rows=files?await file('list'):listBrowser(),items=[];
    let broken=0;
    for(const {id,json} of rows){
      try{
        if(id!=='legacy'&&!isSlot(id))fail();
        const s=decode(id,json),legacy=id==='legacy';
        items.push({id,profile:legacy?oldIdentity(s):s.profile,legacy,
          savedAt:Number.isSafeInteger(s.savedAt)&&Math.abs(s.savedAt)<8.64e15?s.savedAt:0,
          term:s.term,gender:s.gender,names:namesFor(legacy?null:s.profile,s.names),
          location:typeof s.savedPlace==='string'?s.savedPlace.slice(0,34):''});
      }catch{broken++}
    }
    const imported=items.some(i=>i.profile.imported===true);
    const visible=items.filter(i=>!i.legacy||!imported).sort((a,b)=>b.savedAt-a.savedAt);
    return {items:visible,broken};
  }
  function session(saved){
    const id=saved.profile.id,key=keyOf(id);
    return {saved,key,commit:async snapshot=>{
      decode(id,snapshot);
      if(files)await file('commit',{id,json:snapshot});
      else env.localStorage.setItem(key,snapshot);
    }};
  }
  async function create(fields,old=null,album=null){
    const profile=makeProfile(fields);
    if(old)profile.imported=true;
    const saved={...(old??{...arriving(),savedPlace:'北门'}),gender:profile.gender,profile,savedAt:Date.now()};
    const id=profile.id,json=JSON.stringify(saved);
    if(files){
      const data=await file('create',{id,json,imported:!!old});
      env.offlineAlbum=JSON.parse(data);
    }else{
      const db=env.localStorage,key=keyOf(id);
      if(db.getItem(key)!==null||db.getItem(key+albumSuffix)!==null)throw Error('档案编号冲突，请重试');
      if(album)db.setItem(key+albumSuffix,album);
      try{db.setItem(key,json)}
      catch(e){if(album)db.removeItem(key+albumSuffix);throw e}
    }
    return session(saved);
  }
  async function open(id){
    if(id!=='legacy'&&!isSlot(id))fail();
    const record=files?await file('open',{id}):null;
    const saved=decode(id,files?record.json:env.localStorage.getItem(keyOf(id)));
    if(id==='legacy'){
      const album=files?null:env.localStorage.getItem(base+albumSuffix);
      return create(oldIdentity(saved),saved,album);
    }
    if(files)env.offlineAlbum=JSON.parse(record.album);
    return session(saved);
  }
  return {list,open,create};
}
