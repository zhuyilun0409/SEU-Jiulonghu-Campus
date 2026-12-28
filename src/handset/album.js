// Only references are stored in the progress file. Old two-field JPEG
// records work as-is, and moving a shot never changes what a reference opens.
const keys=new WeakMap();
export function pictureKey(item){
  if(!item)return '';
  if(keys.has(item))return keys.get(item);
  let hash=2166136261;
  const body=item.caption+item.url;
  for(let i=0;i<body.length;i++)hash=Math.imul(hash^body.charCodeAt(i),16777619);
  const key=(hash>>>0).toString(36)+'-'+body.length.toString(36);
  keys.set(item,key);
  return key;
}
export const pictureRef=id=>typeof id==='string'&&/^[0-9a-z]{1,7}-[0-9a-z]{1,4}$/.test(id)?id:'';
export function loadShots(data,extra=false){
  return Array.isArray(data)?data.slice(0,extra?23:15).filter(x=>typeof x?.url==='string'&&x.url.length<180000&&
    /^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(x.url)&&typeof x.caption==='string'&&x.caption.length<=128)
    .map(({url,caption})=>({url,caption})):[];
}
export function keepShots(list,phone,pins=[]){
  const keep=new Set([...pins.slice(0,8),phone.sharedPhoto,phone.meet?.photo,...phone.minutes.map(m=>m.photo)].filter(Boolean));
  const seen=new Set();
  return list.filter(item=>{
    const key=pictureKey(item);
    if(seen.has(key))return false;
    seen.add(key);
    return seen.size<=6||keep.has(key);
  }).slice(0,23);
}
