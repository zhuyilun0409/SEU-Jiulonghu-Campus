import {createElement,Venus,Mars,Shirt,ScanFace,Palette,Glasses,Bookmark,Footprints,RotateCcw,
  Check,Eye,X,Pencil,ChevronLeft,ChevronRight,Gem,Headphones,Flower2,Dices,Undo2,Redo2,
  Plus,Sparkles,RefreshCw,UserRound,CircleSlash,Star,GraduationCap,Music2,BriefcaseBusiness,
  Trophy,PersonStanding,Pipette,Heart,ChevronDown} from 'lucide';
import {faceControls,faceValues,facePresets,dyes,irises,complexions,fabrics,outfits,accessories,looks} from './catalog.js';
import {garmentIcon} from './art.js';

const icons={Venus,Mars,Shirt,ScanFace,Palette,Glasses,Bookmark,Footprints,RotateCcw,Check,Eye,X,Pencil,
  ChevronLeft,ChevronRight,Gem,Headphones,Flower2,Dices,Undo2,Redo2,Plus,Sparkles,RefreshCw,UserRound,
  CircleSlash,Star,GraduationCap,Music2,BriefcaseBusiness,Trophy,PersonStanding,Pipette,Heart,ChevronDown};
const cache=new Map();
export function icon(id){
  if(!cache.has(id)){
    const svg=createElement(icons[id]);svg.setAttribute('aria-hidden','true');
    cache.set(id,svg.outerHTML);
  }
  return cache.get(id);
}
export const categories=[
  ['face','捏脸','ScanFace','face'],['hair','发色','Palette','face'],
  ['clothes','服装','Shirt','all'],['extras','配饰','Glasses','half'],['closet','套装','Bookmark','all']
];
export const resetFields={
  face:faceControls.map(([id])=>id),hair:['hair','tips','eyes','skin'],clothes:['outfit','coat'],extras:Object.keys(accessories)
};
const pressed=ok=>`aria-pressed="${!!ok}"`;
const chip=(k,key,label,active)=>`<button class="chip" data-${k}="${key}" ${pressed(active)}>${label}</button>`;
const group=(name,body,action='')=>`<section><div class="label"><h3>${name}</h3>${action}</div>${body}</section>`;
const caption={hair:'发色',tips:'发梢渐变',skin:'肤色',eyes:'瞳色',coat:'服装配色'};
const natural={hair:'原发色',tips:'无渐变',eyes:'原瞳色',coat:'原配色',skin:'原肤色'};
function colors(key,list,value,custom=true,defaultHue='#43445c'){
  const safe=value||defaultHue;
  const known=list.some(([,c])=>c===value);
  const label=list.find(([,c])=>c===value)?.[0]||(value?value.toUpperCase():natural[key]);
  const dots=list.map(([name,c])=>`<button class="dot" style="--c:${c||'#ffddc4'}" data-swatch="${key}" data-value="${c}"
    aria-label="${caption[key]} · ${name}" title="${name}" ${pressed(value===c)}>${icon('Check')}</button>`);
  if(!list.some(([,c])=>!c))dots.unshift(`<button class="dot plain" data-swatch="${key}" data-value="" title="${natural[key]}" aria-label="${natural[key]}" ${pressed(!value)}>${icon('CircleSlash')}</button>`);
  if(custom)dots.push(`<label class="dot pick ${known||!value?'':'own'}" title="自选${caption[key]}" style="--c:${safe}">
    ${icon('Pipette')}<input type="color" aria-label="自选${caption[key]}" data-color="${key}" value="${safe}"></label>`);
  return group(caption[key],`<div class="palette" data-palette="${key}">${dots.join('')}</div>`,
    `<span class="tone" data-tone="${key}">${label}</span>`);
}
export function number(value){return value>0?'+'+value:String(value)}
const byId=(list,id)=>list.find(([k])=>k===id)[1];
const reset=`<button class="quiet" data-action="reset" title="恢复当前页的初始选项">${icon('RotateCcw')}重置本页</button>`;
const label=(title,action=reset)=>`<div class="heading"><h2>${title}</h2>${action}</div>`;
function shape(v){
  const presets=facePresets.map(([name,settings],i)=>{
    const full=faceValues(settings),same=faceControls.every(([k])=>full[k]===v[k]);
    return chip('face',i,name,same);
  }).join('');
  function slider([id,text,min,max]){
    return `<div class="slider">
      <label for="t-${id}">${text}</label>
      <span>${min}</span><input type="range" id="t-${id}" data-slider="${id}" min="-100" max="100" step="1" value="${v[id]}"
        style="--pos:${50+v[id]/2}%" /><span>${max}</span>
      <button class="amount" data-zero="${id}" aria-label="还原${text}" title="还原${text}">${number(v[id])}</button>
    </div>`;
  }
  return label('面部轮廓')+`<div class="presets">${presets}</div><div class="sliders">${faceControls.map(slider).join('')}</div>`;
}
function hair(v,female){
  return label('色彩搭配')+colors('hair',dyes,v.hair,true,female?'#442f4b':'#222d44')+
    colors('tips',dyes,v.tips,true,v.hair||'#a28397')+colors('eyes',irises,v.eyes,true,'#167580')+
    colors('skin',complexions,v.skin,false);
}
function clothes(v,female){
  const cards=outfits.map(([id,name,detail])=>`<button data-outfit="${id}" class="garment" ${pressed(id===v.outfit)}>
    <span class="drawing">${garmentIcon(id,female,id===v.outfit?v.coat:'')}<i>${icon('Check')}</i></span>
    <b>${name}</b></button>`).join('');
  const [,name,detail,,color]=outfits.find(([id])=>id===v.outfit);
  return label('今日衣橱')+`<div class="garments">${cards}</div>`+
    colors('coat',fabrics,v.coat,true,color)+
    `<div class="fabricInfo"><span class="thread" style="--bolt:${v.coat||color}"></span>
      <div><b>${detail}</b><small>${descriptions[v.outfit](female)}</small></div></div>`;
}
const descriptions={
  campus:()=> '帽衫背后的湖光，和初到九龙湖那天一样。',
  suit:f=>f?'西装、白衬衣和一枚湖绿色领结扣。':'西装、条纹领带和叠好的白色口袋巾。',
  varsity:()=> '撞色袖口，背后绣着湖面上的日出。',
  sport:()=> '01 号长袖拉链外套，配双条纹运动长裤和球鞋。'
};
function extras(v){
  return label('随身配饰')+Object.entries(accessories).map(([key,[text,glyph,options]])=>{
    const buttons=options.map(([id,name])=>`<button data-part="${key}" data-item="${id}" class="chip" ${pressed(v[key]===id)}>${name}</button>`).join('');
    return group(icon(glyph)+text,`<div class="parts">${buttons}</div>`);
  }).join('');
}
function closet(saved){
  const suggested=looks.map(([name,,symbol],i)=>`<button class="combo" data-combo="${i}">${icon(symbol)}<b>${name}</b></button>`).join('');
  const list=saved.map((look,i)=>{
    const title='收藏 '+(i+1);
    const info=look?[byId(outfits,look.outfit),...Object.entries(accessories).flatMap(([k,[,,opts]])=>
      !['none','original'].includes(look[k])?[byId(opts,look[k])]:[])].join(' · '):'空位';
    return `<div class="saved">
      <span>0${i+1}</span><div><b>${title}</b><small title="${info}">${info}</small></div>
      ${look?`<button class="chip" data-load="${i}">穿上</button>`:''}
      <button class="quiet" data-store="${i}">${icon(look?'RefreshCw':'Plus')}${look?'替换':'存入当前'}</button>
      ${look?`<button class="quiet remove" data-remove="${i}" title="清空${title}" aria-label="清空${title}">${icon('X')}</button>`:''}</div>`;
  }).join('');
  return label('推荐穿搭',`<div class="suggestions"><button class="quiet" data-action="original" title="保留姓名和收藏，试穿初始造型">${icon('RotateCcw')}初始造型</button>
    <button class="quiet" data-action="shuffle">${icon('Dices')}随机搭配</button></div>`)+
    `<div class="combos">${suggested}</div>`+group('我的收藏',`<div class="favorites">${list}</div>`,`<span class="tone">含捏脸和发色，不含姓名</span>`);
}
export function options(page,v,role,saved){
  if(page==='closet')return closet(saved);
  return {face:shape,hair,clothes,extras}[page](v,role==='female');
}
