// Device choices live beside the student library. An older save still supplies
// every value the player hasn't explicitly changed on this device.
export const typefaces={kai:'文楷',round:'圆体',serif:'宋体',system:'原版'};
export const initialType='kai';
export const channels={ambienceLevel:'校园环境',actionLevel:'动作音效',cueLevel:'比赛与界面提示'};
export const playOptions={renderCap:0,walkSaver:false,adaptiveScale:true,bubbleStats:true,duelFlash:false,duelShake:true,ambienceLevel:100,actionLevel:100,cueLevel:100};
export const defaults={quality:1,textures:0,frameLimit:30,idleSaver:true,stats:false,sound:true,motion:true,...playOptions};
const valid={
  typeface:Object.keys(typefaces),
  quality:[0,1,2],textures:[0,1],frameLimit:[0,30,60],
  renderCap:[0,720,1080],walkSaver:[false,true],adaptiveScale:[false,true],idleSaver:[false,true],stats:[false,true],sound:[false,true],motion:[false,true],bubbleStats:[false,true],
  duelFlash:[false,true],duelShake:[false,true]
};
export function cleanOptions(input){
  const out={};
  for(const key in channels){
    const level=input?.[key];
    if(Number.isInteger(level)&&level>=0&&level<=100)out[key]=level;
  }
  for(const [key,values] of Object.entries(valid)){
    if(values.includes(input?.[key]))out[key]=input[key];
  }
  return out;
}
export function deviceOptions(base,env=window){
  const key=base+'.settings.v1',files=env.webkit?.messageHandlers?.studentFiles;
  const values={};
  let failed=false,serial=0;
  function adopt(raw){
    if(raw)Object.assign(values,cleanOptions(JSON.parse(raw)));
  }
  async function load(){
    try{adopt(files?await files.postMessage({op:'getSettings'}):env.localStorage.getItem(key))}
    catch{failed=true}
  }
  async function change(input){
    const patch=cleanOptions(input);
    if(!Object.keys(patch).length)return;
    Object.assign(values,patch);
    const json=JSON.stringify(values),id=++serial;
    try{
      if(files)await files.postMessage({op:'putSettings',json});
      else env.localStorage.setItem(key,json);
      if(serial===id)failed=false;
    }catch{if(serial===id)failed=true}
  }
  return {values,change,ready:load(),get failed(){return failed}};
}
